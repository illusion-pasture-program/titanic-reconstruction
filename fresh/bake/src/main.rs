// Works out the soft light on every vertex of the ship by following rays.
//
//   fresh-bake <folder> [rays per vertex]
//
// Reads geometry.bin and bake.txt from the folder, writes light.bin: two
// colours per vertex, one from the sky and the sun's bounce ("day") and one
// from the lamps ("lamp"). Direct sun on a surface is left to the renderer,
// which has a sharp shadow map for it. Stored as light leaving a white
// surface, so the renderer only multiplies by the surface colour.
//
// Each point sends rays twice. In the first round every ray is followed over
// six surfaces. In the second, more rays read what the first round found where
// they land (points.rs, gather.rs). Lamps are always asked by rays of their
// own, and what they give is never mixed with that of a neighbour, so edges of
// shade stay sharp. So are windows, domes and skylights (windows.rs). BAKE_PLAIN=1 does without all this: slow, and right in the
// end, to measure the rest against (tools/trial.py). BAKE_BOX="x0 y0 z0 x1 y1
// z1 ..." lights only the points inside. The same input gives the same bytes.
use std::fs;
use std::sync::OnceLock;
use std::sync::atomic::{AtomicUsize, Ordering};
use std::time::Instant;

mod cells;
mod gather;
mod plain;
mod points;
mod read;
mod tree;
mod windows;
#[cfg(test)]
mod tests;

type V = [f32; 3];
fn add(a: V, b: V) -> V { [a[0] + b[0], a[1] + b[1], a[2] + b[2]] }
fn sub(a: V, b: V) -> V { [a[0] - b[0], a[1] - b[1], a[2] - b[2]] }
fn mul(a: V, k: f32) -> V { [a[0] * k, a[1] * k, a[2] * k] }
fn had(a: V, b: V) -> V { [a[0] * b[0], a[1] * b[1], a[2] * b[2]] }
fn dot(a: V, b: V) -> f32 { a[0] * b[0] + a[1] * b[1] + a[2] * b[2] }
fn cross(a: V, b: V) -> V { [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]] }
fn unit(a: V) -> V { let l = dot(a, a).sqrt().max(1e-12); mul(a, 1.0 / l) }

struct Rng(u64);
impl Rng {
    fn next(&mut self) -> f32 {
        self.0 ^= self.0 << 13; self.0 ^= self.0 >> 7; self.0 ^= self.0 << 17;
        ((self.0.wrapping_mul(0x2545F4914F6CDD1D) >> 40) as f32) / 16777216.0
    }
}

#[derive(Clone)]
/// `spread`: frosted glass. It is no hole one looks through: what falls on its far
/// side comes out on the near one evenly to all sides (`frosted` in windows.rs).
struct Material { albedo: V, pass: V, glass: bool, spread: bool }
struct Lamp { p: V, color: V, radius: f32, group: u32 }
// `e1` is the longest edge and `e2` the shortest.
// `at`: the numbers of the points at `a`, `a + e1` and `a + e2`.
struct Tri { a: V, e1: V, e2: V, n: V, mat: u32, at: [u32; 3] }
#[derive(Clone, Copy)]
struct Node { lo: V, hi: V, left: u32, count: u32 }

// A small round opening in the shell. Day comes in through it.
struct Port { p: V, n: V, color: V, radius: f32 }

// Things sorted into boxes of the ship, so that a point only asks its own.
const CELL: f32 = 5.0;
struct Grid { lo: V, dim: [usize; 3], cells: Vec<Vec<u32>> }
impl Grid {
    fn new(points: &[V], reach: f32) -> Grid {
        let mut lo = [f32::MAX; 3]; let mut hi = [f32::MIN; 3];
        for p in points { for k in 0..3 { lo[k] = lo[k].min(p[k] - reach); hi[k] = hi[k].max(p[k] + reach); } }
        if points.is_empty() { return Grid { lo: [0.0; 3], dim: [0; 3], cells: vec![] }; }
        let dim = [0, 1, 2].map(|k| ((hi[k] - lo[k]) / CELL) as usize + 1);
        let mut cells = vec![vec![]; dim[0] * dim[1] * dim[2]];
        for (i, p) in points.iter().enumerate() {
            let a = [0, 1, 2].map(|k| ((p[k] - reach - lo[k]) / CELL).max(0.0) as usize);
            let b = [0, 1, 2].map(|k| (((p[k] + reach - lo[k]) / CELL) as usize).min(dim[k] - 1));
            for x in a[0]..=b[0] { for y in a[1]..=b[1] { for z in a[2]..=b[2] { cells[(z * dim[1] + y) * dim[0] + x].push(i as u32); } } }
        }
        Grid { lo, dim, cells }
    }
    fn at(&self, p: V) -> &[u32] {
        let mut c = [0usize; 3];
        for k in 0..3 { let v = (p[k] - self.lo[k]) / CELL; if v < 0.0 || v as usize >= self.dim[k] { return &[]; } c[k] = v as usize; }
        &self.cells[(c[2] * self.dim[1] + c[1]) * self.dim[0] + c[0]]
    }
}

// Which lamps and side lights can be seen from each small box of space. Found
// once, the first time a point in the box asks, so that a cabin never tries
// the lamps of its neighbours through the walls.
const SMALL: f32 = 1.4;
struct Seen { lo: V, dim: [usize; 3], cells: Vec<OnceLock<(Vec<u32>, Vec<u32>, Vec<u32>, Vec<u32>)>> }
impl Seen {
    fn new(lamps: &[Lamp], ports: &[Port], windows: &[windows::Window]) -> Seen {
        let mut lo = [f32::MAX; 3]; let mut hi = [f32::MIN; 3];
        for (p, reach) in lamps.iter().map(|l| (l.p, 16.0)).chain(ports.iter().map(|l| (l.p, 9.0))).chain(windows.iter().map(|w| (w.p, windows::REACH))) { for k in 0..3 { lo[k] = lo[k].min(p[k] - reach); hi[k] = hi[k].max(p[k] + reach); } }
        if lamps.is_empty() && ports.is_empty() && windows.is_empty() { return Seen { lo: [0.0; 3], dim: [0; 3], cells: vec![] }; }
        let dim = [0, 1, 2].map(|k| ((hi[k] - lo[k]) / SMALL) as usize + 1);
        Seen { lo, dim, cells: (0..dim[0] * dim[1] * dim[2]).map(|_| OnceLock::new()).collect() }
    }
    /// Lamps, side lights and windows that can be seen from about here.
    fn at<'a>(&'a self, s: &Scene, p: V) -> (&'a [u32], &'a [u32], &'a [u32], &'a [u32]) {
        let mut c = [0usize; 3];
        for k in 0..3 { let v = (p[k] - self.lo[k]) / SMALL; if v < 0.0 || v as usize >= self.dim[k] { return (&[], &[], &[], &[]); } c[k] = v as usize; }
        let i = (c[2] * self.dim[1] + c[1]) * self.dim[0] + c[0];
        let got = self.cells[i].get_or_init(|| {
            let mut r = Rng((i as u64 + 7).wrapping_mul(0x9E3779B97F4A7C15) | 1); for _ in 0..4 { r.next(); }
            let a = [0, 1, 2].map(|k| self.lo[k] + c[k] as f32 * SMALL); let m = add(a, [SMALL * 0.5; 3]);
            let from = |r: &mut Rng| [0, 1, 2].map(|k| a[k] - 0.08 + (SMALL + 0.16) * r.next());
            let open = |v: V| v[0] + v[1] + v[2] > 0.0;
            let lamps = s.lamp_grid.at(m).iter().copied().filter(|&k| {
                let l = &s.lamps[k as usize]; let far = sub(l.p, m); let d2 = dot(far, far);
                let give = (l.color[0] + l.color[1]) / d2.max(1.0);
                if d2 > 256.0 || give < 0.012 { return false; }
                // The more it could give, the harder it is looked for. A strong
                // lamp half hidden by its own fitting was once missed by a whole
                // box, which left a dark patch with straight edges.
                (0..(300.0 * give).clamp(28.0, 800.0) as usize).any(|_| { let o = from(&mut r); let q = add(l.p, mul([r.next() - 0.5, r.next() - 0.5, r.next() - 0.5], 2.0 * l.radius)); let d = sub(q, o); let t = dot(d, d).sqrt().max(1e-3); open(s.clear(o, mul(d, 1.0 / t), t - 0.02)) })
            }).collect();
            let ports = s.port_grid.at(m).iter().copied().filter(|&k| {
                let l = &s.ports[k as usize]; let far = sub(m, l.p);
                if dot(far, far) > 81.0 || dot(far, l.n) < -1.3 { return false; }
                (0..160).any(|_| { let o = from(&mut r); let d = sub(l.p, o); let t = dot(d, d).sqrt().max(1e-3); dot(d, l.n) < 0.0 && open(s.clear(o, mul(d, 1.0 / t), t - 0.03)) })
            }).collect();
            // Is there sky to be seen through it? One that is missed is left to
            // the rays that look round at random, so no light is lost.
            let windows = s.window_grid.at(m).iter().copied().filter(|&k| {
                let w = &s.windows[k as usize]; if !w.sky || !s.looks_large(w, m) { return false; }
                let far = sub(w.p, m); let tries = (4000.0 * w.area / dot(far, far).max(1.0)).clamp(32.0, 400.0) as usize;
                (0..tries).any(|i| { let o = from(&mut r); let q = w.place(s, (i as f32 + 0.5) / tries as f32, &mut r).0; let d = sub(q, o); s.way_open(o, unit(d), dot(d, d).sqrt()) })
            }).collect();
            // And panes with daylight on their other side, seen from the dark one.
            let outside = s.window_grid.at(m).iter().copied().filter(|&k| {
                let w = &s.windows[k as usize]; if !(w.from[0] || w.from[1]) || !s.looks_large(w, m) { return false; }
                let far = sub(w.p, m); let tries = (1000.0 * w.area / dot(far, far).max(1.0)).clamp(32.0, 100.0) as usize;
                (0..tries).any(|i| {
                    let o = from(&mut r); let q = w.place(s, (i as f32 + 0.5) / tries as f32, &mut r).0; let d = sub(q, o); let t = dot(d, d).sqrt().max(1e-3); let off = dot(d, w.n);
                    (w.from[0] && off > 0.0 || w.from[1] && off < 0.0) && open(s.clear(o, mul(d, 1.0 / t), t - 0.003))
                })
            }).collect();
            (lamps, ports, windows, outside)
        });
        (&got.0, &got.1, &got.2, &got.3)
    }
}

/// Numbers that may be changed for a trial: BAKE_DIRECT, least number of rays
/// from a point to each lamp; BAKE_FIRST, rays of the first round, else half
/// of those asked for (the second round has twice as many as asked for);
/// BAKE_ASK, rays to the bright places beside lamps; BAKE_GLOW, rays each
/// group sends;
/// BAKE_SHARE, how far neighbours share soft light, in hundredths of the
/// distance to what stands around them; BAKE_NEXT, the least of that, in
/// hundredths of the distance between points.
/// BAKE_PANES, half the rays from a point to its windows; BAKE_WINDOWS=0,
/// leave windows to chance as before; BAKE_FINE, the error aimed at in soft
/// light, in hundredths; BAKE_MOST, how many times as many rays a hard place
/// may have for that (1, as it is set: all alike. With 8 a ceiling lit by sun
/// on the floor loses most of its clouds, but the second round of a whole ship
/// sends twice the rays); BAKE_DECK, soft rays aimed at panes with
/// daylight behind them, in hundredths of those sent at random (0: none).
struct Knobs { deck: usize, fine: usize, most: usize, panes: usize, direct: usize, first: usize, ask: usize, glow: usize, share: usize, next: usize }
fn hands() -> usize { std::thread::available_parallelism().map(|n| n.get()).unwrap_or(4).saturating_sub(2).max(1) }

/// `from`: where each point looks from. `step`: how far off the next points of
/// its sheet are. `known`: what the first round found on
/// each point (points.rs), 0 where nothing is known. `pane`: the window that a
/// triangle belongs to. `frost`: for each triangle of frosted glass what it sends
/// out, day and lamp, on the side of its slope and on the other; empty if there is none.
struct Scene { frost: Vec<[[V; 2]; 2]>, knobs: Knobs, from: Vec<V>, step: Vec<f32>, known: Vec<u64>, cells: cells::Cells, groups: Vec<gather::Group>, group_grid: Grid, seen: Seen, windows: Vec<windows::Window>, pane: Vec<u32>, window_grid: Grid, tris: Vec<Tri>, nodes: Vec<tree::Four>, mats: Vec<Material>, lamps: Vec<Lamp>, ports: Vec<Port>, lamp_grid: Grid, port_grid: Grid, sun: V, sun_color: V, zenith: V, horizon: V, sea: V }

impl Scene {
    fn sky(&self, d: V) -> V {
        if d[2] >= 0.0 {
            let k = 1.0 - d[2].powf(0.45);
            add(mul(self.zenith, 1.0 - k), mul(self.horizon, k))
        } else { self.sea }
    }

    fn sunlight(&self, p: V, n: V, r: &mut Rng) -> V {
        let c = dot(n, self.sun);
        if c <= 0.0 { return [0.0; 3]; }
        let d = unit(add(self.sun, mul([r.next() - 0.5, r.next() - 0.5, r.next() - 0.5], 0.012)));
        mul(had(self.sun_color, self.clear(p, d, 500.0)), c)
    }

    fn one_lamp(&self, l: &Lamp, p: V, n: V, r: &mut Rng) -> V {
        let q = add(l.p, mul([r.next() - 0.5, r.next() - 0.5, r.next() - 0.5], 2.0 * l.radius));
        let d = sub(q, p); let d2 = dot(d, d);
        if d2 > 900.0 { return [0.0; 3]; }
        let dist = d2.sqrt(); let w = mul(d, 1.0 / dist); let c = dot(n, w);
        if c <= 0.0 { return [0.0; 3]; }
        let see = self.clear(p, w, dist - 0.02 - l.radius.min(dist * 0.5) * 0.0);
        mul(had(l.color, see), c / d2.max(0.04))
    }

    // Sky and sea seen through a side light.
    fn one_port(&self, l: &Port, p: V, n: V, r: &mut Rng) -> V {
        let a = r.next() * 6.2831853; let k = l.radius * r.next().sqrt();
        let t = unit([-l.n[1], l.n[0], 0.0]); let up = cross(l.n, t);
        let q = add(l.p, add(mul(t, k * a.cos()), mul(up, k * a.sin())));
        let d = sub(q, p); let d2 = dot(d, d);
        let dist = d2.sqrt(); let w = mul(d, 1.0 / dist); let c = dot(n, w); let e = -dot(l.n, w);
        if c <= 0.0 || e <= 0.0 { return [0.0; 3]; }
        let see = self.clear(p, w, dist - 0.03);
        let sky = if w[2] >= 0.0 { self.horizon } else { mul(add(self.horizon, self.sea), 0.5) };
        mul(had(had(l.color, sky), see), c * e * l.radius * l.radius / d2.max(0.03))
    }
}

fn lobe(n: V, r: &mut Rng, i: usize, total: usize, spin: (f32, f32)) -> V {
    // Even spread over the hemisphere for the first bounce, plain random after.
    let (u, v) = if total > 0 {
        let a = (i as f32 + 0.5) / total as f32 + spin.0;
        let b = i as f32 * 0.618034 + spin.1;
        (a.fract(), b.fract())
    } else { (r.next(), r.next()) };
    let rad = u.sqrt(); let ph = 6.2831853 * v;
    let z = (1.0 - u).max(0.0).sqrt();
    let (t, bt) = frame(n);
    unit(add(add(mul(t, rad * ph.cos()), mul(bt, rad * ph.sin())), mul(n, z)))
}

/// Two directions along a surface.
fn frame(n: V) -> (V, V) {
    let s = if n[2] < 0.0 { -1.0 } else { 1.0 };
    let a = -1.0 / (s + n[2]); let b = n[0] * n[1] * a;
    ([1.0 + s * n[0] * n[0] * a, s * b, -s * n[0]], [b, s + n[1] * n[1] * a, -n[1]])
}


fn rgbe(c: V) -> [u8; 4] {
    let m = c[0].max(c[1]).max(c[2]);
    if m < 1e-8 { return [0; 4]; }
    // Rounded, not cut off: light is kept this way from one surface to the next,
    // and half a step lost each time adds up.
    let e = m.log2().floor() + 1.0; let f = 256.0 / 2f32.powf(e); let b = |v: f32| (v * f).round().min(255.0) as u8;
    [b(c[0]), b(c[1]), b(c[2]), (e + 128.0) as u8]
}

fn main() {
    let args: Vec<String> = std::env::args().collect();
    let dir = &args[1]; let rays: usize = args.get(2).map(|v| v.parse().unwrap()).unwrap_or(256);
    let began = Instant::now();
    // For trials only. BAKE_BOX="x0 y0 z0 x1 y1 z1 ...": light nothing outside
    // these boxes. BAKE_PLAIN: the slow way, to measure against.
    let set = |k: &str| std::env::var(k).ok();
    let trial: Option<Vec<f32>> = set("BAKE_BOX").map(|v| v.split_whitespace().map(|n| n.parse().unwrap()).collect());
    let plain = set("BAKE_PLAIN").is_some();
    let (mut scene, draft) =read::read(&fs::read_to_string(format!("{dir}/bake.txt")).unwrap(), &fs::read(format!("{dir}/geometry.bin")).unwrap());
    println!("{} vertices, {} triangles, {} lamps, {} windows and {} panes onto a lit deck or wall, tree {:.1}s", draft.pos.len(), scene.tris.len(), scene.lamps.len(), scene.windows.iter().filter(|w| w.sky).count(), scene.windows.iter().filter(|w| !w.sky && (w.from[0] || w.from[1])).count(),began.elapsed().as_secs_f32());
    let start = Instant::now();
    let (got, hidden) = points::light(&mut scene, &draft, rays, trial.as_deref(), plain);
    let rayed = start.elapsed().as_secs_f32();
    let mut out = Vec::with_capacity(got.len() * 8);
    for g in &got { out.extend(rgbe(g.day)); out.extend(rgbe(g.lamp)); }
    fs::write(format!("{dir}/light.bin"), out).unwrap();
    if set("BAKE_TELL").is_some() { println!("patches, and how many of them were asked for: {:?}", scene.cells.used()); }
    println!("light done in {:.1}s, of it rays {rayed:.1}s, {} hidden vertices filled", began.elapsed().as_secs_f32(), hidden);
}
