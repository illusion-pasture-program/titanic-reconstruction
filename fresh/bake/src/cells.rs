// Light kept on small patches of every surface, so that a ray that lands there
// need not ask the lamps again.
//
// A patch belongs to one side of one triangle and is at most SIDE long and
// wide, so light can never pass from one surface to another through it. It is
// filled the first time a ray lands on it. What it holds follows only from its
// number, never from which ray came first: every run gives the same light.
//
// A floor may run on below a partition. Each patch has one point that stands
// for it, and a ray uses the patch only if it sees that point from where it
// landed. Otherwise it asks the lamps itself.
use super::*;
use std::sync::atomic::AtomicU64;

pub const SIDE: f32 = 0.25;
/// Triangles smaller than this are taken as wholly on one side of any wall.
const TINY: f32 = 0.12;
const NONE: u64 = u64::MAX;

fn zeros(n: usize) -> Vec<AtomicU64> {
    // Pages that are never touched cost nothing.
    let v = std::mem::ManuallyDrop::new(vec![0u64; n]);
    unsafe { Vec::from_raw_parts(v.as_ptr() as *mut AtomicU64, v.len(), v.capacity()) }
}

pub fn pack(a: V, b: V) -> u64 {
    // An exponent of 1 is as good as black, and tells a dark patch from an empty one.
    let one = |c: V| { let mut e = rgbe(c); e[3] = e[3].max(1); u32::from_le_bytes(e) as u64 };
    one(a) | one(b) << 32
}
fn unpack(v: u64) -> (V, V) {
    let one = |v: u32| { let b = v.to_le_bytes(); let k = 2f32.powi(b[3] as i32 - 136); [b[0] as f32 * k, b[1] as f32 * k, b[2] as f32 * k] };
    (one(v as u32), one((v >> 32) as u32))
}

pub struct Cells { first: Vec<u32>, direct: Vec<AtomicU64>, near: Vec<AtomicU64> }

/// Where a ray landed.
#[derive(Clone, Copy)]
pub struct Spot { pub p: V, pub n: V, pub tri: usize, pub back: bool, pub u: f32, pub v: f32 }

#[derive(Clone, Copy)]
pub struct Patch { at: usize, pub p: V, small: bool }

/// Light that falls straight on a patch. `near` is the part of `lamp` that
/// comes from the group of lamps the patch lies close to, if there is one.
#[derive(Clone, Copy)]
pub struct Direct { pub day: V, pub lamp: V, pub near: V, pub group: Option<u32> }

fn counts(t: &Tri) -> (usize, usize) {
    let n = |e: V| (dot(e, e).sqrt() / SIDE).ceil().clamp(1.0, 4000.0) as usize;
    (n(t.e1), n(t.e2))
}

impl Cells {
    pub fn new(tris: &[Tri]) -> Cells {
        let mut first = Vec::with_capacity(tris.len()); let mut total = 0usize;
        for t in tris { first.push(total as u32); let (a, b) = counts(t); total += a * b * 2; }
        assert!(total < u32::MAX as usize, "too many patches");
        Cells { first, direct: zeros(total), near: zeros(total) }
    }
    /// How many patches there are, and how many were asked for.
    pub fn used(&self) -> (usize, usize) { (self.direct.len(), self.direct.iter().filter(|c| c.load(Ordering::Relaxed) != 0).count()) }
}

fn luck(i: usize, salt: u64) -> Rng {
    let mut r = Rng((i as u64 + 1).wrapping_mul(0x9E3779B97F4A7C15).wrapping_add(salt) | 1);
    for _ in 0..4 { r.next(); }
    r
}

/// A place on the patch, or none if it falls outside the triangle.
fn on(t: &Tri, back: bool, q: (usize, usize), of: (usize, usize), a: f32, b: f32) -> Option<V> {
    let (u, v) = ((q.0 as f32 + a) / of.0 as f32, (q.1 as f32 + b) / of.1 as f32);
    if u + v > 1.0 { return None; }
    let n = if back { mul(t.n, -0.004) } else { mul(t.n, 0.004) };
    // The middle of a patch as large as its triangle is the middle of the long
    // edge. Where that ran along the foot of a wall it saw what lay outside.
    Some(add(t.within(add(t.a, add(mul(t.e1, u), mul(t.e2, v)))), n))
}

impl Scene {
    fn place(&self, h: &Spot) -> (usize, (usize, usize), (usize, usize)) {
        let of = counts(&self.tris[h.tri]);
        let q = (((h.u * of.0 as f32) as usize).min(of.0 - 1), ((h.v * of.1 as f32) as usize).min(of.1 - 1));
        (self.cells.first[h.tri] as usize + (q.1 * of.0 + q.0) * 2 + h.back as usize, q, of)
    }

    /// The same landing, but read up to half a patch to the side. Over many rays
    /// that joins patches softly: one patch that got too much shows less.
    pub fn beside(&self, h: &Spot, r: &mut Rng) -> Spot {
        let of = counts(&self.tris[h.tri]); if of == (1, 1) { return *h; }
        let to = |v: f32, n: usize, r: &mut Rng| (v + (r.next() - 0.5) / n as f32).clamp(0.0, 1.0);
        let (u, v) = (to(h.u, of.0, r), to(h.v, of.1, r));
        if u + v > 1.0 { *h } else { Spot { u, v, ..*h } }
    }

    /// The patch a ray landed on, with the point that stands for it.
    pub fn patch(&self, h: &Spot) -> Option<Patch> {
        let (at, q, of) = self.place(h); let t = &self.tris[h.tri];
        let small = dot(t.e1, t.e1) < TINY * TINY;
        // The middle if it lies in the triangle, or else one of a few others.
        const TRY: [(f32, f32); 6] = [(0.5, 0.5), (0.3, 0.3), (0.6, 0.15), (0.15, 0.6), (0.12, 0.12), (0.03, 0.03)];
        TRY.iter().find_map(|&(a, b)| on(t, h.back, q, of, a, b)).map(|p| Patch { at, p, small })
    }

    /// Whether the patch may speak for the place where the ray landed.
    pub fn speaks(&self, h: &Spot, c: &Patch) -> bool {
        if c.small { return true; }
        let d = sub(c.p, h.p); let far = dot(d, d).sqrt();
        far < 0.01 || !self.blocked(h.p, mul(d, 1.0 / far), far)
    }

    /// Light straight from lamps, side lights and the sun, over the patch.
    pub fn direct_on(&self, h: &Spot, c: &Patch) -> Direct {
        let k = c.at; let got = self.cells.direct[k].load(Ordering::Relaxed);
        if got != 0 {
            let (day, lamp) = unpack(got); let near = self.cells.near[k].load(Ordering::Acquire);
            if near == NONE { return Direct { day, lamp, near: [0.0; 3], group: None }; }
            if near != 0 { return Direct { day, lamp, near: unpack(near >> 32).0, group: Some(near as u32 - 1) }; }
        }
        let t = &self.tris[h.tri]; let (_, q, of) = self.place(h); let mut r = luck(k, 11);
        let group = self.group_near(c.p);
        let (mut day, mut lamp, mut near, mut n) = ([0.0; 3], [0.0; 3], [0.0; 3], 0);
        let many = if c.small { 2 } else { 5 };
        for i in 0..many {
            let p = if i == 0 { c.p } else {
                let (a, b) = if of == (1, 1) { let (a, b) = (r.next(), r.next()); if a + b > 1.0 { (1.0 - a, 1.0 - b) } else { (a, b) } } else { (((i - 1) % 2) as f32 / 2.0 + r.next() / 2.0, ((i - 1) / 2) as f32 / 2.0 + r.next() / 2.0) };
                let Some(p) = on(t, h.back, q, of, a, b) else { continue; };
                let d = sub(p, c.p); let far = dot(d, d).sqrt();
                if !c.small && far > 0.01 && self.blocked(c.p, mul(d, 1.0 / far), far) { continue; }
                p
            };
            let g = self.direct_at(p, h.n, 3, group, &mut r);
            day = add(day, g.day); lamp = add(lamp, g.lamp); near = add(near, g.near); n += 1;
        }
        let f = 1.0 / n as f32; let (day, lamp, near) = (mul(day, f), mul(lamp, f), mul(near, f));
        let kept = match group { Some(g) => pack(near, near) << 32 | (g + 1) as u64, None => NONE };
        let whole = pack(day, lamp);
        self.cells.near[k].store(kept, Ordering::Release); self.cells.direct[k].store(whole, Ordering::Release);
        // As it will be read again, so that the first ray gets the same as the last.
        let (day, lamp) = unpack(whole);
        Direct { day, lamp, near: if group.is_some() { unpack(kept >> 32).0 } else { [0.0; 3] }, group }
    }

    /// Light that comes to this place by way of other surfaces, and from the
    /// sky: what the first round found on a corner of the triangle, the nearer
    /// the likelier, if that corner can be seen from here. Between many rays
    /// that is the light between the corners, just as the page draws it.
    pub fn round_at(&self, h: &Spot, r: &mut Rng) -> Option<(V, V)> {
        if h.back { return None; }
        let t = &self.tris[h.tri]; let x = r.next();
        let i = t.at[if x < h.u { 1 } else if x < h.u + h.v { 2 } else { 0 }] as usize;
        let known = *self.known.get(i)?; if known == 0 { return None; }
        if dot(t.e1, t.e1) > TINY * TINY {
            let d = sub(self.from[i], h.p); let far = dot(d, d).sqrt();
            if far > 0.02 && self.blocked(h.p, mul(d, 1.0 / far), far) { return None; }
        }
        Some(unpack(known))
    }

    /// Straight light at one point, from `most` lamps chosen by what they could
    /// give, or from all of them if they are no more than that.
    pub fn direct_at(&self, p: V, n: V, most: usize, group: Option<u32>, r: &mut Rng) -> Direct {
        let mut g = Direct { day: self.sunlight(p, n, r), lamp: [0.0; 3], near: [0.0; 3], group };
        g.day = add(g.day, self.through_windows(p, n, most, r).0);
        let (bulbs, holes, ..) = self.seen.at(self, p);
        if !holes.is_empty() {
            let k = ((r.next() * holes.len() as f32) as usize).min(holes.len() - 1);
            g.day = add(g.day, mul(self.one_port(&self.ports[holes[k] as usize], p, n, r), holes.len() as f32));
        }
        let give = |k: u32| { let l = &self.lamps[k as usize]; let q = sub(l.p, p); let w = (l.color[0] + l.color[1]) / dot(q, q).max(0.3); if w < 1e-5 || dot(q, n) <= -l.radius { 0.0 } else { w } };
        let total: f32 = bulbs.iter().map(|&k| give(k)).sum();
        if total <= 0.0 { return g; }
        let mut put = |k: u32, f: f32, r: &mut Rng| {
            let c = mul(self.one_lamp(&self.lamps[k as usize], p, n, r), f);
            g.lamp = add(g.lamp, c);
            if group == Some(self.lamps[k as usize].group) { g.near = add(g.near, c); }
        };
        if bulbs.len() <= most { for &k in bulbs { if give(k) > 0.0 { put(k, 1.0, r); } } return g; }
        // Evenly spaced along the sum of what they could give: a strong lamp is
        // never left out, a weak one is asked as seldom as it deserves.
        let step = total / most as f32; let mut next = r.next() * step; let mut sum = 0.0;
        for &k in bulbs { let w = give(k); sum += w; while next < sum && w > 0.0 { put(k, step / w, r); next += step; } }
        g
    }
}
