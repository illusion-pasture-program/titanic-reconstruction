// The bed of C 15 (Fig. 111): fresh/ship/props/bed-lattice.mjs. It has to fit where bed-scroll stands.
import test from 'node:test';
import assert from 'node:assert/strict';
import {Ship} from '../fresh/ship/core.mjs';
import {loadProps} from '../fresh/ship/props.mjs';
import bed, {DROP, LONG, POST, Z} from '../fresh/ship/props/bed-lattice.mjs';
import scroll, {LONG as SCROLL} from '../fresh/ship/props/bed-scroll.mjs';

import bedding from '../fresh/ship/props/bedding-cabin.mjs';

const props = await loadProps({only: ['bed-lattice', 'bedding-cabin']}), make = (more = {}) => { const m = props.make(new Ship(), 'bed-lattice', {with: more}); assert.equal(m.error ?? null, null); return m; };
const near = (a, b, e, what) => assert.ok(Math.abs(a - b) <= e, `${what}: ${a}, not ${b}`);

test('it takes the place of bed-scroll: length, origin, options', () => {
  assert.equal(LONG, SCROLL);
  for (const k of ['hand', 'wide', 'slope', 'form']) assert.ok(k in bed.options && k in scroll.options, k);
  const {lo, hi} = make(); near(hi[0], -lo[0], .010, 'middle, but for the board that reaches 8 mm past the cap at the head'); near(hi[0] - lo[0], LONG, .035, 'length over the caps'); near(lo[2], 0, 1e-6, 'floor'); near(hi[2], 1.256, .002, 'top of the urn');
});

test('the board hangs outside the posts on the open side only, for either hand and breadth', () => {
  for (const wide of [.762, .864, .914]) for (const hand of [-1, 1]) {
    const {lo, hi} = make({wide, hand}), [open, wall] = hand < 0 ? [-lo[1], hi[1]] : [hi[1], -lo[1]];
    near(open, wide / 2 + .022, .001, 'open side'); near(wall, wide / 2 + .0115, .001, 'cap toward the wall');
  }
});

test('heights are those read in Fig. 111, and the foot is lower', () => {
  assert.ok(Z.low[1] < Z.boss && Z.boss < Z.rail[0] && Z.rail[1] < Z.top); near(Z.boss, (Z.low[1] + Z.rail[0]) / 2, .003, 'boss in the middle of its panel');
  near((bed.options.wide - POST) / 3, .238, .006, 'breadth of a panel'); assert.ok(DROP > 0);
});

test('its bedding: the quilt swells over the low rail and leaves the lower edge to be seen, for either hand', () => {
  for (const hand of [-1, 1]) for (const form of ['plain', 'near', 'far']) {
    // Forgets what was drawn before: a form made along with another lies in that one's ship, not in this.
    const draw = more => { props.made.clear(); const s = new Ship(), m = props.make(s, 'bedding-cabin', {with: {hand, wide: .762, bed: 'made', form, ...more}}); assert.equal(m.error ?? null, null); return {...m, s: s.kinds}; };
    const a = draw({}), b = draw({frame: 'lattice'}), bare = draw({frame: 'lattice', pillow: false}), {pos, nrm, idx} = b.s;
    assert.ok(b.tris <= bedding.budget * (form === 'near' ? 3 : 1) && b.tris > a.tris && bare.tris < b.tris, form);
    // Its points beyond the board (.381 + .022): all over the rail's lower edge at .505, all looking outward.
    let n = 0; for (let i = 0; i < pos.length; i += 3) if (hand * pos[i + 1] > .4035 && pos[i + 2] > .53) { n++; assert.ok(hand * nrm[i + 1] > 0, `${form}: a point looks inward at ${pos.slice(i, i + 3)}`); }
    assert.ok(n > 2, `${form}: ${n} points over the rail`);
    let turned = 0; for (let i = 0; i < idx.length; i += 3) {
      const [p, q, r] = [0, 1, 2].map(k => pos.slice(idx[i + k] * 3, idx[i + k] * 3 + 3)), u = q.map((v, k) => v - p[k]), w = r.map((v, k) => v - p[k]), c = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
      if ([0, 1, 2].reduce((t, k) => t + c[k] * nrm[idx[i] * 3 + k], 0) < 0 && hand * p[1] > .39 && p[2] > .53) turned++;
    }
    assert.equal(turned, 0, form);
  }
});

test('every form keeps its budget and the outline', () => {
  const plain = make(), nearer = make({form: 'near'}), far = make({form: 'far'});
  assert.ok(plain.tris <= bed.budget && nearer.tris <= bed.forms.near.budget && far.tris <= bed.forms.far.budget && far.tris < plain.tris / 3);
  for (const m of [nearer, far]) for (let i = 0; i < 3; i++) { near(m.lo[i], plain.lo[i], .003, 'outline'); near(m.hi[i], plain.hi[i], .003, 'outline'); }
});
