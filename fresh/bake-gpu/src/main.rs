// The light baker on the graphics card.
//
//   fresh-bake-gpu <folder> [rays per vertex]
//
// Reads and writes just what fresh/bake does (geometry.bin and bake.txt in,
// light.bin out) and takes the same settings, but the card follows the rays
// (rays.wgsl). fresh/bake is the measure for it: `python fresh/bake/tools/
// trial.py` compares the two, and is what runs where no card can follow rays.
// Leaves with 3 if there is none.
use std::fs;
use std::time::Instant;

mod card;
mod flow;
mod points;
mod read;
mod reuse;

type V = [f32; 3];
fn add(a: V, b: V) -> V { [a[0] + b[0], a[1] + b[1], a[2] + b[2]] }
fn sub(a: V, b: V) -> V { [a[0] - b[0], a[1] - b[1], a[2] - b[2]] }
fn mul(a: V, k: f32) -> V { [a[0] * k, a[1] * k, a[2] * k] }
fn dot(a: V, b: V) -> f32 { a[0] * b[0] + a[1] * b[1] + a[2] * b[2] }
fn cross(a: V, b: V) -> V { [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]] }
fn unit(a: V) -> V { let l = dot(a, a).sqrt().max(1e-12); mul(a, 1.0 / l) }

/// `spread`: frosted glass, which scatters what falls on it (rays.wgsl, Glass).
struct Material { albedo: V, pass: V, glass: bool, spread: bool }
struct Lamp { p: V, color: V, radius: f32, group: u32 }
struct Port { p: V, n: V, color: V, radius: f32 }

/// Things sorted into boxes of the ship, so that a point only asks its own.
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

/// See fresh/bake/src/main.rs.
struct Knobs { deck: usize, fine: usize, most: usize, panes: usize, direct: usize, first: usize, ask: usize, glow: usize, share: usize, next: usize, once: usize, third: usize, calm: usize }
fn hands() -> usize { std::thread::available_parallelism().map(|n| n.get()).unwrap_or(4).saturating_sub(2).max(1) }

/// `tris`: three points and a material, `solid` solid ones and then the glass.
struct Scene { even: bool, windows: bool, knobs: Knobs, step: Vec<f32>, tris: Vec<[u32; 4]>, solid: usize, mats: Vec<Material>, lamps: Vec<Lamp>, ports: Vec<Port>, sun: V, sun_color: V, zenith: V, horizon: V, sea: V }

fn rgbe(c: V) -> [u8; 4] {
    let m = c[0].max(c[1]).max(c[2]);
    if m.is_nan() || m < 1e-8 { return [0; 4]; }
    // Rounded: light is kept this way between the two rounds, and cut off it lost half a step each time.
    let e = m.log2().floor() + 1.0; let f = 256.0 / 2f32.powf(e); let b = |v: f32| (v * f).round().min(255.0) as u8;
    [b(c[0]), b(c[1]), b(c[2]), (e + 128.0) as u8]
}

fn main() {
    let args: Vec<String> = std::env::args().collect();
    let dir = &args[1]; let rays: usize = args.get(2).map(|v| v.parse().unwrap()).unwrap_or(256);
    let began = Instant::now(); let set = |k: &str| std::env::var(k).ok();
    let Some(mut card) = card::Card::new() else { println!("No graphics card here that can follow rays."); std::process::exit(3) };
    let trial: Option<Vec<f32>> = set("BAKE_BOX").map(|v| v.split_whitespace().map(|n| n.parse().unwrap()).collect());
    let raw_geo = fs::read(format!("{dir}/geometry.bin")).unwrap();
    let (mut scene, draft) = read::read(&fs::read_to_string(format!("{dir}/bake.txt")).unwrap(), &raw_geo);
    println!("{} vertices, {} triangles, {} lamps, on {}, read {:.1}s", draft.pos.len(), scene.tris.len(), scene.lamps.len(), card.name, began.elapsed().as_secs_f32());
    let reused = if trial.is_none() && !scene.even {
        set("BAKE_REUSE").and_then(|prev| reuse::prepare(&prev, &scene, &draft, &raw_geo))
    } else { None };
    drop(raw_geo);
    let mut out = Vec::with_capacity(draft.lit * 8);
    let hidden = if let Some(r) = reused {
        if r.dirty_count == 0 {
            for k in &r.kept { out.extend(k); }
            0
        } else {
            let (got, hidden) = flow::light(&mut card, &mut scene, &draft, rays, None, Some((&r.dirty, &r.halo)));
            for (i, g) in got.iter().enumerate() {
                if r.dirty[i] { out.extend(rgbe(g.day)); out.extend(rgbe(g.lamp)); }
                else { out.extend(&r.kept[i]); }
            }
            hidden
        }
    } else {
        let (got, hidden) = flow::light(&mut card, &mut scene, &draft, rays, trial.as_deref(), None);
        for g in &got { out.extend(rgbe(g.day)); out.extend(rgbe(g.lamp)); }
        hidden
    };
    fs::write(format!("{dir}/light.bin"), out).unwrap();
    println!("light done in {:.1}s, {hidden} hidden vertices filled", began.elapsed().as_secs_f32());
}
