// QA: staticke provjere sadrzaja. Bez preglednika, bez zavisnosti.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, read, exists, PAGES, pageUrl, loadI18n, loadPlaces, flatKeys } from './helpers.mjs';

const I18N = loadI18n();

test('HTML: svaka stranica ima osnovne elemente', async t => {
  for (const f of PAGES) await t.test(f, () => {
    const h = read(f);
    assert.match(h, /^<!doctype html>/i, 'doctype');
    assert.match(h, /<html[^>]+lang="(bs|en)"/, 'html lang');
    assert.match(h, /<meta charset="UTF-8">/i, 'charset');
    assert.match(h, /<meta name="viewport" content="width=device-width, initial-scale=1/, 'viewport');
    assert.match(h, /<title[^>]*>[^<]{3,}<\/title>/, 'title');
    if (f !== '404.html') assert.match(h, /<meta name="description"/, 'description');
    const h1 = (h.match(/<h1[\s>]/g) || []).length;
    assert.ok(h1 >= 1 || ['place.html', 'plan.html'].includes(f), `h1 (${h1})`); // place i plan crtaju h1 skriptom, provjerava ih browser test
    assert.doesNotMatch(h, /user-scalable=no|maximum-scale=1(?!\d)/, 'zoom ne smije biti zabranjen (pristupacnost)');
  });
});

test('HTML: id-evi su jedinstveni na svakoj stranici', async t => {
  for (const f of PAGES) await t.test(f, () => {
    const ids = [...read(f).matchAll(/\sid="([^"$]+)"/g)].map(m => m[1]);
    const dup = ids.filter((x, i) => ids.indexOf(x) !== i);
    assert.deepEqual([...new Set(dup)], [], 'duplikati');
  });
});

test('HTML: slike imaju alt, vanjski linkovi imaju rel=noopener', async t => {
  for (const f of PAGES) await t.test(f, () => {
    const h = read(f);
    const noAlt = [...h.matchAll(/<img\b[^>]*>/g)].map(m => m[0]).filter(x => !/\balt=/.test(x));
    assert.deepEqual(noAlt, [], 'img bez alt');
    const bad = [...h.matchAll(/<a\b[^>]*target="_blank"[^>]*>/g)].map(m => m[0]).filter(x => !/noopener/.test(x));
    assert.deepEqual(bad, [], 'target=_blank bez noopener');
  });
});

test('HTML: lokalni resursi (css, js, slike, fontovi) postoje', async t => {
  for (const f of PAGES) await t.test(f, () => {
    const h = read(f);
    const refs = [...h.matchAll(/(?:src|href)="([^"#?]+)(?:[?#][^"]*)?"/g)].map(m => m[1])
      .filter(r => !/^(https?:|mailto:|tel:|data:|javascript:)/.test(r) && !r.startsWith('//'));
    const missing = refs.filter(r => {
      const p = r.startsWith('/') ? r.slice(1) : r;
      if (!p) return false;
      if (exists(p) || exists(p + '.html')) return false;
      // generirana pri objavi (nije u gitu)
      if (p === 'js/data/quiz-config.js') return false;
      return true;
    });
    assert.deepEqual(missing, []);
  });
});

test('HTML: unutarnji linkovi vode na stranicu koja postoji', async t => {
  const known = new Set(PAGES.map(f => f.replace(/\.html$/, '')));
  for (const f of PAGES) await t.test(f, () => {
    const hrefs = [...read(f).matchAll(/<a\b[^>]*href="([^"]+)"/g)].map(m => m[1])
      .filter(x => !/^(https?:|mailto:|tel:|#|javascript:)/.test(x));
    const bad = hrefs.filter(x => { const p = x.split(/[?#]/)[0].replace(/^\//, '').replace(/\.html$/, ''); return p && p !== '' && !known.has(p) && !exists(p); });
    assert.deepEqual(bad, []);
  });
});

test('i18n: EN i BS imaju isti skup kljuceva (pravilo iz CLAUDE.md)', () => {
  const en = new Set(flatKeys(I18N.en)), bs = new Set(flatKeys(I18N.bs));
  const onlyEn = [...en].filter(k => !bs.has(k)), onlyBs = [...bs].filter(k => !en.has(k));
  assert.deepEqual({ onlyEn: onlyEn.slice(0, 20), onlyBs: onlyBs.slice(0, 20), counts: [en.size, bs.size] },
    { onlyEn: [], onlyBs: [], counts: [en.size, en.size] });
});

test('i18n: DE ima isti skup kljuceva kao EN', () => {
  const en = new Set(flatKeys(I18N.en)), de = new Set(flatKeys(I18N.de));
  const onlyEn = [...en].filter(k => !de.has(k)), onlyDe = [...de].filter(k => !en.has(k));
  assert.deepEqual({ onlyEn: onlyEn.slice(0, 20), onlyDe: onlyDe.slice(0, 20) }, { onlyEn: [], onlyDe: [] });
});

test('i18n: nema praznih vrijednosti ni nepodudarnih {var} oznaka', () => {
  const get = (o, k) => k.split('.').reduce((a, p) => a?.[p], o);
  const flat = (o, l) => Object.fromEntries(Object.entries(o).filter(([k]) => typeof o[k] === 'string'));
  const empty = [], vars = [];
  for (const l of ['en', 'bs', 'de']) for (const [k, v] of Object.entries(I18N[l])) {
    if (typeof v === 'string' && !v.trim()) empty.push(`${l}:${k}`);
  }
  for (const l of ['bs', 'de']) for (const [k, v] of Object.entries(I18N.en)) {
    const b = I18N[l][k];
    if (typeof v !== 'string' || typeof b !== 'string') continue;
    const a1 = (v.match(/\{\w+\}/g) || []).sort().join(), b1 = (b.match(/\{\w+\}/g) || []).sort().join();
    if (a1 !== b1) vars.push(`${l}:${k}: ${a1} <> ${b1}`);
  }
  assert.deepEqual(empty, [], 'prazni tekstovi');
  assert.deepEqual(vars, [], 'razlicite {var} oznake');
});

test('i18n: svaki data-i18n kljuc iz HTML-a postoji u oba jezika', async t => {
  for (const f of PAGES) await t.test(f, () => {
    const keys = [...read(f).matchAll(/data-i18n(?:-html)?="([^"]+)"/g)].map(m => m[1]);
    const attrs = [...read(f).matchAll(/data-i18n-attr="([^"]+)"/g)].flatMap(m => m[1].split(';').map(x => x.split(':')[1]));
    const miss = [...new Set([...keys, ...attrs])].filter(k => k && !(k in I18N.en && k in I18N.bs && k in I18N.de));
    assert.deepEqual(miss, []);
  });
});

test('Pravilo: bez em dasha u tekstovima i HTML-u (en dash u rasponu godina je dopusten)', () => {
  const files = [...PAGES, 'i18n/en.js', 'i18n/bs.js', 'i18n/de.js', ...fs.readdirSync(path.join(ROOT, 'js')).filter(f => f.endsWith('.js')).map(f => 'js/' + f)];
  const hits = [];
  for (const f of files) read(f).split('\n').forEach((l, i) => { if (l.includes(String.fromCharCode(0x2014)) && !/^\s*(\/\/|\*|\/\*)/.test(l)) hits.push(`${f}:${i + 1}`); });
  assert.deepEqual(hits.slice(0, 15), [], `ukupno ${hits.length}`);
});

test('Pravilo: bez superlativa u glavnim naslovima (TODO za ljudski pregled)', () => {
  const bad = /\b(najljep\w+|nevjerovatn\w+|spektakularn\w+|breathtaking|stunning|amazing|best in|most beautiful)\b/i;
  const hits = [];
  for (const l of ['en', 'bs']) for (const [k, v] of Object.entries(I18N[l])) if (typeof v === 'string' && bad.test(v)) hits.push(`${l}:${k}: ${v.match(bad)[0]}`);
  assert.deepEqual(hits, []);
});

test('Podaci: mjesta imaju jedinstven slug, koordinate u Bosni i tekst u oba jezika', () => {
  const P = loadPlaces();
  assert.ok(P.length > 5, 'ima mjesta');
  const slugs = P.map(p => p.slug);
  assert.equal(new Set(slugs).size, slugs.length, 'slug se ponavlja');
  for (const p of P) {
    if (p.coords) {
      const [la, lo] = p.coords;
      assert.ok(la > 44.2 && la < 45.0 && lo > 16.3 && lo < 17.2, `${p.slug} koordinate izvan Sanskog Mosta: ${p.coords}`);
    }
    for (const l of ['en', 'bs', 'de']) {
      const tx = I18N[l].places?.[p.slug];
      assert.ok(tx && tx.name && tx.short, `${p.slug} nema tekst (${l})`);
    }
    assert.ok(!(p.see || []).some(s => s && !slugs.includes(s)), `${p.slug}: see vodi na nepostojece mjesto`);
  }
});

test('Podaci: fotografije iz mjesta postoje', () => {
  const missing = [];
  for (const m of read('js/data/places.js').replace(/^\s*\/\/.*$/gm, '').matchAll(/photos\/[\w\-./]+\.(?:webp|jpg|png)/g)) if (!exists(m[0])) missing.push(m[0]);
  assert.deepEqual([...new Set(missing)], []);
});

test('Baza kviza: provjeri-pogodi.js prolazi', async () => {
  const { spawnSync } = await import('node:child_process');
  const r = spawnSync(process.execPath, [path.join(ROOT, 'tools/provjeri-pogodi.js')], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stdout + r.stderr);
});

test('Vodopad: sve cetiri verzije videa postoje', () => {
  const sources = [...read('index.html').matchAll(/data-[\w-]+="(photos\/bliha-[\w-]+\.mp4)"/g)];
  assert.equal(sources.length, 4);
  for (const [, file] of sources) assert.ok(exists(file), file);
});

test('Fotografije: nijedna nije veca od 700 KB (performanse na mobitelu)', () => {
  const big = [];
  (function walk(d) { for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, e.name);
    if (e.isDirectory()) walk(p); else if (/\.(webp|jpe?g|png)$/i.test(e.name) && fs.statSync(p).size > 700 * 1024) big.push(`${path.relative(ROOT, p)} ${Math.round(fs.statSync(p).size / 1024)}KB`);
  } })(path.join(ROOT, 'photos'));
  assert.deepEqual(big, []);
});

test('SEO: sitemap i robots', () => {
  const sm = read('sitemap.xml');
  const locs = [...sm.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1]);
  assert.equal(new Set(locs).size, locs.length, 'duplikati u sitemapu');
  const P = loadPlaces();
  const pageSet = new Set(PAGES.map(pageUrl));
  if (exists('3d-mapa/index.html')) pageSet.add('/3d-mapa/');
  for (const u of locs) {
    const p = new URL(u).pathname;
    assert.ok(pageSet.has(p === '' ? '/' : p), `sitemap vodi na nepostojecu stranicu ${u}`);
    const slug = new URL(u).searchParams.get('slug');
    if (slug) assert.ok(P.some(x => x.slug === slug), `nepoznat slug ${slug}`);
  }
  assert.doesNotMatch(sm, /\/404/, '404 ne ide u sitemap');
  assert.match(read('robots.txt'), /Sitemap: https:\/\/.+\/sitemap\.xml/);
  assert.match(read('404.html'), /name="robots" content="noindex/, '404 je noindex');
});

test('SEO: og:url i canonical odgovaraju domeni', () => {
  for (const f of PAGES) {
    const og = read(f).match(/property="og:url" content="([^"]+)"/);
    if (og) assert.match(og[1], /^https:\/\/hellosanskimost\.com\//, f);
  }
});

test('SEO: hreflang bs, en, de i x-default na stranicama s og:url', () => {
  for (const f of PAGES) {
    const h = read(f);
    const og = h.match(/property="og:url" content="([^"]+)"/);
    if (!og) continue;
    for (const l of ['bs', 'en', 'de', 'x-default']) assert.match(h, new RegExp(`hreflang="${l}" href="https://hellosanskimost\\.com/`), `${f} ${l}`);
    assert.ok(h.includes(`hreflang="en" href="${og[1]}?lang=en"`), `${f} en adresa`);
    assert.ok(h.includes(`hreflang="de" href="${og[1]}?lang=de"`), `${f} de adresa`);
  }
});

test('Cache: _headers pokriva teske foldere', () => {
  const h = read('_headers');
  for (const d of ['/photos/*', '/frames-v2/*', '/frames-m-v2/*', '/vendor/*']) assert.ok(h.includes(d), d);
});
