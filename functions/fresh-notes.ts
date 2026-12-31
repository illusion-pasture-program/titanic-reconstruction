// Hardened public feedback endpoint for opentitanic.org (/fresh-notes).
// Stores reports in private R2 bucket `REPORTS` (no public access).
// Defenses: Origin allowlist, Turnstile verification, per-IP hourly/daily rate limits,
// global daily cap, strict size & schema validation, and JPEG magic-byte check.

interface Env {
  REPORTS: R2Bucket;
  TURNSTILE_SECRET?: string;
}

const ALLOWED_ORIGINS = new Set([
  'https://opentitanic.org',
  'https://www.opentitanic.org',
  'https://opentitanic.pages.dev',
]);
const ALLOWED_ABOUT = new Set(['Shape', 'Size', 'Place', 'Colour', 'Material', 'Light', 'Missing', 'Good']);
const MAX_BODY_BYTES = 3_200_000;   // 3.2 MB JSON ceiling
const MAX_JPG_BYTES = 2_200_000;    // 2.2 MB decoded JPEG ceiling
const MAX_TEXT_CHARS = 1500;
const IP_HOURLY_LIMIT = 5;
const IP_DAILY_LIMIT = 15;
const GLOBAL_DAILY_LIMIT = 500;

function reply(status: number, body: unknown) {
  return new Response(typeof body === 'string' ? body : JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': typeof body === 'string' ? 'text/plain; charset=utf-8' : 'application/json',
      'Cache-Control': 'no-store',
    },
  });
}

async function sha256Hex(s: string): Promise<string> {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
  return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('').slice(0, 16);
}

// Lightweight counter stored in R2 under _ratelimit/ (auto-namespaced by hour/day)
async function bumpLimit(bucket: R2Bucket, key: string, max: number): Promise<boolean> {
  const cur = await bucket.get(key);
  const n = cur ? parseInt(await cur.text(), 10) || 0 : 0;
  if (n >= max) return false;
  await bucket.put(key, String(n + 1), {httpMetadata: {contentType: 'text/plain'}});
  return true;
}

function decodeJpeg(b64: string): Uint8Array | null {
  if (b64.length > MAX_JPG_BYTES * 1.4) return null;
  let bin: string;
  try { bin = atob(b64); } catch { return null; }
  if (bin.length < 4 || bin.length > MAX_JPG_BYTES) return null;
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  // Require valid JPEG SOI magic bytes (FF D8 FF)
  if (out[0] !== 0xff || out[1] !== 0xd8 || out[2] !== 0xff) return null;
  return out;
}

// Never expose other visitors' reports publicly.
export const onRequestGet: PagesFunction<Env> = async () => reply(200, []);

export const onRequestPost: PagesFunction<Env> = async ({request, env}) => {
  const origin = request.headers.get('origin') ?? '';
  if (!ALLOWED_ORIGINS.has(origin)) return reply(403, 'forbidden origin');

  const ct = request.headers.get('content-type') ?? '';
  if (!/^application\/json/i.test(ct)) return reply(415, 'JSON only');

  const cl = Number(request.headers.get('content-length') ?? 0);
  if (cl > MAX_BODY_BYTES) return reply(413, 'report too large');

  const raw = await request.text();
  if (raw.length > MAX_BODY_BYTES) return reply(413, 'report too large');

  let b: any;
  try { b = JSON.parse(raw); } catch { return reply(400, 'invalid JSON'); }
  if (!b || typeof b !== 'object') return reply(400, 'invalid payload');

  const ip = request.headers.get('cf-connecting-ip') ?? '0.0.0.0';

  // 1. Verify Cloudflare Turnstile anti-bot token
  if (env.TURNSTILE_SECRET) {
    const token = typeof b.turnstile === 'string' ? b.turnstile : '';
    if (!token || token.length > 2048) return reply(403, 'verification required — please try again');
    const form = new URLSearchParams({secret: env.TURNSTILE_SECRET, response: token, remoteip: ip});
    const vr = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {method: 'POST', body: form}).then(r => r.json() as Promise<{success?: boolean}>);
    if (!vr.success) return reply(403, 'bot verification failed — please try again');
  }

  // 2. Validate text & tags
  const text = typeof b.text === 'string' ? b.text.trim().slice(0, MAX_TEXT_CHARS) : '';
  const about = Array.isArray(b.about)
    ? [...new Set(b.about.filter((x: unknown): x is string => typeof x === 'string' && ALLOWED_ABOUT.has(x)))].slice(0, 8)
    : [];
  if (!text && !about.length) return reply(400, 'please include a note or tag');

  // 3. Validate optional JPEG screenshot
  let jpgBytes: Uint8Array | null = null;
  if (typeof b.jpg === 'string' && b.jpg.length > 0) {
    jpgBytes = decodeJpeg(b.jpg);
    if (!jpgBytes) return reply(400, 'invalid screenshot');
  }

  // 4. Rate limits (hashed IP — never store raw visitor IPs)
  const now = new Date();
  const day = now.toISOString().slice(0, 10);
  const hour = now.toISOString().slice(0, 13);
  const ipHash = await sha256Hex(ip + ':' + day);

  if (!(await bumpLimit(env.REPORTS, `_rl/g/${day}`, GLOBAL_DAILY_LIMIT))) {
    return reply(429, 'daily report limit reached — thank you, please try again tomorrow');
  }
  if (!(await bumpLimit(env.REPORTS, `_rl/h/${hour}/${ipHash}`, IP_HOURLY_LIMIT))) {
    return reply(429, 'too many reports from your connection — please wait an hour');
  }
  if (!(await bumpLimit(env.REPORTS, `_rl/d/${day}/${ipHash}`, IP_DAILY_LIMIT))) {
    return reply(429, 'daily report limit reached for your connection');
  }

  // 5. Sanitize structured metadata (cap size to prevent JSON bombs)
  const capObj = (v: unknown, maxLen: number) => {
    if (!v || typeof v !== 'object') return null;
    const s = JSON.stringify(v);
    return s.length <= maxLen ? JSON.parse(s) : null;
  };
  const thing = capObj(b.thing, 4096);
  const room = capObj(b.room, 1024);
  const camera = capObj(b.camera, 1024);
  const look = capObj(b.look, 1024);

  const rand = crypto.randomUUID().slice(0, 6);
  const id = Date.now();
  const keyBase = `reports/${day}/${id}-${rand}`;

  // Build clickable jump URL if camera eye & yaw/pitch are present
  let jumpUrl = '';
  if (camera?.eye && Array.isArray(camera.eye) && camera.eye.length === 3 && typeof camera.yaw === 'number' && typeof camera.pitch === 'number') {
    const [ex, ey, ez] = camera.eye.map(Number);
    const lx = ex + Math.cos(camera.pitch) * Math.cos(camera.yaw) * 4;
    const ly = ey + Math.cos(camera.pitch) * Math.sin(camera.yaw) * 4;
    const lz = ez + Math.sin(camera.pitch) * 4;
    const f = (n: number) => n.toFixed(2);
    jumpUrl = `https://opentitanic.org/?eye=${f(ex)},${f(ey)},${f(ez)}&look=${f(lx)},${f(ly)},${f(lz)}`;
  }

  const record = {
    id,
    key: keyBase,
    kind: 'note' as const,
    state: 'open',
    at: now.toISOString(),
    country: (request as any).cf?.country ?? null,
    pack: typeof b.pack === 'string' ? b.pack.slice(0, 40) : 'fresh-stream',
    about,
    text,
    thing,
    room,
    camera,
    look,
    jumpUrl,
    hasJpg: !!jpgBytes,
  };

  await env.REPORTS.put(`${keyBase}.json`, JSON.stringify(record, null, 2), {
    httpMetadata: {contentType: 'application/json'},
  });
  if (jpgBytes) {
    await env.REPORTS.put(`${keyBase}.jpg`, jpgBytes, {
      httpMetadata: {contentType: 'image/jpeg'},
    });
  }

  return reply(200, record);
};
