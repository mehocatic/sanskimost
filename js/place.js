// Place page: reads ?slug=<slug> and fills place.html from places.js.
(() => {
  const { photo, photoEntry } = window.PlacesLib;
  const $ = id => document.getElementById(id);

  const slug = new URLSearchParams(location.search).get('slug');
  const index = PLACES.findIndex(p => p.slug === slug);
  const back = $('back');

  // Back goes to where the visitor came from (keeps the carousel position); a direct visit goes to the list
  back.addEventListener('click', e => {
    try {
      if (document.referrer && new URL(document.referrer).origin === location.origin && history.length > 1) {
        e.preventDefault();
        history.back();
      }
    } catch (err) { /* fall through to the link */ }
  });

  const meta = document.querySelector('meta[name="description"]');
  const ogTitle = document.querySelector('meta[property="og:title"]');
  const ogDesc = document.querySelector('meta[property="og:description"]');
  // title, description and Open Graph copies of them, in the current language
  const setHead = (title, desc) => {
    document.title = `${title} · Sanski Most`;
    if (meta) meta.content = desc;
    if (ogTitle) ogTitle.content = document.title;
    if (ogDesc) ogDesc.content = desc;
  };
  // canonical, hreflang and og:url with this place's ?slug= are set by js/i18n.js

  if (index < 0) {
    const notFound = () => {
      setHead(I18n.t('place.notfound'), I18n.t('place.meta'));
      $('place-title').textContent = I18n.t('place.notfound');
      $('place-long').textContent = I18n.t('place.notfound.text');
    };
    notFound();
    window.addEventListener('langchange', notFound);
    document.querySelector('.place-pager').hidden = true;
    return;
  }

  const p = PLACES[index];
  const name = () => I18n.place(p, 'name');
  const photoLabel = entry => entry.captionKey ? I18n.t(entry.captionKey) : entry.altKey ? I18n.t(entry.altKey) : name();

  const entries = (p.photos || []).map(photoEntry).filter(e => e.src);

  // The same layout for every place: a low header, a horizontal slider of all the photos, then the text.
  // The photo shown at the top of the page comes first: the one marked hero or main in places.js, otherwise the first one.
  const lead = entries.find(e => e.hero) || entries.find(e => e.main) || entries[0];
  const ordered = lead ? [lead, ...entries.filter(e => e !== lead)] : [];
  let items = ordered.map((entry, i) => ({ src: entry.src, entry, btn: null, n: i + 1 })); // photos that are really shown, used by the viewer
  const dropItem = item => { items = items.filter(g => g !== item); };

  /* ---------- photo slider ---------- */
  // Every photo keeps its own proportions at a fixed row height (CSS); a photo is never enlarged beyond its own size, because
  // the img has width and height auto and only a maximum height. A place with one photo has no arrows and no counter; a place
  // without photos has no slider.
  const slider = $('slider'), track = $('slider-track'), bar = $('slider-bar');
  const sPrev = $('slider-prev'), sNext = $('slider-next'), sCount = $('slider-count');
  const phone = window.matchMedia('(max-width: 768px)');
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');

  // a file listed with a srcset: the smaller one on phones, the larger one elsewhere (the file itself is never scaled up)
  function pickSrc(entry) {
    if (!entry.srcset) return entry.src;
    const c = entry.srcset.split(',').map(x => x.trim().split(/\s+/)).filter(x => x[0]).map(x => ({ url: x[0], w: parseInt(x[1], 10) || 0 }));
    if (!c.length) return entry.src;
    c.sort((x, y) => x.w - y.w);
    return (phone.matches ? c[0] : c[c.length - 1]).url;
  }

  /* ---------- hero: the photo marked hero in places.js fills the top of the page (cropped); a place without one keeps the low header ---------- */
  const head = $('place-head'), heroBox = $('place-hero'), heroBtn = $('hero-open');
  const heroItem = lead && lead.hero ? items[0] : null;
  if (heroItem) {
    const e = heroItem.entry;
    const h = photo(e.src, '', () => {
      // missing file: back to the low header and out of the viewer
      dropItem(heroItem);
      head.classList.remove('has-hero');
      document.body.classList.remove('hero-page');
      heroBox.hidden = heroBtn.hidden = true;
    }, true, { srcset: e.srcset, sizes: e.lamp ? '(max-width: 768px) 180vw, 1640px' : '100vw' }); // a cave is wider than the phone (cropped)
    const img = h.querySelector('img');
    if (img) {
      img.alt = '';
      img.style.setProperty('--pos', e.pos || '50% 50%');
      img.style.setProperty('--pos-m', e.posM || e.pos || '50% 50%');
    }
    heroBox.appendChild(h);
    heroBox.hidden = heroBtn.hidden = false;
    head.classList.add('has-hero');
    document.body.classList.add('hero-page');
    heroItem.btn = heroBtn;
    heroBtn.addEventListener('click', () => openLightbox(heroItem));
    if (e.lamp && img && window.CaveLamp) startCave(e, h, img);
  }

  // the header of a cave (place.css): the photo stands at the right in its own proportions, and the rock goes on to the left of it:
  // the same photo mirrored at its edge, so the light has something to fall on across the whole header
  function startCave(e, holder, img) {
    head.classList.add('cave');
    holder.classList.add('cave-photo');
    if (e.lamp.ar) heroBox.style.setProperty('--ar', e.lamp.ar);
    if (!phone.matches) {
      const wall = document.createElement('div');
      wall.className = 'cave-wall';
      for (let i = 0; i < 3; i++) {
        const tile = new Image();
        tile.alt = '';
        if (e.srcset) { tile.sizes = img.sizes; tile.srcset = e.srcset; }
        tile.src = e.src;
        wall.appendChild(tile);
      }
      heroBox.prepend(wall);
    }
    startLamp(e.lamp, img);
  }

  // a cave: the photo is dark and a light moves over it (lamp.js), and with a mouse one line under the title says how; the line goes when it was used
  function startLamp(lamp, img) {
    const hint = document.createElement('p');
    if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
      hint.className = 'lamp-hint';
      hint.setAttribute('aria-hidden', 'true');
      // a visitor may still have older language files in the cache, without this text
      const say = () => { hint.textContent = I18n.t('place.lamp.mouse') || ({bs: 'Svjetlo prati miš.', de: 'Das Licht folgt der Maus.'})[I18n.lang] || 'The light follows the mouse.'; };
      say();
      window.addEventListener('langchange', say);
      head.querySelector('.place-head-text').appendChild(hint);
    }
    const go = () => window.CaveLamp.start({ head, box: heroBox, img, hit: heroBtn, path: lamp.path, onUse: () => hint.classList.add('done') });
    if (img.complete && img.naturalWidth) go(); else img.addEventListener('load', go, { once: true });
  }

  // the slider shows the other photos; the hero is not repeated in it (it is still in the viewer)
  items.forEach(item => {
    if (item === heroItem) return;
    const entry = item.entry;
    const fig = document.createElement('figure');
    fig.className = 'slide';
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'slide-open';
    item.btn = btn;
    btn.appendChild(photo(pickSrc(entry), photoLabel(entry), () => {
      // missing file: take the slide out and stop offering it in the viewer
      dropItem(item);
      fig.remove();
      sync();
    }, true, { natural: true }));
    btn.addEventListener('click', () => openLightbox(item));
    fig.appendChild(btn);
    if (entry.captionKey) {
      const caption = document.createElement('figcaption');
      caption.className = 'slide-caption';
      caption.dataset.i18n = entry.captionKey;
      caption.textContent = photoLabel(entry);
      fig.appendChild(caption);
    }
    // an old photo, postcard or document: a small label on the slide (the year from places.js, or "Archive")
    if (entry.archive) {
      const tag = document.createElement('span');
      tag.className = 'slide-tag';
      tag.setAttribute('aria-hidden', 'true');
      fig.appendChild(tag);
    }
    track.appendChild(fig);
  });

  // one photo only: it stays at its own size in the middle, with a blurred copy of itself filling the band behind it
  if (track.children.length === 1) {
    const solo = items.find(g => g !== heroItem);
    if (solo) { slider.classList.add('solo'); slider.style.setProperty('--solo', `url("${new URL(pickSrc(solo.entry), location.href).href}")`); }
  }

  const slides = () => [...track.children];
  const pad = () => parseFloat(getComputedStyle(track).paddingLeft) || 0;
  const target = s => s.offsetLeft - pad(); // scrollLeft that puts the slide at the start edge
  const maxScroll = () => track.scrollWidth - track.clientWidth;

  function goTo(left) {
    track.scrollTo({ left, behavior: reduced.matches ? 'auto' : 'smooth' });
  }
  function step(dir) {
    const x = track.scrollLeft, list = slides();
    if (dir > 0) {
      const s = list.find(el => target(el) > x + 2);
      goTo(s ? target(s) : maxScroll());
    } else {
      const s = list.filter(el => target(el) < x - 2).pop();
      goTo(s ? target(s) : 0);
    }
  }

  // counter and arrows
  function sync() {
    const list = slides();
    const many = list.length > 1 && maxScroll() > 2; // nothing to scroll to when every photo fits in the row
    slider.hidden = !list.length;
    sCount.hidden = sPrev.hidden = sNext.hidden = !many;
    if (!list.length) return;
    const x = track.scrollLeft, atEnd = x >= maxScroll() - 2;
    let cur = 0;
    if (atEnd && many) cur = list.length - 1;
    else list.forEach((el, i) => { if (Math.abs(target(el) - x) < Math.abs(target(list[cur]) - x)) cur = i; });
    sCount.textContent = `${cur + 1} / ${list.length}`;
    sPrev.disabled = x <= 2;
    sNext.disabled = atEnd;
    bar.hidden = !many;
  }
  let ticking = false;
  track.addEventListener('scroll', () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => { ticking = false; sync(); });
  }, { passive: true });
  track.addEventListener('load', sync, true); // widths change as the photos arrive
  window.addEventListener('resize', sync);
  sPrev.addEventListener('click', () => step(-1));
  sNext.addEventListener('click', () => step(1));
  track.addEventListener('keydown', e => {
    if (e.key === 'ArrowRight') { e.preventDefault(); step(1); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); }
  });
  sync();

  /* ---------- facts and mini map ---------- */
  // distance and elevation (places.js km, alt) and the position (places.js coords); a place without them shows nothing for them
  const TILES = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
  const ATTR = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';
  const hasKm = p.km != null, hasAlt = p.alt != null, hasPos = Array.isArray(p.coords);
  $('fact-dist').hidden = !hasKm;
  $('fact-alt').hidden = !hasAlt;
  $('place-facts').hidden = !(hasKm || hasAlt || hasPos);
  $('map-link').hidden = !hasPos;
  if (hasPos) $('map-link').href = `explore?place=${encodeURIComponent(p.slug)}`;

  let miniMap = null, miniMarker = null;
  // Leaflet is loaded only when the map is about to be seen, so the page itself stays light
  function loadLeaflet() {
    if (window.L) return Promise.resolve();
    return new Promise((ok, fail) => {
      const s = document.createElement('script');
      s.src = 'vendor/leaflet/leaflet.js';
      s.onload = ok; s.onerror = fail;
      document.head.appendChild(s);
    });
  }
  function buildMap() {
    const L = window.L;
    // on touch screens dragging is off so that a swipe over the map still scrolls the page; the wheel never zooms it
    miniMap = L.map('place-map', { scrollWheelZoom: false, dragging: !L.Browser.mobile, tap: false, zoomControl: true });
    miniMap.attributionControl.setPrefix(false);
    L.tileLayer(TILES, { maxZoom: 18, attribution: ATTR }).addTo(miniMap);
    const icon = L.divIcon({ className: 'pin', html: '<span></span>', iconSize: [24, 24], iconAnchor: [12, 12] });
    miniMarker = L.marker(p.coords, { icon, title: name(), alt: name(), keyboard: false }).addTo(miniMap);
    miniMap.setView(p.coords, 13);
  }
  if (hasPos) {
    $('place-map-wrap').hidden = false;
    const start = () => loadLeaflet().then(buildMap).catch(() => { $('place-map-wrap').hidden = true; });
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver(es => { if (es.some(x => x.isIntersecting)) { io.disconnect(); start(); } }, { rootMargin: '300px' });
      io.observe($('place-map-wrap'));
    } else start();
  }

  /* ---------- then and now ---------- */
  // an old and a new photo of the same thing (places.js thenNow), under the text
  const tnBox = $('place-tn');
  let tnCap = null;
  if (p.thenNow && window.ThenNow) {
    const tn = p.thenNow;
    const fig = document.createElement('figure');
    fig.className = 'tn';
    const box = document.createElement('div');
    box.className = 'tn-box';
    if (tn.ar) box.style.setProperty('--ar', tn.ar);
    if (tn.posOld) box.style.setProperty('--pos-old', tn.posOld);
    if (tn.posNow) box.style.setProperty('--pos-new', tn.posNow);
    const img = (src, cls) => { const i = new Image(); i.className = cls; i.src = `photos/${src}`; i.alt = ''; i.loading = 'lazy'; i.decoding = 'async'; return i; };
    const l = document.createElement('span'), r = document.createElement('span');
    l.className = 'tn-lb tn-l'; r.className = 'tn-lb tn-r';
    l.dataset.i18n = 'tn.old'; r.dataset.i18n = 'tn.now';
    box.append(img(tn.now, 'tn-new'), img(tn.old, 'tn-old'), l, r);
    tnCap = document.createElement('figcaption');
    fig.append(box, tnCap);
    const h = document.createElement('h2');
    h.dataset.i18n = 'tn.title';
    tnBox.append(h, fig);
    tnBox.hidden = false;
    I18n.apply(tnBox);
    ThenNow.enhance(fig);
  }

  /* ---------- previous / next place ---------- */
  const n = PLACES.length;
  const prev = PLACES[(index - 1 + n) % n], next = PLACES[(index + 1) % n];
  $('pager-prev').href = `place?slug=${encodeURIComponent(prev.slug)}`;
  $('pager-next').href = `place?slug=${encodeURIComponent(next.slug)}`;

  /* ---------- structured data (schema.org) for search engines, in the current language ---------- */
  function setJsonLd(nm, desc) {
    let el = document.getElementById('place-jsonld');
    if (!el) {
      el = document.createElement('script');
      el.type = 'application/ld+json';
      el.id = 'place-jsonld';
      document.head.appendChild(el);
    }
    const canonical = document.querySelector('link[rel="canonical"]');
    const data = {
      '@context': 'https://schema.org',
      '@type': 'TouristAttraction',
      name: nm,
      description: desc,
      url: canonical ? canonical.href : location.href,
      inLanguage: I18n.lang,
      containedInPlace: { '@type': 'City', name: 'Sanski Most' }
    };
    if (lead) data.image = new URL(lead.src, 'https://hellosanskimost.com/').href;
    if (p.coords) data.geo = { '@type': 'GeoCoordinates', latitude: p.coords[0], longitude: p.coords[1] };
    el.textContent = JSON.stringify(data);
  }

  /* ---------- texts, again whenever the language changes ---------- */
  function render() {
    const nm = name();
    setHead(nm, I18n.place(p, 'short'));
    setJsonLd(nm, I18n.place(p, 'short'));
    $('place-title').textContent = nm;
    track.setAttribute('aria-label', nm);
    // paragraphs are separated by a blank line in the language files
    $('place-long').replaceChildren(...I18n.place(p, 'long').split('\n\n').map(text => {
      const para = document.createElement('p');
      para.textContent = text;
      return para;
    }));
    $('place-note').textContent = I18n.place(p, 'note') || '';
    if (tnCap) tnCap.textContent = I18n.place(p, 'tn') || '';

    const seeList = $('place-see-list');
    const see = I18n.see(p);
    seeList.replaceChildren(...see.map(s => {
      const li = document.createElement('li');
      if (!s.slug) li.textContent = s.text;
      else {
        // { slug, text }: the text links to that place
        const a = document.createElement('a');
        a.href = `place?slug=${encodeURIComponent(s.slug)}`;
        a.textContent = s.text;
        li.appendChild(a);
      }
      return li;
    }));
    $('place-see').hidden = !see.length;

    $('pager-prev').querySelector('.pn').textContent = I18n.place(prev, 'name');
    $('pager-next').querySelector('.pn').textContent = I18n.place(next, 'name');

    if (hasKm) $('fact-dist-v').textContent = I18n.t(p.kmKey || 'place.km', { km: p.km });
    if (hasAlt) $('fact-alt-v').textContent = I18n.t('place.alt', { m: p.alt });
    if (hasPos) {
      $('place-map').setAttribute('aria-label', I18n.t('place.map.label', { name: nm }));
      if (miniMarker) { miniMarker.options.title = miniMarker.options.alt = nm; const el = miniMarker.getElement(); if (el) el.title = nm; }
    }
    items.forEach(it => {
      if (!it.btn) return;
      const label = photoLabel(it.entry);
      it.btn.setAttribute('aria-label', I18n.t('place.photo', { name: label, i: it.n, n: entries.length }));
      const img = it.btn.querySelector('img');
      if (img) img.alt = label;
    });
    document.querySelectorAll('.slide-tag').forEach(tag => {
      const it = items.find(x => x.btn && x.btn.parentNode === tag.parentNode);
      const a = it && it.entry.archive;
      tag.textContent = typeof a === 'string' ? a : I18n.t('place.archive');
    });
    if (!lb.hidden) { lbImg.alt = photoLabel(items[lbIndex].entry); showMeta(items[lbIndex].entry); }
  }

  /* ---------- full-screen photo viewer ---------- */
  const lb = $('lightbox'), lbImg = $('lb-img'), lbCount = $('lb-count');
  const lbPrev = $('lb-prev'), lbNext = $('lb-next'), lbClose = $('lb-close'), lbCredit = $('lb-credit');
  let lbIndex = 0, lbOpener = null;

  function showLb(i) {
    const m = items.length;
    if (!m) { closeLightbox(); return; }
    lbIndex = (i + m) % m;
    const e = items[lbIndex].entry;
    // a smaller file on phones when places.js gives a srcset; the photo is always shown whole (object-fit: contain)
    if (e.srcset) { lbImg.sizes = '100vw'; lbImg.srcset = e.srcset; } else lbImg.removeAttribute('srcset');
    lbImg.src = items[lbIndex].src;
    lbImg.alt = photoLabel(e);
    lbCount.textContent = `${lbIndex + 1} / ${m}`;
    lbPrev.hidden = lbNext.hidden = m < 2;
    showMeta(e);
  }
  // under the photo: the credit line "Photo: author · license" (the author, or "Source", links to sourceUrl);
  // a photo without an author but with a written source (a book, an archive) gets "Source: <source>" instead;
  // the line is left out when the photo has none
  function showMeta(e) {
    const url = /^https?:\/\//i.test(e.sourceUrl || '') ? e.sourceUrl : '';
    const parts = [];
    const link = text => {
      const a = document.createElement('a');
      a.href = url; a.target = '_blank'; a.rel = 'noopener noreferrer';
      a.textContent = text;
      return a;
    };
    if (e.author) parts.push(url ? link(e.author) : e.author);
    else if (url) parts.push(link(I18n.t('lb.source')));
    if (e.license) parts.push(e.license);
    lbCredit.replaceChildren();
    if (parts.length) {
      lbCredit.append(`${I18n.t('lb.photo')}: `);
      parts.forEach((x, k) => lbCredit.append(...(k ? [' · ', x] : [x])));
    }
    if (e.source) {
      if (parts.length) lbCredit.append(' · ');
      lbCredit.append(`${I18n.t('lb.source')}: ${e.source}`);
      parts.push(e.source);
    }
    if (e.captionKey) {
      if (lbCredit.hasChildNodes()) lbCredit.prepend(' · ');
      lbCredit.prepend(I18n.t(e.captionKey));
    }
    lbCredit.hidden = !lbCredit.hasChildNodes();
    lb.classList.toggle('has-meta', !lbCredit.hidden);
  }
  function openLightbox(item) {
    lbOpener = item.btn;
    lb.hidden = false;
    document.body.style.overflow = 'hidden';
    showLb(items.indexOf(item));
    lbClose.focus();
  }
  function closeLightbox() {
    if (lb.hidden) return;
    lb.hidden = true;
    document.body.style.overflow = '';
    lbImg.removeAttribute('srcset');
    lbImg.removeAttribute('src');
    if (lbOpener && lbOpener.isConnected) lbOpener.focus({ preventScroll: true });
  }
  lbClose.addEventListener('click', closeLightbox);
  lbPrev.addEventListener('click', () => showLb(lbIndex - 1));
  lbNext.addEventListener('click', () => showLb(lbIndex + 1));
  lb.addEventListener('click', e => { if (e.target === lb) closeLightbox(); });

  let touchX = null;
  lb.addEventListener('touchstart', e => { touchX = e.touches[0].clientX; }, { passive: true });
  lb.addEventListener('touchend', e => {
    if (touchX === null) return;
    const dx = e.changedTouches[0].clientX - touchX;
    touchX = null;
    if (Math.abs(dx) > 50) showLb(lbIndex + (dx < 0 ? 1 : -1));
  });

  document.addEventListener('keydown', e => {
    if (lb.hidden) return;
    if (e.key === 'Escape') closeLightbox();
    else if (e.key === 'ArrowLeft') showLb(lbIndex - 1);
    else if (e.key === 'ArrowRight') showLb(lbIndex + 1);
    else if (e.key === 'Tab') { // keep focus inside the viewer
      const f = [...lb.querySelectorAll('button:not([hidden]), .lb-credit:not([hidden]) a')];
      const first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });

  render();
  window.addEventListener('langchange', render);
})();
