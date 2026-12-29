import { createServer } from 'node:http';
import { createReadStream } from 'node:fs';
import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createKlicqqBackend } from './backend.mjs';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const root = path.join(projectRoot, 'public');
const port = Number(process.env.PORT || 4177);
const host = process.env.HOST || '127.0.0.1';
let handleApi;
try {
  handleApi = await createKlicqqBackend(projectRoot);
} catch (error) {
  const reason = error?.code || error?.message || 'unknown database error';
  console.error(`Klicqq could not connect to Neon during startup (${reason}). Static pages will still be served, and API requests will return 503 until the database is reachable.`);
  handleApi = async (request, response, url) => {
    if (!url.pathname.startsWith('/api/')) return false;
    response.writeHead(503, {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'Retry-After': '30',
    });
    response.end(JSON.stringify({ error: 'Klicqq could not reach the Neon database. Check the Internet/DNS connection and DATABASE_URL in .env, then restart the server.' }));
    return true;
  };
}
const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.mp4': 'video/mp4',
  '.m4v': 'video/mp4',
  '.webm': 'video/webm',
  '.mov': 'video/quicktime',
};

const securityHeaders = {
  'Content-Security-Policy': "default-src 'self'; base-uri 'self'; object-src 'none'; frame-ancestors 'self'; form-action 'self'; script-src 'self' 'unsafe-inline' https://www.youtube.com https://s.ytimg.com; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https:; media-src 'self' blob: data:; connect-src 'self' https://www.youtube.com https://www.googleapis.com; frame-src 'self' https://www.youtube.com https://www.youtube-nocookie.com",
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'SAMEORIGIN',
  'Referrer-Policy': 'no-referrer',
  'Permissions-Policy': 'camera=(self), microphone=(self), geolocation=()',
  'Cross-Origin-Resource-Policy': 'same-origin',
};

createServer(async (request, response) => {
  for (const [name, value] of Object.entries(securityHeaders)) response.setHeader(name, value);
  let pathname;
  let url;
  try {
    url = new URL(request.url || '/', 'http://localhost');
    pathname = decodeURIComponent(url.pathname);
  } catch {
    response.writeHead(400).end('Bad request');
    return;
  }

  if (await handleApi(request, response, url)) return;

  if (!['GET', 'HEAD'].includes(request.method || '')) {
    response.writeHead(405, { Allow: 'GET, HEAD' }).end('Method not allowed');
    return;
  }

  if (pathname === '/data' || pathname.startsWith('/data/')) {
    response.writeHead(404).end('Not found');
    return;
  }

  const routeAliases = { '/login': '/login.html', '/signup': '/signup.html' };
  const routedPath = routeAliases[pathname] || pathname;
  const relative = routedPath === '/' ? 'index.html' : routedPath.replace(/^\/+/, '');
  const target = path.resolve(root, relative);
  if (target !== root && !target.startsWith(root + path.sep)) {
    response.writeHead(403).end('Forbidden');
    return;
  }

  try {
    const details = await stat(target);
    const contentType = types[path.extname(target).toLowerCase()] || 'application/octet-stream';
    const range = request.headers.range;
    let start = 0;
    let end = details.size - 1;
    let status = 200;
    const headers = {
      'Content-Type': contentType,
      'Content-Length': details.size,
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
    };

    if (range && contentType.startsWith('video/')) {
      const match = /^bytes=(\d*)-(\d*)$/.exec(range);
      if (!match || (!match[1] && !match[2])) {
        response.writeHead(416, { 'Content-Range': `bytes */${details.size}` }).end();
        return;
      }
      if (!match[1]) {
        const suffixLength = Number(match[2]);
        if (!Number.isSafeInteger(suffixLength) || suffixLength <= 0) {
          response.writeHead(416, { 'Content-Range': `bytes */${details.size}` }).end();
          return;
        }
        start = Math.max(details.size - suffixLength, 0);
      } else {
        start = Number(match[1]);
        end = match[2] ? Number(match[2]) : details.size - 1;
      }
      if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) || start >= details.size || start > end) {
        response.writeHead(416, { 'Content-Range': `bytes */${details.size}` }).end();
        return;
      }
      end = Math.min(end, details.size - 1);
      status = 206;
      headers['Accept-Ranges'] = 'bytes';
      headers['Content-Range'] = `bytes ${start}-${end}/${details.size}`;
      headers['Content-Length'] = end - start + 1;
    } else if (contentType.startsWith('video/')) {
      headers['Accept-Ranges'] = 'bytes';
    }

    response.writeHead(status, headers);
    if (request.method === 'HEAD') response.end();
    else if (contentType.startsWith('video/')) {
      const stream = createReadStream(target, { start: range ? start : undefined, end: range ? end : undefined });
      stream.on('error', error => response.destroy(error));
      stream.pipe(response);
    } else response.end(await readFile(target));
  } catch (error) {
    response.writeHead(error.code === 'ENOENT' ? 404 : 500).end(error.code === 'ENOENT' ? 'Not found' : 'Server error');
  }
}).listen(port, host, () => {
  console.log(`Klicqq is available at http://${host}:${port}`);
});
