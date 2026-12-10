// History page: builds the bar of chapters from the sections (section.ch) and marks the chapter being read.
(() => {
  const list = document.getElementById('chap-list');
  const chapters = [...document.querySelectorAll('section.ch[id]')];
  if (!list || !chapters.length) return;
  const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];

  const links = chapters.map((sec, i) => {
    const li = document.createElement('li');
    const a = document.createElement('a');
    a.href = `#${sec.id}`;
    const num = document.createElement('b');
    num.textContent = ROMAN[i] || String(i + 1);
    const label = document.createElement('span');
    label.dataset.i18n = sec.dataset.chip; // the chapter's short name, the same key as in its own heading line
    a.append(num, label);
    li.appendChild(a);
    list.appendChild(li);
    return a;
  });
  I18n.apply(list);

  // the current chapter: the last one whose top has passed a line a little under the bars
  let current = -1;
  function mark() {
    const line = 160;
    let i = 0;
    chapters.forEach((sec, k) => { if (sec.getBoundingClientRect().top <= line) i = k; });
    if (chapters[0].getBoundingClientRect().top > line) i = -1;
    if (i === current) return;
    current = i;
    links.forEach((a, k) => a.setAttribute('aria-current', String(k === i)));
    // keep the current chip in view in the bar, without moving the page
    const a = links[i];
    const x = a ? a.offsetLeft - list.clientWidth / 2 + a.offsetWidth / 2 : 0; // above the first chapter: back to the start
    list.scrollTo({ left: Math.max(0, x), behavior: 'smooth' });
  }
  let raf = 0;
  addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; mark(); }); }, { passive: true });
  addEventListener('resize', mark);
  mark();
})();

// The historical maps stay in their chapters. Only the chosen modern terrain is loaded.
for (const atlas of document.querySelectorAll('[data-history-atlas]')) {
  const find = selector => atlas.querySelector(selector);
  const action = name => find(`[data-atlas-action="${name}"]`);
  const lang = key => I18n.t(`hist.atlas.${key}`);
  const heading = find('.hist-atlas-caption');
  const originalTitle = heading.dataset.i18n;
  const stage = find('.hist-atlas-stage');
  const archive = find('.hist-atlas-archive');
  const tracing = find('.hist-atlas-tracing');
  const terrain = find('.hist-atlas-terrain');
  const frame = terrain.querySelector('iframe');
  const note = find('.hist-atlas-note');
  const noteTitle = note.querySelector('h3');
  const noteCopy = find('.hist-atlas-note-copy');
  const message = find('.hist-atlas-message');
  const direct = find('.hist-atlas-direct');
  const pins = find('.hist-atlas-pins');
  const pinButtons = [...pins.querySelectorAll('button')];
  const mainPin = pins.querySelector('[data-atlas-modern-place]');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let activePin = null;
  let loadTimer;

  function title(key) {
    heading.dataset.i18n = key;
    heading.textContent = I18n.t(key);
  }

  function phase(next) {
    atlas.dataset.phase = next;
    const drawing = next === 'drawing';
    const showingTerrain = next === 'reveal' || next === 'modern';
    const modern = next === 'modern';
    title(modern ? `hist.atlas.${mainPin.dataset.atlasPlace}.today` : originalTitle);
    tracing.hidden = !drawing;
    action('skip').hidden = !drawing;
    action('replay').hidden = next !== 'old';
    find('.hist-atlas-credit span').hidden = modern;
    find('.hist-atlas-actions').hidden = modern;
    find('.hist-atlas-actions').inert = showingTerrain;
    pins.hidden = next === 'waiting' || drawing;
    archive.inert = showingTerrain;
    terrain.inert = !modern;
    find('.hist-atlas-modern-actions').hidden = !modern;
    note.hidden = !activePin || drawing || modern;
    note.inert = showingTerrain;
  }

  function status(key = '') {
    message.dataset.status = key;
    message.textContent = key ? lang(key) : '';
    message.hidden = !key;
    direct.hidden = key !== 'error';
    action('today').disabled = key === 'loading';
  }

  function discardTerrain() {
    clearTimeout(loadTimer);
    frame.removeAttribute('src');
    status();
  }

  function updateNote() {
    if (!activePin) return;
    const place = activePin.dataset.atlasPlace;
    noteTitle.textContent = lang(place);
    noteCopy.textContent = lang(`${place}.note`);
  }

  function select(placeButton) {
    if (atlas.dataset.phase === 'loading') {
      discardTerrain();
      phase('old');
    }
    activePin = placeButton;
    pinButtons.forEach(button => button.setAttribute('aria-pressed', String(button === activePin)));
    note.hidden = !activePin;
    if (!activePin) return;
    updateNote();
    action('today').hidden = !activePin.hasAttribute('data-atlas-modern-place');
    status();
  }

  function finishDrawing(focus = false) {
    if (atlas.dataset.phase !== 'drawing') return;
    phase('old');
    if (focus) mainPin.focus({ preventScroll: true });
  }

  function draw() {
    discardTerrain();
    select(null);
    if (reducedMotion.matches) phase('old');
    else phase('drawing');
  }

  function loadFailed() {
    if (atlas.dataset.phase !== 'loading') return;
    discardTerrain();
    phase('old');
    status('error');
  }

  function showToday() {
    if (atlas.dataset.phase !== 'old' || activePin !== mainPin) return;
    phase('loading');
    status('loading');
    const url = new URL(direct.href);
    url.searchParams.set('historija', '1');
    url.searchParams.set('noc', '0');
    url.searchParams.set('zima', '0');
    frame.src = url.href;
    loadTimer = setTimeout(loadFailed, 15000);
  }

  function back(focus = true) {
    discardTerrain();
    phase('old');
    if (focus) activePin?.focus({ preventScroll: true });
  }

  function finishReveal() {
    if (atlas.dataset.phase !== 'reveal') return;
    phase('modern');
    const bounds = atlas.getBoundingClientRect();
    if (bounds.top < innerHeight && bounds.bottom > 122) action('back').focus({ preventScroll: true });
  }

  function reveal() {
    clearTimeout(loadTimer);
    const marker = mainPin.getBoundingClientRect();
    const bounds = stage.getBoundingClientRect();
    terrain.style.setProperty('--atlas-x', `${marker.left + 10 - bounds.left}px`);
    terrain.style.setProperty('--atlas-y', `${marker.top + marker.height / 2 - bounds.top}px`);
    phase('reveal');
    if (reducedMotion.matches) finishReveal();
  }

  atlas.addEventListener('animationend', event => {
    if (event.animationName === 'hist-atlas-run') finishDrawing(document.activeElement === action('skip'));
    if (event.animationName === 'hist-atlas-terrain') finishReveal();
  });

  atlas.addEventListener('click', event => {
    const pin = event.target.closest('[data-atlas-place]');
    if (pin) { select(pin); return; }
    switch (event.target.closest('[data-atlas-action]')?.dataset.atlasAction) {
      case 'skip': finishDrawing(true); break;
      case 'replay':
        draw();
        (reducedMotion.matches ? action('replay') : action('skip')).focus({ preventScroll: true });
        break;
      case 'today': showToday(); break;
      case 'back': back(); break;
      case 'city':
        frame.contentWindow?.postMessage('sanski-atlas:centar', location.origin);
        title('hist.atlas.city');
        break;
    }
  });

  addEventListener('langchange', () => {
    updateNote();
    if (message.dataset.status) status(message.dataset.status);
  });

  addEventListener('message', event => {
    if (event.origin !== location.origin || event.source !== frame.contentWindow) return;
    if (event.data === 'sanski-atlas:zatvori' && atlas.dataset.phase === 'modern') back();
    if (atlas.dataset.phase !== 'loading') return;
    if (event.data === 'sanski-atlas:spremno') reveal();
    if (event.data === 'sanski-atlas:greska') loadFailed();
  });

  if (reducedMotion.matches || !('IntersectionObserver' in window)) phase('old');
  else {
    phase('waiting');
    const watcher = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting || entry.intersectionRatio < .25) return;
      watcher.disconnect();
      draw();
    }, { threshold: .25, rootMargin: '-116px 0px 0px' });
    watcher.observe(stage);
  }
}
