// Main menu on every page.
//  - The bar takes its colours from what is under it: clear over a photo header, dark over dark sections, light over light ones.
//  - On phones the pages are behind a Menu button that opens them as a full-screen list.
(() => {
  const nav = document.querySelector('.site-nav');
  if (!nav) return;
  const toggle = nav.querySelector('.nav-toggle');
  const CLEAR = '#scene, .plan-water, .place-head.has-hero'; // photo headers (and the water of the Visit page): the bar has no background over them
  const TONED = '.on-deep, .on-paper, .on-mist';

  // what lies under the middle of the bar: 'clear', 'dark' or 'light'
  function tone() {
    const els = document.elementsFromPoint(innerWidth / 2, nav.offsetHeight / 2);
    for (const el of els) {
      if (el === nav || nav.contains(el)) continue;
      if (el.closest(CLEAR)) return 'clear';
      const sec = el.closest(TONED);
      if (sec) return sec.classList.contains('on-deep') ? 'dark' : 'light';
    }
    return 'dark';
  }
  function update() {
    const t = tone();
    nav.classList.toggle('nav-light', t === 'light');
    nav.classList.toggle('nav-dark', t === 'dark');
  }

  let raf = 0;
  const queue = () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; update(); }); };
  addEventListener('scroll', queue, { passive: true });
  addEventListener('resize', queue);
  addEventListener('load', update);
  update();

  // phone menu
  if (!toggle) return;
  function setOpen(open) {
    nav.classList.toggle('open', open);
    toggle.setAttribute('aria-expanded', String(open));
    document.documentElement.style.overflow = open ? 'hidden' : '';
    if (window.lenis) { if (open) window.lenis.stop(); else window.lenis.start(); }
  }
  toggle.addEventListener('click', () => setOpen(!nav.classList.contains('open')));
  nav.querySelectorAll('.nav-links a').forEach(a => a.addEventListener('click', () => setOpen(false)));
  addEventListener('keydown', e => { if (e.key === 'Escape' && nav.classList.contains('open')) { setOpen(false); toggle.focus(); } });
  // back on a wide screen the list is the row of links again
  matchMedia('(width > 1100px)').addEventListener('change', e => { if (e.matches) setOpen(false); });
})();

// "Na vrh" in the footer: glide back up to the top instead of jumping there.
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const ease = t => (t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
  let anim = 0;
  const stop = () => { cancelAnimationFrame(anim); anim = 0; };
  // a finger or the wheel takes the page back from the glide
  ['wheel', 'touchstart', 'keydown'].forEach(t => addEventListener(t, () => anim && stop(), { passive: true }));

  document.addEventListener('click', e => {
    const a = e.target.closest('.foot-top');
    if (!a) return;
    e.preventDefault();
    const from = scrollY;
    if (reduce.matches || from < 2) { scrollTo(0, 0); return; }
    const ms = Math.min(2000, Math.max(900, from / 3)); // longer pages take a little longer
    if (window.lenis) { window.lenis.scrollTo(0, { duration: ms / 1000, easing: ease }); return; }
    stop();
    const t0 = performance.now();
    const step = now => {
      const t = Math.min(1, (now - t0) / ms);
      scrollTo(0, from * (1 - ease(t)));
      anim = t < 1 ? requestAnimationFrame(step) : 0;
    };
    anim = requestAnimationFrame(step);
  });
})();
