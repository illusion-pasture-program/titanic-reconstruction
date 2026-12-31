// Slices the drawn ship into columns of air that water can fill.
//
//   fresh-flood <public/pack folder>
//
// A column stands on every square of a fine grid. Going up it, each stretch of
// air between a floor and whatever is over it is one CELL: a tread of a stair,
// the space under a table, a cabin, a shaft from the boilers to the funnel.
// Between two neighbouring columns the triangles are cut along the line from
// centre to centre. What the cut leaves open is a LINK, with its sill, its head
// and the share of it that is clear. A wall without a hole therefore holds
// water whatever its angle and however thin it is.
//
// Writes flood/cells.bin: see `save` at the end.
use std::collections::HashMap;
use std::fs;
use std::sync::atomic::{AtomicU16, Ordering::Relaxed};
use std::sync::Mutex;
use std::thread;
use std::time::Instant;

const THIN: f32 = 0.06; // cracks narrower than this are joints of the model
const TOP: f32 = 36.0;

fn words(b: &[u8]) -> Vec<u32> { b.chunks_exact(4).map(|c| u32::from_le_bytes([c[0], c[1], c[2], c[3]])).collect() }
fn read(p: &str) -> Vec<u32> { words(&fs::read(p).unwrap_or_else(|e| panic!("{p}: {e}"))) }
#[inline] fn f(w: u32) -> f32 { f32::from_bits(w) }

#[derive(Clone, Copy)]
struct Tri { p: [[f32; 3]; 3], up: f32, door: u32, drawn: bool }
// Where a column's line meets a surface.
#[derive(Clone, Copy)]
struct Hit { at: u32, z: f32, up: bool }
// A stretch of height on a step between columns that something stands in.
#[derive(Clone, Copy)]
struct Bar { at: u32, lo: f32, hi: f32, door: u32, how: u16, drawn: bool }
// `how`: how far along the step it stands and which way it faces in plan,
// a byte each. The drawn water is trimmed along that line.
fn way(share: f32, n: [f32; 2]) -> u16 { ((share.clamp(0.0, 1.0) * 254.0) as u16) << 8 | (((n[1].atan2(n[0]) / std::f32::consts::TAU + 1.0) * 256.0).round() as i32 & 255) as u16 }

#[derive(Default)]
struct Bin { hits: Vec<Hit>, bars: Vec<Bar> }

struct Grid { nx: usize, ny: usize, dx: f32, x0: f32, y0: f32 }

impl Grid {
    // One triangle: the columns it covers, and the steps it stands across.
    fn cut(&self, t: &Tri, out: &mut Bin) {
        let p = &t.p; let (mut lo, mut hi) = (p[0], p[0]);
        for q in &p[1..] { for k in 0..3 { lo[k] = lo[k].min(q[k]); hi[k] = hi[k].max(q[k]); } }
        if lo[2] > TOP { return; }
        let gx = |x: f32| (x - self.x0) / self.dx - 0.5; let gy = |y: f32| (y - self.y0) / self.dx - 0.5;
        let (ax, bx, ay, by) = (gx(lo[0]), gx(hi[0]), gy(lo[1]), gy(hi[1]));
        let (i0, i1) = (ax.ceil().max(0.0) as i32, bx.floor().min(self.nx as f32 - 1.0) as i32);
        let (j0, j1) = (ay.ceil().max(0.0) as i32, by.floor().min(self.ny as f32 - 1.0) as i32);
        if t.door == 0 && i0 <= i1 && j0 <= j1 {
            let (u, v) = ([p[1][0] - p[0][0], p[1][1] - p[0][1]], [p[2][0] - p[0][0], p[2][1] - p[0][1]]);
            let det = u[0] * v[1] - u[1] * v[0];
            if det.abs() > 1e-10 {
                for j in j0..=j1 { let y = self.y0 + (j as f32 + 0.5) * self.dx + 1.3e-5; for i in i0..=i1 {
                    let x = self.x0 + (i as f32 + 0.5) * self.dx + 2.1e-5; let (rx, ry) = (x - p[0][0], y - p[0][1]);
                    let a = (rx * v[1] - ry * v[0]) / det; let b = (u[0] * ry - u[1] * rx) / det;
                    if a < -1e-5 || b < -1e-5 || a + b > 1.00001 { continue; }
                    out.hits.push(Hit { at: (j as usize * self.nx + i as usize) as u32, z: p[0][2] + a * (p[1][2] - p[0][2]) + b * (p[2][2] - p[0][2]), up: t.up > 0.0 });
                } }
            }
        }
        // Along x on the middle line of each row, then along y on each file.
        let (e1, e2) = ([p[1][0] - p[0][0], p[1][1] - p[0][1], p[1][2] - p[0][2]], [p[2][0] - p[0][0], p[2][1] - p[0][1], p[2][2] - p[0][2]]);
        let face = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2]];
        for dir in 0..2usize {
            let (k0, k1) = if dir == 0 { (j0, j1) } else { (i0, i1) };
            let (along, across) = (dir, 1 - dir);
            let (o, oc, n) = if dir == 0 { (self.x0, self.y0, self.nx) } else { (self.y0, self.x0, self.ny) };
            for k in k0..=k1 {
                let c = oc + (k as f32 + 0.5) * self.dx + if dir == 0 { 1.3e-5 } else { 2.1e-5 };
                let mut e = [[0.0f32; 2]; 3]; let mut m = 0;
                for q in 0..3 { let (a, b) = (p[q], p[(q + 1) % 3]); let (da, db) = (a[across] - c, b[across] - c);
                    if (da < 0.0) != (db < 0.0) { let s = da / (da - db); e[m] = [a[along] + s * (b[along] - a[along]), a[2] + s * (b[2] - a[2])]; m += 1; } }
                if m < 2 { continue; }
                let (a, b) = if e[0][0] <= e[1][0] { (e[0], e[1]) } else { (e[1], e[0]) };
                let g = |x: f32| (x - o) / self.dx - 0.5;
                let (s0, s1) = (g(a[0]).floor().max(0.0) as i32, g(b[0]).floor().min(n as f32 - 2.0) as i32);
                for s in s0..=s1 {
                    let (l, r) = (o + (s as f32 + 0.5) * self.dx, o + (s as f32 + 1.5) * self.dx);
                    let w = b[0] - a[0]; let z = |x: f32| if w < 1e-6 { a[1] } else { a[1] + (x - a[0]) / w * (b[1] - a[1]) };
                    let (mut z0, mut z1) = if w < 1e-6 { (a[1], b[1]) } else { (z(l.max(a[0])), z(r.min(b[0]))) };
                    if z0 > z1 { std::mem::swap(&mut z0, &mut z1); }
                    let (i, j) = if dir == 0 { (s, k) } else { (k, s) };
                    let share = ((l.max(a[0]) + r.min(b[0])) * 0.5 - l) / self.dx; let s = if face[dir] < 0.0 { -1.0 } else { 1.0 };
                    out.bars.push(Bar { at: ((j as usize * self.nx + i as usize) * 2 + dir) as u32, lo: z0, hi: z1, door: t.door, how: way(share, [face[0] * s, face[1] * s]), drawn: t.drawn });
                }
            }
        }
    }
}

struct Cell { lo: f32, hi: f32, made: u8 }
struct Link { a: u32, b: u32, sill: f32, head: f32, clear: f32, door: u32, dir: u32, why: u8 }
// What a floor is made of, for `falls.mjs`: seen by whoever looks, or known only to the water.
const DRAWN: u8 = 0; const PLATED: u8 = 1; const LID: u8 = 2; const BOTTOM: u8 = 3; // 4 was cargo in stacks that nobody saw

fn main() {
    let dir = std::env::args().nth(1).expect("folder"); let t0 = Instant::now();
    let w = read(&format!("{dir}/flood/plan.bin"));
    let h: Vec<usize> = w[..15].iter().map(|&v| v as usize).collect();
    let [nx, ny, nz, nd, nw, sv, si, kv, ki, ns, np, nm, nc, nh, nq] = h[..] else { panic!() };
    let (dx, x0, y0) = (f(w[15]), f(w[16]), f(w[17])); let g = Grid { nx, ny, dx, x0, y0 };
    let mut at = 18; let mut take = |n: usize| { let s = &w[at..at + n]; at += n; s };
    let decks: Vec<f32> = take(nd * nx * ny).iter().map(|&v| f(v)).collect();
    let shell: Vec<f32> = take(nx * nz).iter().map(|&v| f(v)).collect();
    let rim: Vec<f32> = take(nx).iter().map(|&v| f(v)).collect();
    let house: Vec<f32> = take(nx * ny).iter().map(|&v| f(v)).collect();
    let walls: Vec<f32> = take(nw * 7).iter().map(|&v| f(v)).collect();
    let stands: Vec<u32> = take(ns * 6).to_vec(); let skip: Vec<u32> = take(np).to_vec(); let pass: Vec<u32> = take(nm).to_vec();
    let carves: Vec<f32> = take(nc * 7).iter().map(|&v| f(v)).collect(); let lids: Vec<f32> = take(nh * 5).iter().map(|&v| f(v)).collect(); let ways: Vec<f32> = take(nq * 8).iter().map(|&v| f(v)).collect();
    // Steps between columns that a hole is cut across.
    let mut holes: HashMap<usize, Vec<[f32; 3]>> = HashMap::new();
    for c in carves.chunks_exact(7) { for d in 0..2 { let (hx, hy) = if d == 0 { (dx * 0.5, 0.0) } else { (0.0, dx * 0.5) };
        for j in 0..ny { let y = y0 + (j as f32 + 0.5) * dx + hy; if y < c[2] || y > c[3] { continue; } for i in 0..nx { let x = x0 + (i as f32 + 0.5) * dx + hx; if x < c[0] || x > c[1] { continue; }
            holes.entry((j * nx + i) * 2 + d).or_default().push([c[4], c[5], c[6]]); } } } }
    let geo = read(&format!("{dir}/geometry.bin")); let kin = read(&format!("{dir}/kinds.bin")); let spots = read(&format!("{dir}/spots.bin"));
    println!("read {:.1}s", t0.elapsed().as_secs_f32());

    // How part and leaf share a word: app/bits.ts.
    let part_of = |w: u32| (w & 0x1fff) | ((w >> 14) & 0xe000);
    let tri = |m: &[u32], nv: usize, i: usize| -> (Tri, u32) {
        let v = [m[nv * 8 + i] as usize * 8, m[nv * 8 + i + 1] as usize * 8, m[nv * 8 + i + 2] as usize * 8];
        let p = v.map(|o| [f(m[o]), f(m[o + 1]), f(m[o + 2])]);
        // Which way it faces comes from its points, not from its winding.
        let up: f32 = v.iter().map(|&o| ((m[o + 3] >> 16) & 255) as u8 as i8 as f32).sum();
        let u = [p[1][0] - p[0][0], p[1][1] - p[0][1]]; let q = [p[2][0] - p[0][0], p[2][1] - p[0][1]];
        let wind = u[0] * q[1] - u[1] * q[0];
        let part = m[v[0] + 7];
        // What lets water through is moved out of the way altogether.
        let p = if pass[m[v[0] + 6] as usize] != 0 { [[-500.0; 3]; 3] } else { p };
        (Tri { p, up: if up.abs() > 20.0 { up } else { wind }, door: (part >> 13) & 0x23fff, drawn: true }, part_of(part))
    };
    // Every job is a run of triangles or a run of standing things. A bin holds
    // what falls in one band of the ship, so that bands can be sorted alone.
    let threads = thread::available_parallelism().map_or(8, |n| n.get()).saturating_sub(4).max(4);
    let mut jobs: Vec<(usize, usize, usize)> = (0..si).step_by(300_000).map(|a| (usize::MAX, a, (a + 300_000).min(si))).collect();
    for s in 0..ns { let (first, count) = (stands[s * 6] as usize, stands[s * 6 + 1] as usize); for a in (0..count).step_by(50) { jobs.push((s, first + a, first + (a + 50).min(count))); } }
    let todo = Mutex::new(jobs); const BAND: usize = 4096;
    let bands = (nx * ny).div_ceil(BAND); let all: Vec<Mutex<Bin>> = (0..bands).map(|_| Mutex::new(Bin::default())).collect();
    thread::scope(|sc| { for _ in 0..threads { sc.spawn(|| loop {
        let Some((s, a, b)) = todo.lock().unwrap().pop() else { break };
        let mut out = Bin::default();
        if s == usize::MAX { for i in (a..b).step_by(3) { let (t, part) = tri(&geo, sv, i); if skip[part as usize] == 0 { g.cut(&t, &mut out); } } }
        else { for n in a..b {
            let o = n * 20; if skip[part_of(spots[o + 7]) as usize] != 0 { continue; }
            let q: Vec<f32> = (0..7).map(|k| f(spots[o + k])).collect(); let (c, k) = (q[3].cos(), q[3].sin());
            for r in [2, 4] { let (from, count) = (stands[s * 6 + r] as usize, stands[s * 6 + r + 1] as usize);
                for i in (from..from + count).step_by(3) { let (mut t, _) = tri(&kin, kv, i);
                    for p in &mut t.p { let (x, y, z) = (p[0] * q[4], p[1] * q[5], p[2] * q[6]); *p = [q[0] + x * c - y * k, q[1] + x * k + y * c, q[2] + z]; }
                    if q[4] * q[5] < 0.0 { /* the points still say which way is up */ }
                    // Doors that stand as things give way like any others, but have no number of their own.
                    if t.door != 0 { t.door = 0x3ffff; }
                    g.cut(&t, &mut out); } }
        } }
        let mut split: Vec<Bin> = (0..bands).map(|_| Bin::default()).collect();
        for h in out.hits { split[h.at as usize / BAND].hits.push(h); }
        for h in out.bars { split[h.at as usize / 2 / BAND].bars.push(h); }
        for (k, s) in split.into_iter().enumerate() { if s.hits.len() + s.bars.len() > 0 { let mut m = all[k].lock().unwrap(); m.hits.extend(s.hits); m.bars.extend(s.bars); } }
    }); } });
    let _ = ki;
    // Bulkheads of the plan stand whether or not the model draws them whole.
    for b in walls.chunks_exact(7) {
        let mut out = Bin::default(); let (z0, z1) = (b[4], b[5]); let (p, q) = ([b[0], b[1]], [b[2], b[3]]);
        // Turned a hair, so that a wall on a middle line falls to one side.
        let v = [[p[0], p[1], z0], [q[0] + 1e-4, q[1], z0], [q[0] + 1e-4, q[1], z1], [p[0], p[1], z1]];
        for t in [[0, 1, 2], [0, 2, 3]] { g.cut(&Tri { p: t.map(|k| v[k]), up: 1.0, door: b[6] as u32, drawn: false }, &mut out); }
        for h in out.bars { all[h.at as usize / 2 / BAND].lock().unwrap().bars.push(h); }
    }
    println!("cut {:.1}s", t0.elapsed().as_secs_f32());

    // Cells of every column.
    let half = |i: usize, z: f32| { let k = (z * 10.0 - 0.5).max(0.0); let a = (k as usize).min(nz - 1); let b = (a + 1).min(nz - 1); let t = k - a as f32; shell[a * nx + i] * (1.0 - t.min(1.0)) + shell[b * nx + i] * t.min(1.0) };
    let mut made = vec![[0usize; 2]; bands]; let made_m = Mutex::new(&mut made);
    let cols: Vec<Mutex<Vec<Vec<Cell>>>> = (0..bands).map(|_| Mutex::new(vec![])).collect(); let next = Mutex::new(0usize);
    thread::scope(|sc| { for _ in 0..threads { sc.spawn(|| loop {
        let k = { let mut n = next.lock().unwrap(); let k = *n; *n += 1; k }; if k >= bands { break; }
        let mut bin = all[k].lock().unwrap(); bin.hits.sort_by(|a, b| a.at.cmp(&b.at).then(a.z.total_cmp(&b.z)).then(b.up.cmp(&a.up))); // where a thing stands on another, the top of the lower one first: between them is no air
        let mut out = vec![]; let mut c = 0; let mut added = 0; let mut plated = 0;
        for col in k * BAND..((k + 1) * BAND).min(nx * ny) {
            let mut z: Vec<(f32, bool, u8)> = vec![];
            while c < bin.hits.len() && bin.hits[c].at as usize == col { z.push((bin.hits[c].z, bin.hits[c].up, DRAWN)); c += 1; }
            let (i, y) = (col % nx, y0 + ((col / nx) as f32 + 0.5) * dx);
            for d in 0..nd { let v = decks[d * nx * ny + col]; if v.is_nan() { continue; } plated += 1;
                if !z.iter().any(|h| (h.0 - v).abs() < 0.3) { z.push((v, true, PLATED)); z.push((v - 0.05, false, PLATED)); added += 1; } }
            let x = x0 + (i as f32 + 0.5) * dx;
            for l in lids.chunks_exact(5) { if x > l[0] && x < l[1] && y > l[2] && y < l[3] { z.push((l[4], true, LID)); z.push((l[4] - 0.05, false, LID)); } }
            // The bottom of the ship.
            if let Some(b) = (0..nz).find(|&q| shell[q * nx + i] > y.abs()) { let v = b as f32 * 0.1; if !z.iter().any(|h| h.0 < v + 0.8) { z.push((v, true, BOTTOM)); } }
            z.sort_by(|a, b| a.0.total_cmp(&b.0));
            let mut cells: Vec<Cell> = vec![];
            for n in 0..z.len() {
                let (lo, up, made) = z[n]; let (hi, over) = if n + 1 < z.len() { (z[n + 1].0, z[n + 1].1) } else { (TOP, false) };
                if hi - lo < THIN || (!up && over) { continue; } // nothing, or the inside of something
                if hi < 2.4 && lo < 1.5 && x > 10.9 && x < 245.1 { continue; } // tanks of the double bottom, sealed
                // Cargo nobody drew is no floor for water to lie on: see cargo.mjs.
                cells.push(Cell { lo, hi, made });
            }
            if cells.is_empty() && z.is_empty() { cells.push(Cell { lo: -2.0, hi: TOP, made: BOTTOM }); }
            out.push(cells);
        }
        *cols[k].lock().unwrap() = out; made_m.lock().unwrap()[k] = [added, plated];
    }); } });
    let cols: Vec<Vec<Cell>> = cols.into_iter().flat_map(|m| m.into_inner().unwrap()).collect();
    let added: usize = made.iter().map(|m| m[0]).sum(); let plated: usize = made.iter().map(|m| m[1]).sum();
    println!("floors the model lacks: {added} of {plated}, {:.1}s", t0.elapsed().as_secs_f32());
    let mut start = vec![0u32; nx * ny + 1]; for c in 0..nx * ny { start[c + 1] = start[c] + cols[c].len() as u32; }

    // Links of every step.
    // Beside each cell, on its four sides (aft, forward, starboard, port), the
    // nearest upright thing: 0xffff for none.
    let beside: Vec<AtomicU16> = (0..start[nx * ny] as usize * 4).map(|_| AtomicU16::new(0xffff)).collect();
    let links: Vec<Mutex<Vec<Link>>> = (0..bands).map(|_| Mutex::new(vec![])).collect(); *next.lock().unwrap() = 0;
    thread::scope(|sc| { for _ in 0..threads { sc.spawn(|| loop {
        let k = { let mut n = next.lock().unwrap(); let k = *n; *n += 1; k }; if k >= bands { break; }
        let mut bin = all[k].lock().unwrap(); bin.bars.sort_by(|a, b| a.at.cmp(&b.at).then(a.lo.total_cmp(&b.lo)).then(a.hi.total_cmp(&b.hi)).then(a.how.cmp(&b.how)).then(a.door.cmp(&b.door)));
        let mut out = vec![]; let mut c = 0;
        for step in k * BAND * 2..((k + 1) * BAND).min(nx * ny) * 2 {
            let (col, dir) = (step / 2, step % 2); let mut bars: Vec<[f32; 2]> = vec![]; let mut doors: Vec<(f32, f32, u32)> = vec![];
            let from = c; let far = if dir == 0 { if col % nx == nx - 1 { usize::MAX } else { col + 1 } } else if col / nx == ny - 1 { usize::MAX } else { col + nx };
            while c < bin.bars.len() && bin.bars[c].at as usize == step { c += 1; }
            for (here, side) in [(col, dir * 2 + 1), (far, dir * 2)] { if here == usize::MAX { continue; }
                for (m, s) in cols[here].iter().enumerate() { let mut best = 0xffffu16; let low = s.lo + 0.03; let top = s.hi.min(s.lo + 2.2);
                    for b in &bin.bars[from..c] { if b.door != 0 || b.hi.min(top) - b.lo.max(low) < 0.12 { continue; }
                        let mut h = b.how; if side % 2 == 0 { h = (254 - (h >> 8)) << 8 | (h + 128) & 255; } if h >> 8 < best >> 8 { best = h; } }
                    if best != 0xffff { beside[(start[here] as usize + m) * 4 + side].store(best, Relaxed); } } }
            c = from;
            while c < bin.bars.len() && bin.bars[c].at as usize == step { let b = bin.bars[c]; c += 1;
                if b.door != 0 { if b.hi - b.lo > 0.2 { doors.push((b.lo, b.hi, b.door)); } continue; }
                match bars.last_mut() { Some(l) if b.lo < l[1] + THIN => l[1] = l[1].max(b.hi), _ => bars.push([b.lo, b.hi]) } }
            if let Some(cut) = holes.get(&step) { for h in cut {
                bars = bars.into_iter().flat_map(|b| if b[1] <= h[0] || b[0] >= h[1] { vec![b] } else { [[b[0], h[0]], [h[1], b[1]]].into_iter().filter(|q| q[1] > q[0]).collect() }).collect();
                if h[2] > 0.0 { doors.push((h[0], h[1], h[2] as u32)); }
            } }
            if dir == 0 && col % nx == nx - 1 || dir == 1 && col / nx == ny - 1 { continue; }
            let to = if dir == 0 { col + 1 } else { col + nx };
            for (m, a) in cols[col].iter().enumerate() { for (n, b) in cols[to].iter().enumerate() {
                let (lo, hi) = (a.lo.max(b.lo), a.hi.min(b.hi)); if hi - lo < THIN { continue; }
                let (mut z, mut sill, mut head, mut clear) = (lo, f32::MAX, lo, 0.0f32);
                let mut open = |p: f32, q: f32| if q - p > THIN { if sill == f32::MAX { sill = p; } head = q; clear += q - p; };
                for r in &bars { if r[1] < lo { continue; } if r[0] > hi { break; } if r[0] > z { open(z, r[0]); } z = z.max(r[1]); }
                if hi > z { open(z, hi); }
                if sill == f32::MAX { continue; }
                let door = doors.iter().filter(|d| d.1.min(head) - d.0.max(sill) > (0.5 * (head - sill)).min(0.1)).map(|d| d.2).max().unwrap_or(0);
                // What holds the water back here: 1 something drawn makes the sill, 2 only a wall
                // of the plan does, 4 something drawn stands in the opening, 8 a wall of the plan does.
                let mut why = 0u8; for q in &bin.bars[from..c] { if q.door != 0 || q.hi < lo || q.lo > hi { continue; } let holds = q.lo < sill - 0.02 && q.hi > sill - 0.1; why |= if q.drawn { 4 | holds as u8 } else { 8 | (holds as u8) << 1 }; }
                if why & 1 != 0 { why &= !2; }
                out.push(Link { a: start[col] + m as u32, b: start[to] + n as u32, sill, head, clear: clear / (head - sill), door, dir: dir as u32, why });
            } }
        }
        *links[k].lock().unwrap() = out;
    }); } });
    let links: Vec<Link> = links.into_iter().flat_map(|m| m.into_inner().unwrap()).collect();
    println!("{} cells, {} links, {:.1}s", start[nx * ny], links.len(), t0.elapsed().as_secs_f32());

    // Outside: any cell whose middle lies beyond the shell, and is not in a house.
    let n = start[nx * ny] as usize; let mut col_of = vec![0u32; n]; let mut lo = vec![0f32; n]; let mut hi = vec![0f32; n]; let mut sea = vec![0u8; n];
    for c in 0..nx * ny { let y = (y0 + ((c / nx) as f32 + 0.5) * dx).abs(); for (m, s) in cols[c].iter().enumerate() { let k = start[c] as usize + m; col_of[k] = c as u32; lo[k] = s.lo; hi[k] = s.hi;
        let z = (s.lo + 0.4).min((s.lo + s.hi) * 0.5); if y > half(c % nx, z.clamp(0.0, 22.0)) { sea[k] = 1; } } }
    // Below its rim the shell lets nothing through: its wounds are given apart.
    let mut shut = 0; let mut kept: Vec<Link> = Vec::with_capacity(links.len());
    for mut l in links { let (a, b) = (l.a as usize, l.b as usize); if sea[a] == 1 && sea[b] == 1 { continue; }
        if sea[a] != sea[b] { let i = (col_of[a] as usize) % nx; let r = rim[i] - 0.05; if l.head < r + THIN { shut += 1; continue; } l.sill = l.sill.max(r); }
        kept.push(l); }
    // What water can get to at all, through doors too, from any open edge or hold.
    let mut root: Vec<u32> = (0..n as u32).collect();
    fn find(r: &mut [u32], mut a: u32) -> u32 { while r[a as usize] != a { r[a as usize] = r[r[a as usize] as usize]; a = r[a as usize]; } a }
    for l in &kept { let (a, b) = (find(&mut root, l.a), find(&mut root, l.b)); if a != b { root[a.max(b) as usize] = a.min(b); } }
    let mut size = std::collections::HashMap::<u32, (u32, f64)>::new();
    for c in 0..n { if sea[c] == 1 { continue; } let r = find(&mut root, c as u32); let s = size.entry(r).or_default(); s.0 += 1; s.1 += ((hi[c] - lo[c]) * dx * dx) as f64; }
    let mut big: Vec<_> = size.iter().map(|(k, v)| (*k, *v)).collect(); big.sort_by(|a, b| b.1.1.total_cmp(&a.1.1));
    println!("{} openings of the shell below its rim shut; spaces that join: {}", shut, big.len());
    for (r, (c, v)) in big.iter().take(12) { let q = col_of[*r as usize] as usize; println!("  {c} cells, {v:.0} m3, from x {:.1} y {:.1} z {:.1}", x0 + (q % nx) as f32 * dx, y0 + (q / nx) as f32 * dx, lo[*r as usize]); }

    // Narrow ways: the cell that holds each end, or the nearest one inboard.
    // A wound must reach a space of some size: behind the plating the model has
    // pockets that nothing leads out of.
    let room: Vec<f64> = (0..n).map(|c| size.get(&find(&mut root, c as u32)).map_or(0.0, |s| s.1)).collect();
    let cell_at = |x: f32, y: f32, z: f32, least: f64| -> Option<u32> {
        let i = (((x - x0) / dx) as usize).min(nx - 1); let mut v = y;
        for _ in 0..(9.0 / dx) as usize { let c = (((v - y0) / dx) as usize).min(ny - 1) * nx + i;
            for k in start[c]..start[c + 1] { let k = k as usize; if sea[k] == 0 && lo[k] < z + 0.12 && hi[k] > z && hi[k] - lo[k] > 0.25 && room[k] > least { return Some(k as u32); } }
            v -= v.signum() * dx; if v.abs() < dx { break; } }
        None };
    let mut lost = 0; let mut narrow: Vec<[u32; 6]> = vec![];
    for (n, q) in ways.chunks_exact(8).enumerate() {
        let a = if q[0] < -900.0 { Some(u32::MAX) } else { cell_at(q[0], q[1], q[2], 0.0) }; let b = cell_at(q[3], q[4], q[5], if q[0] < -900.0 && q[2] < 6.0 { 60.0 } else { 0.0 });
        let (Some(a), Some(b)) = (a, b) else { if q[7] >= 0.0 { println!("  no cell for the way at x {:.1} y {:.1} z {:.1}", q[3], q[4], q[5]); } lost += 1; continue }; if a == b { lost += 1; continue; }
        let sill = if a == u32::MAX { q[2] } else { q[2].max(q[5]) }; narrow.push([a, b, sill.to_bits(), q[6].to_bits(), q[7].to_bits(), n as u32]);
    }
    println!("{} narrow ways, {lost} lost", narrow.len());

    // save: counts, then arrays one after another. Little-endian 4-byte words.
    let mut b: Vec<u8> = vec![]; let mut u = |v: u32| b.extend(v.to_le_bytes());
    for v in [n as u32, kept.len() as u32, nx as u32, ny as u32, dx.to_bits(), x0.to_bits(), y0.to_bits(), narrow.len() as u32] { u(v); }
    for v in &col_of { u(*v); } for v in &lo { u(v.to_bits()); } for v in &hi { u(v.to_bits()); } for v in &sea { u(*v as u32); }
    for l in &kept { u(l.a); } for l in &kept { u(l.b); } for l in &kept { u(l.sill.to_bits()); } for l in &kept { u(l.head.to_bits()); }
    for l in &kept { u(l.clear.to_bits()); } for l in &kept { u(l.door << 1 | l.dir); }
    for k in 0..6 { for q in &narrow { u(q[k]); } }
    for v in shell.iter().chain(&house) { u(v.to_bits()); }
    fs::write(format!("{dir}/flood/cells.bin"), b).unwrap();
    fs::write(format!("{dir}/flood/walls.bin"), beside.iter().flat_map(|v| v.load(Relaxed).to_le_bytes()).collect::<Vec<u8>>()).unwrap();
    // For falls.mjs: a byte a cell, what its floor is made of; a byte a link, what holds water back there.
    let mut made: Vec<u8> = cols.iter().flat_map(|c| c.iter().map(|s| s.made)).collect(); made.extend(kept.iter().map(|l| l.why)); fs::write(format!("{dir}/flood/why.bin"), made).unwrap();
    println!("written {:.1}s", t0.elapsed().as_secs_f32());
}
