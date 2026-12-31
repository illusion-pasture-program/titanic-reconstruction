// Steam, exhaust and drain of the three steam winches: laid by fresh/crew/tools/runs-winch-steam.mjs.
// Until they stand in the shared list there is nothing to ask: run with FRESH_RUNS=<the copy>.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolve, join} from 'node:path';
import {fileURLToPath} from 'node:url';
const {WINCHES, inShip} = await import('../fresh/ship/winch-places.mjs'), {floor} = await import('../fresh/ship/winches.mjs'), {default: winch} = await import('../fresh/ship/props/winch-steam.mjs');

const root = fileURLToPath(new URL('..', import.meta.url)), dir = process.env.FRESH_RUNS ? resolve(root, process.env.FRESH_RUNS) : join(root, 'fresh/crew/runs');
const runs = JSON.parse(readFileSync(join(dir, 'machinery.json'), 'utf8')).runs, byId = new Map(runs.map(e => [e.id, e])), list = v => v == null ? [] : [v].flat(), far = (a, b) => Math.hypot(...a.map((v, i) => v - b[i]));
const ours = runs.filter(e => e.laid === 'winches'), skip = ours.length ? false : 'the pipes of the steam winches are not in the list yet', steam = WINCHES.filter(w => w.id.startsWith('steam'));
const off = (p, path) => Math.min(...path.slice(1).map((b, i) => { const a = path[i], v = b.map((c, k) => c - a[k]), l = v.reduce((s, c) => s + c * c, 0), t = Math.max(0, Math.min(1, p.reduce((s, c, k) => s + (c - a[k]) * v[k], 0) / l)); return far(p, a.map((c, k) => c + v[k] * t)); }));

test('each steam winch has its engine and three pipes, all inferred', {skip}, () => {
  for (const w of steam) { const n = 'steam/winch-' + w.id.slice(-1); for (const k of ['', '-steam', '-exhaust', '-drain']) assert.equal(byId.get(n + k)?.status, 'inferred', n + k); }
  assert.equal(ours.length, 12);
});

test('each pipe ends at the joint the winch has for it', {skip}, () => {
  for (const w of steam) for (const k of ['steam', 'exhaust', 'drain']) { const e = byId.get(`steam/winch-${w.id.slice(-1)}-${k}`), end = k === 'steam' ? e.path.at(-1) : e.path[0]; assert.ok(far(end, inShip(w, winch.joints[k], floor)) < .002, `${e.id}: ${far(end, inShip(w, winch.joints[k], floor)).toFixed(3)} m from the joint`); }
});

test('followed pipe by pipe, the steam comes from the windlass main and the exhaust goes back to its exhaust', {skip}, () => {
  for (const w of steam) for (const k of ['steam', 'exhaust', 'drain']) {
    let e = byId.get(`steam/winch-${w.id.slice(-1)}-${k}`), n = 0; const end = k === 'steam' ? 'steam/windlass' : 'steam/windlass-exhaust';
    while (e.id !== end) {
      const id = list(k === 'steam' ? e.from : e.to)[0], next = byId.get(id); assert.ok(next?.path, `${e.id}: ${id} is not there`); assert.ok(n++ < 6, e.id);
      assert.ok(off(k === 'steam' ? e.path[0] : e.path.at(-1), next.path) < next.size / 2, `${e.id} does not touch ${id}`); e = next;
    }
  }
});
