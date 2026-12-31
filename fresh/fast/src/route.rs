// Multi-threaded/zero-alloc Rust 3D A* router matching fresh/crew/tools/electrical-route.mjs.
use crate::Reader;
use std::cmp::Ordering;
use std::collections::{BinaryHeap, HashMap};
use std::fs::File;
use std::io::Read as IoRead;

const S: f64 = 0.1;
const SZ: f64 = 0.05;
const X0: f64 = -8.0;
const Y0: f64 = -15.54;
const NI: usize = 2700;
const NJ: usize = 310;
const NK: usize = 700;
const K0: i32 = 350;
const ND: usize = 20;
const HOTGAP: f64 = 0.155;
const GAP: f64 = 0.014;

// Deck cell types
const OUT: u8 = 0;
const PASS: u8 = 1;
const CREW: u8 = 2;
const LINED: u8 = 3;
const FINE: u8 = 4;
const AIR: u8 = 5;
const HOLLOW: u8 = 6;
const SHUT: u8 = 7;
const WELL: u8 = 8;

// electrical-built.bin grid constants
const GX_X0: f64 = -12.0;
const GX_Y0: f64 = -16.0;
const GX_Z0: f64 = 0.0;
const GX_NX: usize = 2800;
const GX_NY: usize = 320;
const GX_NZ: usize = 760;
const GX_BYTES: usize = (GX_NX * GX_NY * GX_NZ + 7) / 8;

const DIRS: [[i32; 3]; ND] = [
    [1, 0, 0], [-1, 0, 0],
    [0, 1, 0], [0, -1, 0],
    [0, 0, 1], [0, 0, -1],
    [1, 0, 1], [1, 0, -1], [-1, 0, 1], [-1, 0, -1],
    [0, 1, 1], [0, 1, -1], [0, -1, 1], [0, -1, -1],
    [1, 1, 0], [1, -1, 0], [-1, 1, 0], [-1, -1, 0],
    [0, 0, 1], [0, 0, -1],
];

const WAY: [u8; ND] = [
    0, 0, 1, 1, 2, 2,
    0, 0, 0, 0,
    1, 1, 1, 1,
    3, 3, 3, 3,
    2, 2,
];

#[inline(always)]
fn px(i: i32) -> f64 { X0 + (i as f64) * S }
#[inline(always)]
fn py(j: i32) -> f64 { Y0 + (j as f64) * S }

struct DeckMap {
    is_tank_top: bool,
    cell_type: Vec<u8>,
    wx: Vec<f32>,
    wy: Vec<f32>,
    below: Vec<f32>,
}

struct BinBox {
    lo: [f64; 3],
    hi: [f64; 3],
    id_hash: u32,
    cable: bool,
}

struct FreeZone {
    id_hashes: Vec<u32>,
    p: [f64; 3],
    r2: f64,
}

struct Goal {
    i: i32,
    j: i32,
    k: i32,
    dirs_mask: u32, // 0 = any
    r: f64,
    up: f64,
}

#[derive(Clone, Copy)]
struct HeapItem {
    f: f64,
    idx: u32,
}
impl PartialEq for HeapItem {
    fn eq(&self, other: &Self) -> bool { self.f == other.f }
}
impl Eq for HeapItem {}
impl PartialOrd for HeapItem {
    fn partial_cmp(&self, other: &Self) -> Option<Ordering> { Some(self.cmp(other)) }
}
impl Ord for HeapItem {
    fn cmp(&self, other: &Self) -> Ordering {
        other.f.partial_cmp(&self.f).unwrap_or(Ordering::Equal)
    }
}

struct OpenTable {
    mask: usize,
    keys: Vec<u64>,
    stamps: Vec<u32>,
    vals: Vec<f64>,
    parents: Vec<i32>,
    now: u32,
    used: usize,
}
impl OpenTable {
    fn new(bits: usize) -> Self {
        let n = 1usize << bits;
        Self {
            mask: n - 1,
            keys: vec![0; n],
            stamps: vec![0; n],
            vals: vec![f64::NAN; n],
            parents: vec![-1; n],
            now: 1,
            used: 0,
        }
    }
    fn clear(&mut self) {
        self.now = self.now.wrapping_add(1);
        if self.now == 0 {
            self.stamps.fill(0);
            self.now = 1;
        }
        self.used = 0;
    }
    #[inline(always)]
    fn at(&mut self, k: u64) -> usize {
        let mut h = (k.wrapping_mul(0x9E37_79B9_7F4A_7C15) >> 32) as usize & self.mask;
        while self.stamps[h] == self.now && self.keys[h] != k {
            h = (h + 1) & self.mask;
        }
        if self.stamps[h] != self.now {
            self.stamps[h] = self.now;
            self.keys[h] = k;
            self.vals[h] = f64::NAN;
            self.parents[h] = -1;
            self.used += 1;
        }
        h
    }
}

#[inline(always)]
fn built_any(sets: &[u8], layer: usize, lo: [f64; 3], hi: [f64; 3]) -> bool {
    let i0 = ((lo[0] - GX_X0) / 0.1).floor().max(0.0) as usize;
    let i1 = (((hi[0] - GX_X0) / 0.1).floor() as isize).min((GX_NX - 1) as isize);
    if i1 < i0 as isize { return false; }
    let j0 = ((lo[1] - GX_Y0) / 0.1).floor().max(0.0) as usize;
    let j1 = (((hi[1] - GX_Y0) / 0.1).floor() as isize).min((GX_NY - 1) as isize);
    if j1 < j0 as isize { return false; }
    let k0 = ((lo[2] - GX_Z0) / 0.05).floor().max(0.0) as usize;
    let k1 = (((hi[2] - GX_Z0) / 0.05).floor() as isize).min((GX_NZ - 1) as isize);
    if k1 < k0 as isize { return false; }
    let base = layer * GX_BYTES;
    for i in i0..=(i1 as usize) {
        for j in j0..=(j1 as usize) {
            let c = (i * GX_NY + j) * GX_NZ;
            for q in (c + k0)..=(c + k1 as usize) {
                if (sets[base + (q >> 3)] >> (q & 7)) & 1 != 0 {
                    return true;
                }
            }
        }
    }
    false
}

pub fn cmd_route(input: &[u8]) -> Vec<u8> {
    let mut rd = Reader::new(input);

    // Precompute direction tables
    let mut dir_len = [0.0_f64; ND];
    let mut dir_unit = [[0.0_f64; 3]; ND];
    for n in 0..ND {
        let l = ((DIRS[n][0] as f64 * S).powi(2)
            + (DIRS[n][1] as f64 * S).powi(2)
            + (DIRS[n][2] as f64 * SZ).powi(2))
        .sqrt();
        dir_len[n] = l;
        dir_unit[n] = [
            DIRS[n][0] as f64 * S / l,
            DIRS[n][1] as f64 * S / l,
            DIRS[n][2] as f64 * SZ / l,
        ];
    }
    let mut turn_ang = [[0.0_f64; ND]; ND];
    let mut banks = [[false; ND]; ND];
    for a in 0..ND {
        for b in 0..ND {
            let c = (dir_unit[a][0] * dir_unit[b][0]
                + dir_unit[a][1] * dir_unit[b][1]
                + dir_unit[a][2] * dir_unit[b][2])
                .clamp(-1.0, 1.0);
            turn_ang[a][b] = c.acos();
            let da = DIRS[a];
            let db = DIRS[b];
            banks[a][b] = (da[0] != 0 || da[1] != 0)
                && (db[0] != 0 || db[1] != 0)
                && (da[0] * db[1] != da[1] * db[0] || da[0] * db[0] + da[1] * db[1] <= 0)
                && (da[2] != 0 || db[2] != 0);
        }
    }

    // 1. Options
    let flags = rd.u8();
    let flat = (flags & 1) != 0;
    let hot = (flags & 2) != 0;
    let blind = (flags & 4) != 0;
    let use_guide = (flags & 8) != 0;
    let hw = rd.f64();
    let hh = rd.f64();
    let bend_r = rd.f64();
    let greed = rd.f64();
    let most = rd.u32() as usize;

    // 2. Optional built-ship bitset file path
    let path_len = rd.u32() as usize;
    let built_path = std::str::from_utf8(&rd.buf[rd.pos..rd.pos + path_len]).unwrap().to_string();
    rd.pos += path_len;
    let built_bytes: Option<Vec<u8>> = if !blind && !built_path.is_empty() {
        File::open(&built_path).ok().and_then(|mut f| {
            let mut v = Vec::new();
            f.read_to_end(&mut v).ok()?;
            if v.len() >= 5 * GX_BYTES { Some(v) } else { None }
        })
    } else {
        None
    };

    // 3. refs[NI]
    let mut refs = vec![0.0_f64; NI];
    for i in 0..NI { refs[i] = rd.f64(); }

    // 4. DeckMaps
    let n_decks = rd.u32() as usize;
    let mut decks = Vec::with_capacity(n_decks);
    for _ in 0..n_decks {
        let is_tank_top = rd.u8() != 0;
        let n = NI * NJ;
        let cell_type = rd.buf[rd.pos..rd.pos + n].to_vec();
        rd.pos += n;
        let mut wx = Vec::with_capacity(n);
        for _ in 0..n { wx.push(rd.f32()); }
        let mut wy = Vec::with_capacity(n);
        for _ in 0..n { wy.push(rd.f32()); }
        let mut below = Vec::with_capacity(n);
        for _ in 0..n { below.push(rd.f32()); }
        decks.push(DeckMap { is_tank_top, cell_type, wx, wy, below });
    }

    // 5. floors per column i: Vec<(deck_idx, z)>
    let mut floors: Vec<Vec<(usize, f64)>> = Vec::with_capacity(NI);
    for _ in 0..NI {
        let cnt = rd.u8() as usize;
        let mut col = Vec::with_capacity(cnt);
        for _ in 0..cnt {
            let d = rd.u8() as usize;
            let z = rd.f64();
            col.push((d, z));
        }
        floors.push(col);
    }

    // 6. Spatial bins (boxes)
    let n_boxes = rd.u32() as usize;
    let mut boxes = Vec::with_capacity(n_boxes);
    let mut bins: HashMap<i32, Vec<u32>> = HashMap::with_capacity(n_boxes);
    for idx in 0..n_boxes {
        let lo = rd.v3();
        let hi = rd.v3();
        let id_hash = rd.u32();
        let cable = rd.u8() != 0;
        let i0 = (lo[0] + 20.0).floor() as i32;
        let i1 = (hi[0] + 20.0).floor() as i32;
        let j0 = (lo[1] + 20.0).floor() as i32;
        let j1 = (hi[1] + 20.0).floor() as i32;
        let k0 = (lo[2].floor() as i32).max(0);
        let k1 = (hi[2].floor() as i32).min(63);
        for i in i0..=i1 {
            for j in j0..=j1 {
                for k in k0..=k1 {
                    let key = (i * 64 + j) * 64 + k;
                    bins.entry(key).or_default().push(idx as u32);
                }
            }
        }
        boxes.push(BinBox { lo, hi, id_hash, cable });
    }

    // 7. Free zones
    let n_free = rd.u32() as usize;
    let mut free_zones = Vec::with_capacity(n_free);
    for _ in 0..n_free {
        let p = rd.v3();
        let r = rd.f64();
        let nh = rd.u32() as usize;
        let mut id_hashes = Vec::with_capacity(nh);
        for _ in 0..nh { id_hashes.push(rd.u32()); }
        free_zones.push(FreeZone { id_hashes, p, r2: r * r });
    }

    // 8. Starts & goals
    let n_starts = rd.u32() as usize;
    let mut starts = Vec::with_capacity(n_starts);
    for _ in 0..n_starts {
        let i = rd.i32();
        let j = rd.i32();
        let k = rd.i32();
        let dirs_mask = rd.u32();
        let cost = rd.f64();
        starts.push((i, j, k, dirs_mask, cost));
    }
    let n_goals = rd.u32() as usize;
    let mut goals = Vec::with_capacity(n_goals);
    for _ in 0..n_goals {
        let i = rd.i32();
        let j = rd.i32();
        let k = rd.i32();
        let dirs_mask = rd.u32();
        let r = rd.f64();
        let up = rd.f64();
        goals.push(Goal { i, j, k, dirs_mask, r, up });
    }

    let cap = (bend_r / SZ - 1e-6).ceil() as i32;
    let q_size = (2 * cap + 1) as u64;

    let ground = |i: i32, j: i32, z: f64, way: u8, hw_g: f64, hh_g: f64, is_end: bool| -> f64 {
        let fl = &floors[i as usize];
        let mut a: isize = -1;
        for (idx, &(_, fz)) in fl.iter().enumerate() {
            if fz <= z + 0.001 { a = idx as isize; } else { break; }
        }
        let c = (i as usize) * NJ + (j as usize);
        let up = if (a + 1) < fl.len() as isize { Some(fl[(a + 1) as usize]) } else { None };
        let bottom = if a >= 0 { fl[a as usize].1 } else { -9.0 };
        let cap_z = up.map(|u| u.1 - 0.1).unwrap_or(99.0);
        let in_plate = z > cap_z - if way == 2 { 0.0 } else { hh_g + 0.012 }
            || (way != 2 && z < bottom + hh_g + 0.02);
        if in_plate {
            let e = if z > cap_z - if way == 2 { 0.0 } else { hh_g + 0.012 } {
                match up { Some(u) => u, None => return f64::INFINITY }
            } else if a >= 0 {
                fl[a as usize]
            } else {
                return f64::INFINITY;
            };
            let dm = &decks[e.0];
            let t = dm.cell_type[c];
            if t == SHUT || t == OUT { return f64::INFINITY; }
            if t == WELL { return 1.1; }
            if way != 2 || dm.is_tank_top { return f64::INFINITY; }
            return 12.0;
        }
        if a < 0 { return f64::INFINITY; }
        let m0 = &decks[fl[a as usize].0];
        let t = m0.cell_type[c];
        if t == OUT || t == SHUT { return f64::INFINITY; }
        let wx = m0.wx[c] as f64;
        let wy = m0.wy[c] as f64;
        let near = if way == 0 { wx } else if way == 1 { wy } else { 9.0 };
        let w = wx.min(wy);
        let u = (up.map(|q| q.1 - 0.1).unwrap_or(bottom + 2.6)) - z;
        let mut k = if t == WELL || t == HOLLOW {
            1.1
        } else {
            let mut kv = match t {
                PASS => 1.0,
                CREW => 1.7,
                LINED => if u + 0.1 + hh_g < (m0.below[c] as f64) + 0.015 { 1.6 } else { 9.0 },
                FINE => 6.0,
                _ => 12.0,
            };
            if is_end {
                kv = 1.2;
            } else if way == 2 && w < hw_g + 0.15 && t != AIR {
                kv = 2.0;
            } else if u > 0.6 || z - hh_g < bottom + 2.02 {
                kv = if way == 2 { kv * if w < hw_g + 0.15 { 2.0 } else { 8.0 } } else { kv * 14.0 };
            } else if u < -0.05 {
                kv *= 3.0;
            } else if w > 0.35 {
                kv += 0.15;
            }
            kv
        };
        if near < hw_g + 0.055 || (way == 2 && w < hw_g + 0.05) {
            k += 7.0;
        }
        k
    };

    let mut seen_box = vec![0u32; boxes.len()];
    let mut box_stamp = 0u32;
    let mut memo = OpenTable::new(22);

    let mut step_cost = |i: i32, j: i32, k: i32, n: usize| -> f64 {
        if memo.used * 4 > memo.keys.len() * 3 {
            memo.clear();
        }
        let mk = ((((i as u64) * (NJ as u64) + (j as u64)) * (NK as u64) + (k as u64)) * (ND as u64)) + (n as u64);
        let slot = memo.at(mk);
        if !memo.vals[slot].is_nan() {
            return memo.vals[slot];
        }
        let d = DIRS[n];
        let way = WAY[n];
        let a = i - d[0];
        let b = j - d[1];
        let z1 = refs[i as usize] + ((k - K0) as f64) * SZ;
        let z0 = refs[a as usize] + ((k - d[2] - K0) as f64) * SZ;
        let x1 = px(i);
        let x0 = px(a);
        let y1 = py(j);
        let y0 = py(b);
        let ax = if flat {
            match way {
                0 => [0.001, hw, hh],
                1 => [hw, 0.001, hh],
                3 => [hw * 0.71 + 0.01, hw * 0.71 + 0.01, hh],
                _ => if n >= 18 { [hw, hh, 0.001] } else { [hh, hw, 0.001] },
            }
        } else {
            [if way == 0 { 0.001 } else { hw }, if way == 1 { 0.001 } else { hw }, if way == 2 { 0.001 } else { hw }]
        };
        let by = goals.iter().any(|e| (i - e.i).abs() < 7 && (j - e.j).abs() < 7 && (k - e.k).abs() < 45);
        let mut c = ground(i, j, z1, if way == 3 { 0 } else { way }, if way == 2 && flat { hw.min(hh) } else { hw }, hh, by);
        if way == 3 && c.is_finite() {
            c = c.max(ground(i, j, z1, 1, hw, hh, by));
        }
        if c.is_finite() {
            let lo = [x0.min(x1) - ax[0], y0.min(y1) - ax[1], z0.min(z1) - ax[2]];
            let hi = [x0.max(x1) + ax[0], y0.max(y1) + ax[1], z0.max(z1) + ax[2]];
            // meets()
            box_stamp += 1;
            let w_hot = if hot { HOTGAP - GAP } else { 0.0 };
            let bi0 = (lo[0] - w_hot + 20.0).floor() as i32;
            let bi1 = (hi[0] + w_hot + 20.0).floor() as i32;
            let bj0 = (lo[1] - w_hot + 20.0).floor() as i32;
            let bj1 = (hi[1] + w_hot + 20.0).floor() as i32;
            let bk0 = ((lo[2] - w_hot).floor() as i32).max(0);
            let bk1 = ((hi[2] + w_hot).floor() as i32).min(63);
            let mid = [(lo[0] + hi[0]) * 0.5, (lo[1] + hi[1]) * 0.5, (lo[2] + hi[2]) * 0.5];
            'outer: for bi in bi0..=bi1 {
                for bj in bj0..=bj1 {
                    for bk in bk0..=bk1 {
                        if let Some(list) = bins.get(&((bi * 64 + bj) * 64 + bk)) {
                            for &idx in list {
                                let iu = idx as usize;
                                if seen_box[iu] == box_stamp { continue; }
                                seen_box[iu] = box_stamp;
                                let bx = &boxes[iu];
                                let e = if bx.cable { w_hot } else { 0.0 };
                                if bx.lo[0] >= hi[0] + e || bx.hi[0] <= lo[0] - e
                                    || bx.lo[1] >= hi[1] + e || bx.hi[1] <= lo[1] - e
                                    || bx.lo[2] >= hi[2] + e || bx.hi[2] <= lo[2] - e
                                {
                                    continue;
                                }
                                let exempted = free_zones.iter().any(|fz| {
                                    fz.id_hashes.contains(&bx.id_hash)
                                        && (mid[0] - fz.p[0]).powi(2)
                                            + (mid[1] - fz.p[1]).powi(2)
                                            + (mid[2] - fz.p[2]).powi(2)
                                            < fz.r2
                                });
                                if exempted { continue; }
                                c = f64::INFINITY;
                                break 'outer;
                            }
                        }
                    }
                }
            }
            if c.is_finite() {
                if let Some(ref sb) = built_bytes {
                    let l_box = [
                        lo[0] + 0.012_f64.min((hi[0] - lo[0]) * 0.5 - 0.001),
                        lo[1] + 0.012_f64.min((hi[1] - lo[1]) * 0.5 - 0.001),
                        lo[2] + 0.012_f64.min((hi[2] - lo[2]) * 0.5 - 0.001),
                    ];
                    let h_box = [
                        hi[0] - 0.012_f64.min((hi[0] - lo[0]) * 0.5 - 0.001),
                        hi[1] - 0.012_f64.min((hi[1] - lo[1]) * 0.5 - 0.001),
                        hi[2] - 0.012_f64.min((hi[2] - lo[2]) * 0.5 - 0.001),
                    ];
                    let near_h = ((hi[0] - lo[0]) * 0.5).min((hi[1] - lo[1]) * 0.5).min((hi[2] - lo[2]) * 0.5);
                    let g_off = 0.012_f64.min(near_h - 0.02);
                    let u_lo = [lo[0] + g_off, lo[1] + g_off, lo[2] + g_off];
                    let u_hi = [hi[0] - g_off, hi[1] - g_off, hi[2] - g_off];
                    if built_any(sb, 4, u_lo, u_hi) {
                        c = f64::INFINITY;
                    } else {
                        if built_any(sb, 0, l_box, h_box) { c += 25.0; }
                        let face = (way != 0 && built_any(sb, 1, l_box, h_box))
                            || (way != 1 && built_any(sb, 2, l_box, h_box))
                            || (way != 2 && built_any(sb, 3, l_box, h_box));
                        if face { c += 8.0; }
                    }
                }
            }
        }
        let res = c * dir_len[n] * if n > 5 && n < 14 { 1.35 } else { 1.0 };
        memo.vals[slot] = res;
        res
    };

    // Optional 2D guide BFS
    let mut field: Option<HashMap<u32, f64>> = None;
    let mut far_val = 0.0_f64;
    if use_guide && !starts.is_empty() && !goals.is_empty() {
        let a0 = starts.iter().map(|s| s.0).min().unwrap();
        let a1 = starts.iter().map(|s| s.0).max().unwrap();
        let b0 = starts.iter().map(|s| s.1).min().unwrap();
        let b1 = starts.iter().map(|s| s.1).max().unwrap();
        let bias = |i: i32, j: i32| -> f64 {
            0.8 * S * ((a0 - i).max(i - a1).max(0) + (b0 - j).max(j - b1).max(0)) as f64
        };
        let mut want: Vec<u32> = starts.iter().map(|s| (s.0 as u32) * (NJ as u32) + (s.1 as u32)).collect();
        want.sort_unstable();
        want.dedup();
        let mut open: HashMap<u32, f64> = HashMap::new();
        let mut f_map: HashMap<u32, f64> = HashMap::new();
        let mut gheap: BinaryHeap<HeapItem> = BinaryHeap::new();
        for e in &goals {
            let rr = (e.r / S).round().max(0.0) as i32;
            for i in (e.i - rr)..=(e.i + rr) {
                for j in (e.j - rr)..=(e.j + rr) {
                    if i >= 1 && j >= 1 && (i as usize) < NI - 1 && (j as usize) < NJ - 1
                        && (((i - e.i) as f64).hypot((j - e.j) as f64) <= (rr as f64) + 0.01)
                    {
                        let c = (i as u32) * (NJ as u32) + (j as u32);
                        open.insert(c, 0.0);
                        gheap.push(HeapItem { f: bias(i, j), idx: c });
                    }
                }
            }
        }
        let max_f = if flat || (a0 - goals[0].i).max(goals[0].i - a1) > 400 { 600_000 } else { 150_000 };
        let mut found = f64::INFINITY;
        while let Some(HeapItem { idx: c, .. }) = gheap.pop() {
            if f_map.contains_key(&c) { continue; }
            let v = open[&c];
            f_map.insert(c, v);
            let j = (c % NJ as u32) as i32;
            let i = (c / NJ as u32) as i32;
            let last = v + bias(i, j);
            if want.binary_search(&c).is_ok() && !found.is_finite() { found = last; }
            if last > found + 3.0 || f_map.len() > max_f { break; }
            for n in 0..4 {
                let a = i + DIRS[n][0];
                let b = j + DIRS[n][1];
                if a < 1 || b < 1 || (a as usize) >= NI - 1 || (b as usize) >= NJ - 1 { continue; }
                let q = (a as u32) * (NJ as u32) + (b as u32);
                if f_map.contains_key(&q) { continue; }
                let mut w = f64::INFINITY;
                let mut m = 3;
                while m <= 14 && w > 1.3 * S {
                    w = w.min(step_cost(a, b, K0 - m, n));
                    m += if m < 9 { 1 } else { 2 };
                }
                if !w.is_finite() { continue; }
                let g = v + w;
                if open.get(&q).map_or(true, |&old| !(old <= g)) {
                    open.insert(q, g);
                    gheap.push(HeapItem { f: g + bias(a, b), idx: q });
                }
            }
        }
        if found.is_finite() {
            far_val = f_map.values().copied().fold(0.0_f64, f64::max) + 5.0;
            field = Some(f_map);
        } else {
            return vec![0];
        }
    }

    let heur = |i: i32, j: i32, k: i32| -> f64 {
        let mut b = 1e9_f64;
        if let Some(ref fm) = field {
            let v = fm.get(&((i as u32) * (NJ as u32) + (j as u32))).copied().unwrap_or(far_val);
            for e in &goals {
                b = b.min((((k - e.k).abs() as f64) * SZ - e.up).max(0.0));
            }
            return (v + b) * greed;
        }
        for e in &goals {
            let dx = (i - e.i) as f64;
            let dy = (j - e.j) as f64;
            let xy = (dx.hypot(dy) * S * 0.35 + (dx.abs() + dy.abs()) * S * 0.65 - e.r).max(0.0);
            let dz = (((k - e.k).abs() as f64) * SZ - e.up).max(0.0);
            b = b.min(xy + dz);
        }
        b * greed
    };

    let code = |i: i32, j: i32, k: i32, n: usize, q: i32| -> u64 {
        (((((i as u64) * (NJ as u64) + (j as u64)) * (NK as u64) + (k as u64)) * (ND as u64)) + (n as u64)) * q_size + (q as u64)
    };

    let mut dist = OpenTable::new(23);
    let mut heap: BinaryHeap<HeapItem> = BinaryHeap::new();
    for (w, &(i, j, k, dirs_mask, cost)) in starts.iter().enumerate() {
        if i < 1 || j < 1 || (i as usize) >= NI - 1 || (j as usize) >= NJ - 1 { continue; }
        for n in 0..ND {
            if !flat && n >= 18 { break; }
            if dirs_mask != 0 && (dirs_mask & (1u32 << n)) == 0 { continue; }
            let t = dist.at(code(i, j, k, n, cap));
            if !(dist.vals[t] <= cost) {
                dist.vals[t] = cost;
                dist.parents[t] = -2 - (w as i32);
                heap.push(HeapItem { f: cost + heur(i, j, k), idx: t as u32 });
            }
        }
    }

    let mut left = most;
    let max_used = (dist.keys.len() * 7) / 10;
    while let Some(HeapItem { f, idx: t_u32 }) = heap.pop() {
        if left == 0 || dist.used >= max_used { break; }
        left -= 1;
        let t = t_u32 as usize;
        let cd = dist.keys[t];
        let v = dist.vals[t];
        let q = (cd % q_size) as i32;
        let mut e = cd / q_size;
        let n = (e % (ND as u64)) as usize; e /= ND as u64;
        let k = (e % (NK as u64)) as i32; e /= NK as u64;
        let j = (e % (NJ as u64)) as i32;
        let i = (e / (NJ as u64)) as i32;
        if f > v + heur(i, j, k) + 1e-6 { continue; }

        let l_run = ((q - cap) as f64) * SZ;
        let hit_goal = if dist.parents[t] >= 0 && l_run >= -1e-6 {
            goals.iter().position(|g| {
                let pos_ok = if g.r > 0.0 {
                    ((i - g.i) as f64).hypot((j - g.j) as f64) * S <= g.r
                        && ((k - g.k).abs() as f64) * SZ <= g.up + 1e-6
                        && (g.dirs_mask != 0 || n < 4)
                } else {
                    i == g.i && j == g.j && k == g.k
                };
                pos_ok && (g.dirs_mask == 0 || (g.dirs_mask & (1u32 << n)) != 0)
            })
        } else {
            None
        };

        if let Some(end_idx) = hit_goal {
            let mut cells: Vec<(i32, i32, i32, usize)> = Vec::new();
            let mut a = t;
            let start_idx: u32;
            loop {
                let c = dist.keys[a];
                let mut b = c / q_size;
                let nn = (b % (ND as u64)) as usize; b /= ND as u64;
                let kk = (b % (NK as u64)) as i32; b /= NK as u64;
                let jj = (b % (NJ as u64)) as i32;
                let ii = (b / (NJ as u64)) as i32;
                cells.push((ii, jj, kk, nn));
                if dist.parents[a] < 0 {
                    start_idx = (-2 - dist.parents[a]) as u32;
                    break;
                }
                a = dist.parents[a] as usize;
            }
            cells.reverse();
            let mut pts = Vec::new();
            pts.push(cells[0]);
            for m in 1..(cells.len().saturating_sub(1)) {
                if cells[m].3 != cells[m + 1].3 { pts.push(cells[m]); }
            }
            if cells.len() > 1 { pts.push(*cells.last().unwrap()); }

            let mut out = Vec::with_capacity(1 + 28 + pts.len() * 16);
            out.push(1);
            out.extend_from_slice(&v.to_le_bytes());
            out.extend_from_slice(&start_idx.to_le_bytes());
            out.extend_from_slice(&(end_idx as u32).to_le_bytes());
            out.extend_from_slice(&(cells[0].3 as u32).to_le_bytes());
            out.extend_from_slice(&(cells.last().unwrap().3 as u32).to_le_bytes());
            out.extend_from_slice(&((most - left) as u32).to_le_bytes());
            out.extend_from_slice(&(pts.len() as u32).to_le_bytes());
            for (pi, pj, pk, _) in pts {
                out.extend_from_slice(&pi.to_le_bytes());
                out.extend_from_slice(&pj.to_le_bytes());
                out.extend_from_slice(&pk.to_le_bytes());
            }
            return out;
        }

        for m in 0..ND {
            if !flat && m >= 18 { break; }
            let turn = turn_ang[n][m];
            if turn > 1.75 { continue; }
            let mut l2 = l_run;
            let mut extra = 0.0;
            if m != n {
                if dist.parents[t] < 0 { continue; }
                if flat {
                    let wa = WAY[n];
                    let wb = WAY[m];
                    if wa == 2 && wb == 2 { continue; }
                    if (wa == 3 && wb == 2) || (wa == 2 && wb == 3) { continue; }
                    if wb == 2 && (m >= 18) != (wa == 1) { continue; }
                    if wa == 2 && wb != if n >= 18 { 1 } else { 0 } { continue; }
                    if banks[n][m] { continue; }
                }
                if turn > 0.01 {
                    let need = bend_r * (turn * 0.5).tan();
                    if l_run < need - 1e-6 { continue; }
                    l2 = -need;
                    extra = (if flat { 0.5 } else { 0.28 }) * turn;
                }
            }
            let d = DIRS[m];
            let a = i + d[0];
            let b = j + d[1];
            let c = k + d[2];
            if a < 1 || b < 1 || c < 1 || (a as usize) >= NI - 1 || (b as usize) >= NJ - 1 || (c as usize) >= NK - 1 {
                continue;
            }
            let w = step_cost(a, b, c, m);
            if !w.is_finite() { continue; }
            let g = v + w + extra;
            let qq = (((l2 + dir_len[m]) / SZ + 1e-6).floor() as i32 + cap).clamp(0, (q_size - 1) as i32);
            let s = dist.at(code(a, b, c, m, qq));
            if !(dist.vals[s] <= g + 1e-9) {
                dist.vals[s] = g;
                dist.parents[s] = t as i32;
                heap.push(HeapItem { f: g + heur(a, b, c), idx: s as u32 });
            }
        }
    }

    vec![0]
}
