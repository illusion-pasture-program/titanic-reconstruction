// Dev server for the fresh build, apart from the engine's own on 5228.
import {defineConfig} from 'vite';
import {createReadStream, existsSync, mkdirSync, statSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';
// @ts-ignore: plain JavaScript
import {add, all, change} from './fresh/crew/notes.mjs';
// @ts-ignore: plain JavaScript
import {snapshot, renderHtml} from './fresh/crew/status.mjs';

export default defineConfig({
  server: {port: 5229, strictPort: true, host: '0.0.0.0', watch: {ignored: ['**/public/**', '**/fresh/out/**', '**/fresh/crew/feedback/**', '**/fresh/crew/tour/**', '**/fresh/crew/tour.json','**/target/**']}},
  plugins: [{
    name: 'save-pictures',
    configureServer(server) {
      // Built packages come straight from the disk, new ones included. Vite
      // lists the public folder once, when it starts.
      server.middlewares.use((req, res, next) => {
        const url = new URL(req.url ?? '', 'http://x');
        const path = decodeURIComponent(url.pathname), m = /^\/(fresh[a-z0-9-]*)\/((?:tex\/|flood\/|cells\/|kinds\/)?[\w.-]+\.(json|bin|png|gz))$/.exec(path);
        const file = m && join(import.meta.dirname, 'public', m[1], m[2]);
        if (!file || !existsSync(file)) { if (m) { res.statusCode = 404; res.end('missing'); } else next(); return; }
        const st = statSync(file);
        const etag = `"${st.size.toString(16)}-${Math.floor(st.mtimeMs).toString(16)}"`;
        res.setHeader('Content-Type', {json: 'application/json', bin: 'application/octet-stream', png: 'image/png', gz: 'application/octet-stream'}[m[3]]!);
        res.setHeader('Accept-Ranges', 'bytes');
        res.setHeader('ETag', etag);
        const isManifest = m[2] === 'ship.json' || m[2] === 'stream.json.gz';
        if (isManifest) {
          res.setHeader('Cache-Control', 'no-store');
        } else if (url.searchParams.has('v')) {
          res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
        } else {
          res.setHeader('Cache-Control', 'public, max-age=3600');
        }
        if (!isManifest && req.headers['if-none-match'] === etag) { res.statusCode = 304; res.end(); return; }
        const range = req.headers.range;
        if (range && /^bytes=\d+-\d*$/.test(range)) {
          const [a, b] = range.slice(6).split('-');
          const start = parseInt(a, 10), end = b ? Math.min(st.size - 1, parseInt(b, 10)) : st.size - 1;
          if (start > end || start >= st.size) { res.statusCode = 416; res.setHeader('Content-Range', `bytes */${st.size}`); res.end(); return; }
          res.statusCode = 206;
          res.setHeader('Content-Range', `bytes ${start}-${end}/${st.size}`);
          res.setHeader('Content-Length', end - start + 1);
          if (req.method === 'HEAD') { res.end(); return; }
          createReadStream(file, {start, end}).pipe(res);
          return;
        }
        res.setHeader('Content-Length', st.size);
        if (req.method === 'HEAD') { res.end(); return; }
        createReadStream(file).pipe(res);
      });
      // The owner's feedback: GET lists it, POST adds a note, PATCH /<id> gives his
      // word on one. Kept by fresh/crew/notes.mjs. This computer and this page only.
      server.middlewares.use('/fresh-notes', (req, res) => {
        const answer = (code: number, body: unknown) => { res.statusCode = code; res.setHeader('Content-Type', typeof body === 'string' ? 'text/plain' : 'application/json'); res.setHeader('Cache-Control', 'no-store'); res.end(typeof body === 'string' ? body : JSON.stringify(body)); };
        const from = req.socket.remoteAddress ?? '', origin = req.headers.origin, id = /^\/(\d{1,6})$/.exec((req.url ?? '/').split('?')[0])?.[1];
        if (!/^(::1|127\.|::ffff:127\.)/.test(from) || origin && new URL(origin).host !== req.headers.host) return answer(403, 'only from this page on this computer');
        if (req.method === 'GET') return answer(200, all());
        if (req.method !== 'POST' && !(req.method === 'PATCH' && id)) return answer(405, 'not known here');
        if (!/^application\/json/.test(req.headers['content-type'] ?? '')) return answer(415, 'JSON only');
        const chunks: Buffer[] = []; let size = 0, over = false;
        req.on('data', c => { size += c.length; if (size > 25e6) { over = true; chunks.length = 0; } else if (!over) chunks.push(c); });
        req.on('end', () => {
          if (over) return answer(413, 'too large');
          try { const b = JSON.parse(Buffer.concat(chunks).toString('utf8')); const ship = join(import.meta.dirname, 'public', String(b.pack ?? '').replace(/[^a-z0-9-]/g, ''), 'ship.json'); if (existsSync(ship)) b.built = statSync(ship).mtime.toISOString(); answer(200, req.method === 'POST' ? add(b,b.jpg ? Buffer.from(b.jpg, 'base64') : null) : change(id!, {state: b.state}, 'owner')); } catch (e) { answer(400, (e as Error).message); }
        });
      });
      // Live test, build, draw-lock, and worker-process visibility dashboard.
      server.middlewares.use('/fresh-status.json', (_req, res) => {
        res.setHeader('Content-Type', 'application/json');
        res.setHeader('Cache-Control', 'no-store');
        res.end(JSON.stringify(snapshot()));
      });
      server.middlewares.use('/fresh-status', (_req, res) => {
        res.setHeader('Content-Type', 'text/html; charset=utf-8');
        res.setHeader('Cache-Control', 'no-store');
        res.end(renderHtml());
      });
      // Pictures taken by the page land in fresh/out. This computer only.
      server.middlewares.use('/fresh-save', (req, res) => {
        const from = req.socket.remoteAddress ?? '', name = new URL(req.url ?? '', 'http://x').searchParams.get('name') ?? '';
        if (req.method !== 'POST' || !/^(::1|127\.|::ffff:127\.)/.test(from) || !/^[a-z0-9-]{1,60}$/.test(name)) { res.statusCode = 403; res.end('refused'); return; }
        const chunks: Buffer[] = [];
        req.on('data', c => chunks.push(c));
        req.on('end', () => {
          const dir = join(import.meta.dirname, 'fresh/out');
          mkdirSync(dir, {recursive: true});
          writeFileSync(join(dir, name + '.png'), Buffer.concat(chunks));
          res.end('saved ' + name);
        });
      });
    },
  }],
});
