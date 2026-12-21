// QA / responsive / pristupacnost / XSS u pravom pregledniku (Chrome, headless). Server: mali staticki server iz helpers.mjs.
import nodeTest, { before, after } from 'node:test';
const test = (name, fn) => nodeTest(name, { timeout: 900000 }, fn);
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { chromium } from 'playwright-core';
import { PAGES, pageUrl, loadPlaces, loadI18n, startServer } from './helpers.mjs';

const CHROME = ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(p => fs.existsSync(p)) || process.env.CHROME_PATH;
const VIEWPORTS = {
  mobile: { viewport: { width: 360, height: 740 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
  desktop: { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 },
};
const LANGS = ['bs', 'en'];
const MAIN = PAGES.filter(f => !['404.html', 'place.html'].includes(f));
const SLUGS = loadPlaces().map(p => p.slug);
const I18N = loadI18n();

let srv, browser, base;
before(async () => {
  assert.ok(CHROME, 'Chrome/Edge nije pronadjen (postavi CHROME_PATH)');
  srv = await startServer();
  base = srv.base;
  browser = await chromium.launch({ executablePath: CHROME, headless: true, args: ['--autoplay-policy=no-user-gesture-required'] });
});
after(async () => { await browser?.close(); srv?.server.close(); });

// Otvori stranicu, skupi greske i pocekaj da se ucita
async function open(vp, lang, url, { reducedMotion = 'no-preference', init } = {}) {
  const ctx = await browser.newContext({ ...VIEWPORTS[vp], reducedMotion, locale: lang === 'bs' ? 'bs-BA' : 'en-US' });
  await ctx.addInitScript(l => { try { localStorage.setItem('lang', l); } catch (e) {} }, lang);
  if (init) await ctx.addInitScript(init);
  const page = await ctx.newPage();
  const log = { errors: [], failed: [], dialogs: [], bytes: 0 };
  page.on('console', m => { if (m.type() === 'error') log.errors.push(m.text()); });
  page.on('pageerror', e => log.errors.push('pageerror: ' + e.message));
  page.on('dialog', async d => { log.dialogs.push(d.message()); await d.dismiss(); });
  page.on('response', r => { if (r.status() >= 400 && !/favicon/.test(r.url())) log.failed.push(`${r.status()} ${r.url().replace(base, '')}`); });
  page.on('requestfailed', r => { if (!/ERR_ABORTED/.test(r.failure()?.errorText || '')) log.failed.push(`FAILED ${r.url().replace(base, '')} ${r.failure()?.errorText}`); });
  const t0 = Date.now();
  const resp = await page.goto(base + url, { waitUntil: 'load', timeout: 45000 });
  log.loadMs = Date.now() - t0;
  await page.waitForTimeout(1200);
  return { ctx, page, log, resp };
}
// Prodji kroz cijelu stranicu da se ucitaju lazy slike i okidaju scroll animacije
async function scrollThrough(page) {
  const h = await page.evaluate(() => document.documentElement.scrollHeight);
  const step = 700;
  for (let y = 0; y < Math.min(h, 40000); y += step) { await page.evaluate(y => window.scrollTo(0, y), y); await page.waitForTimeout(60); }
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(400);
}

const combos = [];
for (const vp of Object.keys(VIEWPORTS)) for (const lang of LANGS) for (const f of MAIN) combos.push({ vp, lang, f, url: pageUrl(f) });
for (const lang of LANGS) for (const s of SLUGS) combos.push({ vp: 'mobile', lang, f: `place?slug=${s}`, url: `/place?slug=${s}` });
const label = c => `${c.f} | ${c.vp} | ${c.lang}`;

test('Ucitavanje: bez gresaka u konzoli, bez neuspjelih zahtjeva, h1, lang atribut', async t => {
  for (const c of combos) await t.test(label(c), async () => {
    const { ctx, page, log, resp } = await open(c.vp, c.lang, c.url);
    try {
      assert.equal(resp.status(), 200);
      assert.deepEqual(log.errors, [], 'konzola');
      assert.deepEqual(log.failed, [], 'zahtjevi');
      assert.equal(await page.evaluate(() => document.documentElement.lang), c.lang, 'html lang');
      assert.ok((await page.title()).trim().length > 2, 'title');
      const h1 = await page.evaluate(() => [...document.querySelectorAll('h1')].filter(e => e.checkVisibility?.() !== false && e.textContent.trim()).length);
      assert.ok(h1 >= 1, 'vidljiv h1');
    } finally { await ctx.close(); }
  });
});

test('Responsive: nema horizontalnog skrola (360 i 1440 px)', async t => {
  for (const c of combos.filter(c => c.f.startsWith('place') ? c.lang === 'bs' : true)) await t.test(label(c), async () => {
    const { ctx, page } = await open(c.vp, c.lang, c.url);
    try {
      await scrollThrough(page);
      const r = await page.evaluate(() => {
        const w = innerWidth, de = document.documentElement;
        const off = [...document.querySelectorAll('body *')].filter(e => { const b = e.getBoundingClientRect(); return b.width > 0 && b.right > w + 2 && getComputedStyle(e).position !== 'fixed' && !e.closest('[aria-hidden="true"]') ; })
          .slice(0, 5).map(e => e.tagName.toLowerCase() + (e.className && typeof e.className === 'string' ? '.' + e.className.split(' ')[0] : '') + ' ' + Math.round(e.getBoundingClientRect().right));
        return { sw: Math.max(de.scrollWidth, document.body.scrollWidth), w, off };
      });
      assert.ok(r.sw <= r.w + 1, `scrollWidth ${r.sw} > ${r.w}; npr. ${r.off.join(', ')}`);
    } finally { await ctx.close(); }
  });
});

test('Slike: nema pokvarenih, nijedna nije povecana iznad prirodne velicine', async t => {
  for (const c of combos.filter(c => c.lang === 'bs' && !c.f.startsWith('place?'))) await t.test(label(c), async () => {
    const { ctx, page } = await open(c.vp, c.lang, c.url);
    try {
      await scrollThrough(page);
      const r = await page.evaluate(() => {
        const imgs = [...document.images];
        const broken = imgs.filter(i => i.complete && i.naturalWidth === 0 && i.currentSrc && !i.currentSrc.endsWith('.svg')).map(i => i.currentSrc.split('/').slice(-2).join('/'));
        const dpr = devicePixelRatio;
        const up = imgs.filter(i => i.naturalWidth > 0 && i.checkVisibility?.() !== false && i.clientWidth > 40 && !/\.svg/.test(i.currentSrc) && i.clientWidth > i.naturalWidth * 1.02 / 1)
          .map(i => `${i.currentSrc.split('/').slice(-2).join('/')} ${i.naturalWidth}px prikazana ${i.clientWidth}px`);
        return { broken, up };
      });
      assert.deepEqual(r.broken, [], 'pokvarene slike');
      assert.deepEqual(r.up, [], 'povecane slike');
    } finally { await ctx.close(); }
  });
});

test('Jezik: nema golih i18n kljuceva na ekranu, prekidac mijenja jezik i naslov', async t => {
  for (const f of MAIN) for (const vp of ['mobile', 'desktop']) await t.test(`${f} | ${vp}`, async () => {
    const { ctx, page } = await open(vp, 'bs', pageUrl(f));
    try {
      const raw = async () => page.evaluate(() => [...document.querySelectorAll('body *')].filter(e => e.children.length === 0 && e.checkVisibility?.() !== false)
        .map(e => e.textContent.trim()).filter(s => /^[a-z][a-z0-9]*(\.[a-z0-9]+){1,}$/i.test(s) && !/\.(com|ba|org|net|html)$/i.test(s)).slice(0, 5));
      assert.deepEqual(await raw(), [], 'goli kljucevi (bs)');
      const titleBs = await page.title();
      if (vp === 'mobile' && await page.locator('.nav-toggle').isVisible()) await page.locator('.nav-toggle').click();
      await page.locator('.lang-switch button[data-lang="en"]').first().click();
      await page.waitForTimeout(500);
      assert.equal(await page.evaluate(() => document.documentElement.lang), 'en');
      assert.deepEqual(await raw(), [], 'goli kljucevi (en)');
      assert.equal(await page.evaluate(() => localStorage.getItem('lang')), 'en', 'izbor se pamti');
      if (f !== 'plan.html' && f !== 'index.html') assert.notEqual(await page.title(), titleBs, 'naslov se mijenja');
    } finally { await ctx.close(); }
  });
});

test('Pristupacnost: kontrole imaju ime, polja imaju oznaku, tap-meta >= 24 px na mobitelu', async t => {
  for (const c of combos.filter(c => c.lang === 'bs' && !c.f.startsWith('place?'))) await t.test(label(c), async () => {
    const { ctx, page } = await open(c.vp, c.lang, c.url);
    try {
      const r = await page.evaluate(() => {
        const vis = e => e.checkVisibility?.({ checkVisibilityCSS: true }) !== false && e.getBoundingClientRect().width > 0;
        const name = e => (e.getAttribute('aria-label') || (e.getAttribute('aria-labelledby') && document.getElementById(e.getAttribute('aria-labelledby'))?.textContent) || e.textContent || e.getAttribute('title') || e.querySelector('img[alt]')?.alt || e.value || '').trim();
        const sel = 'a[href], button, [role=button], [role=tab], input:not([type=hidden]), select, textarea, summary';
        const els = [...document.querySelectorAll(sel)].filter(vis);
        const noName = els.filter(e => !name(e)).map(e => e.outerHTML.slice(0, 90));
        const noLabel = els.filter(e => /^(INPUT|SELECT|TEXTAREA)$/.test(e.tagName) && !e.getAttribute('aria-label') && !e.getAttribute('aria-labelledby') && !(e.id && document.querySelector(`label[for="${e.id}"]`)) && !e.closest('label') && !e.title).map(e => e.outerHTML.slice(0, 90));
        const small = els.filter(e => { const b = e.getBoundingClientRect(); const b0 = e.getBoundingClientRect(); if (e.closest('.leaflet-control-attribution') || (b0.width <= 1 && b0.height <= 1)) return false; const inline = e.tagName === 'A' && e.closest('p, li, small, figcaption, span') && getComputedStyle(e).display === 'inline'; return !inline && (b.width < 24 || b.height < 24); })
          .map(e => `${e.tagName.toLowerCase()} "${name(e).slice(0, 20)}" ${Math.round(e.getBoundingClientRect().width)}x${Math.round(e.getBoundingClientRect().height)}`);
        const under44 = els.filter(e => { const b = e.getBoundingClientRect(); return b.width < 44 || b.height < 44; }).length;
        const hs = [...document.querySelectorAll('h1,h2,h3,h4,h5,h6')].filter(vis).map(h => +h.tagName[1]);
        const jumps = hs.filter((l, i) => i > 0 && l - hs[i - 1] > 1).length;
        const main = !!document.querySelector('main, [role=main]');
        return { noName, noLabel, small, under44, total: els.length, jumps, main };
      });
      t.diagnostic(`${label(c)}: ${r.total} kontrola, ${r.under44} ispod 44px, preskoceni nivoi naslova ${r.jumps}, main=${r.main}`);
      assert.deepEqual(r.noName, [], 'bez imena');
      assert.deepEqual(r.noLabel, [], 'polja bez oznake');
      if (c.vp === 'mobile') assert.deepEqual(r.small, [], 'tap-meta < 24px (WCAG 2.5.8)');
    } finally { await ctx.close(); }
  });
});

test('Pristupacnost: tastatura, Tab dolazi do kontrola i fokus se vidi', async t => {
  for (const f of ['index.html', 'explore.html', 'pogodi.html', 'plan.html', 'hodnik.html']) await t.test(f, async () => {
    const { ctx, page } = await open('desktop', 'bs', pageUrl(f));
    try {
      const seen = new Set(); let outlined = 0;
      for (let i = 0; i < 12; i++) {
        await page.keyboard.press('Tab');
        const r = await page.evaluate(() => { const e = document.activeElement; if (!e || e === document.body) return null; const cs = getComputedStyle(e);
          return { k: e.tagName + (e.id ? '#' + e.id : '') + (e.className || ''), vis: (cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) > 0) || cs.boxShadow !== 'none' || e.matches(':focus-visible') }; });
        if (r) { seen.add(r.k); if (r.vis) outlined++; }
      }
      assert.ok(seen.size >= 4, `Tab dohvata samo ${seen.size} kontrola`);
      assert.ok(outlined >= seen.size * 0.8, `vidljiv fokus kod ${outlined}/${seen.size}`);
    } finally { await ctx.close(); }
  });
});

test('prefers-reduced-motion: stranice rade bez gresaka', async t => {
  for (const f of ['index.html', 'snimci.html', 'hodnik.html', 'arhiv.html']) await t.test(f, async () => {
    const { ctx, page, log } = await open('mobile', 'bs', pageUrl(f), { reducedMotion: 'reduce' });
    try { await scrollThrough(page); assert.deepEqual(log.errors, []); } finally { await ctx.close(); }
  });
});

test('Funkcija: 404 stranica i nepostojeca mjesta', async () => {
  let r = await open('mobile', 'bs', '/nema-ove-stranice');
  try { assert.equal(r.resp.status(), 404); assert.match(await r.page.textContent('body'), /404|nije pronađena/i); } finally { await r.ctx.close(); }
  r = await open('mobile', 'bs', '/place?slug=nepostojece');
  try { assert.equal(await r.page.locator('#place-title').textContent(), I18N.bs['place.notfound']); assert.deepEqual(r.log.errors, []); } finally { await r.ctx.close(); }
  r = await open('mobile', 'bs', '/place');
  try { assert.deepEqual(r.log.errors, [], 'place bez slug-a'); } finally { await r.ctx.close(); }
});

test('Vodopad: skrolanje pomjera video naprijed i nazad', async () => {
  for (const vp of ['mobile', 'desktop']) {
    for (const lang of LANGS) {
      const lite = lang === 'en';
      const ctx = await browser.newContext(VIEWPORTS[vp]);
      try {
        await ctx.addInitScript(({ lang, lite }) => {
          localStorage.setItem('lang', lang);
          Object.defineProperty(navigator, 'connection', { value: { downlink: lite ? 1 : 10 } });
        }, { lang, lite });
        const page = await ctx.newPage();
        const errors = [];
        const frames = [];
        page.on('pageerror', error => errors.push(error.message));
        page.on('request', request => {
          if (request.url().includes('/frames-')) frames.push(request.url());
        });
        await page.goto(base + '/', { waitUntil: 'domcontentloaded' });
        await page.waitForSelector('#waterfall.ready');
        assert.equal(await page.locator('#waterfall').evaluate(video => video.duration), 21);
        const version = lite ? (vp === 'mobile' ? 'lite' : 'wide-lite') : vp;
        assert.ok((await page.locator('#waterfall').getAttribute('src')).includes('bliha-' + version + '-'));
        for (const progress of [0.65, 0.2, 1, 0]) {
          await page.evaluate(value => {
            const distance = document.querySelector('#scene').offsetHeight - document.querySelector('#stage').offsetHeight;
            window.scrollTo(0, distance * value);
          }, progress);
          await page.waitForFunction(value => {
            const video = document.querySelector('#waterfall');
            return video.paused && !video.seeking && video.readyState >= 2 &&
              Math.abs(video.currentTime / video.duration - value) < 0.015;
          }, progress, { timeout: 8000 });
        }
        assert.equal(frames.length, 1);
        assert.deepEqual(errors, []);
      } finally { await ctx.close(); }
    }
  }
});

test('Vodopad: rezervni kadrovi prate skrolanje kad video nije dostupan', async () => {
  for (const vp of ['mobile', 'desktop']) {
    const ctx = await browser.newContext(VIEWPORTS[vp]);
    try {
      const page = await ctx.newPage();
      await page.route('**/photos/bliha-*.mp4', route => route.fulfill({ status: 404 }));
      await page.goto(base + '/', { waitUntil: 'domcontentloaded' });
      for (const [progress, frame] of [[0.75, vp === 'mobile' ? 79 : 158], [0.25, vp === 'mobile' ? 27 : 53]]) {
        await page.evaluate(value => {
          const distance = document.querySelector('#scene').offsetHeight - document.querySelector('#stage').offsetHeight;
          window.scrollTo(0, distance * value);
        }, progress);
        await page.waitForFunction(index => {
          const image = document.querySelector('.waterfall-frame:last-of-type');
          return image?.naturalWidth > 0 && image.src.endsWith(`/f_${String(index).padStart(4, '0')}.avif`);
        }, frame, { timeout: 5000 });
      }
    } finally { await ctx.close(); }
  }
});

test('Vodopad: kadrovi preuzimaju animaciju dok mobilni video kasni', async () => {
  const ctx = await browser.newContext(VIEWPORTS.mobile);
  const media = Promise.withResolvers();
  try {
    const page = await ctx.newPage();
    await page.route('**/photos/bliha-*.mp4', async route => {
      await media.promise;
      await route.continue();
    });
    await page.goto(base + '/', { waitUntil: 'domcontentloaded' });
    await page.evaluate(() => {
      const distance = document.querySelector('#scene').offsetHeight - document.querySelector('#stage').offsetHeight;
      window.scrollTo(0, distance * 0.75);
    });
    await page.waitForFunction(() => {
      const image = document.querySelector('.waterfall-frame:last-of-type');
      return image?.naturalWidth > 0 && image.src.endsWith('/f_0079.avif');
    }, null, { timeout: 5000 });

    media.resolve();
    await page.waitForFunction(() => {
      const video = document.querySelector('#waterfall');
      return video.classList.contains('ready') && !video.seeking &&
        Math.abs(video.currentTime / video.duration - 0.75) < 0.015 && !document.querySelector('.waterfall-frame');
    }, null, { timeout: 8000 });
  } finally {
    media.resolve();
    await ctx.close();
  }
});

test('Arhiv: direktni linkovi mijenjaju otvorenu fotografiju i prikazuju puni dokument', async () => {
  const ctx = await browser.newContext(VIEWPORTS.mobile);
  try {
    const page = await ctx.newPage();
    for (const id of ['blihe-1960-ih', 'bosnjak-1995-10-24', 'lovac-1974']) {
      await page.goto(base + '/arhiv#foto=' + id, { waitUntil: 'domcontentloaded' });
      const src = 'photos/arhiv/' + id + '.webp';
      await page.waitForSelector(`#lb[open] #lb-img[src="${src}"]`, { timeout: 5000 });
      await page.locator('#lb-img').evaluate(img => img.decode());
      const original = page.locator('#lb-original');
      assert.equal(await original.isVisible(), id === 'bosnjak-1995-10-24');
      if (await original.isVisible()) assert.equal(await original.getAttribute('href'), src);
    }
  } finally { await ctx.close(); }
});

test('Funkcija: kviz Pogodi, pokretanje vjezbe i odgovor na pitanje', async () => {
  const { ctx, page, log } = await open('mobile', 'bs', '/pogodi');
  try {
    await page.locator('#kv-practice').click();
    await page.waitForTimeout(800);
    assert.ok(await page.locator('#kv-intro').isHidden(), 'uvod se sakriva');
    const opts = page.locator('#kv-opts button:visible');
    const n = await opts.count();
    assert.ok(n >= 2 || await page.locator('#kv-round').isVisible(), 'runda je prikazana');
    if (n >= 2) { await opts.first().click(); await page.waitForTimeout(600); }
    assert.deepEqual(log.errors, []);
  } finally { await ctx.close(); }
});

test('Funkcija: plan posjete pamti izbor, a ?p filtrira nepoznate id-eve', async () => {
  const { ctx, page, log } = await open('mobile', 'bs', `/plan?p=${SLUGS[0]},nepostojeci,<b>x</b>`);
  try {
    const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('visit-plan') || '[]'));
    assert.ok(!saved.includes('nepostojeci') && !saved.some(s => s.includes('<')), 'nepoznati id-evi su odbaceni');
    assert.ok(!page.url().includes('?p='), '?p se uklanja iz adrese');
    assert.deepEqual(log.errors, []);
  } finally { await ctx.close(); }
});

test('Funkcija: istrazivanje, karta se prikazuje', async () => {
  const { ctx, page, log } = await open('desktop', 'bs', '/explore');
  try { await page.waitForTimeout(1500); assert.ok(await page.locator('.leaflet-container, canvas, svg').first().isVisible()); assert.deepEqual(log.errors.filter(e => !/tile|openstreetmap|ERR_/.test(e)), []); } finally { await ctx.close(); }
});

// ---- Sigurnost u pregledniku: XSS sonde ----
const PAYLOADS = ['"><img src=x onerror=window.__xss=1>', '<script>window.__xss=1</script>', "'-alert(1)-'", '<svg/onload=window.__xss=1>', 'javascript:window.__xss=1'];
test('XSS: ?slug, ?p i hash ne izvrsavaju kod', async t => {
  const urls = [];
  for (const p of PAYLOADS) { const e = encodeURIComponent(p); urls.push(`/place?slug=${e}`, `/plan?p=${e}`, `/pogodi?x=${e}#${e}`, `/explore?q=${e}#${e}`, `/arhiv#${e}`, `/licnosti#${e}`, `/hodnik?c=${e}#${e}`, `/snimci#${e}`, `/historija#${e}`); }
  for (const u of urls) await t.test(u.slice(0, 70), async () => {
    const { ctx, page, log } = await open('desktop', 'bs', u);
    try {
      assert.equal(await page.evaluate(() => window.__xss), undefined, 'kod je izvrsen');
      assert.deepEqual(log.dialogs, [], 'alert/prompt');
      assert.equal(await page.locator('img[src="x"]').count(), 0, 'ubacen img');
    } finally { await ctx.close(); }
  });
});

test('XSS: otrovan localStorage (lang, visit-plan, ostalo) ne lomi i ne izvrsava kod', async t => {
  const poison = `(() => { try {
    localStorage.setItem('visit-plan', JSON.stringify(['<img src=x onerror=window.__xss=1>', '__proto__', 'constructor']));
    localStorage.setItem('lang', '<img src=x onerror=window.__xss=1>');
    for (const k of ['kv-best', 'kv-daily', 'kv-name', 'kv-player', 'sound', 'sn-sound', 'quiz']) localStorage.setItem(k, '{"__proto__":{"x":1}}"><img src=x onerror=window.__xss=1>');
  } catch (e) {} })();`;
  for (const f of MAIN) await t.test(f, async () => {
    const ctx = await browser.newContext(VIEWPORTS.desktop);
    await ctx.addInitScript(poison);
    const page = await ctx.newPage(); const errs = []; const dialogs = [];
    page.on('pageerror', e => errs.push(e.message)); page.on('dialog', d => { dialogs.push(d.message()); d.dismiss(); });
    try {
      await page.goto(base + pageUrl(f), { waitUntil: 'load' }); await page.waitForTimeout(1000);
      assert.equal(await page.evaluate(() => window.__xss), undefined, 'kod izvrsen');
      assert.deepEqual(dialogs, []);
      assert.deepEqual(errs, [], 'izuzeci');
      assert.equal(await page.evaluate(() => document.documentElement.lang), 'bs', 'nevaljan lang pada na bs');
    } finally { await ctx.close(); }
  });
});

test('Sigurnost: external linkovi u renderovanom DOM-u imaju rel=noopener', async t => {
  for (const f of MAIN) await t.test(f, async () => {
    const { ctx, page } = await open('desktop', 'bs', pageUrl(f));
    try {
      await scrollThrough(page);
      const bad = await page.evaluate(() => [...document.querySelectorAll('a[target=_blank]')].filter(a => !/noopener/.test(a.rel)).map(a => a.href));
      assert.deepEqual(bad, []);
    } finally { await ctx.close(); }
  });
});

test('Performanse: mjerenje vremena ucitavanja i tezine (informativno, prag 8 s lokalno)', async t => {
  for (const vp of ['mobile', 'desktop']) for (const f of ['index.html', 'explore.html', 'arhiv.html', 'snimci.html', 'pogodi.html']) await t.test(`${f} | ${vp}`, async () => {
    const ctx = await browser.newContext(VIEWPORTS[vp]); const page = await ctx.newPage(); let bytes = 0, reqs = 0;
    page.on('response', async r => { reqs++; try { const l = r.headers()['content-length']; bytes += l ? +l : 0; } catch {} });
    const t0 = Date.now(); await page.goto(base + pageUrl(f), { waitUntil: 'load' }); const ms = Date.now() - t0;
    const nav = await page.evaluate(() => { const n = performance.getEntriesByType('navigation')[0]; const p = performance.getEntriesByType('paint').find(x => x.name === 'first-contentful-paint'); return { dcl: Math.round(n.domContentLoadedEventEnd), fcp: Math.round(p?.startTime || 0) }; });
    t.diagnostic(`${f} | ${vp}: load ${ms} ms, DCL ${nav.dcl} ms, FCP ${nav.fcp} ms, ${reqs} zahtjeva, ${(bytes / 1048576).toFixed(1)} MB`);
    try { assert.ok(ms < 8000, `load ${ms} ms`); } finally { await ctx.close(); }
  });
});
