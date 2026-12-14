// Explore page (explore.html): the points of poi.js on a map that fills the screen. Map data: OpenStreetMap contributors.
// - the rivers (rivers.js, OSM) are drawn in teal over a pale map, with rings at 5, 10, 20 and 30 km from the centre
// - a panel (left on wide screens, a sheet at the bottom on phones) with search, the categories, the places as cards and the chosen place
//   phones: the cards are a row to swipe; the card in the middle is the chosen point on the map; tapping it opens the place
// - one category at a time (or all), kept in the hash (#water); the chosen place in ?place=<slug> or ?p=<id>, so a link opens it
// - ?route=<id> (routes.js) shows only that route's stops, numbered, with a line through them; ?places=a,b does the same for a plan from plan.html
// - "My location": distances from the visitor on the cards, nearest first; the position never leaves the browser
// - a place with a page can be put into the plan of the Visit page (localStorage "visit-plan", the same list plan.js reads)
(() => {
  const CENTRE = [44.7638251, 16.6648616]; // Hamzibegova džamija, OSM way 346178044 (the same centre as plan.js)
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const phone = matchMedia('(max-width: 899px)');
  const $ = id => document.getElementById(id);
  const t = (k, v) => I18n.t(k, v);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  const points = POI.filter(p => p.coords);
  const CATS = POI_CATS.filter(c => points.some(p => p.cat === c.id)); // an empty category gets no button
  const colorOf = id => (POI_CATS.find(c => c.id === id) || {}).color;
  const places = Object.fromEntries(PLACES.map(p => [p.slug, p]));
  const qs = new URLSearchParams(location.search);
  const own = [...new Set((qs.get('places') || '').split(',').filter(s => places[s]))];
  const route = ROUTES.find(r => r.id === qs.get('route')) || (own.length ? { id: 'plan', stops: own.map(slug => ({ slug })) } : null);

  const page = p => p.slug && places[p.slug];
  const nameOf = p => page(p) ? I18n.place(places[p.slug], 'name') : (p.name[I18n.lang] || p.name.en);
  const shortOf = p => page(p) ? I18n.place(places[p.slug], 'short') : (p.short[I18n.lang] || p.short.en);
  const catName = id => t(`cat.${id}`);
  // the cover of a place with a page: its first photo, the smaller file where there is one
  function photoOf(p) {
    const ph = page(p) && places[p.slug].photos && places[p.slug].photos[0];
    if (!ph) return null;
    return { src: ph.src, small: ph.srcset ? ph.srcset.split(',')[0].trim().split(' ')[0] : ph.src, pos: ph.pos || '' };
  }

  /* ---------- category signs (simple line drawings, white on the category colour) ---------- */
  const ICON = {
    nature: '<path d="M12 3 5.5 12.5H9L6 17.5h12l-3-5h3.5z"/><path d="M12 17.5V21"/>',
    water: '<path d="M12 3.5s5.5 6 5.5 10.2a5.5 5.5 0 0 1-11 0C6.5 9.5 12 3.5 12 3.5z"/>',
    history: '<path d="M5 21V8.5h2.5V6h2.5v2.5h4V6h2.5v2.5H19V21z"/><path d="M10 21v-3.5a2 2 0 0 1 4 0V21"/>',
    culture: '<path d="M4 20.5h16M6 20.5v-7M18 20.5v-7M5 13.5h14"/><path d="M12 5c-3.6 1.4-6 4.3-6 8.5h12c0-4.2-2.4-7.1-6-8.5zM12 5V2.5"/>',
    camps: '<rect x="5" y="5" width="14" height="15" rx="1"/><path d="M9.5 5v15M14.5 5v15"/>',
    memorials: '<path d="M10.3 20.5 11 7l1-3.5L13 7l.7 13.5zM7 20.5h10"/>'
  };
  const icon = id => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICON[id] || '<circle cx="12" cy="12" r="5"/>'}</svg>`;

  /* ---------- distances ---------- */
  const rad = d => d * Math.PI / 180;
  const km = (a, b) => {
    const dLat = rad(b[0] - a[0]), dLon = rad(b[1] - a[1]);
    const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a[0])) * Math.cos(rad(b[0])) * Math.sin(dLon / 2) ** 2;
    return 12742 * Math.asin(Math.sqrt(h));
  };
  const bearing = (a, b) => {
    const y = Math.sin(rad(b[1] - a[1])) * Math.cos(rad(b[0]));
    const x = Math.cos(rad(a[0])) * Math.sin(rad(b[0])) - Math.sin(rad(a[0])) * Math.cos(rad(b[0])) * Math.cos(rad(b[1] - a[1]));
    return Math.round(((Math.atan2(y, x) * 180 / Math.PI + 360) % 360) / 45) % 8;
  };
  // one decimal under 10 km; a decimal comma in Bosnian
  const fmtKm = d => { const s = String(d < 10 ? Math.round(d * 10) / 10 : Math.round(d)); return (I18n.lang === 'bs' ? s.replace('.', ',') : s) + ' km'; };
  const inTown = p => km(CENTRE, p.coords) < .8;
  const fromCentre = p => inTown(p) ? t('vis.centre') : `${fmtKm(km(CENTRE, p.coords))} · ${t('vis.dirs').split(',')[bearing(CENTRE, p.coords)]}`;

  /* ---------- the plan of the Visit page ---------- */
  const PLAN = 'visit-plan';
  const readPlan = () => { try { return JSON.parse(localStorage.getItem(PLAN) || '[]'); } catch (e) { return []; } };
  const inPlan = slug => readPlan().includes(slug);
  function togglePlan(slug) {
    let plan = readPlan();
    plan = plan.includes(slug) ? plan.filter(x => x !== slug) : [...plan, slug];
    try { localStorage.setItem(PLAN, JSON.stringify(plan)); } catch (e) { /* not remembered */ }
  }

  /* ---------- the map ---------- */
  const map = L.map('map', { zoomControl: false, scrollWheelZoom: true, attributionControl: true }).setView(CENTRE, 11);
  L.control.zoom({ position: 'bottomright' }).addTo(map);
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 18,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
  }).addTo(map);

  // rivers: the Sana wider than the rest; each name once, on its longest piece, from zoom 11
  const CYR = { 'а': 'a', 'б': 'b', 'в': 'v', 'г': 'g', 'д': 'd', 'ђ': 'đ', 'е': 'e', 'ж': 'ž', 'з': 'z', 'и': 'i', 'ј': 'j', 'к': 'k', 'л': 'l', 'љ': 'lj', 'м': 'm', 'н': 'n', 'њ': 'nj', 'о': 'o', 'п': 'p', 'р': 'r', 'с': 's', 'т': 't', 'ћ': 'ć', 'у': 'u', 'ф': 'f', 'х': 'h', 'ц': 'c', 'ч': 'č', 'џ': 'dž', 'ш': 'š' };
  const latin = s => s.replace(/[а-џ]/gi, ch => { const l = CYR[ch.toLowerCase()] || ch; return ch === ch.toLowerCase() ? l : l[0].toUpperCase() + l.slice(1); });
  if (window.ZLJ_RIVERS) {
    const rivers = L.layerGroup().addTo(map), longest = {};
    ZLJ_RIVERS.forEach(r => {
      const sana = r.n === 'Sana';
      L.polyline(r.p, { color: '#1795a0', weight: sana ? 4.5 : 2.4, opacity: sana ? .85 : .7, interactive: false, lineCap: 'round' }).addTo(rivers);
      const n = latin(r.n || '');
      if (n && (!longest[n] || longest[n].p.length < r.p.length)) longest[n] = r;
    });
    const labels = L.layerGroup();
    Object.entries(longest).forEach(([n, r]) => {
      L.tooltip({ permanent: true, direction: 'center', className: 'river-name', interactive: false })
        .setLatLng(r.p[Math.floor(r.p.length / 2)]).setContent(esc(n)).addTo(labels);
    });
    const showLabels = () => { if (map.getZoom() >= 11) labels.addTo(map); else labels.remove(); };
    map.on('zoomend', showLabels);
    map.whenReady(showLabels);
  }

  // rings around the centre: how far is it, as the crow flies
  [5, 10, 20, 30].forEach(r => {
    L.circle(CENTRE, { radius: r * 1000, color: '#151a18', weight: 1, opacity: .28, dashArray: '3 6', fill: false, interactive: false }).addTo(map);
    const north = [CENTRE[0] + r / 111.2, CENTRE[1]];
    L.tooltip({ permanent: true, direction: 'center', className: 'ring-km', interactive: false }).setLatLng(north).setContent(`${r} km`).addTo(map);
  });

  const cluster = L.markerClusterGroup({
    showCoverageOnHover: false, maxClusterRadius: 44, disableClusteringAtZoom: 15, spiderfyOnMaxZoom: true, animate: !reduce,
    iconCreateFunction: c => L.divIcon({ className: 'cluster', html: `<span>${c.getChildCount()}</span>`, iconSize: [40, 40] })
  });
  map.addLayer(cluster);

  const stops = route ? route.stops.map(s => ({ s, p: points.find(p => p.slug === s.slug) })) : [];
  const numberOf = p => route ? stops.filter(x => x.p).findIndex(x => x.p === p) + 1 : 0;

  const pinIcon = p => L.divIcon({
    className: 'pin',
    html: `<span class="pin-b" style="--c:${colorOf(p.cat)}">${route ? `<span class="pin-num">${numberOf(p)}</span>` : icon(p.cat)}</span><span class="pin-n">${esc(nameOf(p))}</span>`,
    iconSize: [40, 48], iconAnchor: [20, 46]
  });
  const markers = new Map();
  points.forEach(p => {
    const m = L.marker(p.coords, { icon: pinIcon(p), title: nameOf(p), alt: nameOf(p), keyboard: true, riseOnHover: true });
    m.on('click', () => choose(p, { from: 'pin' }));
    markers.set(p.id, m);
  });
  const pinEl = p => { const m = markers.get(p.id); return m && m.getElement(); };

  if (route) {
    const path = stops.filter(x => x.p).map(x => x.p.coords);
    if (path.length > 1) L.polyline(path, { color: '#151a18', weight: 3, opacity: .8, dashArray: '1 9', lineCap: 'round', interactive: false }).addTo(map);
  }

  /* ---------- state ---------- */
  const panel = $('panel'), list = $('poi-items'), detail = $('detail'), searchEl = $('search');
  let active = 'all', query = '', me = null, meLayer = null, msg = null, sel = null, mode = 'peek'; // mode on phones: peek | open | detail
  let detailFrom = 'peek';

  const fold = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd');
  const matches = p => !query || [nameOf(p), p.name.bs, p.name.en].some(n => fold(n).includes(query));
  const visible = () => {
    if (route) return stops.filter(x => x.p).map(x => x.p);
    const l = (active === 'all' ? points : points.filter(p => p.cat === active)).filter(matches);
    return me ? l.slice().sort((a, b) => km(me, a.coords) - km(me, b.coords)) : l;
  };

  /* ---------- the panel on phones: closed (a row of cards), open (the list) or the chosen place ---------- */
  function setMode(m) {
    mode = m;
    panel.classList.toggle('peek', m === 'peek');
    panel.classList.toggle('open', m !== 'peek');
    panel.classList.toggle('detail', m === 'detail');
    $('grip').setAttribute('aria-expanded', String(m !== 'peek'));
    $('grip-t').textContent = t(m === 'peek' ? 'explore.list.show' : 'explore.map.show');
    sheetHeight();
  }
  function sheetHeight() {
    // the map's controls stay above the sheet
    document.documentElement.style.setProperty('--sheet-h', `${panel.offsetHeight + 8}px`);
  }
  $('grip').addEventListener('click', () => {
    if (mode === 'peek') setMode('open');
    else { if (mode === 'detail') closeDetail(false); setMode('peek'); if (sel) centreCard(sel, false); }
  });
  if ('ResizeObserver' in window) new ResizeObserver(sheetHeight).observe(panel);

  /* ---------- filters (or the route bar) ---------- */
  const filtersEl = $('filters'), routeBar = $('route-bar');
  if (route) {
    filtersEl.hidden = true;
    routeBar.hidden = false;
    searchEl.closest('.ex-search').hidden = true;
  } else {
    [{ id: 'all' }, ...CATS].forEach(c => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'chip'; b.dataset.cat = c.id;
      if (c.color) b.style.setProperty('--c', c.color);
      const n = c.id === 'all' ? points.length : points.filter(p => p.cat === c.id).length;
      b.innerHTML = `${c.id === 'all' ? '' : `<span class="chip-i">${icon(c.id)}</span>`}<span class="chip-n"></span><b>${n}</b>`;
      b.addEventListener('click', () => setFilter(c.id, true));
      filtersEl.appendChild(b);
    });
  }
  function renderBar() {
    $('ex-sub').textContent = route ? '' : t('explore.sub', { n: points.length });
    if (route) {
      routeBar.innerHTML = `<p class="route-name">${esc(t('explore.route', { name: t(`route.${route.id}.name`) }))}</p><a class="route-all" href="explore">${esc(t('explore.showAll'))}</a>`;
      return;
    }
    filtersEl.querySelectorAll('.chip').forEach(b => {
      b.querySelector('.chip-n').textContent = b.dataset.cat === 'all' ? t('explore.all') : catName(b.dataset.cat);
      b.setAttribute('aria-pressed', String(b.dataset.cat === active));
    });
  }
  const fromHash = () => { const h = decodeURIComponent(location.hash.slice(1)); return CATS.some(c => c.id === h) ? h : 'all'; };
  function setFilter(id, fromClick) {
    active = id;
    if (fromClick) history.replaceState(null, '', location.pathname + location.search + (id === 'all' ? '' : `#${id}`));
    if (sel && !visible().includes(sel)) unchoose();
    show(true);
  }

  /* ---------- cards ---------- */
  function cardHTML(p) {
    const ph = photoOf(p), no = numberOf(p);
    return `<li><button class="pc${sel === p ? ' on' : ''}" type="button" data-id="${esc(p.id)}" style="--c:${colorOf(p.cat)}">
      <span class="pc-img">${ph ? `<img src="${esc(ph.small)}" alt="" loading="lazy" decoding="async"${ph.pos ? ` style="object-position:${esc(ph.pos)}"` : ''}>` : icon(p.cat)}${no ? `<span class="pc-no">${no}</span>` : ''}</span>
      <span class="pc-t"><span class="pc-name">${esc(nameOf(p))}</span>
        <span class="pc-meta"><span class="pc-cat">${esc(catName(p.cat))}</span><span class="pc-km">${esc(fromCentre(p))}</span>${me ? `<span class="pc-you">${esc(t('explore.you.km', { km: fmtKm(km(me, p.coords)) }))}</span>` : ''}</span>
      </span></button></li>`;
  }
  const byId = id => points.find(p => p.id === id);
  function renderList(l) {
    $('poi-count').textContent = `(${l.length})`;
    list.innerHTML = l.map(cardHTML).join('');
    const missing = stops.filter(x => !x.p).map(x => places[x.s.slug] ? I18n.place(places[x.s.slug], 'name') : x.s.slug);
    $('route-missing').hidden = !missing.length;
    $('route-missing').textContent = missing.length ? t('explore.missing', { names: missing.join(', ') }) : '';
    $('dist-note').hidden = !me || !l.length;
    $('search-none').hidden = !(query && !l.length);
    $('search-none').textContent = query && !l.length ? t('explore.search.none', { q: searchEl.value.trim() }) : '';
  }
  list.addEventListener('click', e => {
    const b = e.target.closest('.pc');
    if (!b) return;
    const p = byId(b.dataset.id);
    // phones, closed sheet: the first tap chooses the card in the middle, a tap on the chosen card opens it
    if (phone.matches && mode === 'peek' && sel !== p) { choose(p, { from: 'card' }); centreCard(p, true); return; }
    choose(p, { from: 'card', open: true, fly: true });
  });
  list.addEventListener('pointerover', e => { const b = e.target.closest('.pc'); if (b && !phone.matches) hot(byId(b.dataset.id), true); });
  list.addEventListener('pointerout', e => { const b = e.target.closest('.pc'); if (b && !b.contains(e.relatedTarget)) hot(byId(b.dataset.id), false); });
  list.addEventListener('focusin', e => { const b = e.target.closest('.pc'); if (b && !phone.matches) hot(byId(b.dataset.id), true); });
  list.addEventListener('focusout', e => { const b = e.target.closest('.pc'); if (b) hot(byId(b.dataset.id), false); });
  function hot(p, on) { const el = p && pinEl(p); if (el) el.classList.toggle('hot', on); }

  // phones: the card that stops in the middle of the row is the chosen point
  let swipeT = 0;
  list.addEventListener('scroll', () => {
    if (!phone.matches || mode !== 'peek') return;
    clearTimeout(swipeT);
    swipeT = setTimeout(() => {
      const mid = list.scrollLeft + list.clientWidth / 2;
      let best = null, bd = Infinity;
      list.querySelectorAll('.pc').forEach(b => { const li = b.parentElement, d = Math.abs(li.offsetLeft + li.offsetWidth / 2 - mid); if (d < bd) { bd = d; best = b; } });
      if (best && byId(best.dataset.id) !== sel) choose(byId(best.dataset.id), { from: 'swipe' });
    }, 140);
  }, { passive: true });
  function centreCard(p, smooth) {
    const b = list.querySelector(`.pc[data-id="${CSS.escape(p.id)}"]`);
    if (!b) return;
    if (phone.matches && mode === 'peek') {
      const li = b.parentElement;
      list.scrollTo({ left: li.offsetLeft - (list.clientWidth - li.offsetWidth) / 2, behavior: smooth && !reduce ? 'smooth' : 'auto' });
    } else b.scrollIntoView({ block: 'nearest', behavior: smooth && !reduce ? 'smooth' : 'auto' });
  }

  /* ---------- choosing a place ---------- */
  function mark(p) {
    markers.forEach((m, id) => { const el = m.getElement(); if (el) el.classList.toggle('on', !!p && id === p.id); });
    list.querySelectorAll('.pc').forEach(b => b.classList.toggle('on', !!p && b.dataset.id === p.id));
  }
  // keep the chosen point in the part of the map that the panel does not cover
  function reveal(p, zoomIn) {
    const m = markers.get(p.id);
    const pad = phone.matches ? { paddingTopLeft: [24, 90], paddingBottomRight: [24, panel.offsetHeight + 40] } : { paddingTopLeft: [440, 90], paddingBottomRight: [60, 40] };
    const go = () => {
      if (zoomIn && map.getZoom() < 14) {
        // centre it in the free part of the map
        const z = 14, size = map.getSize();
        const cx = (pad.paddingTopLeft[0] + size.x - pad.paddingBottomRight[0]) / 2, cy = (pad.paddingTopLeft[1] + size.y - pad.paddingBottomRight[1]) / 2;
        const pt = map.project(p.coords, z).subtract([cx - size.x / 2, cy - size.y / 2]);
        map.setView(map.unproject(pt, z), z, { animate: !reduce });
      } else map.panInside(p.coords, { ...pad, animate: !reduce });
      setTimeout(() => mark(sel), reduce ? 0 : 380);
    };
    if (cluster.getVisibleParent(m) !== m) cluster.zoomToShowLayer(m, go); else go();
  }
  function choose(p, o = {}) {
    sel = p;
    mark(p);
    reveal(p, o.fly || o.from === 'pin' && map.getZoom() < 12);
    const q = new URLSearchParams(location.search);
    q.set('place', p.slug || p.id); if (!p.slug) q.set('place', p.id);
    history.replaceState(null, '', `${location.pathname}?${q}${location.hash}`);
    if (o.from === 'pin') {
      if (phone.matches && mode === 'peek') centreCard(p, true);
      else openDetail(p);
    } else if (o.open) openDetail(p);
  }
  function unchoose() {
    sel = null;
    mark(null);
    const q = new URLSearchParams(location.search); q.delete('place');
    history.replaceState(null, '', `${location.pathname}${q.toString() ? `?${q}` : ''}${location.hash}`);
  }

  const BACK = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M12.5 4 6.5 10l6 6"/></svg>';
  const ARROW = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 10h12M11 5l5 5-5 5"/></svg>';
  const NAV = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 9.5 17 3l-6.5 14-1.7-5.8z"/></svg>';
  const PLUS = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 4v12M4 10h12"/></svg>';
  const CHECK = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="m4 10.5 4 4 8-9"/></svg>';
  function detailHTML(p) {
    const ph = photoOf(p), slug = page(p) ? p.slug : null, planned = slug && inPlan(slug);
    const facts = [[t('explore.k.centre'), inTown(p) ? t('vis.centre') : fmtKm(km(CENTRE, p.coords))]];
    if (!inTown(p)) facts.push([t('vis.k.dir'), t('vis.dirs').split(',')[bearing(CENTRE, p.coords)]]);
    if (me) facts.push([t('explore.k.you'), fmtKm(km(me, p.coords)), 'you']);
    const nav = `https://www.google.com/maps/dir/?api=1&destination=${p.coords[0]},${p.coords[1]}`;
    return `<button class="dt-back" type="button" data-back>${BACK}<span>${esc(t(route ? 'explore.back.route' : 'explore.back'))}</span></button>
      <div class="dt-photo" style="--c:${colorOf(p.cat)}">${ph ? `<img src="${esc(ph.src)}" alt="${esc(nameOf(p))}" decoding="async"${ph.pos ? ` style="object-position:${esc(ph.pos)}"` : ''}>` : icon(p.cat)}<span class="dt-cat">${esc(catName(p.cat))}</span></div>
      <h2 class="dt-name" tabindex="-1">${esc(nameOf(p))}</h2>
      ${shortOf(p) ? `<p class="dt-short">${esc(shortOf(p))}</p>` : ''}
      <dl class="dt-facts">${facts.map(([k, v, c]) => `<div${c ? ` class="${c}"` : ''}><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
      <div class="dt-act">
        ${slug ? `<a class="btn main" href="place?slug=${encodeURIComponent(slug)}">${esc(t('vis.more'))} ${ARROW}</a>` : ''}
        ${slug ? `<button class="btn" type="button" data-plan aria-pressed="${planned}">${planned ? CHECK : PLUS}<span>${esc(t(planned ? 'vis.added' : 'vis.add'))}</span></button>` : ''}
        <a class="btn" href="${nav}" target="_blank" rel="noopener">${NAV}<span>${esc(t('explore.nav'))}</span></a>
      </div>
      <p class="dt-note">${esc(t('explore.nav.note'))}</p>`;
  }
  function openDetail(p) {
    if (phone.matches) detailFrom = mode === 'detail' ? detailFrom : mode;
    detail.innerHTML = detailHTML(p);
    detail.hidden = false;
    detail.classList.remove('in'); void detail.offsetWidth; detail.classList.add('in');
    if (phone.matches) setMode('detail'); else panel.classList.add('detail');
    $('ex-views').scrollTop = 0;
    detail.querySelector('.dt-name').focus({ preventScroll: true });
  }
  function closeDetail(focus) {
    const was = sel;
    detail.hidden = true;
    panel.classList.remove('detail');
    if (phone.matches) setMode(detailFrom === 'detail' ? 'open' : detailFrom);
    if (was) {
      centreCard(was, false);
      const b = list.querySelector(`.pc[data-id="${CSS.escape(was.id)}"]`);
      if (focus && b) b.focus({ preventScroll: true });
    }
  }
  detail.addEventListener('click', e => {
    if (e.target.closest('[data-back]')) { closeDetail(true); return; }
    const pl = e.target.closest('[data-plan]');
    if (pl && sel) { togglePlan(sel.slug); const on = inPlan(sel.slug); pl.setAttribute('aria-pressed', String(on)); pl.innerHTML = `${on ? CHECK : PLUS}<span>${esc(t(on ? 'vis.added' : 'vis.add'))}</span>`; }
  });
  addEventListener('keydown', e => { if (e.key === 'Escape' && !detail.hidden && !document.querySelector('.site-nav.open')) closeDetail(true); });

  /* ---------- the visible points ---------- */
  function fitTo(l) {
    const pad = phone.matches ? { paddingTopLeft: [30, 90], paddingBottomRight: [30, panel.offsetHeight + 30] } : { paddingTopLeft: [440, 100], paddingBottomRight: [60, 50] };
    if (!l.length) map.setView(CENTRE, 11);
    else if (l.length === 1) map.setView(l[0].coords, 14);
    else map.fitBounds(l.map(p => p.coords), { ...pad, maxZoom: 14 });
  }
  function show(fit) {
    const l = visible();
    cluster.clearLayers();
    cluster.addLayers(l.map(p => markers.get(p.id)));
    renderBar();
    renderList(l);
    if (fit && (l.length || !query)) fitTo(l);
    setTimeout(() => mark(sel), 0);
  }
  map.on('zoomend moveend', () => mark(sel)); // pins come and go with the clusters

  /* ---------- search ---------- */
  let typing = 0;
  searchEl.addEventListener('input', () => {
    clearTimeout(typing);
    typing = setTimeout(() => {
      const q = fold(searchEl.value.trim());
      if (q === query) return;
      query = q;
      if (sel && !visible().includes(sel)) unchoose();
      show(true);
    }, 220);
  });
  searchEl.addEventListener('keydown', e => { if (e.key === 'Escape' && searchEl.value) { e.stopPropagation(); searchEl.value = ''; searchEl.dispatchEvent(new Event('input')); } });
  searchEl.addEventListener('focus', () => { if (phone.matches && mode === 'peek') setMode('open'); });

  /* ---------- my location ---------- */
  const locateBtn = $('locate'), msgEl = $('locate-msg');
  function setMsg(key, params) {
    msg = key ? { key, params } : null;
    msgEl.hidden = !msg;
    msgEl.textContent = msg ? t(msg.key, typeof msg.params === 'function' ? msg.params() : msg.params) : '';
  }
  function locateOff() {
    if (meLayer) map.removeLayer(meLayer);
    me = meLayer = null;
    locateBtn.setAttribute('aria-pressed', 'false');
    setMsg(null);
    show(false);
    if (sel && !detail.hidden) openDetail(sel);
  }
  locateBtn.addEventListener('click', () => {
    if (me) return locateOff();
    if (!('geolocation' in navigator)) return setMsg('explore.locate.error');
    locateBtn.disabled = true;
    setMsg('explore.locate.wait');
    navigator.geolocation.getCurrentPosition(pos => {
      locateBtn.disabled = false;
      // a computer without GPS often guesses from the connection (tens of km off): then nothing is drawn, only a short note
      const acc = pos.coords.accuracy || 0;
      if (acc > 2000) return setMsg('explore.locate.rough');
      me = [pos.coords.latitude, pos.coords.longitude];
      const dot = L.marker(me, { icon: L.divIcon({ className: 'me-pin', html: '<span></span>', iconSize: [20, 20], iconAnchor: [10, 10] }), title: t('explore.locate.you'), alt: t('explore.locate.you'), keyboard: false, zIndexOffset: 1000 });
      const ring = acc ? L.circle(me, { radius: acc, color: '#2a6fdb', weight: 1, opacity: .5, fillOpacity: .08, interactive: false }) : null;
      meLayer = L.layerGroup(ring ? [ring, dot] : [dot]).addTo(map);
      locateBtn.setAttribute('aria-pressed', 'true');
      const far = km(me, CENTRE) > 60;
      setMsg(far ? 'explore.locate.far' : null, () => ({ km: fmtKm(km(me, CENTRE)) }));
      const fit = pts => map.fitBounds(pts, { padding: [50, 50], maxZoom: 14, animate: !reduce });
      if (far) fit([me, CENTRE]);
      else if (route) fit([me, ...visible().map(p => p.coords)]);
      else map.setView(me, 13, { animate: !reduce });
      show(false);
      if (phone.matches && mode === 'peek') list.scrollLeft = 0;
      if (sel && !detail.hidden) openDetail(sel);
    }, err => {
      locateBtn.disabled = false;
      setMsg(err.code === 1 ? 'explore.locate.denied' : 'explore.locate.error');
    }, { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 });
  });

  /* ---------- language ---------- */
  addEventListener('langchange', () => {
    markers.forEach((m, id) => {
      const p = byId(id);
      m.options.title = m.options.alt = nameOf(p);
      m.setIcon(pinIcon(p));
      const el = m.getElement(); if (el) el.title = nameOf(p);
    });
    renderBar();
    renderList(visible());
    if (!detail.hidden && sel) detail.innerHTML = detailHTML(sel);
    if (msg) setMsg(msg.key, msg.params);
    setMode(mode);
    mark(sel);
  });
  addEventListener('hashchange', () => { if (!route) setFilter(fromHash(), false); });
  phone.addEventListener('change', () => { setMode(!detail.hidden ? 'detail' : 'peek'); if (detail.hidden) panel.classList.remove('detail'); });

  if (!route) active = fromHash();
  setMode('peek');
  show(true);

  // ?place=<slug or id> (the "Show on map" link of a place page, or a shared link): that place, opened
  const wanted = qs.get('place');
  const target = wanted && points.find(p => p.slug === wanted || p.id === wanted);
  if (target && (route ? visible().includes(target) : true)) {
    if (!visible().includes(target)) { active = 'all'; show(false); }
    if (phone.matches) { centreCard(target, false); choose(target, { from: 'card', fly: true }); }
    else choose(target, { from: 'card', open: true, fly: true });
  }
})();
