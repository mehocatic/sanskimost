const poster = document.getElementById('hero-poster');
const waterfall = document.getElementById('waterfall');
const stage = document.getElementById('stage');
const toggle = document.getElementById('waterfall-toggle');

const MOBILE = window.matchMedia('(pointer: coarse), (max-width: 768px)').matches;
const REDUCED = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const INTRO_DELAY = 5500;

function revealIntro() {
  stage.classList.add('intro-complete');
}

function playWaterfall() {
  waterfall.play().catch(() => {
    // A tap can start the video if the browser blocked autoplay.
    if (!waterfall.error) {
      toggle.setAttribute('aria-pressed', 'true');
      toggle.hidden = false;
    }
  });
}

function startIntro() {
  const revealTimer = setTimeout(revealIntro, INTRO_DELAY);
  if (REDUCED || !waterfall.canPlayType('video/mp4')) return;

  const connection = navigator.connection;
  const imageTiming = performance.getEntriesByName(poster.currentSrc)[0];
  const lite = connection
    ? connection.saveData || connection.downlink < 3 || ['slow-2g', '2g', '3g'].includes(connection.effectiveType)
    : MOBILE || imageTiming?.duration > 800;
  const sources = waterfall.dataset;
  const standard = MOBILE ? sources.mobile : sources.desktop;
  const small = MOBILE ? sources.lite : sources.wideLite;

  waterfall.addEventListener('playing', () => {
    waterfall.classList.add('ready');
    toggle.hidden = false;
    clearTimeout(revealTimer);
    if (!stage.classList.contains('intro-complete')) setTimeout(revealIntro, INTRO_DELAY);
  }, { once: true });
  function updateToggle() {
    toggle.setAttribute('aria-pressed', String(waterfall.paused || waterfall.ended));
  }
  waterfall.addEventListener('playing', updateToggle);
  waterfall.addEventListener('pause', updateToggle);
  waterfall.addEventListener('ended', updateToggle);
  waterfall.addEventListener('error', () => {
    waterfall.classList.remove('ready');
    toggle.hidden = true;
  });
  toggle.addEventListener('click', () => {
    if (waterfall.paused || waterfall.ended) playWaterfall();
    else waterfall.pause();
  });

  waterfall.muted = true;
  waterfall.src = lite ? small : standard;
  playWaterfall();
}

// Keep words together. Screen readers get a single complete copy of the text.
function splitLetters(el, delay, stagger) {
  const out = document.createElement('span');
  out.setAttribute('aria-hidden', 'true');
  const chars = [];
  const walk = (from, to) => from.childNodes.forEach(n => {
    if (n.nodeType === 3) {
      n.textContent.split(/([ \t\n]+)/).forEach(part => {
        if (!part) return;
        if (/^[ \t\n]+$/.test(part)) { to.appendChild(document.createTextNode(' ')); return; }
        const word = document.createElement('span');
        word.className = 'hw';
        for (const letter of part) {
          const char = document.createElement('span');
          char.className = 'hc';
          char.textContent = letter;
          word.appendChild(char);
          chars.push(char);
        }
        to.appendChild(word);
      });
    } else {
      const copy = n.cloneNode(false);
      to.appendChild(copy);
      walk(n, copy);
    }
  });
  walk(el, out);
  chars.forEach((char, index) => {
    char.style.transitionDelay = `${delay + stagger * index}ms`;
  });
  const hidden = document.createElement('span');
  hidden.className = 'vh';
  hidden.textContent = el.textContent;
  el.replaceChildren(hidden, out);
}

function splitHero() {
  splitLetters(document.getElementById('intro-text'), 250, 21);
  splitLetters(document.getElementById('intro-sub'), 850, 6);
}

// Split after i18n.js has applied the initial language.
document.addEventListener('DOMContentLoaded', splitHero, { once: true });
addEventListener('langchange', splitHero);
startIntro();
