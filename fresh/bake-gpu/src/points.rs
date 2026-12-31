// What the light on the points needs besides rays. Taken over from
// fresh/bake/src/points.rs, where the rest of it is.
use super::*;
use std::sync::atomic::{AtomicUsize, Ordering};
use super::read::Draft;

#[derive(Clone, Copy)]
pub struct Lit { pub day: V, pub lamp: V, pub soft_day: V, pub soft_lamp: V, pub buried: f32, pub reach: f32, pub open: f32, pub tight: f32, pub spread: [f32; 2] }
// `open` below nothing: not asked, outside the boxes of a trial.
pub const DARK: Lit = Lit { day: [0.0; 3], lamp: [0.0; 3], soft_day: [0.0; 3], soft_lamp: [0.0; 3], buried: 0.0, reach: 0.0, open: -1.0, tight: 0.0, spread: [0.0; 2] };

/// Runs `f` over 0..n on all hands and keeps the order.
pub fn all<T: Send>(n: usize, f: impl Fn(usize) -> T + Sync) -> Vec<T> {
    const CHUNK: usize = 256;
    let next = AtomicUsize::new(0);
    let mut parts: Vec<(usize, Vec<T>)> = std::thread::scope(|scope| {
        let hands: Vec<_> = (0..hands()).map(|_| scope.spawn(|| {
            let mut done = vec![];
            loop {
                let a = next.fetch_add(CHUNK, Ordering::Relaxed);
                if a >= n { return done; }
                done.push((a, (a..(a + CHUNK).min(n)).map(&f).collect::<Vec<_>>()));
            }
        })).collect();
        hands.into_iter().flat_map(|h| h.join().unwrap()).collect()
    });
    parts.sort_by_key(|p| p.0);
    parts.into_iter().flat_map(|p| p.1).collect()
}

/// Points sorted by the small box they lie in.
pub struct Boxes { side: f32, keys: Vec<u64>, pub order: Vec<u32> }
impl Boxes {
    /// The same order for the card: where each column of boxes begins, and how
    /// high the box of each point is. Also the first column and how many.
    pub fn columns(&self, pos: &[V]) -> ([i32; 2], [u32; 2], Vec<u32>, Vec<i32>) {
        if self.order.is_empty() { return ([0; 2], [0; 2], vec![0], vec![]); }
        let of = |i: u32, k: usize| (pos[i as usize][k] / self.side).floor() as i32;
        let (mut lo, mut hi) = ([i32::MAX; 2], [i32::MIN; 2]); for &i in &self.order { for k in 0..2 { let v = of(i, k); lo[k] = lo[k].min(v); hi[k] = hi[k].max(v); } }
        let dim = [0, 1].map(|k| (hi[k] - lo[k] + 1) as u32); let mut start = vec![0u32; (dim[0] * dim[1]) as usize + 1];
        for &i in &self.order { start[((of(i, 0) - lo[0]) as u32 * dim[1] + (of(i, 1) - lo[1]) as u32) as usize + 1] += 1; }
        for i in 1..start.len() { start[i] += start[i - 1]; }
        (lo, dim, start, self.order.iter().map(|&i| of(i, 2)).collect())
    }
    fn key(c: [i32; 3]) -> u64 { let k = |v: i32| (v + (1 << 20)) as u64 & 0x1f_ffff; k(c[0]) << 42 | k(c[1]) << 21 | k(c[2]) }
    pub fn new(side: f32, pos: &[V], of: impl Iterator<Item = u32>) -> Boxes {
        let mut list: Vec<(u64, u32)> = of.map(|i| (Self::key(pos[i as usize].map(|v| (v / side).floor() as i32)), i)).collect();
        list.sort_unstable();
        Boxes { side, keys: list.iter().map(|v| v.0).collect(), order: list.iter().map(|v| v.1).collect() }
    }
    /// Every point within `reach` of `p` along each axis, and some more.
    fn around(&self, p: V, reach: f32, mut f: impl FnMut(u32)) {
        let lo = p.map(|v| ((v - reach) / self.side).floor() as i32); let hi = p.map(|v| ((v + reach) / self.side).floor() as i32);
        for x in lo[0]..=hi[0] { for y in lo[1]..=hi[1] {
            // Boxes that follow each other in z follow each other in the list.
            let (a, b) = (Self::key([x, y, lo[2]]), Self::key([x, y, hi[2]]));
            let mut k = self.keys.partition_point(|&v| v < a);
            while k < self.keys.len() && self.keys[k] <= b { f(self.order[k]); k += 1; }
        } }
    }
}

/// Points that lie in one place and face one way are one point. Two sheets
/// that meet there then have the same light, and no edge shows between them.
pub fn same(d: &Draft) -> Vec<u32> {
    let near = 0.0006; let boxes = Boxes::new(0.02, &d.pos, 0..d.lit as u32);
    all(d.lit, |i| {
        let mut first = i as u32;
        boxes.around(d.pos[i], near, |j| if j < first { let e = sub(d.pos[j as usize], d.pos[i]); if dot(e, e) < near * near && dot(d.nrm[j as usize], d.nrm[i]) > 0.999 { first = j; } });
        first
    })
}

/// For a point at the rim of its sheet: the way in from there and how far the
/// middle of the nearest triangle is. The first half of `stands`; the rest of
/// it needs rays.
pub fn ways_in(d: &Draft, first: &[u32]) -> Vec<Option<(V, f32)>> {
    let mut sum = vec![([0.0f32; 3], 0.0f32, f32::MAX); d.lit];
    for t in d.idx.chunks(3) {
        if t.iter().any(|&i| i as usize >= d.lit) { continue; }
        let m = mul(add(add(d.pos[t[0] as usize], d.pos[t[1] as usize]), d.pos[t[2] as usize]), 1.0 / 3.0);
        for k in 0..3 {
            let at = d.pos[t[k] as usize]; let (a, b) = (sub(d.pos[t[(k + 1) % 3] as usize], at), sub(d.pos[t[(k + 2) % 3] as usize], at));
            let (la, lb) = (dot(a, a).sqrt(), dot(b, b).sqrt()); if la < 1e-6 || lb < 1e-6 { continue; }
            // By the angle the triangle takes up here: a whole round gives nothing.
            let angle = (dot(a, b) / (la * lb)).clamp(-1.0, 1.0).acos(); let to = add(mul(a, 1.0 / la), mul(b, 1.0 / lb));
            if dot(to, to) < 1e-8 { continue; }
            let s = &mut sum[first[t[k] as usize] as usize]; let e = sub(m, at);
            s.0 = add(s.0, mul(unit(to), 2.0 * (angle * 0.5).sin())); s.1 += angle; s.2 = s.2.min(dot(e, e).sqrt());
        }
    }
    let mut ways: Vec<Option<(V, f32)>> = sum.iter().zip(&d.nrm).map(|(s, &n)| { let flat = sub(s.0, mul(n, dot(s.0, n))); if s.1 <= 0.0 || dot(flat, flat) < 0.09 { None } else { Some((unit(flat), s.2)) } }).collect();
    // Never past the middle of its own strip. The side of a door's opening is .03 deep
    // with the panel half way: from the hall's edge the way out of the moulding led
    // through the panel, and the edge shone with the daylight of the room behind it.
    for t in d.idx.chunks(3) {
        if t.iter().any(|&i| i as usize >= d.lit) { continue; }
        for k in 0..3 {
            let Some((way, size)) = &mut ways[first[t[k] as usize] as usize] else { continue };
            let at = d.pos[t[k] as usize]; let (a, b) = (sub(d.pos[t[(k + 1) % 3] as usize], at), sub(d.pos[t[(k + 2) % 3] as usize], at));
            // The way as so much of a and so much of b; where they add up to 1 it leaves the triangle.
            let (aa, ab, bb, wa, wb) = (dot(a, a), dot(a, b), dot(b, b), dot(*way, a), dot(*way, b)); let of = aa * bb - ab * ab; if of <= 1e-6 * aa * bb { continue; }
            let (u, v) = ((wa * bb - wb * ab) / of, (wb * aa - wa * ab) / of); if u * aa.sqrt() < -0.01 || v * bb.sqrt() < -0.01 || u + v <= 0.0 { continue; }
            *size = size.min(0.75 / (u + v));
        }
    }
    ways
}

/// How far off the next points of the same sheet are, on the whole.
pub fn steps(d: &Draft, first: &[u32]) -> Vec<f32> {
    let mut sum = vec![(0.0f32, 0.0f32); d.lit];
    for t in d.idx.chunks(3) {
        if t.iter().any(|&i| i as usize >= d.lit) { continue; }
        for k in 0..3 { for to in [t[(k + 1) % 3], t[(k + 2) % 3]] {
            let e = sub(d.pos[to as usize], d.pos[t[k] as usize]); let s = &mut sum[first[t[k] as usize] as usize];
            s.0 += dot(e, e).sqrt(); s.1 += 1.0;
        } }
    }
    sum.iter().map(|s| s.0 / s.1.max(1.0)).collect()
}

/// What a lamp is worth beside daylight: LAMPS of ship/daylight.mjs.
const LAMPS: f32 = 1.25e-4;

/// How many rays a point needs in the second round. A ceiling lit by a patch of
/// sun on the floor is found by one ray in a hundred, and so it was cloudy with
/// a number of rays that is plenty for a wall. What the first round saw, here
/// and close by, tells how far single rays differ; with the neighbours that
/// will share their light the error is to stay under `fine` hundredths. It is
/// settled before the second round begins: to stop when it looks good would
/// leave out just the rare bright rays, and make the place too dark.
pub struct Need<'a> { pub knobs: &'a Knobs, pub fine: usize, pub most: usize, pub step: &'a [f32], pub d: &'a Draft, pub boxes: &'a Boxes, pub at: &'a [u32], pub some: &'a [Lit] }
impl Need<'_> { pub fn rays(&self, i: usize, rays: usize) -> usize {
    let (s, d, boxes, at, some, fine, times) = (self, self.d, self.boxes, self.at, self.some, self.fine, self.most);
    if times <= 1 { return rays; }
    let g = &some[at[i] as usize]; let (p, n) = (d.pos[i], d.nrm[i]);
    let share = (g.reach * s.knobs.share as f32 / 100.0).max(s.step[i] * s.knobs.next as f32 / 100.0).clamp(0.02, 0.7);
    let wide = share.max(s.step[i] * 2.5).min(1.0);
    let (mut light, mut spread, mut sum, mut mates) = ([0.0f32; 2], [0.0f32; 2], 0.0f32, 0.0f32);
    boxes.around(p, wide, |j| {
        let g = &some[at[j as usize] as usize]; let e = sub(d.pos[j as usize], p); let d2 = dot(e, e);
        if d2 >= wide * wide || g.buried > 0.3 || dot(d.nrm[j as usize], n) < 0.96 || dot(e, n).abs() > 0.02 + 0.1 * d2.sqrt() { return; }
        for (k, c) in [g.soft_day, g.soft_lamp].iter().enumerate() { light[k] += c[0] + c[1] + c[2]; spread[k] += g.spread[k]; }
        sum += 1.0; mates += (1.0 - d2.sqrt() / share).max(0.0);
    });
    if sum < 1.0 { return rays; }
    // Points a hand apart or less even each other out, and what is left there is
    // grain, no cloud. By day the lamps burn too, so a trace of daylight in a
    // lamplit room is not worth rays; nor is a place no lamp reaches.
    let fine = fine as f32 / 100.0; let (day, lamp) = (light[0] / sum, light[1] / sum);
    let seen = [day / (day + lamp * LAMPS).max(1e-9), 1.0]; let least = [1e-7, 1e-3];
    let most = (0..2).map(|k| { let mean = light[k] / sum; if mean < least[k] { 0.0 } else { spread[k] / sum * (seen[k] / (mean * fine)).powi(2) } }).fold(0.0, f32::max);
    let open = ((s.step[i] - 0.05) / 0.1).clamp(0.0, 1.0); let top = 1.0 + (times as f32 - 1.0) * open;
    (((most / mates.clamp(1.0, 24.0)) as usize).max(rays)).min((rays as f32 * top) as usize)
} }

/// Fills the points inside solids, and gives points in one place one light.
/// A sheet built twice, once for each side, is drawn twice, and the page may
/// show the back one. If that looks only into a narrow hollow, it takes the
/// light of the front, but only if the points next to it are in the hollow too:
/// else that light would run out over an open wall.
/// `over`: points that look from outside their own sheet, for all of it near them is
/// covered. From there one may see the room of the sheet or the next one, and the
/// points beside it may be of either. So both are asked and the darker holds: too
/// little light in a joint is a shade, too much a bright line.
pub fn settle(d: &Draft, got: &mut [Lit], first: &[u32], over: &[bool], covered: bool) -> usize {
    let seen: Vec<(usize, Lit)> = (0..d.lit).filter(|&i| over[i] && first[i] as usize == i && got[i].open >= 0.0 && got[i].buried <= 0.5).map(|i| (i, got[i])).collect();
    for &(i, _) in &seen { got[i].buried = 1.0; }
    let mut shut: Vec<bool> = got.iter().map(|g| g.tight > 0.85).collect();
    if covered {
        let tight = shut.clone();
        for t in d.idx.chunks(3) {
            if t.iter().any(|&i| i as usize >= d.lit) { continue; }
            let own = [0, 1, 2].map(|k| first[t[k] as usize] as usize);
            if own.iter().any(|&i| !tight[i]) { for i in own { shut[i] = false; } }
        }
    }
    let hidden = got.iter().filter(|g| g.buried > 0.5).count();
    let first = &apart(d, got, first)[..];
    unbury(d, got, first, covered);
    let bright = |c: &V| c.iter().sum::<f32>();
    for (i, own) in seen {
        let g = got[i]; if g.buried > 0.5 { got[i] = own; continue; } // nothing beside it to ask
        got[i] = Lit { day: if bright(&own.day) < bright(&g.day) { own.day } else { g.day }, lamp: if bright(&own.lamp) < bright(&g.lamp) { own.lamp } else { g.lamp }, ..own };
    }
    if covered {
        let near = 0.0006; let boxes = Boxes::new(0.02, &d.pos, (0..d.lit as u32).filter(|&i| first[i as usize] == i && got[i as usize].open >= 0.0));
        let total = |g: &Lit| g.day.iter().chain(&g.lamp).sum::<f32>();
        let twins = all(d.lit, |i| {
            let mut twin = u32::MAX; if !shut[i] || first[i] as usize != i { return twin; }
            boxes.around(d.pos[i], near, |j| { let e = sub(d.pos[j as usize], d.pos[i]); if j < twin && dot(e, e) < near * near && dot(d.nrm[j as usize], d.nrm[i]) < -0.999 { twin = j; } });
            twin
        });
        for (i, &j) in twins.iter().enumerate() { if j != u32::MAX && total(&got[j as usize]) > total(&got[i]) { got[i] = got[j as usize]; } }
    }
    for i in 0..d.lit { if first[i] as usize != i { got[i] = got[first[i] as usize]; } }
    hidden
}

/// Walls of two rooms that end in one place, inside the partition between them,
/// are not one point there. The whole story stands in fresh/bake/src/points.rs.
fn apart(d: &Draft, got: &mut [Lit], first: &[u32]) -> Vec<u32> {
    let shut: Vec<bool> = got.iter().map(|g| g.buried > 0.1).collect();
    let mut up: Vec<u32> = (0..first.len() as u32).collect();
    fn top(up: &mut [u32], mut i: u32) -> u32 { while up[i as usize] != i { up[i as usize] = up[up[i as usize] as usize]; i = up[i as usize]; } i }
    let lit = |t: &[u32]| t.iter().all(|&i| (i as usize) < d.lit);
    for t in d.idx.chunks(3).filter(|t| lit(t)) {
        let mut one = u32::MAX;
        for &i in t { let i = first[i as usize]; if !shut[i as usize] { let i = top(&mut up, i); if one == u32::MAX { one = i; } else { let (a, b) = (one.min(i), one.max(i)); up[b as usize] = a; one = a; } } }
    }
    let mut sheet = vec![u32::MAX; first.len()];
    for t in d.idx.chunks(3).filter(|t| lit(t)) {
        let Some(&i) = t.iter().find(|&&i| !shut[first[i as usize] as usize]) else { continue }; let of = top(&mut up, first[i as usize]);
        for &i in t { if shut[first[i as usize] as usize] { sheet[i as usize] = sheet[i as usize].min(of); } }
    }
    // Where a triangle has no open corner, as in the last corner under a ceiling,
    // from corner to corner within the sheet.
    for _ in 0..8 {
        let mut more = false;
        for t in d.idx.chunks(3).filter(|t| lit(t)) {
            let of = t.iter().map(|&i| sheet[i as usize]).min().unwrap(); if of == u32::MAX { continue; }
            for &i in t { if shut[first[i as usize] as usize] && sheet[i as usize] == u32::MAX { sheet[i as usize] = of; more = true; } }
        }
        if !more { break; }
    }
    let mut firsts = std::collections::HashMap::new();
    (0..first.len()).map(|i| {
        let f = first[i]; if !shut[f as usize] { return f; }
        let own = *firsts.entry((f, sheet[i])).or_insert(i as u32);
        got[own as usize] = got[f as usize]; own
    }).collect()
}

/// A point inside another solid sees nothing. Let it take the light of its
/// neighbours, so that no dark stain spreads from it. A point behind a mirror or
/// above a ceiling is truly dark, but the next points may be a metre off, and
/// then the page draws its dark right across the open wall. So, if `covered`,
/// the more a point is shut in by things much nearer than the next points, the
/// more it takes from them; never less light than it has.
/// Only from such as face its own way, more or less: those that look the other way
/// are on the far side of the door or wall, in another light. On narrow strips, as in
/// mouldings, the next point of the strip itself is often there too, so first come
/// the free points close by, of whatever sheet. Not on wide ones: what lies close to
/// the end of a wall inside a partition may be the wall of the next room.
fn unbury(d: &Draft, got: &mut [Lit], first: &[u32], covered: bool) {
    let mut part: Vec<f32> = got.iter().map(|g| if g.buried > 0.5 { 1.0 } else if covered && g.open >= 0.0 { 0.85 * ((0.35 - g.open) / 0.2).clamp(0.0, 1.0) } else { 0.0 }).collect();
    let mut edges: Vec<(u32, u32)> = d.idx.chunks(3).filter(|t| t.iter().all(|&i| (i as usize) < d.lit)).flat_map(|t| {
        let t = [0, 1, 2].map(|k| first[t[k] as usize]);
        [(t[0], t[1]), (t[1], t[2]), (t[2], t[0]), (t[1], t[0]), (t[2], t[1]), (t[0], t[2])]
    }).filter(|&(a, b)| a != b && part[a as usize] > 0.0 && got[b as usize].open >= 0.0).collect();
    edges.sort_unstable(); edges.dedup();
    let filled = |got: &[Lit], a: usize, c: f32, (day, lamp, sum): (V, V, f32)| {
        let mix = |own: V, of: V| { let of = mul(of, 1.0 / sum); if c >= 1.0 { of } else { [0, 1, 2].map(|k| own[k] + (of[k] - own[k]).max(0.0) * c) } };
        Lit { day: mix(got[a].day, day), lamp: mix(got[a].lamp, lamp), buried: 0.0, open: 1.0, ..DARK }
    };
    let close = Boxes::new(0.05, &d.pos, (0..d.lit as u32).filter(|&i| first[i as usize] == i && part[i as usize] <= 0.0 && got[i as usize].open >= 0.0));
    let strips: Vec<&[(u32, u32)]> = edges.chunk_by(|a, b| a.0 == b.0).collect();
    let near: Vec<Option<Lit>> = all(strips.len(), |s| {
        let a = strips[s][0].0 as usize; let (p, n) = (d.pos[a], d.nrm[a]); let (mut next, mut free) = (f32::MAX, 0.1f32);
        for &(_, b) in strips[s] { let v = sub(d.pos[b as usize], p); let l = dot(v, v).sqrt(); if l > 0.001 { next = next.min(l); if part[b as usize] <= 0.0 && dot(d.nrm[b as usize], n) > 0.3 { free = free.min(l); } } }
        if next > 0.15 { return None; }
        let reach = free * 0.5; let (mut day, mut lamp, mut sum) = ([0.0; 3], [0.0; 3], 0.0);
        close.around(p, reach, |b| {
            let b = b as usize; let v = sub(d.pos[b], p); let l = dot(v, v); let face = dot(d.nrm[b], n); if l > reach * reach || face < 0.3 { return; }
            let w = face / (l * l).max(1e-9); day = add(day, mul(got[b].day, w)); lamp = add(lamp, mul(got[b].lamp, w)); sum += w;
        });
        if sum > 0.0 { Some(filled(got, a, part[a], (day, lamp, sum))) } else { None }
    });
    let firsts: Vec<usize> = strips.iter().map(|s| s[0].0 as usize).collect();
    for (a, l) in firsts.into_iter().zip(near) { if let Some(l) = l { got[a] = l; part[a] = 0.0; } }
    // Along the sheet, first from those that face the same way; what is left then may
    // take from the sides of a corner, but never from the back.
    for (rounds, least) in [(6, 0.3), (2, -0.3)] { for _ in 0..rounds {
        let mut new: Vec<(usize, Lit)> = vec![];
        for e in &strips {
            let a = e[0].0 as usize; let c = part[a]; if c <= 0.0 { continue; }
            let (mut day, mut lamp, mut sum) = ([0.0; 3], [0.0; 3], 0.0);
            for &(_, b) in *e {
                let b = b as usize; let face = dot(d.nrm[a], d.nrm[b]); if part[b] > 0.0 || face < least { continue; }
                // The near ones, and those that face the same way, count most.
                let v = sub(d.pos[b], d.pos[a]); let w = (0.05 + face.max(0.0)) / dot(v, v).max(1e-4);
                day = add(day, mul(got[b].day, w)); lamp = add(lamp, mul(got[b].lamp, w)); sum += w;
            }
            if sum > 0.0 { new.push((a, filled(got, a, c, (day, lamp, sum)))); }
        }
        if new.is_empty() { break; }
        for (a, l) in new { got[a] = l; part[a] = 0.0; }
    } }
}
