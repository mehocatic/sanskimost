// Language switch (BS | EN | DE) for every page. Texts: i18n/en.js, i18n/bs.js and i18n/de.js; a text missing in bs or de shows the English one.
// Elements are marked in the HTML:
//   data-i18n="key"             textContent
//   data-i18n-html="key"        innerHTML (keys ending in .html)
//   data-i18n-attr="attr:key"   attributes, several separated by ";"
//   data-i18n-place="slug"      that place's name
// Page scripts re-render their own texts on the "langchange" event ("beforelangchange" fires first).
// The choice is kept in localStorage when it is available; without it the page still works, in Bosnian (the default language).
window.I18n = (() => {
  const LANGS = ['en', 'bs', 'de'];
  const KEY = 'lang';
  let lang = 'bs';
  try { const saved = localStorage.getItem(KEY); if (LANGS.includes(saved)) lang = saved; } catch (e) { /* no storage */ }
  // ?lang=en, ?lang=de (or ?lang=bs) in the address wins over the saved choice and becomes the saved choice;
  // these are the English and German addresses that search engines get from hreflang and the sitemap
  const fromUrl = new URLSearchParams(location.search).get('lang');
  if (LANGS.includes(fromUrl)) {
    lang = fromUrl;
    try { localStorage.setItem(KEY, lang); } catch (e) { /* no storage */ }
  }

  // Public address of the site; canonical and hreflang always point here, also on sanskimost.pages.dev
  const SITE = 'https://hellosanskimost.com';

  const dict = l => (window.I18N && window.I18N[l]) || {};

  function t(key, vars) {
    let s = dict(lang)[key];
    if (s == null || s === '') s = dict('en')[key];
    if (s == null) return '';
    return vars ? s.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? vars[k] : m)) : s;
  }

  // the texts of one place (name, short, long, note, see) in a language: `places` in i18n/en.js and i18n/bs.js
  const texts = (l, p) => (dict(l).places && dict(l).places[p.slug]) || {};

  // text of a place field (name, short, long, note) in the current language, English otherwise
  function place(p, field) {
    const v = texts(lang, p)[field];
    if (v != null && v !== '') return v;
    const e = texts('en', p)[field];
    return e != null ? e : '';
  }

  // "Also worth seeing" entries as { text, slug? }; the texts are in the language files,
  // places.js only says which of them link to another place (p.see[i] = slug, or null)
  function see(p) {
    const own = texts(lang, p).see || [];
    return (texts('en', p).see || []).map((en, i) => ({ slug: (p.see && p.see[i]) || undefined, text: own[i] || en }));
  }

  // The address bar shows the language: ?lang=en for English, ?lang=de for German; an existing lang parameter is kept and updated
  function syncAddress() {
    const q = new URLSearchParams(location.search);
    if (q.get('lang') === lang || (!q.has('lang') && lang === 'bs')) return;
    q.set('lang', lang);
    try { history.replaceState(history.state, '', `${location.pathname}?${q}${location.hash}`); } catch (e) { /* the address just is not updated */ }
  }

  // canonical, hreflang (bs, en, de, x-default) and og:url for this page; only ?slug= (place pages) is part of a page's address
  function syncHead() {
    if (document.querySelector('meta[name="robots"][content*="noindex"]')) return;
    const path = location.pathname.replace(/\/index\.html$/, '/').replace(/\.html$/, '');
    const slug = new URLSearchParams(location.search).get('slug');
    const url = l => {
      const q = new URLSearchParams();
      if (slug) q.set('slug', slug);
      if (l !== 'bs') q.set('lang', l);
      return SITE + path + (q.toString() ? `?${q}` : '');
    };
    const link = (rel, hreflang) => {
      const sel = hreflang ? `link[rel="${rel}"][hreflang="${hreflang}"]` : `link[rel="${rel}"]`;
      let el = document.head.querySelector(sel);
      if (!el) {
        el = document.createElement('link');
        el.rel = rel;
        if (hreflang) el.hreflang = hreflang;
        document.head.appendChild(el);
      }
      return el;
    };
    link('canonical').href = url(lang);
    link('alternate', 'bs').href = url('bs');
    link('alternate', 'en').href = url('en');
    link('alternate', 'de').href = url('de');
    link('alternate', 'x-default').href = url('bs');
    const ogUrl = document.querySelector('meta[property="og:url"]');
    if (ogUrl) ogUrl.content = url(lang);
  }

  function apply(root) {
    root = root || document;
    document.documentElement.lang = lang;
    root.querySelectorAll('[data-i18n]').forEach(el => { el.textContent = t(el.dataset.i18n); });
    root.querySelectorAll('[data-i18n-html]').forEach(el => { el.innerHTML = t(el.dataset.i18nHtml); });
    root.querySelectorAll('[data-i18n-attr]').forEach(el => {
      el.dataset.i18nAttr.split(';').forEach(pair => {
        const [attr, key] = pair.split(':').map(s => s.trim());
        if (attr && key) el.setAttribute(attr, t(key));
      });
    });
    if (typeof PLACES !== 'undefined') {
      root.querySelectorAll('[data-i18n-place]').forEach(el => {
        const p = PLACES.find(q => q.slug === el.dataset.i18nPlace);
        if (p) el.textContent = place(p, 'name');
      });
    }
    // Open Graph locale follows the language: bs_BA, en_US or de_DE; the alternate is Bosnian, or English on the Bosnian page
    const loc = { bs: 'bs_BA', en: 'en_US', de: 'de_DE' };
    const ogLoc = document.querySelector('meta[property="og:locale"]');
    const ogAlt = document.querySelector('meta[property="og:locale:alternate"]');
    if (ogLoc) ogLoc.content = loc[lang];
    if (ogAlt) ogAlt.content = loc[lang === 'bs' ? 'en' : 'bs'];
    document.querySelectorAll('.lang-switch button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.lang === lang)));
    syncAddress();
    syncHead();
  }

  function set(l) {
    if (!LANGS.includes(l) || l === lang) return;
    dispatchEvent(new Event('beforelangchange'));
    lang = l;
    try { localStorage.setItem(KEY, l); } catch (e) { /* the choice just is not remembered */ }
    apply();
    dispatchEvent(new Event('langchange'));
  }

  // BS / EN / DE in the main menu (Bosnian, the default language, first)
  const nav = document.querySelector('.site-nav');
  if (nav) {
    const box = document.createElement('div');
    box.className = 'lang-switch';
    box.setAttribute('role', 'group');
    box.dataset.i18nAttr = 'aria-label:nav.lang';
    [['bs', 'BS', 'Bosanski'], ['en', 'EN', 'English'], ['de', 'DE', 'Deutsch']].forEach(([code, label, full], i) => {
      if (i) {
        const sep = document.createElement('span');
        sep.setAttribute('aria-hidden', 'true');
        sep.textContent = '|';
        box.appendChild(sep);
      }
      const b = document.createElement('button');
      b.type = 'button';
      b.dataset.lang = code;
      b.lang = code;
      b.textContent = label;
      b.setAttribute('aria-label', label + ', ' + full); // starts with the visible text
      b.addEventListener('click', () => set(code));
      box.appendChild(b);
    });
    nav.appendChild(box);
  }

  apply();
  return { t, place, see, set, apply, get lang() { return lang; } };
})();
