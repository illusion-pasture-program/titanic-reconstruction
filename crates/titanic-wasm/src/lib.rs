use std::collections::HashMap;
use std::hash::{BuildHasherDefault, Hasher};
use wasm_bindgen::prelude::*;

/// Fast non-cryptographic integer hasher (FxHash) — avoids SipHash overhead on
/// millions of plane keys during `resolve_surfaces_wasm`.
#[derive(Default)]
struct FxHasher(u64);
impl Hasher for FxHasher {
    #[inline]
    fn finish(&self) -> u64 { self.0 }
    #[inline]
    fn write(&mut self, bytes: &[u8]) {
        for &b in bytes {
            self.0 = (self.0.rotate_left(5) ^ (b as u64)).wrapping_mul(0x517cc1b727220a95);
        }
    }
    #[inline]
    fn write_u32(&mut self, i: u32) {
        self.0 = (self.0.rotate_left(5) ^ (i as u64)).wrapping_mul(0x517cc1b727220a95);
    }
    #[inline]
    fn write_i64(&mut self, i: i64) {
        self.0 = (self.0.rotate_left(5) ^ (i as u64)).wrapping_mul(0x517cc1b727220a95);
    }
}
type FxMap<K, V> = HashMap<K, V, BuildHasherDefault<FxHasher>>;

/// Exact port of src/walk/lampField.js `bakeLamps()` inner voxel accumulation + RGBA8 packing.
/// `lamps` is a flat f32 slice with 10 floats per lamp:
///   [x, y, z, watts, r_a, r_b, r_lo, r_hi, floor_z, mount_z]
#[wasm_bindgen]
pub fn bake_lamps_3d(lamps: &[f32], limit: usize) -> Vec<u8> {
    let nx = limit.min(512);
    let ny: usize = 96;
    let nz: usize = 96;
    let dx = 288.0f32 / (nx as f32);
    let dy = 36.0f32 / (ny as f32);
    let dz = 36.0f32 / (nz as f32);

    let total = nx * ny * nz * 4;
    let mut field = vec![0.0f32; total];

    let range = |lo: f32, hi: f32, step: f32, n: usize| -> (isize, isize) {
        let a = (lo / step - 0.5).ceil().max(0.0) as isize;
        let b = ((hi / step - 0.5).floor() as isize).min((n as isize) - 1);
        (a, b)
    };

    let count = lamps.len() / 10;
    for m in 0..count {
        let o = m * 10;
        let x = lamps[o];
        let y = lamps[o + 1];
        let z = lamps[o + 2];
        let watts = lamps[o + 3];
        let ra = lamps[o + 4];
        let rb = lamps[o + 5];
        let rlo = lamps[o + 6];
        let rhi = lamps[o + 7];
        let floor_z = lamps[o + 8];
        let mount_z = lamps[o + 9];

        let (a, b) = range((x - 5.0).max(ra - 0.06) + 12.0, (x + 5.0).min(rb + 0.06) + 12.0, dx, nx);
        let (l, h) = range((y - 5.0).max(rlo - 0.06) + 18.0, (y + 5.0).min(rhi + 0.06) + 18.0, dy, ny);
        let (p, q) = range((floor_z - 0.04).max(z - 5.0) + 1.0, mount_z + 1.0, dz, nz);

        if a > b || l > h || p > q {
            continue;
        }

        for k in (p as usize)..=(q as usize) {
            let w = z + 1.0 - (k as f32 + 0.5) * dz;
            let w2 = w * w;
            let k_off = k * ny;
            for j in (l as usize)..=(h as usize) {
                let v = y + 18.0 - (j as f32 + 0.5) * dy;
                let vw2 = v * v + w2;
                if vw2 >= 25.0 {
                    continue;
                }
                let row_off = (j + k_off) * nx;
                for i in (a as usize)..=(b as usize) {
                    let u = x + 12.0 - (i as f32 + 0.5) * dx;
                    let d2 = u * u + vw2;
                    if d2 >= 25.0 {
                        continue;
                    }
                    let term = 1.0 - (d2 / 25.0) * (d2 / 25.0);
                    let f = watts * term * term / (0.36 + d2);
                    let s = f / (0.04 + d2).sqrt();
                    let n = 4 * (i + row_off);
                    field[n] += s * u;
                    field[n + 1] += s * v;
                    field[n + 2] += s * w;
                    field[n + 3] += f;
                }
            }
        }
    }

    let mut bytes = vec![0u8; total];
    let mut i = 0;
    while i < total {
        let f = field[i + 3];
        if f == 0.0 {
            bytes[i] = 128;
            bytes[i + 1] = 128;
            bytes[i + 2] = 128;
            bytes[i + 3] = 0;
        } else {
            let inv_f = 127.0 / f;
            bytes[i] = (128.0 + field[i] * inv_f).round().clamp(0.0, 255.0) as u8;
            bytes[i + 1] = (128.0 + field[i + 1] * inv_f).round().clamp(0.0, 255.0) as u8;
            bytes[i + 2] = (128.0 + field[i + 2] * inv_f).round().clamp(0.0, 255.0) as u8;
            bytes[i + 3] = (72.0 * f.sqrt()).round().min(255.0) as u8;
        }
        i += 4;
    }

    bytes
}

// ---------------------------------------------------------------------------
// Exact Rust/WASM port of src/walk/surfaceFit.js `resolve()`
// ---------------------------------------------------------------------------

const EPS: f64 = 1e-7;

type Vert6 = [f64; 6]; // [u, v, w, b0, b1, b2]

#[inline(always)]
fn side(a: &Vert6, b: &Vert6, p: &Vert6) -> f64 {
    (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])
}

#[inline(always)]
fn mix_v(p: &Vert6, q: &Vert6, t: f64) -> Vert6 {
    [
        p[0] + t * (q[0] - p[0]),
        p[1] + t * (q[1] - p[1]),
        p[2] + t * (q[2] - p[2]),
        p[3] + t * (q[3] - p[3]),
        p[4] + t * (q[4] - p[4]),
        p[5] + t * (q[5] - p[5]),
    ]
}

// Stack-allocated polygon (max 12 vertices after 3 half-plane clips of a triangle/convex piece)
// Eliminates millions of tiny heap Vec<Vert6> allocations during surface clipping.
#[derive(Clone, Copy)]
struct Poly {
    verts: [Vert6; 12],
    len: usize,
}

impl Poly {
    #[inline(always)]
    fn new() -> Self {
        Self { verts: [[0.0; 6]; 12], len: 0 }
    }
    #[inline(always)]
    fn from_tri(t: &[Vert6; 3]) -> Self {
        let mut p = Self::new();
        p.verts[0] = t[0];
        p.verts[1] = t[1];
        p.verts[2] = t[2];
        p.len = 3;
        p
    }
    #[inline(always)]
    fn push(&mut self, v: Vert6) {
        if self.len < 12 {
            self.verts[self.len] = v;
            self.len += 1;
        }
    }
    #[inline(always)]
    fn slice(&self) -> &[Vert6] {
        &self.verts[..self.len]
    }
}

fn poly_area(p: &[Vert6]) -> f64 {
    if p.len() < 3 {
        return 0.0;
    }
    let mut sum = 0.0;
    for i in 2..p.len() {
        sum += side(&p[0], &p[i - 1], &p[i]);
    }
    sum.abs() * 0.5
}

fn split_poly(p: &Poly, a: &Vert6, b: &Vert6, sign: f64) -> (Poly, Poly) {
    let mut inside = Poly::new();
    let mut outside = Poly::new();
    let n = p.len;
    let mut last = p.verts[n - 1];
    let mut s = side(a, b, &last) * sign;
    for i in 0..n {
        let pt = p.verts[i];
        let v = side(a, b, &pt) * sign;
        if (v < 0.0) != (s < 0.0) {
            let q = mix_v(&last, &pt, s / (s - v));
            inside.push(q);
            outside.push(q);
        }
        if v < 0.0 {
            outside.push(pt);
        } else {
            inside.push(pt);
        }
        s = v;
        last = pt;
    }
    (inside, outside)
}

fn difference_poly_into(p: &Poly, mask: &[Vert6; 3], out: &mut Vec<Poly>) {
    let s = side(&mask[0], &mask[1], &mask[2]);
    let sign = if s > 0.0 { 1.0 } else if s < 0.0 { -1.0 } else { 0.0 };
    let mut rest = *p;
    let start_len = out.len();
    for i in 0..3 {
        let (next, piece) = split_poly(&rest, &mask[i], &mask[(i + 1) % 3], sign);
        if next.len < 3 {
            out.truncate(start_len);
            out.push(*p);
            return;
        }
        if poly_area(piece.slice()) > 1e-10 {
            out.push(piece);
        }
        rest = next;
    }
    if poly_area(rest.slice()) < 1e-9 {
        out.truncate(start_len);
        out.push(*p);
    }
}

#[inline(always)]
fn separates(p: &[Vert6; 3], q: &[Vert6; 3]) -> bool {
    let s_raw = side(&p[0], &p[1], &p[2]);
    let s = if s_raw > 0.0 { 1.0 } else if s_raw < 0.0 { -1.0 } else { 0.0 };
    for i in 0..3 {
        let a = &p[i];
        let b = &p[(i + 1) % 3];
        if q.iter().all(|t| s * side(a, b, t) < 1e-9) {
            return true;
        }
    }
    false
}

#[inline(always)]
fn same_plane(p: &[Vert6; 3], q: &[Vert6; 3]) -> bool {
    let a = &p[0];
    let b = &p[1];
    let c = &p[2];
    let det = side(a, b, c);
    let tol = 0.000012 * det.abs();
    q.iter().all(|t| {
        ((t[2] - a[2]) * det - (b[2] - a[2]) * side(a, t, c) - (c[2] - a[2]) * side(a, b, t)).abs() < tol
    })
}

#[inline(always)]
fn tri_poly(positions: &[f32], global_tri: usize, u: usize, v: usize, w: usize) -> [Vert6; 3] {
    let j = global_tri * 9;
    [
        [positions[j + u] as f64, positions[j + v] as f64, positions[j + w] as f64, 1.0, 0.0, 0.0],
        [positions[j + 3 + u] as f64, positions[j + 3 + v] as f64, positions[j + 3 + w] as f64, 0.0, 1.0, 0.0],
        [positions[j + 6 + u] as f64, positions[j + 6 + v] as f64, positions[j + 6 + w] as f64, 0.0, 0.0, 1.0],
    ]
}

struct PlaneItem {
    global_tri: u32,
    rank: i16,
    x_min: f64,
    x_max: f64,
    y_min: f64,
    y_max: f64,
}

#[wasm_bindgen]
pub struct SurfaceResolveResult {
    overlaps: u32,
    /// Triples: [mesh_idx, local_tri_idx, sub_tri_count]
    meta: Vec<u32>,
    /// For each sub-triangle: 9 floats (b0,b1,b2 for v0, v1, v2)
    bary: Vec<f32>,
}

#[wasm_bindgen]
impl SurfaceResolveResult {
    pub fn overlaps(&self) -> u32 {
        self.overlaps
    }
    pub fn meta(&self) -> Vec<u32> {
        self.meta.clone()
    }
    pub fn bary(&self) -> Vec<f32> {
        self.bary.clone()
    }
}

#[wasm_bindgen]
pub fn resolve_surfaces_wasm(
    positions: &[f32],
    mesh_tri_counts: &[u32],
    mesh_ranks: &[i32],
) -> SurfaceResolveResult {
    let total_tris = positions.len() / 9;
    if total_tris == 0 {
        return SurfaceResolveResult {
            overlaps: 0,
            meta: Vec::new(),
            bary: Vec::new(),
        };
    }

    let mut mesh_starts = Vec::with_capacity(mesh_tri_counts.len());
    let mut owner = vec![0u16; total_tris];
    let mut cursor = 0usize;
    for (slot, &cnt) in mesh_tri_counts.iter().enumerate() {
        mesh_starts.push(cursor);
        let end = cursor + (cnt as usize);
        for item in &mut owner[cursor..end] {
            *item = slot as u16;
        }
        cursor = end;
    }

    // Zero-allocation intrusive linked list per plane (avoids 150k+ Vec<u32> heap allocations)
    let mut head: FxMap<i64, i32> = FxMap::with_capacity_and_hasher(total_tris / 12 + 16, Default::default());
    let mut next = vec![-1i32; total_tris];
    for tri in 0..total_tris {
        let j = tri * 9;
        let x = positions[j] as f64;
        let y = positions[j + 1] as f64;
        let z = positions[j + 2] as f64;
        let a = positions[j + 3] as f64 - x;
        let b = positions[j + 4] as f64 - y;
        let c = positions[j + 5] as f64 - z;
        let d = positions[j + 6] as f64 - x;
        let e = positions[j + 7] as f64 - y;
        let h = positions[j + 8] as f64 - z;
        let l = b * h - e * c;
        let m = c * d - h * a;
        let n = a * e - d * b;
        let mag = l.abs().max(m.abs()).max(n.abs());
        if mag < 1e-6 {
            continue;
        }
        let w: usize = if l.abs() == mag { 0 } else if m.abs() == mag { 1 } else { 2 };
        let k: i64 = if (a == 0.0 && d == 0.0) || (b == 0.0 && e == 0.0) || (c == 0.0 && h == 0.0) {
            ((positions[j + w] as f64) * 1e6).round() as i64 * 4 + (w as i64)
        } else {
            if mag < 0.00015 {
                continue;
            }
            let s = if w == 0 { l } else if w == 1 { m } else { n };
            let aa = ((if w == 0 { m } else if w == 1 { n } else { l }) / s * 500.0).round() as i64;
            let bb = ((if w == 0 { n } else if w == 1 { l } else { m }) / s * 500.0).round() as i64;
            let cc = ((l * x + m * y + n * z) / s * 100.0).round() as i64;
            4 * (100_000_000_000i64 + (cc + 60000) * 1_004_004 + (aa + 500) * 1002 + bb + 500) + (w as i64)
        };
        let entry = head.entry(k).or_insert(-1);
        next[tri] = *entry;
        *entry = tri as i32;
    }

    let mut changes: FxMap<u32, Vec<Poly>> = FxMap::default();
    let mut overlaps: u32 = 0;
    let mut list: Vec<PlaneItem> = Vec::with_capacity(256);
    let mut next_pieces: Vec<Poly> = Vec::with_capacity(16);

    for (key, first) in head {
        if first < 0 || next[first as usize] < 0 {
            continue;
        }
        let w = key.rem_euclid(4) as usize;
        let u = (w + 1) % 3;
        let v = (w + 2) % 3;

        list.clear();
        let mut cur = first;
        while cur >= 0 {
            let gt = cur as u32;
            let j = (gt as usize) * 9;
            let x0 = positions[j + u] as f64;
            let x1 = positions[j + 3 + u] as f64;
            let x2 = positions[j + 6 + u] as f64;
            let y0 = positions[j + v] as f64;
            let y1 = positions[j + 3 + v] as f64;
            let y2 = positions[j + 6 + v] as f64;
            let m_idx = owner[gt as usize];
            list.push(PlaneItem {
                global_tri: gt,
                rank: mesh_ranks[m_idx as usize] as i16,
                x_min: x0.min(x1).min(x2),
                x_max: x0.max(x1).max(x2),
                y_min: y0.min(y1).min(y2),
                y_max: y0.max(y1).max(y2),
            });
            cur = next[cur as usize];
        }
        list.sort_unstable_by(|a, b| a.x_min.total_cmp(&b.x_min));

        let len = list.len();
        for i in 0..len {
            let a = &list[i];
            let mut poly_a_opt: Option<[Vert6; 3]> = None;
            for j in (i + 1)..len {
                let b = &list[j];
                if b.x_min >= a.x_max - EPS {
                    break;
                }
                if a.y_max <= b.y_min + EPS || b.y_max <= a.y_min + EPS {
                    continue;
                }
                let pa = *poly_a_opt.get_or_insert_with(|| tri_poly(positions, a.global_tri as usize, u, v, w));
                let pb = tri_poly(positions, b.global_tri as usize, u, v, w);
                if separates(&pa, &pb) || separates(&pb, &pa) || !same_plane(&pa, &pb) {
                    continue;
                }
                let a_wins = a.rank > b.rank || (a.rank == b.rank && a.global_tri > b.global_tri);
                let (loser_tri, loser_poly, mask) = if a_wins {
                    (b.global_tri, pb, pa)
                } else {
                    (a.global_tri, pa, pb)
                };
                let existing = changes.entry(loser_tri).or_insert_with(|| vec![Poly::from_tri(&loser_poly)]);
                if existing.is_empty() {
                    continue;
                }
                next_pieces.clear();
                for r in existing.iter() {
                    difference_poly_into(r, &mask, &mut next_pieces);
                }
                std::mem::swap(existing, &mut next_pieces);
                overlaps += 1;
            }
        }
    }

    let mut meta: Vec<u32> = Vec::with_capacity(changes.len() * 3);
    let mut bary: Vec<f32> = Vec::new();
    for (gt, parts) in changes {
        let m_idx = owner[gt as usize] as usize;
        let local_tri = (gt as usize) - mesh_starts[m_idx];
        let mut sub_tris: u32 = 0;
        for part in &parts {
            if part.len >= 3 {
                let pv = part.slice();
                for t in 2..part.len {
                    let v0 = &pv[0];
                    let v1 = &pv[t - 1];
                    let v2 = &pv[t];
                    bary.extend_from_slice(&[
                        v0[3] as f32, v0[4] as f32, v0[5] as f32,
                        v1[3] as f32, v1[4] as f32, v1[5] as f32,
                        v2[3] as f32, v2[4] as f32, v2[5] as f32,
                    ]);
                    sub_tris += 1;
                }
            }
        }
        meta.push(m_idx as u32);
        meta.push(local_tri as u32);
        meta.push(sub_tris);
    }

    SurfaceResolveResult { overlaps, meta, bary }
}

/// Zero-copy staging buffer so JS can write each mesh's Float32Array directly
/// into WASM linear memory without allocating a 192 MB intermediate JS buffer.
#[wasm_bindgen]
pub struct SurfaceWorkspace {
    buf: Vec<f32>,
}

#[wasm_bindgen]
impl SurfaceWorkspace {
    #[wasm_bindgen(constructor)]
    pub fn new(len: usize) -> SurfaceWorkspace {
        SurfaceWorkspace { buf: vec![0.0; len] }
    }

    pub fn ptr(&self) -> *const f32 {
        self.buf.as_ptr()
    }

    pub fn resolve(&self, mesh_tri_counts: &[u32], mesh_ranks: &[i32]) -> SurfaceResolveResult {
        resolve_surfaces_wasm(&self.buf, mesh_tri_counts, mesh_ranks)
    }
}
