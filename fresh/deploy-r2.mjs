// Zero-dependency parallel uploader for Cloudflare R2 (standard S3 SigV4 API).
// No wrangler, no npm deps, no persistent credentials written to disk.
//
// Env vars (from a single-bucket R2 API token):
//   R2_ACCOUNT_ID
//   R2_ACCESS_KEY_ID
//   R2_SECRET_ACCESS_KEY
//   R2_BUCKET            (default: opentitanic-assets)
//
// Usage:
//   node fresh/deploy-r2.mjs <streamPackDir> <texDir> [--prefix fresh-stream] [--concurrency 16]
import {createHash, createHmac} from 'node:crypto';
import {existsSync, readdirSync, readFileSync, statSync} from 'node:fs';
import {join, relative} from 'node:path';
import {gunzipSync} from 'node:zlib';

const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf('--' + k); return i < 0 ? d : args.splice(i, 2)[1]; };
const prefix = opt('prefix', 'fresh-stream');
const concurrency = +opt('concurrency', '16');
const [packDir, texDir] = args;

const accountId = process.env.R2_ACCOUNT_ID;
const accessKey = process.env.R2_ACCESS_KEY_ID;
const secretKey = process.env.R2_SECRET_ACCESS_KEY;
const bucket = process.env.R2_BUCKET || 'opentitanic-assets';

if (!packDir || !texDir) {
  console.log('Usage: node fresh/deploy-r2.mjs <streamPackDir> <texDir> [--prefix fresh-stream] [--concurrency 16]');
  process.exit(1);
}
if (!accountId || !accessKey || !secretKey) {
  console.error('Missing R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, or R2_SECRET_ACCESS_KEY in environment.');
  process.exit(1);
}

const host = `${accountId}.r2.cloudflarestorage.com`;
const sha256 = data => createHash('sha256').update(data).digest('hex');
const hmac = (key, data) => createHmac('sha256', key).update(data).digest();

function walk(dir, list = []) {
  for (const e of readdirSync(dir, {withFileTypes: true})) {
    const p = join(dir, e.name);
    if (e.isDirectory()) walk(p, list);
    else list.push(p);
  }
  return list;
}

const jobs = [];
for (const file of walk(packDir)) {
  const rel = relative(packDir, file).replace(/\\/g, '/');
  if (rel.startsWith('.')) continue;
  const key = `${prefix}/${rel}`;
  const isManifest = rel === 'stream.json.gz' || rel === 'flood/flood.json';
  const ct = rel.endsWith('.json') ? 'application/json' : 'application/octet-stream';
  const cc = isManifest ? 'no-store' : 'public, max-age=31536000, immutable';
  jobs.push({file, key, ct, cc, size: statSync(file).size});
}

const manifest = JSON.parse(gunzipSync(readFileSync(join(packDir, 'stream.json.gz'))).toString('utf8'));
for (const name of manifest.textures ?? []) {
  for (const ch of ['color', 'normal']) {
    const file = join(texDir, `${name}.${ch}.bin`);
    if (!existsSync(file)) continue;
    jobs.push({
      file,
      key: `fresh/tex/${name}.${ch}.bin`,
      ct: 'application/octet-stream',
      cc: 'public, max-age=31536000, immutable',
      size: statSync(file).size,
    });
  }
}

async function putObject(job) {
  const body = readFileSync(job.file);
  const payloadHash = sha256(body);
  const now = new Date();
  const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, '');
  const dateStamp = amzDate.slice(0, 8);
  const canonicalUri = '/' + [bucket, ...job.key.split('/')].map(encodeURIComponent).join('/');
  const canonicalHeaders =
    `cache-control:${job.cc}\n` +
    `content-type:${job.ct}\n` +
    `host:${host}\n` +
    `x-amz-content-sha256:${payloadHash}\n` +
    `x-amz-date:${amzDate}\n`;
  const signedHeaders = 'cache-control;content-type;host;x-amz-content-sha256;x-amz-date';
  const canonicalRequest = `PUT\n${canonicalUri}\n\n${canonicalHeaders}\n${signedHeaders}\n${payloadHash}`;
  const scope = `${dateStamp}/auto/s3/aws4_request`;
  const stringToSign = `AWS4-HMAC-SHA256\n${amzDate}\n${scope}\n${sha256(canonicalRequest)}`;
  const kDate = hmac('AWS4' + secretKey, dateStamp);
  const kRegion = hmac(kDate, 'auto');
  const kService = hmac(kRegion, 's3');
  const kSigning = hmac(kService, 'aws4_request');
  const signature = createHmac('sha256', kSigning).update(stringToSign).digest('hex');
  const authorization = `AWS4-HMAC-SHA256 Credential=${accessKey}/${scope}, SignedHeaders=${signedHeaders}, Signature=${signature}`;

  const res = await fetch(`https://${host}${canonicalUri}`, {
    method: 'PUT',
    headers: {
      'Cache-Control': job.cc,
      'Content-Type': job.ct,
      'x-amz-content-sha256': payloadHash,
      'x-amz-date': amzDate,
      Authorization: authorization,
    },
    body,
  });
  if (!res.ok) {
    const txt = await res.text().catch(() => '');
    throw Error(`${job.key}: HTTP ${res.status} ${txt.slice(0, 200)}`);
  }
}

const totalBytes = jobs.reduce((s, j) => s + j.size, 0);
console.log(`Uploading ${jobs.length} files (${(totalBytes / 1e6).toFixed(1)} MB) to R2 bucket "${bucket}" (${concurrency} workers)...`);

let next = 0, done = 0, doneBytes = 0, failed = 0;
const t0 = Date.now();

async function worker() {
  while (next < jobs.length) {
    const job = jobs[next++];
    for (let attempt = 1; attempt <= 3; attempt++) {
      try {
        await putObject(job);
        done++;
        doneBytes += job.size;
        if (done % 50 === 0 || done === jobs.length) {
          const dt = (Date.now() - t0) / 1000;
          const mbps = (doneBytes / 1e6) / Math.max(0.1, dt);
          console.log(`  ${done}/${jobs.length} (${(doneBytes / 1e6).toFixed(1)} / ${(totalBytes / 1e6).toFixed(1)} MB, ${mbps.toFixed(1)} MB/s)`);
        }
        break;
      } catch (e) {
        if (attempt === 3) { failed++; console.error('FAILED:', e.message); }
        else await new Promise(r => setTimeout(r, 500 * attempt));
      }
    }
  }
}

await Promise.all(Array.from({length: concurrency}, worker));
console.log(`Finished in ${((Date.now() - t0) / 1000).toFixed(1)}s (${failed} failures)`);
if (failed) process.exit(1);
