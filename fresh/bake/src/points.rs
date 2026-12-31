// The light on every point: worked out place by place, then cleaned.
//
// Straight light (from lamps, side lights) and light that comes round by way
// of other surfaces are kept apart. Straight light has sharp edges that must
// stay and hardly any noise. The rest is soft by nature and has all the noise,
// so only that is shared between neighbours.
use super::*;
use super::read::Draft;

#[derive(Clone, Copy)]
pub struct Lit { pub day: V, pub lamp: V, soft_day: V, soft_lamp: V, pub buried: f32, reach: f32, open: f32, tight: f32, spread: [f32; 2] }
// `open` below nothing: not asked, outside the boxes of a trial.
const DARK: Lit = Lit { day: [0.0; 3], lamp: [0.0; 3], soft_day: [0.0; 3], soft_lamp: [0.0; 3], buried: 0.0, reach: 0.0, open: -1.0, tight: 0.0, spread: [0.0; 2] };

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
struct Boxes { side: f32, keys: Vec<u64>, order: Vec<u32> }
impl Boxes {
    fn key(c: [i32; 3]) -> u64 { let k = |v: i32| (v + (1 << 20)) as u64 & 0x1f_ffff; k(c[0]) << 42 | k(c[1]) << 21 | k(c[2]) }
    fn new(side: f32, pos: &[V], of: impl Iterator<Item = u32>) -> Boxes {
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
fn same(d: &Draft) -> Vec<u32> {
    let near = 0.0006; let boxes = Boxes::new(0.02, &d.pos, 0..d.lit as u32);
    all(d.lit, |i| {
        let mut first = i as u32;
        boxes.around(d.pos[i], near, |j| if j < first { let e = sub(d.pos[j as usize], d.pos[i]); if dot(e, e) < near * near && dot(d.nrm[j as usize], d.nrm[i]) > 0.999 { first = j; } });
        first
    })
}

/// From where each point looks: a hair above its surface, and if it lies at
/// the rim of its sheet, up to a centimetre in from there. A point in the very
/// corner of a room would else look along two walls, through one or not. If it
/// is inside another solid there (the web of a beam between its flanges, a
/// panel behind its frame), it goes on in until it is out, or gives up. The second
/// list tells which look from outside their own sheet: see `settle`.
fn stands(s: &Scene, d: &Draft, first: &[u32]) -> (Vec<V>, Vec<bool>) {
    let scene = s;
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
    // Never past the middle of its own strip. The side of a door's opening is .03 deep
    // with the panel half way: from the hall's edge the way out of the moulding led
    // through the panel, and the edge shone with the daylight of the room behind it.
    let ways: Vec<Option<V>> = sum.iter().zip(&d.nrm).map(|(s, &n)| { let flat = sub(s.0, mul(n, dot(s.0, n))); if s.1 <= 0.0 || dot(flat, flat) < 0.09 { None } else { Some(unit(flat)) } }).collect();
    for t in d.idx.chunks(3) {
        if t.iter().any(|&i| i as usize >= d.lit) { continue; }
        for k in 0..3 {
            let f = first[t[k] as usize] as usize; let Some(way) = ways[f] else { continue };
            let at = d.pos[t[k] as usize]; let (a, b) = (sub(d.pos[t[(k + 1) % 3] as usize], at), sub(d.pos[t[(k + 2) % 3] as usize], at));
            // The way as so much of a and so much of b; where they add up to 1 it leaves the triangle.
            let (aa, ab, bb, wa, wb) = (dot(a, a), dot(a, b), dot(b, b), dot(way, a), dot(way, b)); let of = aa * bb - ab * ab; if of <= 1e-6 * aa * bb { continue; }
            let (u, v) = ((wa * bb - wb * ab) / of, (wb * aa - wa * ab) / of); if u * aa.sqrt() < -0.01 || v * bb.sqrt() < -0.01 || u + v <= 0.0 { continue; }
            sum[f].2 = sum[f].2.min(0.75 / (u + v));
        }
    }
    all(d.lit, |i| {
        let (p, n) = (d.pos[i], d.nrm[i]); let s = &sum[i]; let up = add(p, mul(n, 0.006));
        let flat = sub(s.0, mul(n, dot(s.0, n))); if s.1 <= 0.0 || dot(flat, flat) < 0.09 { return (up, false); }
        let at = |far: f32| add(up, mul(unit(flat), far)); let least = (s.2 * 0.25).min(0.01);
        if !inside(scene, at(least), n) { return (at(least), false); }
        if let Some(o) = [0.02f32, 0.04, 0.08].iter().map(|&far| at(far.min(s.2 * 0.6))).find(|&o| !inside(scene, o, n)) { return (o, false); }
        // Covered all along its own half: the edge of a door's stile that comes a few
        // millimetres out of the moulding is seen only there, so it looks from there. Not
        // from a gap within the wall or behind the moulding, where all is dark; and not on
        // a wide sheet: from the covered end of a wall it looked out of the room.
        let own = at(-0.006); if s.2 < 0.036 && !inside(scene, own, n) && roomy(scene, own, n) { (own, true) } else { (at(least), false) }
    }).into_iter().unzip()
}

/// Whether most rays from here go further than a hand's breadth.
fn roomy(s: &Scene, o: V, n: V) -> bool {
    let mut r = Rng(1);
    (0..16).filter(|&i| { let d = lobe(n, &mut r, i, 16, (0.31, 0.17)); s.hit(o, d, 0.08).is_some_and(|h| !s.mats[s.tris[h.tri].mat as usize].glass) }).count() <= 8
}

/// Whether most rays from here soon meet the back of something.
fn inside(s: &Scene, o: V, n: V) -> bool {
    let mut r = Rng(1); let backs = (0..16).filter(|&i| {
        let d = lobe(n, &mut r, i, 16, (0.31, 0.17));
        s.hit(o, d, 0.25).is_some_and(|h| { let t = &s.tris[h.tri]; !s.mats[t.mat as usize].glass && dot(t.n, d) > 0.0 })
    }).count();
    backs > 8
}

/// How far off the next points of the same sheet are, on the whole.
fn steps(d: &Draft, first: &[u32]) -> Vec<f32> {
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

/// Lamps that may reach a point: the strongest few by distance.
pub fn lamps_for(s: &Scene, p: V, n: V) -> Vec<usize> {
    let mut near: Vec<usize> = s.seen.at(s, add(p, mul(n, 0.006))).0.iter().map(|&k| k as usize).filter(|&k| {
        let d = sub(s.lamps[k].p, p); dot(d, d) < 256.0 && dot(d, n) > -0.2
    }).collect();
    let give = |k: usize| { let l = &s.lamps[k]; let d = sub(l.p, p); (l.color[0] + l.color[1]) / dot(d, d).max(0.2) };
    let most = near.iter().map(|&k| give(k)).fold(0.0, f32::max);
    near.retain(|&k| give(k) > most * 0.012);
    if near.len() > 28 { near.sort_by(|a, b| give(*b).partial_cmp(&give(*a)).unwrap()); near.truncate(28); }
    near
}

/// Light straight from lamps, side lights and windows.
fn straight(s: &Scene, p: V, from: V, n: V, l: &mut Lit, r: &mut Rng) {
    let near = lamps_for(s, p, n);
    let many = s.knobs.direct.max(if near.len() > 12 { 12usize } else if near.len() > 5 { 16 } else { 24 });
    for &k in &near {
        let (mut sum, mut lo, mut hi, mut asked) = ([0.0f32; 3], f32::MAX, 0.0f32, 0);
        // A lamp that is half hidden, by its own fitting say, is asked four times as often.
        while asked < many || (asked < many * 4 && lo < hi * 0.75) {
            let c = s.one_lamp(&s.lamps[k], from, n, r); let b = c[0] + c[1] + c[2];
            sum = add(sum, c); lo = lo.min(b); hi = hi.max(b); asked += 1;
        }
        l.lamp = add(l.lamp, mul(sum, 1.0 / asked as f32));
    }
    // Four times as many rays where some are stopped on the way.
    let few = s.knobs.panes; let (a, hidden, sent) = s.through_windows(from, n, few, r);
    if sent > 0 {
        let more = if hidden > 0 && hidden < sent { few * 3 } else { few };
        let b = s.through_windows(from, n, more, r).0; let all = (few + more) as f32;
        l.day = add(l.day, add(mul(a, few as f32 / all), mul(b, more as f32 / all)));
    }
    for &k in s.seen.at(s, from).1 {
        let h = &s.ports[k as usize]; let d = sub(h.p, p);
        if dot(d, d) > 144.0 || dot(d, n) < -0.3 || dot(d, h.n) > 0.0 { continue; }
        for _ in 0..6 { l.day = add(l.day, mul(s.one_port(h, from, n, r), 1.0 / 6.0)); }
    }
}

/// Light on all points. `trial`: boxes outside which nothing is lit.
pub fn light(s: &mut Scene, d: &Draft, rays: usize, trial: Option<&[f32]>, plain: bool) -> (Vec<Lit>, usize) {
    let first = same(d); let (from, over) = stands(s, d, &first); s.from = from; s.step = steps(d, &first); s.known = vec![0; d.lit];
    let within = |i: u32, more: f32| first[i as usize] == i && trial.is_none_or(|b| b.chunks(6).any(|b| (0..3).all(|k| d.pos[i as usize][k] >= b[k] - more && d.pos[i as usize][k] <= b[k + 3] + more)));
    let luck = |i: usize, salt: u64| { let mut r = Rng((i as u64 + 1).wrapping_mul(0x9E3779B97F4A7C15).wrapping_add(salt) | 1); for _ in 0..4 { r.next(); } r };
    let mut got = vec![DARK; d.lit];
    if plain {
        let own: Vec<u32> = (0..d.lit as u32).filter(|&i| within(i, 0.0)).collect();
        for (g, &i) in all(own.len(), |k| {
            let i = own[k] as usize; let g = plain::light(s, s.from[i], d.nrm[i], half(s, i), &lamps_for(s, d.pos[i], d.nrm[i]), rays, &mut luck(i, 0));
            Lit { day: g.0, lamp: g.1, buried: g.2, open: g.3, tight: g.4, ..DARK }
        }).iter().zip(&own) { got[i as usize] = *g; }
        let hidden = settle(d, &mut got, &first, &over, true);
        return (got, hidden);
    }
    // First round: few rays, each followed to its end. A trial also needs the
    // points a little outside its boxes, which light those within.
    let own: Vec<u32> = (0..d.lit as u32).filter(|&i| within(i, 3.0)).collect();
    // `rays` is a measure of time: 96 take what 96 took before there were rounds.
    let (rough, rays) = (if s.knobs.first > 0 { s.knobs.first } else { (rays / 2).max(8) }, rays * 2);
    let mut some = all(own.len(), |k| { let i = own[k] as usize; soft(s.gather(s.from[i], d.nrm[i], half(s, i), rough, false, &mut luck(i, 5))) });
    let boxes = Boxes::new(0.25, &d.pos, own.iter().copied());
    let mut at = vec![u32::MAX; d.lit]; for (k, &i) in own.iter().enumerate() { at[i as usize] = k as u32; }
    let clean = |s: &Scene, some: &mut Vec<Lit>| {
        let new = all(own.len(), |k| share(s, d, &boxes, &at, some, own[k] as usize, &some[k]));
        for (g, (a, b)) in some.iter_mut().zip(new) { g.soft_day = a; g.soft_lamp = b; }
    };
    let mut known = some.clone(); clean(s, &mut known);
    for (g, &i) in known.iter().zip(&own) { got[i as usize] = Lit { day: g.soft_day, lamp: g.soft_lamp, ..*g }; }
    settle(d, &mut got, &first, &over, false);
    s.known = got.iter().enumerate().map(|(i, g)| if g.buried > 0.5 || at[first[i] as usize] == u32::MAX { 0 } else { cells::pack(g.day, g.lamp) }).collect();
    // Second round: more rays, which read what the first left on every corner.
    // A point that is certainly inside something need not be asked again.
    let due = |k: usize| within(own[k], 0.0) && some[k].buried <= 0.65;
    let each = all(own.len(), |k| if due(k) { need(s, d, &boxes, &at, &some, own[k] as usize, rays) } else { 0 });
    if std::env::var("BAKE_TELL").is_ok() {
        // Where the rays go: by how far apart the points lie, and how much light there is.
        let mut row = std::collections::BTreeMap::<(i32, i32), (usize, usize)>::new();
        for (k, &e) in each.iter().enumerate().filter(|v| *v.1 > 0) {
            let l = some[k].soft_day.iter().sum::<f32>(); let c = row.entry(((s.step[own[k] as usize].max(1e-3).log2()).floor() as i32, if l > 0.0 { l.log10().floor() as i32 } else { -9 })).or_default();
            c.0 += 1; c.1 += e;
        }
        for (k, c) in row { println!("points {:.3} m apart, day about 1e{}: {} points, {:.1} times the rays, {:.1} % of all", 2f32.powi(k.0), k.1, c.0, c.1 as f32 / (c.0 * rays) as f32, c.1 as f32 * 100.0 / each.iter().sum::<usize>() as f32); }
        for fine in [8, 12, 16, 24] { for most in [3, 4, 6, 8] {
            let (sum, n) = all(own.len(), |k| if k % 16 == 0 && due(k) { (need_for(s, d, &boxes, &at, &some, own[k] as usize, rays, fine, most), 1) } else { (0, 0) }).iter().fold((0, 0), |a, v| (a.0 + v.0, a.1 + v.1));
            println!("fine {fine}, most {most}: {:.2} times", sum as f32 / (n * rays).max(1) as f32);
        } }
        println!("second round: {:.2} times the least number of rays", each.iter().sum::<usize>() as f32 / (each.iter().filter(|&&e| e > 0).count() * rays).max(1) as f32);
        if std::env::var("BAKE_TELL").unwrap() == "only" { std::process::exit(0); }
    }
    let new = all(own.len(), |k| {
        let i = own[k] as usize; let (p, n) = (d.pos[i], d.nrm[i]); let mut g = some[k];
        if !due(k) { return g; }
        let rays = each[k];
        let mut r = luck(i, 0); let b = soft(s.gather(s.from[i], n, half(s, i), rays, true, &mut r));
        let (u, v) = (rough as f32 * 0.4, rays as f32); let mix = |a: V, b: V| mul(add(mul(a, u), mul(b, v)), 1.0 / (u + v));
        g = Lit { soft_day: mix(g.soft_day, b.soft_day), soft_lamp: mix(g.soft_lamp, b.soft_lamp), ..b };
        straight(s, p, s.from[i], n, &mut g, &mut r); g
    });
    some = new; clean(s, &mut some);
    got.fill(DARK);
    for (g, &i) in some.iter().zip(&own) { if within(i, 0.0) { got[i as usize] = Lit { day: add(g.day, g.soft_day), lamp: add(g.lamp, g.soft_lamp), ..*g }; } }
    let hidden = settle(d, &mut got, &first, &over, true);
    // White cards held up in the ship, to measure by: BAKE_CARDS="x y z nx ny nz ...".
    // They shade nothing and nothing sees them.
    for (k, c) in std::env::var("BAKE_CARDS").unwrap_or_default().split_whitespace().map(|v| v.parse().unwrap()).collect::<Vec<f32>>().chunks_exact(6).enumerate() {
        let (p, n) = ([c[0], c[1], c[2]], unit([c[3], c[4], c[5]])); let mut r = luck(k, 9);
        let mut g = soft(s.gather(p, n, 1.0, 8192, true, &mut r)); for _ in 0..16 { let mut one = DARK; straight(s, p, p, n, &mut one, &mut r); g.day = add(g.day, mul(one.day, 1.0 / 16.0)); g.lamp = add(g.lamp, mul(one.lamp, 1.0 / 16.0)); }
        let (day, lamp) = (add(g.day, g.soft_day), add(g.lamp, g.soft_lamp)); let mean = |v: V| (v[0] + v[1] + v[2]) / 3.0;
        println!("card {} {} {}: day {:.6} lamp {:.6} day over lamps {:.3}", c[0], c[1], c[2], mean(day), mean(lamp), mean(day) / (mean(lamp) * LAMPS).max(1e-12));
    }
    (got, hidden)
}

fn soft(g: gather::Gathered) -> Lit { Lit { soft_day: g.day, soft_lamp: g.lamp, buried: g.buried, reach: g.reach, open: g.open, tight: g.tight, spread: g.spread, ..DARK } }

/// What a lamp is worth beside daylight: LAMPS of ship/daylight.mjs.
const LAMPS: f32 = 1.25e-4;

/// How many rays a point needs in the second round. A ceiling lit by a patch of
/// sun on the floor is found by one ray in a hundred, and so it was cloudy with
/// a number of rays that is plenty for a wall. What the first round saw, here
/// and close by, tells how far single rays differ; with the neighbours that
/// will share their light the error is to stay under `fine` hundredths. It is
/// settled before the second round begins: to stop when it looks good would
/// leave out just the rare bright rays, and make the place too dark.
fn need(s: &Scene, d: &Draft, boxes: &Boxes, at: &[u32], some: &[Lit], i: usize, rays: usize) -> usize {
    need_for(s, d, boxes, at, some, i, rays, s.knobs.fine, s.knobs.most)
}
#[allow(clippy::too_many_arguments)]
fn need_for(s: &Scene, d: &Draft, boxes: &Boxes, at: &[u32], some: &[Lit], i: usize, rays: usize, fine: usize, times: usize) -> usize {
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
}

/// Fills the points inside solids, and gives points in one place one light.
/// A sheet built twice, once for each side, is drawn twice, and the page may
/// show the back one. If that looks only into a narrow hollow, it takes the
/// light of the front, but only if the points next to it are in the hollow too:
/// else that light would run out over an open wall.
/// `over`: points that look from outside their own sheet, for all of it near them is
/// covered. From there one may see the room of the sheet or the next one, and the
/// points beside it may be of either. So both are asked and the darker holds: too
/// little light in a joint is a shade, too much a bright line.
fn settle(d: &Draft, got: &mut [Lit], first: &[u32], over: &[bool], covered: bool) -> usize {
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

/// Walls of two rooms that lie in one line may end in one place, inside the
/// partition that crosses there. As one point they would share one light, taken
/// from both sides: the sun of a cabin with a window shone on the wall of the
/// dark one behind it. So a buried point is one only with those of its own
/// sheet, that is, of points joined to each other somewhere in the open. A joint
/// with a wardrobe before it is open above, and shows no step. In the open means
/// that hardly a ray meets the back of something: in the corner of a hollow it
/// is less than half of them.
fn apart(d: &Draft, got: &mut [Lit], first: &[u32]) -> Vec<u32> {
    let shut: Vec<bool> = got.iter().map(|g| g.buried > 0.1).collect();
    let mut up: Vec<u32> = (0..first.len() as u32).collect();
    fn top(up: &mut [u32], mut i: u32) -> u32 { while up[i as usize] != i { up[i as usize] = up[up[i as usize] as usize]; i = up[i as usize]; } i }
    let lit = |t: &[u32]| t.iter().all(|&i| (i as usize) < d.lit);
    for t in d.idx.chunks(3).filter(|t| lit(t)) {
        let mut one = u32::MAX;
        for &i in t { let i = first[i as usize]; if !shut[i as usize] { let i = top(&mut up, i); if one == u32::MAX { one = i; } else { let (a, b) = (one.min(i), one.max(i)); up[b as usize] = a; one = a; } } }
    }
    // The sheet of each buried point, by the open corners of its own triangles.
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

/// Soft light of a point, together with neighbours on the same plane that
/// face the same way and are not behind anything. How far they may be follows
/// from how near other things stand: in a corner the light changes quickly.
fn share(s: &Scene, d: &Draft, boxes: &Boxes, at: &[u32], some: &[Lit], i: usize, me: &Lit) -> (V, V) {
    if me.buried > 0.5 || s.knobs.share == 0 { return (me.soft_day, me.soft_lamp); }
    // At least to the next points: what is finer than that nobody could see.
    let wide = |g: &Lit, i: usize| (g.reach * s.knobs.share as f32 / 100.0).max(s.step[i] * s.knobs.next as f32 / 100.0).clamp(0.02, 0.7);
    let (p, n) = (d.pos[i], d.nrm[i]); let reach = wide(me, i);
    let mut list: Vec<(f32, u32)> = vec![];
    boxes.around(p, reach, |j| {
        let g = &some[at[j as usize] as usize]; let e = sub(d.pos[j as usize], p); let d2 = dot(e, e);
        if j as usize == i || d2 >= reach * reach || g.buried > 0.3 || dot(d.nrm[j as usize], n) < 0.96 || dot(e, n).abs() > 0.02 + 0.1 * d2.sqrt() { return; }
        list.push((d2, j));
    });
    // The nearest few are enough. The number breaks ties, so every run is alike.
    const MOST: usize = 24;
    if list.len() > MOST { list.select_nth_unstable_by(MOST, |a, b| a.0.total_cmp(&b.0).then(a.1.cmp(&b.1))); list.truncate(MOST); }
    list.sort_unstable_by_key(|v| v.1);
    let start = add(s.from[i], mul(n, 0.014));
    let (x, y) = frame(n); let mut near: Vec<(f32, f32, f32, u32)> = vec![(1.0, 0.0, 0.0, i as u32)];
    for (d2, j) in list {
        let g = &some[at[j as usize] as usize]; let far = d2.sqrt();
        // What the neighbour itself stands close to counts as well.
        let w = 1.0 - far / reach.min(wide(g, j as usize)); if w <= 0.0 { continue; }
        let to = add(s.from[j as usize], mul(d.nrm[j as usize], 0.014)); let e = sub(to, start); let l = dot(e, e).sqrt();
        if l > 0.01 && s.blocked(start, mul(e, 1.0 / l), l) { continue; }
        let e = sub(d.pos[j as usize], p); near.push((w, dot(e, x), dot(e, y), j));
    }
    let of = |v: &Near, k: usize| { let g = &some[at[v.3 as usize] as usize]; if k == 0 { g.soft_day } else { g.soft_lamp } };
    (slope(&near, reach, 0.6, |v| of(v, 0)), slope(&near, reach, 0.3, |v| of(v, 1)))
}

/// A neighbour: its weight, where it lies on the surface, its number.
type Near = (f32, f32, f32, u32);

/// Light of the first of `near`, from all of them. Not their mean but the slope
/// through them, read at this point: light that falls off towards a corner keeps
/// its fall. With few neighbours, or all on one line, the slope is held back and
/// it is the mean again. A neighbour that differs by more than chance could make
/// (`most`, as a part of the sum of both) is the other side of a real edge.
fn slope(near: &[Near], reach: f32, most: f32, of: impl Fn(&Near) -> V) -> V {
    let bright = |c: V| c[0] + c[1] + c[2]; let own = bright(of(&near[0]));
    let near: Vec<(f32, f32, f32, V)> = near.iter().filter_map(|v| {
        let c = of(v); let off = (bright(c) - own).abs() / (bright(c) + own).max(1e-9) / most;
        if off < 1.0 { Some((v.0 * (1.0 - off * off), v.1, v.2, c)) } else { None }
    }).collect();
    let sum: f32 = near.iter().map(|v| v.0).sum(); let mean = |f: &dyn Fn(&(f32, f32, f32, V)) -> f32| near.iter().map(|v| v.0 * f(v)).sum::<f32>() / sum;
    let (mx, my) = (mean(&|v| v.1), mean(&|v| v.2)); let held = 0.02 * reach * reach;
    let (xx, yy, xy) = (mean(&|v| (v.1 - mx) * (v.1 - mx)) + held, mean(&|v| (v.2 - my) * (v.2 - my)) + held, mean(&|v| (v.1 - mx) * (v.2 - my)));
    let all = xx * yy - xy * xy; let (a, b) = ((yy * mx - xy * my) / all, (xx * my - xy * mx) / all);
    let (mut light, mut lo, mut hi) = ([0.0; 3], [f32::MAX; 3], [0.0f32; 3]);
    for v in &near {
        light = add(light, mul(v.3, v.0 / sum * (1.0 - (v.1 - mx) * a - (v.2 - my) * b)));
        for q in 0..3 { lo[q] = lo[q].min(v.3[q]); hi[q] = hi[q].max(v.3[q]); }
    }
    [0, 1, 2].map(|q| light[q].clamp(lo[q], hi[q]))
}

/// How far something may be and still count as laid over a point: half way to
/// the next points of its sheet.
fn half(s: &Scene, i: usize) -> f32 { (s.step[i] * 0.5).min(0.5) }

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
