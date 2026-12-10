// Sajber-sigurnost: staticke provjere. Tvrdi testovi = stvarni propusti; `todo` = preporucena ojacanja (ne obaraju paket, ali se vide u izvjestaju).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { ROOT, read, exists, PAGES } from './helpers.mjs';

const tracked = (() => { try { return execFileSync('git', ['ls-files'], { cwd: ROOT, encoding: 'utf8' }).split('\n').filter(Boolean); } catch { return null; } })();
const textFiles = (tracked || []).filter(f => /\.(html|js|mjs|css|json|toml|md|txt|sql|py|sh|xml|svg)$/.test(f) && !f.startsWith('tests/') && exists(f));

test('Tajne: nijedna tajna nije u git-u', () => {
  assert.ok(tracked, 'git ls-files radi');
  const files = tracked.filter(f => /(^|\/)\.env($|\.)|\.pem$|\.key$|id_rsa|credentials|service[-_]?account/i.test(f) && f !== '.env.example');
  assert.deepEqual(files, []);
  assert.ok(!tracked.includes('js/data/quiz-config.js'), 'quiz-config.js se generira pri objavi i ne smije u git');
});

test('Tajne: nema kljuceva/tokena u sadrzaju fajlova', () => {
  const rules = [
    ['Supabase secret key', /sb_secret_[\w-]{10,}/],
    ['Supabase service_role', /service_role['"]?\s*[:=]\s*['"]eyJ/],
    ['JWT', /eyJ[A-Za-z0-9_-]{15,}\.eyJ[A-Za-z0-9_-]{15,}\.[A-Za-z0-9_-]{10,}/],
    ['privatni kljuc', /-----BEGIN (RSA |EC |OPENSSH |)PRIVATE KEY-----/],
    ['AWS', /AKIA[0-9A-Z]{16}/],
    ['GitHub token', /gh[pousr]_[A-Za-z0-9]{30,}/],
    ['Google API', /AIza[0-9A-Za-z_-]{35}/],
    ['Stripe/Slack', /(sk_live_|xox[bp]-)[\w-]{10,}/],
    ['postgres sa lozinkom', /postgres(ql)?:\/\/[^:\s]+:[^@\s]+@/],
  ];
  const hits = [];
  for (const f of textFiles) {
    if (f === 'package-lock.json') continue;
    const s = read(f);
    for (const [name, re] of rules) if (re.test(s)) hits.push(`${f}: ${name}`);
  }
  assert.deepEqual(hits, []);
});

test('Tajne: .env.example sadrzi samo placeholder', () => {
  const s = read('.env.example');
  assert.match(s, /YOUR_PROJECT/); assert.match(s, /REPLACE_ME/);
});

test('Tajne: .gitignore pokriva .env, quiz-config i node_modules', () => {
  const g = read('.gitignore');
  for (const p of ['.env', 'node_modules/', '/js/data/quiz-config.js', '/supabase/.temp/']) assert.ok(g.includes(p), p);
});

test('Izlaganje: interni fajlovi ne idu na web (_redirects)', () => {
  const r = read('_redirects');
  const need = ['/supabase/*', '/docs/*', '/tools/*', '/tests/*', '/CLAUDE.md', '/serve.json', '/netlify.toml'];
  const miss = need.filter(p => !r.split('\n').some(l => l.trim().startsWith(p + ' ') && /404/.test(l)));
  assert.deepEqual(miss, []);
});

test('Izlaganje: u git-u nema velikih/internih fajlova koje ne treba objaviti', () => {
  const bad = tracked.filter(f => /\.(mp4|mov|psd|zip|7z|sql\.bak|log)$/i.test(f) || f.startsWith('originals/') || f === 'FACTS.md' || f === 'poi-todo.md');
  assert.deepEqual(bad, []);
});

test('Frontend: nema eval, new Function, document.write', () => {
  const hits = [];
  for (const f of tracked.filter(f => /^js\/[^/]+\.js$|\.html$/.test(f) && !f.startsWith('docs/'))) {
    read(f).split('\n').forEach((l, i) => { if (/\beval\s*\(|new Function\s*\(|document\.write\s*\(|setTimeout\s*\(\s*['"`]/.test(l)) hits.push(`${f}:${i + 1}`); });
  }
  assert.deepEqual(hits, []);
});

test('Frontend: nema inline event handlera (onclick=...) kojima CSP bez unsafe-inline ne bi dozvolio rad', () => {
  const hits = [];
  for (const f of PAGES) for (const m of read(f).matchAll(/\son[a-z]+="[^"]*"/g)) hits.push(`${f}: ${m[0].slice(0, 40)}`);
  assert.deepEqual(hits, []);
});

test('Frontend: skripte i stilovi se ucitavaju samo sa vlastite domene (nema trece strane)', () => {
  const hits = [];
  for (const f of PAGES) for (const m of read(f).matchAll(/<(?:script|link)\b[^>]*(?:src|href)="(https?:\/\/[^"]+)"/g)) {
    if (!/rel="(canonical|alternate|icon)"/.test(m[0]) ) hits.push(`${f}: ${m[1]}`);
  }
  assert.deepEqual(hits, []);
});

test('Frontend: nema http:// resursa (mixed content): src, url(), fetch', () => {
  const hits = [];
  for (const f of tracked.filter(f => /\.(html|js|css)$/.test(f) && !f.startsWith('docs/') && !f.startsWith('vendor/'))) {
    for (const m of read(f).matchAll(/(?:src="|url\(['"]?|fetch\(['"`])(http:\/\/[^\s"'<>)]+)/g)) if (!/localhost|127\.0\.0\.1/.test(m[1])) hits.push(`${f}: ${m[1]}`);
  }
  assert.deepEqual(hits, []);
});

test('Izvori: vanjski linkovi koriste https', { todo: 'pogodi-data.js ima dva http:// izvora (bistrobih.ba, old.kons.gov.ba); provjeriti postoji li https' }, () => {
  const hits = [...read('js/data/pogodi-data.js').matchAll(/['"](http:\/\/[^'"]+)['"]/g)].map(m => m[1]);
  assert.deepEqual(hits, []);
});

test('Frontend: fetch ide samo na dozvoljene hostove', () => {
  const allowed = /open-meteo\.com|supabase\.co|tile\.openstreetmap\.org|config\.url|^\/|^\.\/|^[a-z\/._-]+$/;
  const hits = [];
  for (const f of tracked.filter(f => /^js\/[^/]+\.js$/.test(f))) {
    for (const m of read(f).matchAll(/fetch\(\s*([`'"])([^`'"]+)\1/g)) if (!allowed.test(m[2])) hits.push(`${f}: ${m[2]}`);
  }
  assert.deepEqual(hits, []);
});

test('Frontend: URL parametri (?slug, ?p) se ne ubacuju u innerHTML bez escape-a', () => {
  // place.js koristi textContent za naziv; plan.js filtrira ?p kroz popis poznatih id-eva
  const place = read('js/place.js'), plan = read('js/plan.js');
  assert.ok(!/innerHTML[^;\n]*\bslug\b/.test(place), 'place.js: slug u innerHTML');
  assert.match(plan, /filter\(id => card\[id\]\)/, 'plan.js filtrira ?p kroz poznate id-eve');
});

test('Frontend: localStorage vrijednosti se validiraju prije upotrebe', () => {
  const i18n = read('js/i18n.js');
  assert.match(i18n, /LANGS\.includes\(saved\)/, 'lang iz localStorage mora biti en ili bs');
  assert.match(read('js/plan.js'), /filter\(id => card\[id\]\)/, 'plan iz localStorage filtriran');
});

test('Kviz (Supabase): svaka tabela ima RLS, svaka funkcija ima search_path, anon dobija samo execute', () => {
  const dir = path.join(ROOT, 'supabase/migrations');
  const sql = fs.readdirSync(dir).sort().map(f => fs.readFileSync(path.join(dir, f), 'utf8')).join('\n');
  const tables = [...sql.matchAll(/create table (?:if not exists )?([\w.]+)/gi)].map(m => m[1]);
  const noRls = tables.filter(t => !new RegExp(`alter table ${t.replace('.', '\\.')} enable row level security`, 'i').test(sql));
  assert.deepEqual(noRls, [], 'tabele bez RLS');
  const defs = [...sql.matchAll(/create or replace function[\s\S]*?\$\$/gi)].map(m => m[0]);
  const noPath = defs.filter(d => /security definer/i.test(d) && !/set search_path/i.test(d));
  assert.deepEqual(noPath.map(d => d.slice(0, 60)), [], 'security definer bez search_path');
  assert.doesNotMatch(sql, /grant\s+(select|insert|update|delete|all)[^;]*\bto\s+(anon|public)/i, 'anon ne smije direktno na tabele');
  assert.match(sql, /revoke all on schema quiz_private from public, anon, authenticated/i);
});

test('Kviz: klijent ne sadrzi tacne odgovore, samo pogodi-data javna pitanja', () => {
  // rangirani mod: odgovori se provjeravaju na serveru (quiz_answer); klijent salje samo izbor
  const s = read('js/quiz-ranked.js');
  assert.match(s, /rpc\('answer'/, 'odgovor se salje serveru');
  assert.ok(!/service_role|sb_secret/.test(s));
});

// ---- Preporuke za ojacanje (todo): ne obaraju paket, ali pokazuju sta nedostaje ----
const headers = read('_headers');
const hdr = name => new RegExp(`^\\s+${name}\\s*:`, 'im').test(headers);
test('Zaglavlja: X-Content-Type-Options: nosniff u _headers', { todo: 'dodati /* X-Content-Type-Options: nosniff' }, () => assert.ok(hdr('X-Content-Type-Options')));
test('Zaglavlja: Referrer-Policy u _headers', { todo: 'dodati /* Referrer-Policy: strict-origin-when-cross-origin' }, () => assert.ok(hdr('Referrer-Policy')));
test('Zaglavlja: zastita od ugradnje (X-Frame-Options ili CSP frame-ancestors)', { todo: 'dodati /* X-Frame-Options: DENY' }, () => assert.ok(hdr('X-Frame-Options') || /frame-ancestors/i.test(headers)));
test('Zaglavlja: Content-Security-Policy u _headers ili meta', { todo: 'dodati CSP (sajt koristi inline stilove i skripte iz vlastite domene)' }, () => assert.ok(hdr('Content-Security-Policy') || PAGES.every(f => /http-equiv="Content-Security-Policy"/i.test(read(f)))));
test('Zaglavlja: Permissions-Policy u _headers', { todo: 'dodati /* Permissions-Policy: camera=(), microphone=(), geolocation=()' }, () => assert.ok(hdr('Permissions-Policy')));
