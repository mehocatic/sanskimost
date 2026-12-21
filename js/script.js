const poster = document.getElementById('hero-poster');
const waterfall = document.getElementById('waterfall');
const scene = document.getElementById('scene');
const title = document.getElementById('title');
const stage = document.getElementById('stage');
const fade = document.getElementById('fade');
const hint = document.getElementById('scroll-hint');
const heroEnd = document.getElementById('hero-end');
const caption = document.getElementById('hero-caption');
const loader = document.getElementById('loader');
const loaderText = document.getElementById('loader-text');

const MOBILE = window.matchMedia('(pointer: coarse), (max-width: 768px)').matches;
const REDUCED = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

let useStillFrames = false;
let videoWaiting = false;
let videoWaitTimer = 0;
let stillFrame = null;
let requestedFrame = 0;
let loadingFrame = false;

function useWaterfallFrames() {
  clearTimeout(videoWaitTimer);
  videoWaitTimer = 0;
  useStillFrames = true;
  waterfall.classList.remove('ready');
  scheduleFrame();
}

function loadWaterfall() {
  loaderText.textContent = '100%';
  loader.classList.add('done');
  if (REDUCED) return;
  if (!waterfall.canPlayType('video/mp4')) {
    useWaterfallFrames();
    return;
  }

  const connection = navigator.connection;
  const imageTiming = performance.getEntriesByName(poster.currentSrc)[0];
  const lite = connection
    ? connection.saveData || connection.downlink < 3 || ['slow-2g', '2g', '3g'].includes(connection.effectiveType)
    : imageTiming?.duration > 800;
  const sources = waterfall.dataset;
  const standard = MOBILE ? sources.mobile : sources.desktop;
  const small = MOBILE ? sources.lite : sources.wideLite;
  function showVideoFrame() {
    if (!waterfall.seeking && waterfall.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) {
      waterfall.classList.add('ready');
      clearTimeout(videoWaitTimer);
      videoWaitTimer = 0;
      if (videoWaiting && Math.abs(waterfall.currentTime - videoTime(current)) < 0.25) {
        videoWaiting = false;
        clearWaterfallStill();
      }
    }
    scheduleFrame();
  }
  waterfall.addEventListener('loadedmetadata', scheduleFrame);
  waterfall.addEventListener('loadeddata', showVideoFrame);
  waterfall.addEventListener('seeked', showVideoFrame);
  waterfall.addEventListener('error', useWaterfallFrames);
  waterfall.src = lite ? small : standard;
}

function videoTime(progress) {
  const lastFrame = Math.round(waterfall.duration * 24) - 1;
  return Math.round(progress * lastFrame) / 24;
}

function watchVideoFrame() {
  if (videoWaiting || videoWaitTimer || target === 0) return;
  videoWaitTimer = setTimeout(() => {
    videoWaitTimer = 0;
    if (target === 0) return;
    videoWaiting = true;
    scheduleFrame();
  }, 450);
}

// Finish each seek before requesting the latest scroll position so a fast swipe
// cannot continually interrupt decoding. Keep still frames available during a stall.
function seekWaterfall(progress) {
  if (waterfall.seeking || !Number.isFinite(waterfall.duration)) {
    watchVideoFrame();
    return;
  }
  const time = videoTime(progress);
  if (Math.abs(waterfall.currentTime - time) > 1 / 48) {
    waterfall.currentTime = time;
    watchVideoFrame();
  } else if (videoWaiting && waterfall.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) {
    videoWaiting = false;
    clearWaterfallStill();
  }
}

function clearWaterfallStill() {
  stillFrame?.remove();
  stillFrame = null;
  requestedFrame = 0;
}

function showWaterfallStill(progress) {
  // Match the video's 21 seconds using the existing 10 fps and 5 fps sequences.
  const count = MOBILE ? 105 : 210;
  const index = Math.min(count, Math.floor(progress * count) + 1);
  if (index === 1) {
    clearWaterfallStill();
    return;
  }
  if (loadingFrame || index === requestedFrame) return;

  const avif = poster.currentSrc.endsWith('.avif');
  const directory = `frames${MOBILE ? '-m' : ''}-v${avif ? 3 : 2}`;
  const extension = avif ? 'avif' : 'webp';
  const image = new Image();
  image.className = 'waterfall-frame';
  image.alt = '';
  loadingFrame = true;
  requestedFrame = index;
  image.src = `${directory}/f_${String(index).padStart(4, '0')}.${extension}`;
  // Blend decoded frames over the last image to soften the lower frame rate.
  image.decode().then(async () => {
    if ((!useStillFrames && !videoWaiting) || target === 0) return;
    const previous = stillFrame;
    (previous || waterfall).after(image);
    stillFrame = image;
    if (previous) {
      await image.animate([{ opacity: 0 }, { opacity: 1 }], 70).finished;
      previous.remove();
    }
  }, () => {}).finally(() => {
    loadingFrame = false;
    scheduleFrame();
  });
}

function scrollProgress(rect) {
  const scrollable = scene.offsetHeight - stage.offsetHeight;
  return scrollable > 0 ? Math.min(1, Math.max(0, -rect.top / scrollable)) : 0;
}

const clamp01 = v => Math.min(1, Math.max(0, v));

let target = 0;   // where the scroll wants us to be
let current = 0;  // where we actually are (eased)
let animationFrame = 0;
let lastTick = 0;

// Base the easing on elapsed time so a 120 Hz display responds like a 60 Hz one.
function tick(now) {
  animationFrame = 0;
  const rect = scene.getBoundingClientRect();
  target = scrollProgress(rect);
  const elapsed = lastTick ? now - lastTick : 1000 / 60;
  current += (target - current) * (REDUCED ? 1 : 1 - Math.exp(-elapsed / (MOBILE ? 75 : 130)));
  if (Math.abs(target - current) < 0.0001) current = target;

  if (!REDUCED && !useStillFrames) seekWaterfall(current);
  if (useStillFrames || videoWaiting) showWaterfallStill(current);

  // Title fades and drifts out over the first ~25% of the scroll
  const t = clamp01(current / 0.25);
  title.style.opacity = 1 - t;
  title.style.transform = `translateY(${-t * 40}px) scale(${1 + t * 0.04})`;
  hint.style.opacity = 1 - clamp01(current / 0.06);

  // Second half of the scroll: the lower part of the frame darkens and the closing lines are written in, letter by letter,
  // first the large line, then the small one. The letters follow the scroll (back up, they go again), and once written
  // the lines stay for the rest of the hero. The caption in the corner leaves first so the two do not overlap.
  const e = clamp01((current - 0.48) / 0.12);
  fade.style.opacity = e;
  // once the hero starts to leave the screen the lines go, so they never slide under the menu
  const leave = clamp01((window.innerHeight - rect.bottom) / (window.innerHeight * 0.4));
  heroEnd.style.opacity = (current > 0.46 ? 1 : 0) * (1 - leave);
  eyebrow.style.opacity = clamp01((current - 0.5) / 0.06);
  write(bigChars, current, 0.52, 0.72, 0.06);
  write(subChars, current, 0.66, 0.86, 0.035);
  caption.style.opacity = 1 - clamp01((current - 0.4) / 0.08);

  lastTick = current !== target ? now : 0;
  if (lastTick) animationFrame = requestAnimationFrame(tick);
}

function scheduleFrame() {
  if (!animationFrame) animationFrame = requestAnimationFrame(tick);
}
window.addEventListener('scroll', scheduleFrame, { passive: true });
window.addEventListener('resize', scheduleFrame);

// The closing lines, cut into letters (inside words, so a line never breaks in the middle of a word).
// Screen readers get the whole text from a hidden copy; the letters are only for the eye.
const eyebrow = heroEnd.querySelector('.hero-end-eyebrow');
let bigChars = [], subChars = [];
function splitLetters(el) {
  const src = el.cloneNode(true);
  const out = document.createElement('span');
  out.setAttribute('aria-hidden', 'true');
  const chars = [];
  const walk = (from, to) => from.childNodes.forEach(n => {
    if (n.nodeType === 3) {
      n.textContent.split(/([ \t\n]+)/).forEach(part => {
        if (!part) return;
        if (/^[ \t\n]+$/.test(part)) { to.appendChild(document.createTextNode(' ')); return; }
        const w = document.createElement('span');
        w.className = 'hw';
        for (const ch of part) {
          const c = document.createElement('span');
          c.className = 'hc';
          c.textContent = ch;
          c._v = -1; // last value written, so unchanged letters are not touched every frame
          w.appendChild(c);
          chars.push(c);
        }
        to.appendChild(w);
      });
    } else if (n.nodeName === 'BR') {
      to.appendChild(document.createElement('br'));
    } else {
      const copy = n.cloneNode(false);
      to.appendChild(copy);
      walk(n, copy);
    }
  });
  walk(src, out);
  const hidden = document.createElement('span');
  hidden.className = 'vh';
  hidden.textContent = src.textContent;
  el.replaceChildren(hidden, out);
  return chars;
}
function splitHero() {
  bigChars = splitLetters(document.getElementById('intro-text'));
  subChars = splitLetters(document.getElementById('intro-sub'));
  scheduleFrame();
}
// letter i of n appears between `from` and `to`, each over `dur` of the scroll
function write(chars, p, from, to, dur) {
  const n = chars.length;
  for (let i = 0; i < n; i++) {
    const start = from + (to - from - dur) * (n > 1 ? i / (n - 1) : 0);
    let v = REDUCED ? (p >= from ? 1 : 0) : clamp01((p - start) / dur);
    v = Math.round(v * 100) / 100;
    const c = chars[i];
    if (v === c._v) continue;
    c._v = v;
    c.style.opacity = v;
    c.style.transform = v === 1 ? '' : `translateY(${(1 - v) * 0.45}em)`;
    c.style.filter = v === 1 || v === 0 ? '' : `blur(${(1 - v) * 6}px)`;
  }
}
// The video starts loading before the deferred translation scripts finish.
// Split only after i18n.js has applied the initial language.
document.addEventListener('DOMContentLoaded', splitHero, { once: true });
addEventListener('langchange', splitHero);

scheduleFrame();
if (poster.complete) loadWaterfall();
else {
  poster.addEventListener('load', loadWaterfall, { once: true });
  poster.addEventListener('error', loadWaterfall, { once: true });
}
