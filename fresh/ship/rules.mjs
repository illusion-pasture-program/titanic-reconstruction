// Rules that hold for every part, checked each time the ship is built.
import {MATERIALS} from './core.mjs';

export function check(ship) {
  const faults = [], say = (p, t) => faults.push(`${p.id}: ${t}`);
  for (const p of ship.parts) {
    if (p.to > p.from && !p.lo.every(Number.isFinite)) say(p, 'has no size');
    const size = p.hi.map((v, i) => v - p.lo[i]);
    // Only the shell, the decks and the aerial run from end to end.
    if (p.to > p.from && size.some(v => v > (/^(hull|deck)\/|aerial$/.test(p.id) ? 270 : 130))) say(p, `is ${size.map(v => v.toFixed(1))} m across`);
  }
  for (const i of ship.placed) if (![...i.p, i.turn, ...i.scale].every(Number.isFinite)) { say(ship.parts[i.part], `sets a ${i.kind} nowhere`); break; }
  for (let i = 0; i < ship.pos.length; i++) if (!Number.isFinite(ship.pos[i])) { say(ship.parts[ship.vpart[Math.floor(i / 3)]], 'has a broken point'); break; }
  for (let i = 0; i < ship.nrm.length; i += 3) {
    const l = Math.hypot(ship.nrm[i], ship.nrm[i + 1], ship.nrm[i + 2]);
    if (!(l > .9 && l < 1.1)) { say(ship.parts[ship.vpart[i / 3]], 'has a broken face direction'); break; }
  }
  for (let i = 0; i < ship.uv.length; i++) if (!Number.isFinite(ship.uv[i])) { say(ship.parts[ship.vpart[Math.floor(i / 2)]], 'has broken material mapping'); break; }
  for (const [name, m] of Object.entries(MATERIALS)) if (!m.known) faults.push(`Material ${name} does not say how its colour is known`);
  return faults;
}

// How far each part is from the thing it stands on. A part whose box does not
// meet its parent's is floating.
// What a part has set down with `put` belongs to it: a rail stands on its posts (#2236).
export function gaps(ship) {
  const out = [], boxes = new Map();
  for (const t of ship.placed ?? []) {
    const k = ship.kinds?.byId.get('kind/' + t.kind); if (!k || k.to === k.from) continue;
    const b = boxes.get(t.part) ?? boxes.set(t.part, {lo: [Infinity, Infinity, Infinity], hi: [-Infinity, -Infinity, -Infinity]}).get(t.part), c = Math.cos(t.turn), s = Math.sin(t.turn);
    for (let i = 0; i < 8; i++) {
      const [x, y, z] = [0, 1, 2].map(a => (i >> a & 1 ? k.hi : k.lo)[a] * t.scale[a]), v = [t.p[0] + x * c - y * s, t.p[1] + x * s + y * c, t.p[2] + z];
      for (let a = 0; a < 3; a++) { b.lo[a] = Math.min(b.lo[a], v[a]); b.hi[a] = Math.max(b.hi[a], v[a]); }
    }
  }
  const whole = p => { const b = boxes.get(p.index); return b ? {lo: p.lo.map((v, i) => Math.min(v, b.lo[i])), hi: p.hi.map((v, i) => Math.max(v, b.hi[i]))} : p; };
  for (const p of ship.parts) {
    const q = p.parent && ship.byId.get(p.parent);
    if (!q || p.to === p.from || q.to === q.from) continue;
    const P = whole(p), Q = whole(q), g = Math.max(...[0, 1, 2].map(i => Math.max(P.lo[i] - Q.hi[i], Q.lo[i] - P.hi[i])));
    if (g > .06) out.push({id: p.id, parent: q.id, gap: +g.toFixed(3)});
  }
  return out;
}
