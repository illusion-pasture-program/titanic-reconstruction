// The connections between decks: every stair and ladder found on the deck
// plans (data/evidence/connections.json, from tools/find-stairs.py, the
// verdicts in data/evidence/stair-verdicts.json and tools/connections.mjs).
// The decks may not be laid out until these pass.

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { SHIP as S } from '../src/ship/shipDef.js';
import { solids, levelZ, deckOpenings } from '../src/ship/structures.js';
import { halfBreadth } from '../src/ship/hull.js';

const read = (p) => JSON.parse(readFileSync(new URL(p, import.meta.url), 'utf8'));
const EV = read('../data/evidence/connections.json'), FINDS = read('../data/evidence/stair-finds.json').finds, V = read('../data/evidence/stair-verdicts.json');
const stair = (id) => S.structures.stairs.find((s) => s.id === id);
const ORDER = ['tankTop', 'lower orlop', 'orlop', 'G', 'F', 'E', 'D', 'C', 'B', 'A', 'boat'];

test('every find on the plans is sorted once, and every name sorted is a find', () => {
  const ids = new Set(Object.values(FINDS).flat().map((f) => f.id)), seen = new Set();
  for (const id of [...Object.values(V.known).flat(), ...Object.values(V.connections).flat(), ...Object.keys(V.unsure), ...Object.keys(V.not)]) {
    assert.ok(ids.has(id), `${id} is a find`);
    assert.ok(!seen.has(id), `${id} is sorted once`);
    seen.add(id);
  }
  for (const id of Object.keys(V.known)) assert.ok(stair(id), `"${id}" is a stair of the model`);
});

test('each stair found on the plans is in the model where the plans draw it', () => {
  for (const [id, c] of Object.entries(EV.connections)) {
    const s = stair(id);
    assert.ok(s, `"${id}" is in the model`);
    assert.equal(s.from, c.from, `${id} starts on ${c.from} deck`);
    assert.equal(s.to, c.to, `${id} reaches ${c.to} deck`);
    assert.ok(ORDER.indexOf(s.to) > ORDER.indexOf(s.from), `${id} joins two decks`);
    const y = s.y ?? 0;
    for (const [got, want, what] of [[s.x[0], c.x[0], 'after end'], [s.x[1], c.x[1], 'forward end'], [y - s.halfBreadth, c.y[0], 'starboard edge'], [y + s.halfBreadth, c.y[1], 'port edge']]) {
      assert.ok(Math.abs(got - want) < 0.03, `${id}: ${what} ${got} against ${want} on the plans`);
    }
    // The stores stair includes offset flights. Keep that conflict visible
    // without relaxing the single-footprint check on any other stair.
    if(id==='stores, port'){
      const {G,E}=c.drawnOn;
      const offset=(E[2]+E[3]-G[2]-G[3])/2;
      assert.ok(offset>1.5&&offset<1.6&&Math.abs(c.spread[1]-offset)<.01);
      assert.ok(c.spread[0]<1);
      continue;
    }
    assert.ok(c.spread[0] < 3 && c.spread[1] < 1.5, `${id}: the plans have it ${c.spread} m apart`);
  }
});

test('the stairs the model already had are where the plans draw stairs', () => {
  // The box round the treads found lies on the model's stair (within a metre:
  // the model's box is the whole stairway, the find only its treads).
  for (const [id, c] of Object.entries(EV.known)) {
    const s = stair(id), y = s.y ?? 0;
    assert.ok(c.x[0] < s.x[1] + 1 && c.x[1] > s.x[0] - 1, `${id}: found at x ${c.x}, model ${s.x}`);
    assert.ok(c.y[0] < y + s.halfBreadth + 1 && c.y[1] > y - s.halfBreadth - 1, `${id}: found at y ${c.y}, model ${y} +- ${s.halfBreadth}`);
  }
});

test('every stair stands inside the hull on every deck it passes, and opens the decks above its foot', () => {
  for (const s of solids().filter((k) => k.kind === 'stair' && EV.connections[k.id])) {
    const reach = Math.max(Math.abs(s.y0), Math.abs(s.y1)), xm = (s.x0 + s.x1) / 2;
    for (const d of ORDER.slice(ORDER.indexOf(s.from), ORDER.indexOf(s.to) + 1)) {
      const z = levelZ(d, xm);
      assert.ok(z !== null, `${s.id}: there is a ${d} deck at x ${xm.toFixed(0)}`);
      // The boat and A decks and the bridge deck stand on the hull's side, so the hull at C deck bounds them.
      const hb = halfBreadth(xm, Math.min(z, levelZ('C', xm)));
      assert.ok(reach < hb - 0.3, `${s.id} is inside the ship on ${d} deck (${reach.toFixed(1)} of ${hb.toFixed(1)} m)`);
      if (d !== s.from) assert.ok(deckOpenings(d).some((o) => o.id === s.id), `${d} deck is open for ${s.id}`);
    }
  }
});
