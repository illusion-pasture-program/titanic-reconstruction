// Pulls community bug reports (JSON + JPEG screenshots) from the private
// Cloudflare R2 bucket `opentitanic-reports` into fresh/out/public-reports/.
//
//   node fresh/pull-reports.mjs [--out fresh/out/public-reports] [--limit 100]
import {existsSync, mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf('--' + k); return i < 0 ? d : args.splice(i, 2)[1]; };
const outDir = join(here, '..', opt('out', 'fresh/out/public-reports'));
const limit = +opt('limit', '200');
const acct = process.env.CLOUDFLARE_ACCOUNT_ID || '46ee0d7d5c0f8ed2b6c60fa21534ad51';
const bucket = process.env.R2_REPORTS_BUCKET || 'opentitanic-reports';

const tomlPath = join(process.env.USERPROFILE || process.env.HOME || '', '.wrangler/config/default.toml');
const tok = process.env.CLOUDFLARE_API_TOKEN || readFileSync(tomlPath, 'utf8').match(/oauth_token\s*=\s*"([^"]+)"/)?.[1];
if (!tok) { console.error('No Cloudflare token found. Set CLOUDFLARE_API_TOKEN or log in with wrangler.'); process.exit(1); }

const api = `https://api.cloudflare.com/client/v4/accounts/${acct}/r2/buckets/${bucket}/objects`;
const hdr = {Authorization: 'Bearer ' + tok};

const listRes = await fetch(`${api}?prefix=reports/&per_page=${limit}`, {headers: hdr}).then(r => r.json());
if (!listRes.success) { console.error('R2 list failed:', listRes.errors); process.exit(1); }

const objs = (listRes.result || []).filter(o => o.key.startsWith('reports/'));
mkdirSync(outDir, {recursive: true});

let pulled = 0;
const reports = [];
for (const o of objs) {
  const local = join(outDir, o.key.slice('reports/'.length));
  mkdirSync(dirname(local), {recursive: true});
  if (!existsSync(local)) {
    const enc = o.key.split('/').map(encodeURIComponent).join('/');
    const r = await fetch(`${api}/${enc}`, {headers: hdr});
    if (!r.ok) { console.error('Failed:', o.key, r.status); continue; }
    writeFileSync(local, Buffer.from(await r.arrayBuffer()));
    pulled++;
  }
  if (local.endsWith('.json')) {
    try { reports.push({local, ...JSON.parse(readFileSync(local, 'utf8'))}); } catch {}
  }
}

reports.sort((a, b) => (b.id || 0) - (a.id || 0));
console.log(`Synced ${pulled} new files (${reports.length} total reports in ${outDir}):`);
for (const r of reports.slice(0, 20)) {
  const tags = (r.about || []).join(', ');
  const where = [r.room?.name, r.thing?.name].filter(Boolean).join(' / ') || 'Unknown';
  console.log(`  [${(r.at || '').slice(0, 16)}] ${where}${tags ? ' (' + tags + ')' : ''}: ${r.text || '(no text)'}`);
  if (r.jumpUrl) console.log(`    ${r.jumpUrl}`);
}
