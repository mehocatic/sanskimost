// The lamp in the cave: the photo at the top of a place page is dark and a warm light moves over it (places.js: `lamp` on the hero photo).
// - A mouse points the light; when it leaves the photo, or before it comes, the light walks slowly along lamp.path.
// - On a phone the light walks by itself and follows a finger that moves sideways; up and down still scrolls the page, and a tap
//   still opens the photo (whole and fully lit) in the viewer.
// - Two small canvases stretched over the photo (a quarter of its size, the light has no sharp edges): the dark with a hole in it,
//   and the warm light. They are drawn only while the photo is on the screen.
// - With reduced motion there is no lamp, only the photo.
window.CaveLamp = (() => {
  const SCALE = 4;           // canvas pixels are this many times larger than CSS pixels
  const LAP = 22;            // seconds for one walk along the path
  const IDLE = 1600;         // ms after the mouse or finger is gone until the light walks on by itself
  const WARM = '255,214,150';

  // a point on the closed curve through the points of the path, k = 0..1
  function along(path, k) {
    const n = path.length, s = k * n, i = Math.floor(s), f = s - i;
    const p = j => path[(i + j + n) % n];
    return [0, 1].map(a => {
      const p0 = p(-1)[a], p1 = p(0)[a], p2 = p(1)[a], p3 = p(2)[a];
      return .5 * (2 * p1 + (p2 - p0) * f + (2 * p0 - 5 * p1 + 4 * p2 - p3) * f * f + (3 * p1 - p0 - 3 * p2 + p3) * f * f * f);
    });
  }

  // head: the header (gets the class has-lamp), box: the holder of the photo, img: the photo, hit: what takes the mouse and the finger,
  // path: points of the photo (x from the left, y from the top, 0..1), onUse: called once when the visitor has moved the light
  function start({ head, box, img, hit, path, onUse }) {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    const layer = cls => { const c = document.createElement('canvas'); c.className = cls; return c; };
    const dark = layer('lamp-dark'), warm = layer('lamp-warm');
    const dx = dark.getContext('2d'), wx = warm.getContext('2d');
    if (!dx || !wx) return;

    let W = 0, H = 0, R = 0;                       // size of the photo's box and radius of the light, in CSS pixels
    let x = 0, y = 0, vx = 0, vy = 0, placed = false;
    let aim = null, aimed = -1e9, holding = false; // where the visitor points, when that was last, and whether it still lasts
    let walk = 0, on = 0, used = 0, prev = 0, raf = 0, seen = true, off = false;

    function size() {
      const r = box.getBoundingClientRect();
      if (!r.width || !r.height) return;
      W = r.width; H = r.height;
      R = Math.min(W * .27, Math.max(105, W * .15));
      for (const c of [dark, warm]) { c.width = Math.ceil(W / SCALE); c.height = Math.ceil(H / SCALE); }
      if (raf || !placed) return;
      draw(0);
    }

    // a point of the photo on the screen: the photo is cropped by object-fit: cover, and a point outside the crop moves to its edge
    function onScreen([px, py]) {
      const nw = img.naturalWidth || 1, nh = img.naturalHeight || 1, s = Math.max(W / nw, H / nh);
      const [ox, oy] = getComputedStyle(img).objectPosition.split(' ').map(v => parseFloat(v) / 100);
      const m = R * .5, sx = (W - nw * s) * ox + px * nw * s, sy = (H - nh * s) * oy + py * nh * s;
      return [Math.min(W - m, Math.max(m, sx)), Math.min(H - m, Math.max(m, sy))];
    }

    // one radial gradient, stretched a little in the direction of a quick move
    function light(ctx, radius, stops) {
      const v = Math.hypot(vx, vy), pull = 1 + Math.min(.45, v * .02);
      const g = ctx.createRadialGradient(0, 0, 0, 0, 0, radius);
      for (const [at, color] of stops) g.addColorStop(at, color);
      ctx.translate(x / SCALE, y / SCALE);
      if (v > .5) { const a = Math.atan2(vy, vx); ctx.rotate(a); ctx.scale(pull, 1); ctx.rotate(-a); }
      ctx.scale(1 / SCALE, 1 / SCALE);
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(0, 0, radius, 0, Math.PI * 2); ctx.fill();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
    }

    function draw(time) {
      const flick = 1 - .035 * (1 + Math.sin(time * 9.1) * Math.sin(time * 5.3 + 1)) - .015 * Math.sin(time * 23);
      dx.globalCompositeOperation = 'source-over';
      dx.clearRect(0, 0, dark.width, dark.height);
      dx.fillStyle = `rgba(6,7,8,${.93 * on})`;
      dx.fillRect(0, 0, dark.width, dark.height);
      dx.globalCompositeOperation = 'destination-out';
      light(dx, R * 2.3, [[0, `rgba(0,0,0,${flick})`], [.2, `rgba(0,0,0,${.93 * flick})`], [.45, `rgba(0,0,0,${.48 * flick})`], [.7, `rgba(0,0,0,${.13 * flick})`], [1, 'rgba(0,0,0,0)']]);
      wx.clearRect(0, 0, warm.width, warm.height);
      light(wx, R * 1.35, [[0, `rgba(${WARM},${.75 * on * flick})`], [1, `rgba(${WARM},0)`]]);
    }

    function frame(now) {
      raf = requestAnimationFrame(frame);
      const dt = Math.min(.05, (now - prev) / 1000); prev = now;
      if (!W) return;
      const own = holding || now - aimed < IDLE;
      if (!own) walk = (walk + dt / LAP) % 1;
      const [tx, ty] = own ? aim : onScreen(along(path, walk));
      if (!placed) { x = tx; y = ty; placed = true; }
      // the light comes a little behind the hand, and slowly back to its own path; the same speed at 60 and 120 Hz
      const k = 1 - Math.exp(-dt * (own ? 6 : 1.6));
      const mx = (tx - x) * k, my = (ty - y) * k, f = dt ? 1 / (60 * dt) : 0;
      x += mx; y += my;
      vx += (mx * f - vx) * .25; vy += (my * f - vy) * .25;
      on = Math.min(1, on + dt / 1.1);             // the photo goes dark in about a second
      if (holding && used >= 0) { used += dt; if (used > 2.5) { used = -1; if (onUse) onUse(); } }
      draw(now / 1000);
    }

    const run = () => {
      const go = seen && !off && !document.hidden;
      if (go && !raf) { prev = performance.now(); raf = requestAnimationFrame(frame); }
      if (!go && raf) { cancelAnimationFrame(raf); raf = 0; }
    };

    const point = e => { const r = box.getBoundingClientRect(); aim = [e.clientX - r.left, e.clientY - r.top]; aimed = performance.now(); holding = true; };
    const leave = () => { if (holding) { holding = false; aimed = performance.now(); } };
    let down = null;                               // where a finger touched the photo
    hit.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') down = [e.clientX, e.clientY]; });
    hit.addEventListener('pointermove', e => {
      // a finger points the light only once it moves, so a tap that opens the photo does not
      if (e.pointerType !== 'mouse' && !(holding || (down && Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 8))) return;
      point(e);
    });
    for (const type of ['pointerup', 'pointercancel']) hit.addEventListener(type, e => { if (e.pointerType !== 'mouse') { down = null; leave(); } });
    hit.addEventListener('pointerleave', leave);

    new IntersectionObserver(es => { seen = es[es.length - 1].isIntersecting; run(); }).observe(box);
    document.addEventListener('visibilitychange', run);
    const motion = () => {
      off = reduced.matches;
      dark.hidden = warm.hidden = off;
      head.classList.toggle('has-lamp', !off);
      run();
    };
    box.append(dark, warm);
    new ResizeObserver(size).observe(box);
    size();
    motion();
    if (reduced.addEventListener) reduced.addEventListener('change', motion);
  }

  return { start };
})();
