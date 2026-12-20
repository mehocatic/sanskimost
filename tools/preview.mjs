import { createServer } from 'node:http';
import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { extname, isAbsolute, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const site = fileURLToPath(new URL('../', import.meta.url));
const tilePrefix = '/3d-mapa/tiles/';
const tileRoots = process.env.MAPA_PLOCICE
  ? [resolve(process.env.MAPA_PLOCICE)]
  : ['C:/Projekti/3D mapa Sanskog Mosta/public/mapa', 'C:/Projekti/mapa-opcina/public/mapa'];
const types = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript',
  '.svg': 'image/svg+xml', '.json': 'application/json', '.dzi': 'application/xml',
  '.avif': 'image/avif', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png',
  '.woff2': 'font/woff2', '.woff': 'font/woff', '.mp4': 'video/mp4', '.mp3': 'audio/mpeg',
  '.xml': 'application/xml', '.txt': 'text/plain; charset=utf-8',
};
const publicPaths = /^\/(?:index\.html|404\.html|arhiv\.html|explore\.html|historija\.html|hodnik\.html|licnosti\.html|place\.html|plan\.html|pogodi\.html|snimci\.html|favicon\.svg|robots\.txt|sitemap\.xml|(?:3d-mapa|css|js|i18n|vendor|photos|frames-v[23]|frames-m-v[23])\/.*)$/;

export async function findPublicFile(pathname) {
  try {
    pathname = decodeURIComponent(pathname);
  } catch {
    return null;
  }
  if (pathname.includes('\\') || pathname.includes(':') || pathname.includes('\0')
      || pathname.split('/').some((segment) => segment.startsWith('.'))) return null;
  let roots = [site];
  let key = pathname.slice(1);
  if (pathname.startsWith(tilePrefix)) {
    roots = tileRoots;
    key = pathname.slice(tilePrefix.length);
    if (!['.webp', '.json', '.dzi'].includes(extname(key))) return null;
  } else {
    if (pathname.endsWith('/')) key += 'index.html';
    if (!extname(key)) key += '.html';
    if (!publicPaths.test('/' + key)) return null;
  }
  for (const root of roots) {
    const path = resolve(root, key);
    const local = relative(root, path);
    if (isAbsolute(local) || local.startsWith('..')) continue;
    const info = await stat(path).catch(() => null);
    if (info?.isFile()) return { path, type: types[extname(path)] || 'application/octet-stream', size: info.size };
  }
  return null;
}

// Browsers request byte ranges when seeking through the waterfall.
export function serveVideo(request, response, path, size) {
  const headers = { 'Content-Type': 'video/mp4', 'Accept-Ranges': 'bytes' };
  const range = /^bytes=(\d*)-(\d*)$/.exec(request.headers.range || '');
  let start = 0;
  let end = size - 1;
  if (range) {
    start = range[1] ? Number(range[1]) : Math.max(0, size - Number(range[2]));
    if (range[1] && range[2]) end = Math.min(end, Number(range[2]));
    if (start > end) {
      response.writeHead(416, { 'Content-Range': 'bytes */' + size }).end();
      return;
    }
    headers['Content-Range'] = `bytes ${start}-${end}/${size}`;
  }
  headers['Content-Length'] = end - start + 1;
  response.writeHead(range ? 206 : 200, headers);
  if (request.method === 'HEAD') return response.end();
  const stream = createReadStream(path, { start, end });
  response.on('close', () => stream.destroy());
  stream.on('error', () => response.destroy()).pipe(response);
}

if (resolve(process.argv[1] || '') === fileURLToPath(import.meta.url)) {
  const port = Number(process.env.SANA_PORT || 4173);
  const server = createServer(async (request, response) => {
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      response.writeHead(405, { Allow: 'GET, HEAD' }).end();
      return;
    }
    let url;
    try { url = new URL(request.url, 'http://127.0.0.1'); }
    catch { response.writeHead(400).end(); return; }
    if (url.pathname === '/3d-mapa') {
      response.writeHead(308, { Location: '/3d-mapa/' + url.search }).end();
      return;
    }
    const file = await findPublicFile(url.pathname);
    if (file?.type === 'video/mp4') return serveVideo(request, response, file.path, file.size);
    const served = file || await findPublicFile('/404.html');
    if (!served) { response.writeHead(404).end(); return; }
    response.writeHead(file ? 200 : 404, { 'Content-Type': served.type, 'Content-Length': served.size });
    if (request.method === 'HEAD') response.end();
    else createReadStream(served.path).on('error', () => response.destroy()).pipe(response);
  });
  server.listen(port, '127.0.0.1', () => {
    const address = 'http://127.0.0.1:' + server.address().port;
    console.log('Pocetna: ' + address + '/');
    console.log('3D mapa: ' + address + '/3d-mapa/');
  });
}
