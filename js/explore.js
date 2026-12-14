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


})();
