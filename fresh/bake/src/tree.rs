// Boxes round the triangles, in a tree, so that a ray asks only those near it.
use super::*;

pub fn build(tris: &mut Vec<Tri>) -> Vec<Node> {
    let n = tris.len();
    let bounds: Vec<(V, V, V)> = tris.iter().map(|t| {
        let (b, c) = (add(t.a, t.e1), add(t.a, t.e2));
        let mut lo = t.a; let mut hi = t.a;
        for k in 0..3 { lo[k] = lo[k].min(b[k]).min(c[k]); hi[k] = hi[k].max(b[k]).max(c[k]); }
        (lo, hi, mul(add(lo, hi), 0.5))
    }).collect();
    let mut order: Vec<u32> = (0..n as u32).collect();
    let mut nodes = vec![Node { lo: [0.0; 3], hi: [0.0; 3], left: 0, count: n as u32 }];
    let mut todo = vec![0usize];
    const BINS: usize = 16;
    while let Some(at) = todo.pop() {
        let (start, count) = (nodes[at].left as usize, nodes[at].count as usize);
        let mut lo = [f32::MAX; 3]; let mut hi = [f32::MIN; 3];
        let mut clo = lo; let mut chi = hi;
        for &i in &order[start..start + count] {
            let b = &bounds[i as usize];
            for k in 0..3 {
                lo[k] = lo[k].min(b.0[k]); hi[k] = hi[k].max(b.1[k]);
                clo[k] = clo[k].min(b.2[k]); chi[k] = chi[k].max(b.2[k]);
            }
        }
        nodes[at].lo = lo; nodes[at].hi = hi;
        if count <= 3 { continue; }
        let half = |l: V, h: V| { let d = sub(h, l); if d[0] < 0.0 { 0.0 } else { d[0] * d[1] + d[1] * d[2] + d[2] * d[0] } };
        let mut best = (f32::MAX, 0usize, 0usize);
        for k in 0..3 {
            let w = chi[k] - clo[k];
            if w < 1e-6 { continue; }
            let mut bins = [([f32::MAX; 3], [f32::MIN; 3], 0u32); BINS];
            for &i in &order[start..start + count] {
                let b = &bounds[i as usize];
                let j = (((b.2[k] - clo[k]) / w * BINS as f32) as usize).min(BINS - 1);
                for q in 0..3 { bins[j].0[q] = bins[j].0[q].min(b.0[q]); bins[j].1[q] = bins[j].1[q].max(b.1[q]); }
                bins[j].2 += 1;
            }
            for cut in 1..BINS {
                let mut cost = 0.0;
                for side in [&bins[..cut], &bins[cut..]] {
                    let mut l = [f32::MAX; 3]; let mut h = [f32::MIN; 3]; let mut c = 0;
                    for b in side { for q in 0..3 { l[q] = l[q].min(b.0[q]); h[q] = h[q].max(b.1[q]); } c += b.2; }
                    cost += half(l, h) * c as f32;
                }
                if cost < best.0 { best = (cost, k, cut); }
            }
        }
        if best.0 >= half(lo, hi) * count as f32 && count <= 12 { continue; }
        let (_, k, cut) = best;
        let w = chi[k] - clo[k];
        let slice = &mut order[start..start + count];
        let mut mid = 0;
        if w > 1e-6 && best.0 < f32::MAX {
            for i in 0..count {
                let c = bounds[slice[i] as usize].2[k];
                if (((c - clo[k]) / w * BINS as f32) as usize).min(BINS - 1) < cut { slice.swap(i, mid); mid += 1; }
            }
        }
        if mid == 0 || mid == count { if count <= 12 { continue; } mid = count / 2; }
        let left = nodes.len();
        nodes.push(Node { lo, hi, left: start as u32, count: mid as u32 });
        nodes.push(Node { lo, hi, left: (start + mid) as u32, count: (count - mid) as u32 });
        nodes[at].left = left as u32; nodes[at].count = 0;
        todo.push(left); todo.push(left + 1);
    }
    let mut old: Vec<Option<Tri>> = std::mem::take(tris).into_iter().map(Some).collect();
    *tris = order.iter().map(|&i| old[i as usize].take().unwrap()).collect();
    nodes
}

/// Four boxes at once. A child with a count holds triangles, one without holds
/// four more boxes, and an empty one is a box that no ray can meet.
#[derive(Clone, Copy)]
#[repr(C, align(64))]
pub struct Four { lo: [[f32; 4]; 3], hi: [[f32; 4]; 3], left: [u32; 4], count: [u32; 4] }

/// Takes out every second storey of the tree.
pub fn fours(nodes: &[Node]) -> Vec<Four> {
    let empty = Four { lo: [[f32::MAX; 4]; 3], hi: [[-f32::MAX; 4]; 3], left: [0; 4], count: [0; 4] };
    let half = |n: &Node| { let d = sub(n.hi, n.lo); d[0] * d[1] + d[1] * d[2] + d[2] * d[0] };
    let mut out = vec![empty]; let mut todo = vec![(0usize, 0usize)];
    while let Some((from, to)) = todo.pop() {
        let mut list = vec![from];
        while list.len() < 4 {
            // Open the largest that can still be opened.
            let Some(k) = (0..list.len()).filter(|&k| nodes[list[k]].count == 0).max_by(|&a, &b| half(&nodes[list[a]]).total_cmp(&half(&nodes[list[b]]))) else { break; };
            let l = nodes[list[k]].left as usize; list[k] = l; list.push(l + 1);
        }
        for (i, &c) in list.iter().enumerate() {
            let n = &nodes[c];
            // A hair wider than what they hold. A wall lies in a box without
            // thickness, and by rounding a ray to its very edge missed the box
            // and slipped out of a shut room (tests/fresh-light.test.js).
            const HAIR: f32 = 5e-5;
            for k in 0..3 { out[to].lo[k][i] = n.lo[k] - HAIR; out[to].hi[k][i] = n.hi[k] + HAIR; }
            out[to].count[i] = n.count;
            if n.count > 0 { out[to].left[i] = n.left; continue; }
            out[to].left[i] = out.len() as u32; todo.push((c, out.len())); out.push(empty);
        }
    }
    out
}

pub struct Hit { pub t: f32, pub tri: usize, pub u: f32, pub v: f32 }
/// Triangles reach this much of their size over their edges. Rounding would else
/// let a ray slip between two that share an edge, and through a deck or a wall
/// that is one sheet without thickness nothing more would stop it.
const RIM: f32 = 3e-6;
impl Tri {
    /// A point of the triangle, moved .05 mm towards its middle: off the edge, on
    /// which the wall of a room may stand.
    pub fn within(&self, p: V) -> V {
        let to = sub(add(self.a, mul(add(self.e1, self.e2), 1.0 / 3.0)), p); let l = dot(to, to).sqrt();
        if l < 1e-4 { p } else { add(p, mul(to, 5e-5 / l)) }
    }
}
/// What to do on meeting a triangle: go on as far as `t`, or stop.
pub enum Then { Far(f32), Stop }

impl Scene {
    /// Calls `f` for the triangles a ray meets, the near boxes first.
    #[inline(always)]
    pub fn along(&self, o: V, d: V, far: f32, mut f: impl FnMut(usize, f32, f32, f32) -> Then) {
        use std::arch::x86_64::*;
        let mut far = far;
        // A direction of nothing would give a number that is no number.
        let inv = d.map(|v| 1.0 / if v.abs() < 1e-9 { 1e-9f32.copysign(v) } else { v });
        let mut stack = [(0u32, 0u32, 0.0f32); 128]; let mut top = 1;
        while top > 0 {
            top -= 1;
            let (left, count, from) = stack[top];
            if from > far { continue; }
            if count > 0 {
                for i in left as usize..(left + count) as usize {
                    let t = &self.tris[i];
                    let p = cross(d, t.e2); let det = dot(t.e1, p);
                    if det.abs() < 1e-12 { continue; }
                    let k = 1.0 / det; let s = sub(o, t.a); let u = k * dot(s, p);
                    if u < -RIM || u > 1.0 + RIM { continue; }
                    let q = cross(s, t.e1); let v = k * dot(d, q);
                    if v < -RIM || u + v > 1.0 + RIM { continue; }
                    let w = k * dot(t.e2, q);
                    // Rays start clear of their own surface, so even the nearest hit counts:
                    // one that starts in a corner must not pass the wall beside it.
                    if w > 0.0 && w < far { match f(i, w, u, v) { Then::Far(t) => far = t, Then::Stop => return } }
                }
                continue;
            }
            let n = &self.nodes[left as usize];
            let mut near = [0.0f32; 4];
            // Every x86-64 processor has these.
            let mut open = unsafe {
                let mut a = _mm_setzero_ps(); let mut b = _mm_set1_ps(far);
                for k in 0..3 {
                    let (p, m) = (_mm_set1_ps(o[k]), _mm_set1_ps(inv[k]));
                    let u = _mm_mul_ps(_mm_sub_ps(_mm_loadu_ps(n.lo[k].as_ptr()), p), m); let v = _mm_mul_ps(_mm_sub_ps(_mm_loadu_ps(n.hi[k].as_ptr()), p), m);
                    a = _mm_max_ps(a, _mm_min_ps(u, v)); b = _mm_min_ps(b, _mm_max_ps(u, v));
                }
                _mm_storeu_ps(near.as_mut_ptr(), a);
                _mm_movemask_ps(_mm_cmple_ps(a, b)) as u32
            };
            // The farthest goes on the pile first.
            let start = top;
            while open != 0 {
                let i = open.trailing_zeros() as usize; open &= open - 1;
                if n.lo[0][i] > n.hi[0][i] { continue; }
                let e = (n.left[i], n.count[i], near[i]); let mut k = top;
                while k > start && stack[k - 1].2 < e.2 { stack[k] = stack[k - 1]; k -= 1; }
                stack[k] = e; top += 1;
            }
        }
    }

    /// Where a ray landed. By rounding that may lie beyond the wall at whose foot
    /// it is, and one such ray in millions brought the sun into a shut room.
    pub fn landing(&self, h: &Hit, o: V, d: V) -> V { self.tris[h.tri].within(add(o, mul(d, h.t))) }

    pub fn hit(&self, o: V, d: V, far: f32) -> Option<Hit> {
        let mut best = Hit { t: far, tri: usize::MAX, u: 0.0, v: 0.0 };
        self.along(o, d, far, |tri, t, u, v| { best = Hit { t, tri, u, v }; Then::Far(t) });
        if best.tri == usize::MAX { None } else { Some(best) }
    }

    /// The first frosted pane on the way, whatever stands before it: how far, and
    /// the light it sends this way, day and lamp.
    pub fn frost_ahead(&self, o: V, d: V) -> Option<(f32, [V; 2])> {
        if self.frost.is_empty() { return None; }
        let mut best = (f32::MAX, 0);
        self.along(o, d, 600.0, |tri, t, _, _| if self.mats[self.tris[tri].mat as usize].spread { best = (t, tri); Then::Far(t) } else { Then::Far(best.0.min(600.0)) });
        if best.0 == f32::MAX { None } else { Some((best.0, self.frost_on(best.1, d))) }
    }
    pub fn frost_on(&self, tri: usize, d: V) -> [V; 2] { self.frost[tri][(dot(self.tris[tri].n, d) > 0.0) as usize] }
    /// Whether a pane `t` away can be seen and has the sky behind it, or is frosted.
    pub fn way_open(&self, o: V, d: V, t: f32) -> bool {
        let some = |far: f32| { let c = self.clear(o, d, far); c[0] + c[1] + c[2] > 0.0 };
        match self.frost_ahead(o, d) { Some((stop, _)) => t <= stop + 0.003 && some(stop - 0.001), None => some(600.0) }
    }

    /// Light that survives between two points, coloured by any glass crossed. None
    /// goes straight through a frosted pane.
    pub fn clear(&self, o: V, d: V, far: f32) -> V {
        let mut left = [1.0; 3]; let mut panes = [-1.0f32; 8]; let mut many = 0;
        self.along(o, d, far, |tri, t, _, _| {
            let m = &self.mats[self.tris[tri].mat as usize];
            if !m.glass || m.spread { left = [0.0; 3]; return Then::Stop; }
            // A pane drawn from both sides is one pane.
            if !panes.iter().any(|p| (p - t).abs() < 1e-3) { left = had(left, m.pass); panes[many % 8] = t; many += 1; }
            Then::Far(far)
        });
        left
    }
}
