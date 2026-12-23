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
      name: () => t('vis.sana.name'), msg: () => t('plan.sum.swim'), when: () => `${t('plan.y.sana.when')} · ${inDays(daysTo(next(7, 20)))}` },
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
    const tilt = [-.7, .5, -.3, .8, -.5, .4, -.8, .3];
    return list.map((c, i) => {
      const g = geo(c), left = g.deg > 180;
      const km = c.km || num(g.km);
      return `<button class="sign ${left ? 'to-l' : 'to-r'}" type="button" data-id="${c.id}" style="--i:${i};--r:${tilt[i % tilt.length]}deg">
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

  /* ---------- the list of places ---------- */
  function itemHTML(c) {
    const name = nameOf(c), on = plan.includes(c.id);
    const msg = c.msg ? c.msg() : P(c.id, 'short');
    const ps = c.ps ? c.ps() : '';
    const dir = dirWord(c);
    const lines = [[t('vis.k.dist'), distLong(c)]];
    if (dir) lines.push([t('vis.k.dir'), cap(t('vis.dir.from', { dir }))]);
    if (c.when) lines.push([t('vis.k.when'), c.when()]);
    if (c.entry) lines.push([t('vis.k.entry'), c.entry()]);
    const page = bySlug[c.id] ? `<a class="btn" href="place?slug=${encodeURIComponent(c.id)}">${esc(t('vis.more'))} ${ARROW}</a>` : '';
    const map = c.map ? `<a class="btn" href="${c.map}">${PIN}${esc(t('vis.map'))}</a>` : coordsOf(c) ? `<a class="btn" href="explore?place=${encodeURIComponent(c.id)}">${PIN}${esc(t('vis.map'))}</a>` : '';
    return `<li class="pl${on ? ' in-plan' : ''}" data-id="${c.id}" data-tags="${c.tags.join(' ')}">
      <div class="pl-row">
        <button class="pl-open" type="button" aria-expanded="false" aria-controls="pl-${c.id}">
          <span class="pl-img"><img src="${thumb(c)}" alt="" loading="lazy" decoding="async"></span>
          <span class="pl-t"><span class="pl-name">${esc(name)}</span>
            <span class="pl-meta">${esc(distShort(c) || t('vis.noloc'))}</span>
            <span class="pl-tags">${c.tags.map(k => `<span>${esc(tagName(k))}</span>`).join('')}</span></span>
          <span class="pl-chev">${CHEV}</span>
        </button>
        <button class="pl-add" type="button" aria-pressed="${on}" aria-label="${esc(t(on ? 'vis.remove.aria' : 'vis.add.aria', { name }))}">${on ? CHECK : PLUS}</button>
      </div>
      <div class="pl-more" id="pl-${c.id}" hidden>
        <div class="pl-photo"><img src="${c.img[0]}"${c.img[1] ? ` srcset="${c.img[1]}" sizes="(max-width: 960px) 92vw, 560px"` : ''} alt="${esc(name)}" loading="lazy" decoding="async"></div>
        ${msg ? `<p class="pl-msg">${esc(msg)}</p>` : ''}
        ${ps ? `<p class="pl-ps">${esc(ps)}</p>` : ''}
        <dl class="pl-lines">${lines.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
        <div class="pl-act">
          <button class="btn main add2" type="button" aria-pressed="${on}">${on ? CHECK : PLUS}<span>${esc(t(on ? 'vis.remove' : 'vis.add'))}</span></button>
          ${page}${map}
        </div>
      </div>
    </li>`;
  }

  /* ---------- the ready plans: a line with its stops ---------- */
  function routesHTML() {
    return ROUTES.map(r => {
      const st = r.stops.filter(s => card[s.slug]);
      return `<li class="rt rv">
        <h3>${esc(t(`route.${r.id}.name`))}</h3>
        <p class="rt-t">${esc(t(`route.${r.id}.text`))}</p>
        <ol class="rt-line">${st.map(s => { const c = card[s.slug], km = s.km || c.km; return `<li>
          <span class="rt-stop"><img src="${thumb(c)}" alt="" loading="lazy" decoding="async"></span>
          <span class="rt-name">${esc(nameOf(c))}</span>${km ? `<span class="rt-km">${km} km</span>` : ''}</li>`; }).join('')}</ol>
        ${r.extra ? `<p class="rt-extra">${esc(t(r.extra))}</p>` : ''}
        <div class="rt-act">
          <button class="btn main take" type="button" data-route="${r.id}">${PLUS}<span>${esc(t('vis.ready.take'))}</span></button>
          <a class="btn" href="explore?route=${encodeURIComponent(r.id)}">${PIN}${esc(t('vis.map'))}</a>
        </div>
      </li>`;
    }).join('');
  }

  /* ---------- the year: the next twelve months from the first of this month ---------- */
  const SEASONS = [
    { k: 'plan.y.spring', from: [2, 1], to: [4, 31], img: 'photos/bobijasko-oko.webp' },
    { k: 'plan.y.summer', from: [5, 1], to: [7, 31], img: 'photos/dabarska7.webp' }
  ];
  const DAYS = () => [
    { k: 'plan.y.musalla', at: firstFriJuly(), img: 'photos/musalla2.webp' },
    { k: 'plan.y.sana', at: next(7, 20), img: 'photos/grad/skokovi-masinski.webp' },
    { k: 'plan.y.oct', at: next(10, 10), img: 'photos/grad/grad-u-sumrak.webp' }
  ];
  function yearHTML() {
    const S = new Date(today.getFullYear(), today.getMonth(), 1), E = new Date(today.getFullYear() + 1, today.getMonth(), 1);
    const pos = d => Math.max(0, Math.min(100, (d - S) / (E - S) * 100));
    const seasons = SEASONS.map(x => {
      const y = today.getFullYear();
      let a = new Date(y, ...x.from), b = new Date(y, ...x.to);
      if (b < today) { a = new Date(y + 1, ...x.from); b = new Date(y + 1, ...x.to); }
      const now = a <= today;
      return { ...x, band: true, a: pos(a), b: pos(b), soon: now ? 0 : daysTo(a), when: now ? t('vis.year.now') : inDays(daysTo(a)) };
    });
    const days = DAYS().map(x => ({ ...x, p: pos(x.at), soon: daysTo(x.at), when: inDays(daysTo(x.at)) }));
    const names = t('vis.months').split(',');
    const months = Array.from({ length: 12 }, (_, i) => new Date(S.getFullYear(), S.getMonth() + i, 1));
    const all = [...seasons, ...days].sort((a, b) => a.soon - b.soon);
    return `<div class="cal" aria-hidden="true">
        <div class="cal-m">${months.map((m, i) => `<span class="${i === 0 ? 'cur' : ''}">${esc(names[m.getMonth()])}${m.getMonth() === 0 ? ` <small>${m.getFullYear()}</small>` : ''}</span>`).join('')}</div>
        <div class="cal-track">
          ${seasons.map(x => `<span class="cal-band" style="left:${x.a}%;width:${x.b - x.a}%"><em>${esc(t(x.k + '.when'))}</em></span>`).join('')}
          ${days.map(x => `<span class="cal-day" style="left:${x.p}%"></span>`).join('')}
          <span class="cal-now" style="left:${pos(today)}%"><em>${esc(t('vis.today'))}</em></span>
        </div>
      </div>
      <ol class="cal-list">${all.map(x => `<li class="${x.band ? 'band' : 'day'} rv">
        <img src="${x.img}" alt="" loading="lazy" decoding="async">
        <div><b>${esc(t(x.k + '.when'))}</b><span>${esc(t(x.k))}</span><em>${esc(x.when)}</em></div></li>`).join('')}</ol>`;
  }
  const ROADS = [['1 h 45', 'Bihać', 'plan.get.bihac'], ['2 h 45', 'Zagreb', 'plan.get.zagreb'], ['4 h', 'Sarajevo', 'plan.get.sarajevo']];

  /* ---------- page ---------- */
  let filter = 'all', openId = null;
  function build() {
    const counts = Object.fromEntries(TAGS.map(k => [k, CARDS.filter(c => c.tags.includes(k)).length]));
    main.innerHTML = `
      <section class="v-hero" aria-labelledby="v-title">
        <div class="v-txt">
          <h1 id="v-title">${esc(t('vis.title'))}</h1>
          <p class="v-lead">${esc(t('vis.lead'))}</p>
          <p class="v-now" id="v-now" hidden></p>
          <div class="v-cta">
            <a class="btn main" href="#mjesta" id="v-go">${DOWN}<span>${esc(t('vis.go'))}</span></a>
            <a class="btn" href="#rute">${esc(t('vis.ready.title'))}</a>
          </div>
        </div>
        <div class="post" role="group" aria-label="${esc(t('vis.sign.label'))}">
          <span class="post-pole" aria-hidden="true"></span>
          <span class="post-top" aria-hidden="true">Sanski Most</span>
          <div class="post-signs" id="signs">${signsHTML()}</div>
        </div>
      </section>

      <section class="v-pick" id="mjesta" aria-labelledby="pick-t">
        <div class="v-head">
          <h2 id="pick-t">${esc(t('vis.deck.title'))}</h2>
          <p class="v-hint">${esc(t(fine ? 'vis.deck.hint.mouse' : 'vis.deck.hint.touch'))}</p>
        </div>
        <div class="chips" role="group" aria-label="${esc(t('vis.f.label'))}">
          <button class="chip" type="button" data-f="all" aria-pressed="${filter === 'all'}">${esc(t('vis.f.all'))} <b>${CARDS.length}</b></button>
          ${TAGS.map(k => `<button class="chip" type="button" data-f="${k}" aria-pressed="${filter === k}">${esc(tagName(k))} <b>${counts[k]}</b></button>`).join('')}
        </div>
        <div class="pick">
          <figure class="pick-c">
            ${compassHTML()}
            <figcaption>${esc(t('vis.compass.note'))}</figcaption>
          </figure>
          <ol class="pick-l" id="list">${CARDS.map(itemHTML).join('')}</ol>
        </div>
      </section>

      <section class="v-routes" id="rute" aria-labelledby="ready-t">
        <div class="v-head"><h2 id="ready-t" class="rv">${esc(t('vis.ready.title'))}</h2><p class="v-hint rv">${esc(t('vis.ready.lead'))}</p></div>
        <ol class="rts">${routesHTML()}</ol>
      </section>

      <section class="v-info on-deep" aria-labelledby="info-t">
        <div class="v-head"><h2 id="info-t" class="rv">${esc(t('plan.before.title'))}</h2><p class="v-hint rv">${esc(t('plan.lead'))}</p></div>
        <div class="blocks">
          <div class="blk rv">
            <h3 class="k">${esc(t('plan.get.title'))}</h3>
            <ul class="roads">${ROADS.map(([tm, city, k]) => `<li><span class="c">${city}</span><span class="d">${esc(t(k))}</span><span class="t">${tm}</span></li>`).join('')}</ul>
            <dl class="facts">
              <div><dt>${esc(t('plan.get.air.k'))}</dt><dd>${esc(t('plan.get.air'))}</dd></div>
              <div><dt>${esc(t('plan.get.bus.k'))}</dt><dd>${esc(t('plan.get.bus'))}</dd></div>
              <div><dt>${esc(t('plan.get.town.k'))}</dt><dd>${esc(t('plan.get.town'))}</dd></div>
            </dl>
            <p class="fine">${esc(t('plan.get.note'))}</p>
          </div>
          <div class="blk rv">
            <h3 class="k">${esc(t('plan.stay.title'))}</h3>
            <div class="stay">
              <p><b>279</b><span>${esc(t('plan.stay.beds'))}</span></p>
              <p><b>4</b><span>${esc(t('plan.stay.hotels'))}</span></p>
              <p><b>25</b><span>${esc(t('plan.stay.private'))}</span></p>
            </div>
            <p>${esc(t('plan.stay.lead'))}</p>
            <p>${esc(t('plan.stay.tip'))}</p>
            <div class="spa"><span class="lbl">${esc(t('plan.stay.spa.k'))}</span><h4>${esc(t('plan.stay.spa.t'))}</h4><p>${esc(t('plan.stay.spa'))}</p></div>
            <div class="spa camp" id="kamp"><span class="lbl">${esc(t('plan.stay.camp.k'))}</span><h4>${esc(t('plan.stay.camp.t'))}</h4>
              <p>${esc(t('plan.stay.camp'))}</p><p>${esc(t('plan.stay.camp.has'))}</p><p>${esc(t('plan.stay.camp.pay'))}</p>
              <p class="camp-a"><a href="explore?place=kamp-san#camping">${esc(t('plan.stay.camp.map'))} →</a><a href="https://www.google.com/maps/dir/?api=1&amp;destination=44.690969,16.7255842" rel="noopener" target="_blank">${esc(t('plan.stay.camp.nav'))} ↗</a><a href="tel:+387603356470">060 33 56 470</a></p>
              <p class="fine">${esc(t('plan.stay.camp.safe'))}</p></div>
            <p><a class="ext" href="https://exploresanskimost.ba/planiraj-posjetu/" rel="noopener" target="_blank">${esc(t('plan.stay.list'))} ↗</a></p>
            <p class="fine">${esc(t('plan.stay.tz'))} · Prijedorska 5 · <a href="tel:+38761355120">061 355 120</a></p>
          </div>
          <div class="blk wide rv">
            <h3 class="k">${esc(t('plan.when.eyebrow'))}</h3>
            <p class="fine">${esc(t('vis.year.sub'))}</p>
            ${yearHTML()}
          </div>
          <div class="blk wide rv">
            <h3 class="k">${esc(t('plan.sum.title'))}</h3>
            <p>${esc(t('plan.sum.lead'))}</p>
            <ul class="river-l">${['plan.sum.fest', 'plan.sum.swim', 'plan.sum.fish'].map(k => `<li><h4>${esc(t(k + '.t'))}</h4><p>${esc(t(k))}</p></li>`).join('')}</ul>
          </div>
        </div>
        <div class="v-end rv">
          <h3>${esc(t('plan.cta.title'))}</h3>
          <a class="btn main" href="explore">${esc(t('plan.cta.btn'))} ${ARROW}</a>
        </div>
        <p class="fine" style="margin-top:2rem">${esc(t('routes.conditions'))} ${esc(t('pv.weather'))}</p>
      </section>`;

    document.title = `${t('nav.plan')} · Sanski Most`;
    const og = document.querySelector('meta[property="og:title"]');
    if (og) og.content = document.title;
    wire();
    applyFilter();
    if (openId) setOpen(openId, true, false);
    showWeather();
    dock(false);
    reveal();
  }

  /* ---------- behaviour ---------- */
  const list = () => $('list');
  const itemOf = id => list().querySelector(`.pl[data-id="${id}"]`);
  const dotOf = id => $('compass').querySelector(`.dot[data-id="${id}"]`);

  function setOpen(id, on, scroll) {
    // one place open at a time
    list().querySelectorAll('.pl.open').forEach(li => { if (li.dataset.id !== id) { li.classList.remove('open'); li.querySelector('.pl-open').setAttribute('aria-expanded', 'false'); li.querySelector('.pl-more').hidden = true; } });
    $('compass').querySelectorAll('.dot').forEach(d => d.classList.toggle('on', on && d.dataset.id === id));
    const li = itemOf(id);
    if (!li) return;
    li.classList.toggle('open', on);
    li.querySelector('.pl-open').setAttribute('aria-expanded', String(on));
    li.querySelector('.pl-more').hidden = !on;
    openId = on ? id : null;
    if (on && scroll) setTimeout(() => li.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: wide.matches ? 'nearest' : 'start' }), 30);
  }

  function wire() {
    list().addEventListener('click', e => {
      const li = e.target.closest('.pl');
      if (!li) return;
      const id = li.dataset.id;
      if (e.target.closest('.pl-add, .add2')) { toggle(id, li); return; }
      if (e.target.closest('.pl-open')) setOpen(id, !li.classList.contains('open'), false);
    });
    // the list and the compass show each other: a place under the mouse lights up on the other one
    const hot = (id, on) => { const d = id && dotOf(id); if (d) d.classList.toggle('hot', on); const li = id && itemOf(id); if (li) li.classList.toggle('hot', on); };
    list().addEventListener('pointerover', e => { const li = e.target.closest('.pl'); if (li) hot(li.dataset.id, true); });
    list().addEventListener('pointerout', e => { const li = e.target.closest('.pl'); if (li && !li.contains(e.relatedTarget)) hot(li.dataset.id, false); });
    $('compass').addEventListener('pointerover', e => { const d = e.target.closest('.dot'); if (d) hot(d.dataset.id, true); });
    $('compass').addEventListener('pointerout', e => { const d = e.target.closest('.dot'); if (d && !d.contains(e.relatedTarget)) hot(d.dataset.id, false); });
    $('compass').addEventListener('click', e => { const d = e.target.closest('.dot'); if (d) setOpen(d.dataset.id, true, true); });
    $('signs').addEventListener('click', e => {
      const s = e.target.closest('.sign');
      if (!s) return;
      if (filter !== 'all') { filter = 'all'; applyFilter(); }
      setOpen(s.dataset.id, true, true);
    });
    main.querySelectorAll('.chip').forEach(b => b.addEventListener('click', () => { filter = b.dataset.f; applyFilter(); }));
    main.querySelectorAll('.take').forEach(b => b.addEventListener('click', () => {
      ROUTES.find(x => x.id === b.dataset.route).stops.forEach(s => { if (card[s.slug] && !plan.includes(s.slug)) plan.push(s.slug); });
      save(); sync(); dock(true); openSheet();
    }));
    $('v-go').addEventListener('click', e => { e.preventDefault(); $('mjesta').scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' }); });
  }

  function applyFilter() {
    const show = el => filter === 'all' || el.dataset.tags.split(' ').includes(filter);
    list().querySelectorAll('.pl').forEach(li => { li.hidden = !show(li); });
    $('compass').querySelectorAll('.dot').forEach(d => d.classList.toggle('off', !show(d)));
    main.querySelectorAll('.chip').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.f === filter)));
  }

  /* ---------- adding and removing ---------- */
  function toggle(id, li) {
    const adding = !plan.includes(id);
    plan = adding ? [...plan, id] : plan.filter(x => x !== id);
    save();
    sync();
    dock(adding);
    if (adding && !reduce && li) fly(li.querySelector('.pl-img img'));
  }
  function sync() {
    list().querySelectorAll('.pl').forEach(li => {
      const id = li.dataset.id, on = plan.includes(id), name = nameOf(card[id]);
      li.classList.toggle('in-plan', on);
      const a = li.querySelector('.pl-add'), b = li.querySelector('.add2');
      a.setAttribute('aria-pressed', String(on));
      a.setAttribute('aria-label', t(on ? 'vis.remove.aria' : 'vis.add.aria', { name }));
      a.innerHTML = on ? CHECK : PLUS;
      b.setAttribute('aria-pressed', String(on));
      b.innerHTML = `${on ? CHECK : PLUS}<span>${esc(t(on ? 'vis.remove' : 'vis.add'))}</span>`;
    });
    $('compass').querySelectorAll('.dot').forEach(d => d.classList.toggle('in-plan', plan.includes(d.dataset.id)));
  }
  // a copy of the photo flies down into the plan bar
  function fly(img) {
    if (!img || !img.complete) return;
    const r = img.getBoundingClientRect();
    if (r.width === 0) return;
    const f = document.createElement('img');
    f.className = 'fly'; f.src = img.currentSrc || img.src; f.alt = '';
    Object.assign(f.style, { left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px` });
    document.body.appendChild(f);
    const d = $('dock'), e = d.hidden ? { left: innerWidth / 2, top: innerHeight - 40, width: 0, height: 0 } : d.getBoundingClientRect();
    const dx = e.left + 30 - (r.left + r.width / 2), dy = e.top + e.height / 2 - (r.top + r.height / 2);
    f.animate([
      { transform: 'translate(0,0) scale(1)', opacity: 1 },
      { transform: `translate(${dx * .5}px, ${dy * .3 - 50}px) scale(.85)`, opacity: 1, offset: .45 },
      { transform: `translate(${dx}px, ${dy}px) scale(.35)`, opacity: .3 }
    ], { duration: 700, easing: 'cubic-bezier(.45,.05,.4,1)' }).finished.then(() => f.remove());
  }

  /* ---------- the plan bar ---------- */
  let pastTop = false;
  function dock(bump) {
    const d = $('dock');
    d.hidden = !pastTop; // not over the top of the page
    $('dock-title').textContent = t('vis.plan.title');
    $('dock-n').textContent = countText(plan.length);
    d.classList.toggle('empty', !plan.length);
    d.setAttribute('aria-label', `${t('vis.plan.open')}: ${countText(plan.length)}`);
    $('dock-thumbs').innerHTML = plan.slice(-3).map(id => `<img src="${thumb(card[id])}" alt="">`).join('');
    if (bump && !reduce) { d.classList.remove('bump'); void d.offsetWidth; d.classList.add('bump'); }
  }
  addEventListener('scroll', () => {
    const p = scrollY > innerHeight * .6;
    if (p !== pastTop) { pastTop = p; dock(false); }
  }, { passive: true });
  $('dock').addEventListener('click', openSheet);

  /* ---------- the plan sheet ---------- */
  const sheet = $('sheet');
  function sheetHTML() {
    const ids = sorted();
    const ready = `<p class="sh-ready-t">${esc(t('vis.ready.title'))}</p><ul class="sh-ready">${ROUTES.map(r =>
      `<li><div><b>${esc(t(`route.${r.id}.name`))}</b><span>${esc(r.stops.filter(s => card[s.slug]).map(s => nameOf(card[s.slug])).join(', '))}</span></div><button class="btn" type="button" data-route="${r.id}">${esc(t('vis.ready.take'))}</button></li>`).join('')}</ul>`;
    return `
      <div class="sh-head"><div><h2 id="sheet-t">${esc(t('vis.plan.title'))}</h2><p>${esc(countText(ids.length))}</p></div>
        <button class="sh-x" type="button" data-close aria-label="${esc(t('lb.close'))}">${SVG('<path d="M5 5l10 10M15 5 5 15"/>')}</button></div>
      ${received ? `<p class="sh-note">${esc(t('vis.plan.received'))}</p>` : ''}
      ${ids.length ? `<p class="sh-order">${esc(t('vis.plan.order'))}</p>
      <ol class="sh-list">${ids.map((id, i) => { const c = card[id], name = nameOf(c), ps = c.ps ? c.ps() : '';
        return `<li><span class="n">${i + 1}</span><img src="${thumb(c)}" alt="" loading="lazy">
          <div>${bySlug[id] ? `<a class="nm" href="place?slug=${encodeURIComponent(id)}">${esc(name)}</a>` : `<span class="nm">${esc(name)}</span>`}
          <span class="d">${esc(distLong(c))}</span>${ps ? `<span class="ps">${esc(ps)}</span>` : ''}</div>
          <button class="rm" type="button" data-rm="${id}" aria-label="${esc(t('vis.remove.aria', { name }))}">${SVG('<path d="M5 5l10 10M15 5 5 15"/>')}</button></li>`; }).join('')}</ol>
      <div class="sh-act">
        <a class="btn main" href="explore?places=${ids.map(encodeURIComponent).join(',')}">${PIN}${esc(t('vis.plan.map'))}</a>
        <button class="btn" type="button" data-share>${esc(t('vis.plan.share'))}</button>
        <button class="btn quiet" type="button" data-clear>${esc(t('vis.plan.clear'))}</button>
      </div>` : `<p class="sh-empty">${esc(t('vis.plan.empty'))}</p>`}
      ${ready}`;
  }
  function openSheet() {
    $('sheet-in').innerHTML = sheetHTML();
    if (!sheet.open) sheet.showModal();
  }
  sheet.addEventListener('click', e => {
    if (e.target === sheet || e.target.closest('[data-close]')) { sheet.close(); return; }
    const rm = e.target.closest('[data-rm]');
    if (rm) { plan = plan.filter(x => x !== rm.dataset.rm); save(); sync(); dock(false); openSheet(); return; }
    const take = e.target.closest('[data-route]');
    if (take) { ROUTES.find(r => r.id === take.dataset.route).stops.forEach(s => { if (card[s.slug] && !plan.includes(s.slug)) plan.push(s.slug); }); save(); sync(); dock(true); openSheet(); return; }
    if (e.target.closest('[data-clear]')) { plan = []; received = false; save(); sync(); dock(false); openSheet(); return; }
    if (e.target.closest('[data-share]')) share();
  });
  sheet.addEventListener('close', () => { received = false; });
  async function share() {
    const url = `${location.origin}${location.pathname}?p=${sorted().join(',')}`;
    if (navigator.share) { try { await navigator.share({ title: t('vis.plan.share.text'), url }); return; } catch (e) { if (e.name === 'AbortError') return; } }
    try { await navigator.clipboard.writeText(url); toast(t('vis.plan.copied')); } catch (e) { toast(url); }
  }
  let toastT = 0;
  function toast(s) {
    const el = $('toast');
    el.textContent = s; el.classList.add('on');
    clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('on'), 2600);
  }

  /* ---------- appearing on scroll ---------- */
  function reveal() {
    const els = main.querySelectorAll('.rv');
    if (reduce || !('IntersectionObserver' in window)) { els.forEach(e => e.classList.add('in')); return; }
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
    els.forEach(e => io.observe(e));
  }

  /* ---------- live: the weather in town now (Open-Meteo, CC BY 4.0) ---------- */
  let wx = null;
  const SKY = c => c === 0 ? 'clear' : c <= 2 ? 'partly' : c === 3 ? 'cloudy' : c <= 48 ? 'fog' : c <= 57 ? 'drizzle' : c <= 67 ? 'rain'
    : c <= 77 ? 'snow' : c <= 82 ? 'showers' : c <= 86 ? 'snow' : 'storm'; // WMO weather codes
  function showWeather() {
    const now = $('v-now');
    if (!now || !wx) return;
    now.textContent = t('pv.now', { t: Math.round(wx.temp), sky: t('pv.sky.' + SKY(wx.code)) }) + (wx.hm ? ' ' + t(wx.past ? 'pv.sunset.past' : 'pv.sunset', { hm: wx.hm }) : '');
    now.hidden = false;
  }
  (async () => {
    try {
      const ac = new AbortController(); setTimeout(() => ac.abort(), 7000);
      const r = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${CENTRE[0]}&longitude=${CENTRE[1]}&current=temperature_2m,weather_code&daily=sunset&forecast_days=1&timezone=Europe%2FSarajevo`, { signal: ac.signal });
      if (!r.ok) return;
      const j = await r.json(), c = j.current || {};
      if (typeof c.temperature_2m !== 'number') return;
      const set = j.daily && j.daily.sunset && j.daily.sunset[0], hm = set ? set.slice(11, 16) : '';
      const past = !!set && new Date().toLocaleTimeString('en-GB', { timeZone: 'Europe/Sarajevo', hour: '2-digit', minute: '2-digit' }) > hm;
      wx = { temp: c.temperature_2m, code: c.weather_code, hm, past };
      showWeather();
    } catch (e) { /* no weather: the line stays hidden */ }
  })();

  addEventListener('langchange', () => { build(); if (sheet.open) openSheet(); });
  build();
  if (received) openSheet();
})();
