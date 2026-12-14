// Visit page (plan.html): what to visit, how far it is and in which direction, and a plan of one's own.
// - Top: a signpost like the brown tourist signs by the road, one sign per place outside town, pointing west or east with the km.
// - A compass: every place around the centre by its real direction and distance (rings at 1, 5, 10, 20 and 35 km, the rivers of
//   rivers.js drawn the same way), beside a list of the places; a place opens in the list with its text, notes and links.
// - "Add to plan" puts a place into the plan (the bar at the bottom of the screen). The plan is sorted from the nearest place to the
//   farthest, opens on the map (explore?places=...) and can be sent as a link (plan?p=...). It is kept in localStorage when there is one;
//   explore.html adds to the same list.
// - Ready plans are the routes of routes.js, drawn as a line with their stops; taking one adds its places to the plan.
// - Under that: getting here, where to stay, the year (today marked) and summer on the Sana.
// Distances: the km a place text or FACTS.md gives; otherwise the straight-line distance from the centre, computed from the coordinates
// in places.js / poi.js and labelled "as the crow flies". Directions are computed the same way. Nothing else is added to the texts.
// Live: the weather in town now (Open-Meteo, CC BY 4.0) under the title.
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const wide = matchMedia('(min-width: 960px)');
  const t = (k, v) => I18n.t(k, v);
  const bySlug = Object.fromEntries(PLACES.map(p => [p.slug, p]));
  const P = (slug, f) => bySlug[slug] ? I18n.place(bySlug[slug], f) : '';
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const $ = id => document.getElementById(id);
  const main = $('main');
  const CENTRE = [44.7638251, 16.6648616]; // Hamzibegova džamija, OSM way 346178044

  /* ---------- dates ---------- */
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const next = (m, d) => { let x = new Date(today.getFullYear(), m - 1, d); if (x < today) x = new Date(today.getFullYear() + 1, m - 1, d); return x; };
  const firstFriJuly = () => { const f = y => { const d = new Date(y, 6, 1); d.setDate(1 + (5 - d.getDay() + 7) % 7); return d; };
    let x = f(today.getFullYear()); if (x < today) x = f(today.getFullYear() + 1); return x; };
  const daysTo = d => Math.round((d - today) / 864e5);
  const one = n => I18n.lang === 'bs' ? n % 10 === 1 && n % 100 !== 11 : n === 1;
  const inDays = n => n === 0 ? t('pv.in.today') : n === 1 ? t('pv.in.tomorrow') : t(one(n) ? 'pv.in.day' : 'pv.in.days', { n });
  const dmy = d => `${d.getDate()}.${d.getMonth() + 1}.${d.getFullYear()}`;

  /* ---------- the places ----------
     img: [file, srcset] of the photo; km: distance a text gives (air: it is a straight line);
     ps: the practical note; when / entry: extra lines. The texts are the place texts or existing keys. */
  const CARDS = [
    { id: 'blihe', tags: ['water', 'nature'], img: ['photos/bliha3.webp', 'photos/bliha3-721.webp 721w, photos/bliha3.webp 1080w'], km: 14, ps: () => t('note.cvjetna') },
    { id: 'sana', tags: ['water', 'town'], img: ['photos/grad/masinski-most-sumrak.webp'], coords: CENTRE, map: 'explore#water',
      name: () => t('vis.sana.name'), msg: () => t('plan.sum.swim'), ps: () => t('plan.sum.kayak'), when: () => `${t('plan.y.sana.when')} · ${inDays(daysTo(next(7, 20)))}` },
    { id: 'kamengrad', tags: ['past'], img: ['photos/kamengrad.webp'], ps: () => P('kamengrad', 'note') },
    { id: 'hamzibegova', tags: ['past', 'town'], img: ['photos/hamzibegova5.webp', 'photos/hamzibegova5-626.webp 626w, photos/hamzibegova5.webp 1024w'] },
    { id: 'dabarska', tags: ['cave', 'water'], img: ['photos/dabarska7.webp'], ps: () => P('dabarska', 'note') },
    { id: 'hrustovacka', tags: ['cave', 'past'], img: ['photos/hrustovacka3.webp'], km: 13, ps: () => P('hrustovacka', 'note'), entry: () => t('pv.free') },
    { id: 'bobijasko-oko', tags: ['water', 'nature'], img: ['photos/bobijasko-oko2.webp'], km: 20, ps: () => t('note.bobijasko'), when: () => t('plan.y.spring.when') },
    { id: 'mulez', tags: ['nature'], img: ['photos/mulez4.webp', 'photos/mulez4-675.webp 675w, photos/mulez4.webp 1200w'], ps: () => P('mulez', 'note') },
    { id: 'musalla', tags: ['past'], img: ['photos/musalla.webp'], ps: () => t('plan.y.musalla'),
      when: () => `${t('plan.y.musalla.when')} · ${inDays(daysTo(firstFriJuly()))}` },
    { id: 'grmec-forest', tags: ['nature'], img: ['photos/grmec.jpg'], km: 17, air: true },
    { id: 'korcanica', tags: ['past', 'nature'], img: ['photos/korcanica-snijeg.webp'], km: 32 },
    { id: 'stari-majdan-most', tags: ['past'], img: ['photos/stari-majdan-most-1080.webp'] },
    { id: 'zavnobih', tags: ['past', 'town'], img: ['photos/zavnobih.webp'] },
    { id: 'turbe-alagic', tags: ['past'], img: ['photos/turbe3.webp'] },
    { id: 'susnjar', tags: ['past'], img: ['photos/susnjar-1080.webp'] }
  ];
  const card = Object.fromEntries(CARDS.map(c => [c.id, c]));
  const TAGS = ['water', 'cave', 'past', 'nature', 'town'];
  const tagName = k => ({ water: t('cat.water'), nature: t('cat.nature'), past: t('cat.history'), cave: t('vis.f.cave'), town: t('vis.f.town') }[k]);
  const nameOf = c => c.name ? c.name() : P(c.id, 'name');
  const thumb = c => c.img[1] ? c.img[1].split(' ')[0] : c.img[0];

  /* ---------- where: distance and direction from the centre ---------- */
  const poi = id => (typeof POI !== 'undefined' ? POI : []).find(p => p.slug === id && p.coords); // poi.js declares POI with const, so it is not on window
  const coordsOf = c => c.coords || (bySlug[c.id] && bySlug[c.id].coords) || (poi(c.id) && poi(c.id).coords) || null;
  const rad = d => d * Math.PI / 180;
  function polar(co) {
    const [a1, b1] = CENTRE.map(rad), [a2, b2] = co.map(rad);
    const h = Math.sin((a2 - a1) / 2) ** 2 + Math.cos(a1) * Math.cos(a2) * Math.sin((b2 - b1) / 2) ** 2;
    const km = 2 * 6371 * Math.asin(Math.sqrt(h));
    const y = Math.sin(b2 - b1) * Math.cos(a2), x = Math.cos(a1) * Math.sin(a2) - Math.sin(a1) * Math.cos(a2) * Math.cos(b2 - b1);
    return { km, deg: (Math.atan2(y, x) * 180 / Math.PI + 360) % 360 };
  }
  function geo(c) {
    const co = coordsOf(c);
    if (!co) return null;
    const g = polar(co);
    return { ...g, dir: Math.round(g.deg / 45) % 8 };
  }
  const num = km => km >= 10 ? String(Math.round(km)) : (Math.round(km * 10) / 10).toString().replace('.', I18n.lang === 'bs' ? ',' : '.');
  const centre = c => { const g = geo(c); return g && g.km < .4; };
  const kmOf = c => c.km || (geo(c) ? geo(c).km : Infinity);
  const dirWord = c => { const g = geo(c); return g && g.km >= .4 ? t('vis.dirs').split(',')[g.dir] : ''; };
  const cap = s => s ? s[0].toUpperCase() + s.slice(1) : s;
  function distLong(c) {
    if (c.km) return c.air ? t('vis.air', { km: c.km }) : t('routes.km', { km: c.km });
    const g = geo(c);
    if (!g) return t('vis.noloc');
    return g.km < .4 ? t('vis.centre') : t('vis.air', { km: num(g.km) });
  }
  function distShort(c) {
    if (centre(c)) return t('vis.centre');
    const g = geo(c);
    const km = c.km || (g ? num(g.km) : null);
    return [km ? `${km} km` : '', dirWord(c)].filter(Boolean).join(' · ');
  }

  /* ---------- the plan ---------- */
  const KEY = 'visit-plan';
  let plan = [], received = false;
  try { plan = JSON.parse(localStorage.getItem(KEY) || '[]').filter(id => card[id]); } catch (e) { plan = []; }
  const qp = new URLSearchParams(location.search).get('p');
  if (qp) {
    const ids = [...new Set(qp.split(',').filter(id => card[id]))];
    if (ids.length) { plan = ids; received = true; }
    history.replaceState(null, '', location.pathname + location.hash);
  }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(plan)); } catch (e) { /* the plan is not remembered */ } };
  save();
  const sorted = () => plan.slice().sort((a, b) => kmOf(card[a]) - kmOf(card[b]));
  const countText = n => t(one(n) ? 'vis.plan.one' : 'vis.plan.many', { n });

  /* ---------- small drawings ---------- */
  const SVG = d => `<svg viewBox="0 0 20 20" aria-hidden="true">${d}</svg>`;
  const PLUS = SVG('<path d="M10 4v12M4 10h12"/>');
  const CHECK = SVG('<path d="m4 10.5 4 4 8-9"/>');
  const ARROW = SVG('<path d="M4 10h12M11 5l5 5-5 5"/>');
  const DOWN = SVG('<path d="M10 4v12M5 11l5 5 5-5"/>');
  const CHEV = SVG('<path d="m6 8 4 4 4-4"/>');
  const PIN = SVG('<path d="M10 18s5.5-5.3 5.5-9.5a5.5 5.5 0 0 0-11 0C4.5 12.7 10 18 10 18z"/><circle cx="10" cy="8.5" r="2"/>');

  /* ---------- the signpost ---------- */
  const SIGNS = ['kamengrad', 'hrustovacka', 'blihe', 'grmec-forest', 'bobijasko-oko', 'mulez', 'korcanica'];
  function signsHTML() {
    const list = SIGNS.map(id => card[id]).filter(c => geo(c)).sort((a, b) => kmOf(a) - kmOf(b));
    return list.map((c, i) => {
      const g = geo(c), left = g.deg > 180;
      const km = c.km || num(g.km);
      return `<button class="sign ${left ? 'to-l' : 'to-r'}" type="button" data-id="${c.id}" style="--i:${i}">
        <span class="sign-n">${esc(nameOf(c))}</span><span class="sign-k">${esc(km)} km</span></button>`;
    }).join('');
  }

  /* ---------- the compass ----------
     a place is drawn at its direction from the centre; its distance on a log scale, so the town and the mountains both fit */
  const R = 440, MAXKM = 40;
  const rOf = km => R * Math.log1p(Math.min(km, MAXKM)) / Math.log1p(MAXKM);
  const xy = (km, deg) => [500 + rOf(km) * Math.sin(rad(deg)), 500 - rOf(km) * Math.cos(rad(deg))];
  function riversPath() {
    if (!window.ZLJ_RIVERS) return '';
    return ZLJ_RIVERS.map(r => {
      let d = '', pen = false;
      r.p.forEach(co => {
        const g = polar(co);
        if (g.km > MAXKM) { pen = false; return; }
        const [x, y] = xy(g.km, g.deg);
        d += `${pen ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`;
        pen = true;
      });
      return d ? `<path class="${r.n === 'Sana' ? 'sana' : ''}" d="${d}"/>` : '';
    }).join('');
  }
  function compassHTML() {
    const rings = [1, 5, 10, 20, 35];
    const dirs = t('vis.compass.dirs').split(',');
    // the places in town sit in a small circle around the centre, so they do not cover each other
    const inTown = CARDS.filter(c => geo(c) && geo(c).km < .8);
    const placed = CARDS.filter(c => geo(c)).map(c => {
      const g = geo(c), k = inTown.indexOf(c);
      if (k >= 0) { const a = rad(k * 360 / inTown.length - 90); return { c, x: 500 + 52 * Math.cos(a), y: 500 + 52 * Math.sin(a) }; }
      const [x, y] = xy(g.km, g.deg);
      return { c, x, y };
    });
    // places that would cover each other are pushed apart a little (the drawing stays close to the real direction)
    for (let n = 0; n < 40; n++) {
      placed.forEach((a, i) => placed.forEach((b, j) => {
        if (j <= i) return;
        const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, min = 78;
        if (d < min) { const m = (min - d) / 2, ux = dx / d, uy = dy / d; a.x -= ux * m; a.y -= uy * m; b.x += ux * m; b.y += uy * m; }
      }));
    }
    const dots = placed.map(({ c, x, y }) => {
      return `<button class="dot" type="button" data-id="${c.id}" data-tags="${c.tags.join(' ')}" style="left:${x / 10}%;top:${y / 10}%"
        aria-label="${esc(`${nameOf(c)}, ${distShort(c)}`)}"><img src="${thumb(c)}" alt="" loading="lazy" decoding="async"><span class="dot-n">${esc(nameOf(c))}</span></button>`;
    }).join('');
    return `<div class="compass" id="compass">
      <svg class="cp-svg" viewBox="0 0 1000 1000" aria-hidden="true">
        <circle class="cp-disc" cx="500" cy="500" r="${R + 30}"/>
        <g class="cp-rivers">${riversPath()}</g>
        ${rings.map(k => `<circle class="cp-ring" cx="500" cy="500" r="${rOf(k).toFixed(1)}"/>`).join('')}
        ${rings.map(k => { const [x, y] = xy(k, 135); return `<text class="cp-km" x="${x.toFixed(1)}" y="${y.toFixed(1)}">${k} km</text>`; }).join('')}
        <path class="cp-axis" d="M500 ${500 - R - 30}V${500 + R + 30}M${500 - R - 30} 500H${500 + R + 30}"/>
        ${[[500, 40], [968, 500], [500, 966], [32, 500]].map(([x, y], i) => `<text class="cp-dir" x="${x}" y="${y}">${esc(dirs[i])}</text>`).join('')}
        <circle class="cp-c" cx="500" cy="500" r="7"/>
      </svg>
      ${dots}
    </div>`;
  }


})();
