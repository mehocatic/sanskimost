// Zajednicke funkcije za testove: citanje sajta, mali staticki server (cleanUrls + _redirects), popis stranica.
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { serveVideo } from '../tools/preview.mjs';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
export const exists = f => fs.existsSync(path.join(ROOT, f));
export const PAGES = fs.readdirSync(ROOT).filter(f => f.endsWith('.html')).sort();
export const pageUrl = f => (f === 'index.html' ? '/' : '/' + f.replace(/\.html$/, ''));

// Jezicke datoteke ucitane kao u pregledniku (window.I18N)
export function loadI18n() {
  const ctx = {}; ctx.window = ctx;
  for (const l of ['en', 'bs', 'de']) vm.runInNewContext(read(`i18n/${l}.js`), ctx);
  return ctx.window.I18N;
}
export function loadPlaces() {
  const ctx = {}; ctx.window = ctx;
  vm.runInNewContext(read('js/data/places.js') + '\n;this.__P = typeof PLACES !== "undefined" ? PLACES : window.PLACES;', ctx);
  return ctx.__P;
}
export function flatKeys(obj, prefix = '') {
  const out = [];
  for (const [k, v] of Object.entries(obj)) {
    if (v && typeof v === 'object' && !Array.isArray(v)) out.push(...flatKeys(v, prefix + k + '.'));
    else out.push(prefix + k);
  }
  return out;
}

// Preglednik trazi samo ono sto stvarno postoji na Cloudflare Pages: cleanUrls, _redirects (404 za /docs itd.)
const MIME = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json',
  '.svg': 'image/svg+xml', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.png': 'image/png', '.woff2': 'font/woff2',
  '.avif': 'image/avif', '.mp4': 'video/mp4', '.xml': 'application/xml', '.txt': 'text/plain', '.mp3': 'audio/mpeg' };
const BLOCKED = /^\/(supabase|docs|tools|tests|originals|\.git|node_modules)(\/|$)|^\/(CLAUDE\.md|FACTS\.md|netlify\.toml|serve\.json|poi-todo\.md|camps-diff\.txt)$/;

export function startServer(port = 0) {
  const server = http.createServer((req, res) => {
    let p = decodeURIComponent(req.url.split('?')[0]);
    const send404 = () => { res.statusCode = 404; res.setHeader('content-type', MIME['.html']); res.end(fs.readFileSync(path.join(ROOT, '404.html'))); };
    if (BLOCKED.test(p) || p.includes('..')) return send404();
    if (p === '/') p = '/index.html';
    let file = path.join(ROOT, p);
    if (!path.extname(file) && fs.existsSync(file + '.html')) file += '.html';
    if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) return send404();
    if (file.endsWith('.mp4')) return serveVideo(req, res, file, fs.statSync(file).size);
    res.setHeader('content-type', MIME[path.extname(file)] || 'application/octet-stream');
    fs.createReadStream(file).pipe(res);
  });
  return new Promise(r => server.listen(port, '127.0.0.1', () => r({ server, base: `http://127.0.0.1:${server.address().port}` })));
}
