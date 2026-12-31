// Incremental dirty-region light reuse (`BAKE_REUSE=<dir>`).
//
// Diffs `prev_dir/{bake.txt,geometry.bin,light.bin}` against the current scene:
//   1. Global sky/sun/materials must match (otherwise falls back to full bake).
//   2. Per-cell (4 m) triangle multiset hashes + lamp/port diffs find every changed region.
//   3. Dirty cells expand by REACH (16 m) for indirect bounce light; a 3 m halo is also
//      included in Round 1 so `share` and `known` have seamless boundary continuity.
//   4. Clean vertices copy their exact 8-byte RGBE from `prev_dir/light.bin` by (pos, nrm, mat).
use super::*;
use super::read::Draft;
use std::collections::HashSet;
use std::sync::atomic::{AtomicU64, Ordering};

const CELL: f32 = 4.0;
const REACH: f32 = 16.0;
const HALO: f32 = 3.0;
const STRIDE: usize = 32;

pub struct Reuse {
    /// Vertex-level mask: true if this vertex must be freshly baked (dirty or unmatched).
    pub dirty: Vec<bool>,
    /// Extended mask (dirty + 3 m halo) for Round 1 continuity.
    pub halo: Vec<bool>,
    /// Pre-filled 8-byte RGBE light for clean vertices (`[0; 8]` for dirty ones).
    pub kept: Vec<[u8; 8]>,
    pub dirty_count: usize,
}

#[inline]
fn mix64(mut x: u64) -> u64 {
    x ^= x >> 30;
    x = x.wrapping_mul(0xbf58476d1ce4e5b9);
    x ^= x >> 27;
    x = x.wrapping_mul(0x94d049bb133111eb);
    x ^ (x >> 31)
}

#[inline]
fn qf(v: f32) -> u64 {
    // Quantize to 0.1 mm so -0.0 and +0.0 hash identically.
    ((v * 1e4).round() as i64) as u64
}

#[inline]
fn v_hash(p: V, n: V, mat: u32) -> u64 {
    let mut h = mix64(qf(p[0]) ^ mix64(qf(p[1])) ^ mix64(qf(p[2]).wrapping_mul(3)));
    let nq = ((n[0] * 127.0).round() as i64 as u64 & 0xff)
        | ((((n[1] * 127.0).round() as i64 as u64) & 0xff) << 8)
        | ((((n[2] * 127.0).round() as i64 as u64) & 0xff) << 16)
        | ((mat as u64) << 24);
    h = mix64(h ^ nq);
    if h == 0 { 1 } else { h }
}

#[inline]
fn tri_hash(a: V, b: V, c: V, mat: u32) -> u64 {
    let ha = mix64(qf(a[0]) ^ mix64(qf(a[1])) ^ mix64(qf(a[2]).wrapping_mul(5)));
    let hb = mix64(qf(b[0]) ^ mix64(qf(b[1])) ^ mix64(qf(b[2]).wrapping_mul(5)));
    let hc = mix64(qf(c[0]) ^ mix64(qf(c[1])) ^ mix64(qf(c[2]).wrapping_mul(5)));
    mix64(ha.wrapping_add(hb).wrapping_add(hc) ^ ((mat as u64) << 32))
}

fn global_same(a: &Scene, b: &Scene) -> bool {
    let eq3 = |u: V, v: V| (0..3).all(|k| (u[k] - v[k]).abs() < 1e-5);
    if a.even != b.even || a.windows != b.windows || a.mats.len() != b.mats.len() { return false; }
    if !eq3(a.sun, b.sun) || !eq3(a.sun_color, b.sun_color) || !eq3(a.zenith, b.zenith) || !eq3(a.horizon, b.horizon) || !eq3(a.sea, b.sea) { return false; }
    for (ma, mb) in a.mats.iter().zip(&b.mats) {
        if ma.glass != mb.glass || ma.spread != mb.spread || !eq3(ma.albedo, mb.albedo) || !eq3(ma.pass, mb.pass) { return false; }
    }
    true
}

struct CellGrid { lo: V, dim: [usize; 3] }
impl CellGrid {
    fn new(pos_a: &[V], pos_b: &[V]) -> Self {
        let mut lo = [f32::MAX; 3]; let mut hi = [f32::MIN; 3];
        for p in pos_a.iter().chain(pos_b.iter()) {
            for k in 0..3 { lo[k] = lo[k].min(p[k]); hi[k] = hi[k].max(p[k]); }
        }
        if lo[0] > hi[0] { return CellGrid { lo: [0.0; 3], dim: [1, 1, 1] }; }
        for k in 0..3 { lo[k] -= CELL; hi[k] += CELL; }
        let dim = [0, 1, 2].map(|k| (((hi[k] - lo[k]) / CELL).ceil() as usize).max(1));
        CellGrid { lo, dim }
    }
    fn len(&self) -> usize { self.dim[0] * self.dim[1] * self.dim[2] }
    #[inline]
    fn idx(&self, p: V) -> usize {
        let x = (((p[0] - self.lo[0]) / CELL).floor() as isize).clamp(0, self.dim[0] as isize - 1) as usize;
        let y = (((p[1] - self.lo[1]) / CELL).floor() as isize).clamp(0, self.dim[1] as isize - 1) as usize;
        let z = (((p[2] - self.lo[2]) / CELL).floor() as isize).clamp(0, self.dim[2] as isize - 1) as usize;
        (z * self.dim[1] + y) * self.dim[0] + x
    }
    fn mark_radius(&self, mask: &mut [bool], p: V, r: f32) {
        let lo = [0, 1, 2].map(|k| (((p[k] - r - self.lo[k]) / CELL).floor() as isize).clamp(0, self.dim[k] as isize - 1) as usize);
        let hi = [0, 1, 2].map(|k| (((p[k] + r - self.lo[k]) / CELL).floor() as isize).clamp(0, self.dim[k] as isize - 1) as usize);
        for z in lo[2]..=hi[2] { for y in lo[1]..=hi[1] { let row = (z * self.dim[1] + y) * self.dim[0]; for x in lo[0]..=hi[0] { mask[row + x] = true; } } }
    }
    fn expand(&self, src: &[bool], cells_r: isize) -> Vec<bool> {
        let mut out = vec![false; self.len()];
        for z in 0..self.dim[2] {
            for y in 0..self.dim[1] {
                let row = (z * self.dim[1] + y) * self.dim[0];
                for x in 0..self.dim[0] {
                    if !src[row + x] { continue; }
                    let x0 = (x as isize - cells_r).max(0) as usize;
                    let x1 = (x as isize + cells_r).min(self.dim[0] as isize - 1) as usize;
                    let y0 = (y as isize - cells_r).max(0) as usize;
                    let y1 = (y as isize + cells_r).min(self.dim[1] as isize - 1) as usize;
                    let z0 = (z as isize - cells_r).max(0) as usize;
                    let z1 = (z as isize + cells_r).min(self.dim[2] as isize - 1) as usize;
                    for zz in z0..=z1 { for yy in y0..=y1 { let r = (zz * self.dim[1] + yy) * self.dim[0]; for xx in x0..=x1 { out[r + xx] = true; } } }
                }
            }
        }
        out
    }
}

fn cell_hashes(grid: &CellGrid, s: &Scene, d: &Draft) -> Vec<(u64, u64)> {
    let n = grid.len();
    let xors: Vec<AtomicU64> = (0..n).map(|_| AtomicU64::new(0)).collect();
    let sums: Vec<AtomicU64> = (0..n).map(|_| AtomicU64::new(0)).collect();
    points::all(s.tris.len(), |i| {
        let t = s.tris[i];
        let (a, b, c) = (d.pos[t[0] as usize], d.pos[t[1] as usize], d.pos[t[2] as usize]);
        let mid = [(a[0] + b[0] + c[0]) / 3.0, (a[1] + b[1] + c[1]) / 3.0, (a[2] + b[2] + c[2]) / 3.0];
        let ci = grid.idx(mid);
        let h = tri_hash(a, b, c, t[3]);
        xors[ci].fetch_xor(h, Ordering::Relaxed);
        sums[ci].fetch_add(h, Ordering::Relaxed);
    });
    (0..n).map(|i| (xors[i].load(Ordering::Relaxed), sums[i].load(Ordering::Relaxed))).collect()
}

pub fn prepare(prev_dir: &str, cur_scene: &Scene, cur_draft: &Draft, cur_raw: &[u8]) -> Option<Reuse> {
    let t0 = Instant::now();
    let prev_txt = fs::read_to_string(format!("{prev_dir}/bake.txt")).ok()?;
    let prev_geo = fs::read(format!("{prev_dir}/geometry.bin")).ok()?;
    let prev_light = fs::read(format!("{prev_dir}/light.bin")).ok()?;
    let (prev_scene, prev_draft) = read::read(&prev_txt, &prev_geo);
    if prev_light.len() < prev_draft.lit * 8 { return None; }
    if !global_same(&prev_scene, cur_scene) {
        println!("reuse: global sky/materials changed, running full bake");
        return None;
    }

    let grid = CellGrid::new(&prev_draft.pos, &cur_draft.pos);
    let mut changed_cells = vec![false; grid.len()];

    // 1. Diff lamps
    let lamp_key = |l: &Lamp| (qf(l.p[0]), qf(l.p[1]), qf(l.p[2]), qf(l.color[0]), qf(l.color[1]), qf(l.color[2]), qf(l.radius));
    let prev_lamps: HashSet<_> = prev_scene.lamps.iter().map(lamp_key).collect();
    let cur_lamps: HashSet<_> = cur_scene.lamps.iter().map(lamp_key).collect();
    for l in &prev_scene.lamps { if !cur_lamps.contains(&lamp_key(l)) { grid.mark_radius(&mut changed_cells, l.p, REACH); } }
    for l in &cur_scene.lamps { if !prev_lamps.contains(&lamp_key(l)) { grid.mark_radius(&mut changed_cells, l.p, REACH); } }

    // 2. Diff ports
    let port_key = |p: &Port| (qf(p.p[0]), qf(p.p[1]), qf(p.p[2]), qf(p.n[0]), qf(p.n[1]), qf(p.n[2]), qf(p.radius));
    let prev_ports: HashSet<_> = prev_scene.ports.iter().map(port_key).collect();
    let cur_ports: HashSet<_> = cur_scene.ports.iter().map(port_key).collect();
    for p in &prev_scene.ports { if !cur_ports.contains(&port_key(p)) { grid.mark_radius(&mut changed_cells, p.p, REACH); } }
    for p in &cur_scene.ports { if !prev_ports.contains(&port_key(p)) { grid.mark_radius(&mut changed_cells, p.p, REACH); } }

    // 3. Diff triangles per 4m spatial cell
    let ha = cell_hashes(&grid, &prev_scene, &prev_draft);
    let hb = cell_hashes(&grid, cur_scene, cur_draft);
    let mut tri_diff_cells = vec![false; grid.len()];
    let mut diff_n = 0usize;
    for i in 0..grid.len() {
        if ha[i] != hb[i] { tri_diff_cells[i] = true; diff_n += 1; }
    }
    let expanded = grid.expand(&tri_diff_cells, (REACH / CELL).ceil() as isize);
    for i in 0..grid.len() { changed_cells[i] |= expanded[i]; }
    let halo_cells = grid.expand(&changed_cells, (HALO / CELL).ceil() as isize);

    // Quick check: if >65% of lit vertices fall in dirty cells, skip reuse and do full bake.
    let mut cell_dirty_v = 0usize;
    for i in 0..cur_draft.lit { if changed_cells[grid.idx(cur_draft.pos[i])] { cell_dirty_v += 1; } }
    if cell_dirty_v * 100 > cur_draft.lit * 65 {
        println!("reuse: {}% of vertices dirty ({diff_n} changed cells), running full bake ({:.1}s)", cell_dirty_v * 100 / cur_draft.lit.max(1), t0.elapsed().as_secs_f32());
        return None;
    }

    // 4. Build open-addressed lookup table of prev lit vertices: hash -> index into prev_light
    let cap = (prev_draft.lit * 2).next_power_of_two().max(1024);
    let mask = cap - 1;
    let mut keys = vec![0u64; cap];
    let mut vals = vec![0u32; cap];
    for i in 0..prev_draft.lit {
        let mat = u32::from_le_bytes(prev_geo[i * STRIDE + 24..i * STRIDE + 28].try_into().unwrap()) & 0xffff;
        let h = v_hash(prev_draft.pos[i], prev_draft.nrm[i], mat);
        let mut slot = (h as usize) & mask;
        while keys[slot] != 0 && keys[slot] != h { slot = (slot + 1) & mask; }
        keys[slot] = h;
        vals[slot] = i as u32;
    }

    // 5. Match current clean vertices against prev_light
    let mut dirty = vec![false; cur_draft.lit];
    let mut halo = vec![false; cur_draft.lit];
    let mut kept = vec![[0u8; 8]; cur_draft.lit];
    let mut dirty_count = 0usize;
    for i in 0..cur_draft.lit {
        let ci = grid.idx(cur_draft.pos[i]);
        halo[i] = halo_cells[ci];
        if changed_cells[ci] {
            dirty[i] = true;
            dirty_count += 1;
            continue;
        }
        let mat = u32::from_le_bytes(cur_raw[i * STRIDE + 24..i * STRIDE + 28].try_into().unwrap()) & 0xffff;
        let h = v_hash(cur_draft.pos[i], cur_draft.nrm[i], mat);
        let mut slot = (h as usize) & mask;
        let mut found = None;
        while keys[slot] != 0 {
            if keys[slot] == h { found = Some(vals[slot] as usize); break; }
            slot = (slot + 1) & mask;
        }
        if let Some(pi) = found {
            kept[i].copy_from_slice(&prev_light[pi * 8..(pi + 1) * 8]);
        } else {
            dirty[i] = true;
            halo[i] = true;
            dirty_count += 1;
        }
    }

    if dirty_count * 100 > cur_draft.lit * 65 {
        println!("reuse: {}% of vertices dirty after vertex match, running full bake ({:.1}s)", dirty_count * 100 / cur_draft.lit.max(1), t0.elapsed().as_secs_f32());
        return None;
    }
    println!(
        "reuse: {dirty_count} of {} vertices dirty ({:.1}%, {diff_n} changed cells), diffed in {:.2}s",
        cur_draft.lit,
        dirty_count as f64 * 100.0 / cur_draft.lit.max(1) as f64,
        t0.elapsed().as_secs_f32()
    );
    Some(Reuse { dirty, halo, kept, dirty_count })
}
