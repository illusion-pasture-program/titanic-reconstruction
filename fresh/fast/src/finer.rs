// Multi-threaded exact port of fresh/ship/finer.mjs (`byLamps` + `underThings` + `cut`).
//
// Usage: fresh-fast finer <in.bin> <out.bin>
use std::collections::{HashMap, HashSet};
use std::fs;
use std::thread;

const ROUNDS: usize = 6;

#[inline(always)]
fn cell(v: f64) -> i64 {
    v.floor() as i64
}

#[inline(always)]
fn cell_key(i: i64, j: i64, k: i64) -> i64 {
    (i + 100) * 4_000_000 + (j + 1000) * 2000 + k + 1000
}

#[inline(always)]
fn dist_pt_seg(pos: &[f64], p3: usize, q3: usize, ox: f64, oy: f64, oz: f64) -> f64 {
    let dx = pos[q3] - pos[p3];
    let dy = pos[q3 + 1] - pos[p3 + 1];
    let dz = pos[q3 + 2] - pos[p3 + 2];
    let ex = ox - pos[p3];
    let ey = oy - pos[p3 + 1];
    let ez = oz - pos[p3 + 2];
    let l = dx * dx + dy * dy + dz * dz;
    let t = if l != 0.0 {
        ((dx * ex + dy * ey + dz * ez) / l).clamp(0.0, 1.0)
    } else {
        0.0
    };
    let rx = ex - dx * t;
    let ry = ey - dy * t;
    let rz = ez - dz * t;
    (rx * rx + ry * ry + rz * rz).sqrt()
}

#[inline(always)]
fn edge_len(pos: &[f64], p: usize, q: usize) -> f64 {
    let p3 = p * 3;
    let q3 = q * 3;
    let dx = pos[q3] - pos[p3];
    let dy = pos[q3 + 1] - pos[p3 + 1];
    let dz = pos[q3 + 2] - pos[p3 + 2];
    (dx * dx + dy * dy + dz * dz).sqrt()
}

#[inline(always)]
fn place_hash(pos: &[f64], v: usize) -> i32 {
    let v3 = v * 3;
    let mut h: i32 = 0;
    for k in 0..3 {
        let q = (pos[v3 + k] * 1e5).round() as i64 as i32;
        h = (h ^ q).wrapping_mul(0x9e3779b1u32 as i32);
        h ^= ((h as u32) >> 15) as i32;
    }
    h
}

#[inline(always)]
fn same_tri(pos: &[f64], idx: &[u32], t: usize, u: usize) -> bool {
    let t3 = t * 3;
    let u3 = u * 3;
    for i in 0..3 {
        let p = idx[t3 + i] as usize * 3;
        let px = pos[p];
        let py = pos[p + 1];
        let pz = pos[p + 2];
        let mut found = false;
        for j in 0..3 {
            let q = idx[u3 + j] as usize * 3;
            if px == pos[q] && py == pos[q + 1] && pz == pos[q + 2] {
                found = true;
                break;
            }
        }
        if !found {
            return false;
        }
    }
    true
}

fn backs(pos: &[f64], idx: &[u32], big: &[u8]) -> HashMap<u32, u32> {
    let nt = idx.len() / 3;
    let mut out = HashMap::new();
    let mut bits = 10u32;
    while (1usize << bits) < (nt + 1) * 2 {
        bits += 1;
    }
    let mask = (1usize << bits) - 1;
    let mut table = vec![-1i32; 1usize << bits];
    for t in 0..nt {
        if big[t] == 0 {
            continue;
        }
        let t3 = t * 3;
        let mut h = place_hash(pos, idx[t3] as usize)
            .wrapping_add(place_hash(pos, idx[t3 + 1] as usize))
            .wrapping_add(place_hash(pos, idx[t3 + 2] as usize));
        h = (h ^ ((h as u32) >> 13) as i32).wrapping_mul(0x5bd1e995u32 as i32);
        let mut slot = (h as usize) & mask;
        loop {
            let u = table[slot];
            if u < 0 {
                table[slot] = t as i32;
                break;
            }
            if same_tri(pos, idx, t, u as usize) {
                let uu = u as u32;
                let tt = t as u32;
                if !out.contains_key(&uu) {
                    out.insert(uu, tt);
                    out.insert(tt, uu);
                }
                break;
            }
            slot = (slot + 1) & mask;
        }
    }
    out
}

#[inline(always)]
fn quant_v(pos: &[f64], v: usize) -> (i64, i64, i64) {
    let v3 = v * 3;
    (
        (pos[v3] * 1e4).round() as i64,
        (pos[v3 + 1] * 1e4).round() as i64,
        (pos[v3 + 2] * 1e4).round() as i64,
    )
}

#[inline(always)]
fn edge_key(pos: &[f64], p: usize, q: usize) -> ((i64, i64, i64), (i64, i64, i64)) {
    let a = quant_v(pos, p);
    let b = quant_v(pos, q);
    if a <= b { (a, b) } else { (b, a) }
}

fn find_root(group: &mut [usize], mut i: usize) -> usize {
    while group[i] != i {
        group[i] = group[group[i]];
        i = group[i];
    }
    i
}

fn slender(pos: &[f64], idx: &[u32], least: f64, thin: f64, active_tris: &[usize]) -> HashSet<usize> {
    let mut narrow = Vec::new();
    let mut broad = Vec::new();
    for &t in active_tris {
        let t3 = t * 3;
        let a = idx[t3] as usize;
        let b = idx[t3 + 1] as usize;
        let c = idx[t3 + 2] as usize;
        let l0 = edge_len(pos, a, b);
        let l1 = edge_len(pos, b, c);
        let l2 = edge_len(pos, c, a);
        let s = (l0 + l1 + l2) * 0.5;
        let area = (s * (s - l0) * (s - l1) * (s - l2)).max(0.0).sqrt();
        let max_l = l0.max(l1).max(l2);
        if 2.0 * area / max_l < thin {
            narrow.push(t);
        } else {
            broad.push(t);
        }
    }
    if narrow.is_empty() {
        return HashSet::new();
    }
    let mut sides: HashMap<((i64, i64, i64), (i64, i64, i64)), usize> = HashMap::with_capacity(narrow.len() * 2);
    let mut group: Vec<usize> = (0..narrow.len()).collect();
    for (i, &t) in narrow.iter().enumerate() {
        let t3 = t * 3;
        let vs = [idx[t3] as usize, idx[t3 + 1] as usize, idx[t3 + 2] as usize];
        for (p, q) in [(vs[0], vs[1]), (vs[1], vs[2]), (vs[2], vs[0])] {
            if edge_len(pos, p, q) > least {
                let k = edge_key(pos, p, q);
                if let Some(&j) = sides.get(&k) {
                    let ri = find_root(&mut group, i);
                    let rj = find_root(&mut group, j);
                    group[ri] = rj;
                } else {
                    sides.insert(k, i);
                }
            }
        }
    }
    let mut met = HashSet::new();
    for &t in &broad {
        let t3 = t * 3;
        let vs = [idx[t3] as usize, idx[t3 + 1] as usize, idx[t3 + 2] as usize];
        for (p, q) in [(vs[0], vs[1]), (vs[1], vs[2]), (vs[2], vs[0])] {
            if edge_len(pos, p, q) > least {
                let k = edge_key(pos, p, q);
                if let Some(&j) = sides.get(&k) {
                    met.insert(find_root(&mut group, j));
                }
            }
        }
    }
    let mut out = HashSet::new();
    for (i, &t) in narrow.iter().enumerate() {
        if !met.contains(&find_root(&mut group, i)) {
            out.insert(t);
        }
    }
    out
}

enum PassKind<'a> {
    Lamps {
        lamps: &'a [[f64; 3]],
        reach: f64,
        least: f64,
        share: f64,
        thin: f64,
    },
    Things {
        things: &'a [[f64; 4]],
        foot: f64,
    },
}

fn run_pass(
    pos: &mut Vec<f64>,
    nrm: &mut Vec<f32>,
    idx: &mut Vec<u32>,
    part_ranges: &mut [[u32; 2]],
    mids_out: &mut Vec<[u32; 3]>,
    kind: PassKind<'_>,
) -> (u32, u32) {
    let nt = idx.len() / 3;
    if nt == 0 {
        return (0, 0);
    }
    let (least, thin) = match kind {
        PassKind::Lamps { least, thin, .. } => (least, thin),
        PassKind::Things { foot, .. } => (foot, 0.0),
    };
    let least2 = least * least;

    // 1. Build spatial grid of lamps or things
    let mut grid: HashMap<i64, Vec<u32>> = HashMap::new();
    match kind {
        PassKind::Lamps { lamps, reach, .. } => {
            if lamps.is_empty() {
                return (0, 0);
            }
            let c_rad = reach.ceil() as i64;
            for (li, p) in lamps.iter().enumerate() {
                let cx = cell(p[0]);
                let cy = cell(p[1]);
                let cz = cell(p[2]);
                for i in -c_rad..=c_rad {
                    for j in -c_rad..=c_rad {
                        for k in -c_rad..=c_rad {
                            grid.entry(cell_key(cx + i, cy + j, cz + k))
                                .or_default()
                                .push(li as u32);
                        }
                    }
                }
            }
        }
        PassKind::Things { things, .. } => {
            if things.is_empty() {
                return (0, 0);
            }
            for (ti, o) in things.iter().enumerate() {
                let r = o[3];
                let z0 = cell(o[2] - 0.06);
                let z1 = cell(o[2] + 0.06);
                for i in cell(o[0] - r)..=cell(o[0] + r) {
                    for j in cell(o[1] - r)..=cell(o[1] + r) {
                        grid.entry(cell_key(i, j, z0)).or_default().push(ti as u32);
                        if z1 != z0 {
                            grid.entry(cell_key(i, j, z1)).or_default().push(ti as u32);
                        }
                    }
                }
            }
        }
    }

    // 2. Parallel scan: mark `big` triangles
    let n_threads = thread::available_parallelism().map(|n| n.get()).unwrap_or(4).min(16);
    let mut big = vec![0u8; nt];
    {
        let pos_ref: &[f64] = pos;
        let idx_ref: &[u32] = idx;
        let chunk = (nt + n_threads - 1) / n_threads;
        thread::scope(|s| {
            for (ti, slice) in big.chunks_mut(chunk).enumerate() {
                let start = ti * chunk;
                s.spawn(move || {
                    for (off, bslot) in slice.iter_mut().enumerate() {
                        let t3 = (start + off) * 3;
                        let a = idx_ref[t3] as usize * 3;
                        let b = idx_ref[t3 + 1] as usize * 3;
                        let c = idx_ref[t3 + 2] as usize * 3;
                        let dx1 = pos_ref[a] - pos_ref[b];
                        let dy1 = pos_ref[a + 1] - pos_ref[b + 1];
                        let dz1 = pos_ref[a + 2] - pos_ref[b + 2];
                        if dx1 * dx1 + dy1 * dy1 + dz1 * dz1 > least2 {
                            *bslot = 1;
                            continue;
                        }
                        let dx2 = pos_ref[b] - pos_ref[c];
                        let dy2 = pos_ref[b + 1] - pos_ref[c + 1];
                        let dz2 = pos_ref[b + 2] - pos_ref[c + 2];
                        if dx2 * dx2 + dy2 * dy2 + dz2 * dz2 > least2 {
                            *bslot = 1;
                            continue;
                        }
                        let dx3 = pos_ref[c] - pos_ref[a];
                        let dy3 = pos_ref[c + 1] - pos_ref[a + 1];
                        let dz3 = pos_ref[c + 2] - pos_ref[a + 2];
                        if dx3 * dx3 + dy3 * dy3 + dz3 * dz3 > least2 {
                            *bslot = 1;
                        }
                    }
                });
            }
        });
    }

    // 3. Find twin (back-facing coincident) triangles among `big`
    let twin = backs(pos, idx, &big);

    // 4. Parallel `near()` query for all `big` triangles -> map tri -> Vec<u32> of nearby lamp/thing indices
    let per_thread_near: Vec<Vec<(usize, Vec<u32>)>> = {
        let pos_ref: &[f64] = pos;
        let nrm_ref: &[f32] = nrm;
        let idx_ref: &[u32] = idx;
        let big_ref: &[u8] = &big;
        let grid_ref = &grid;
        let kind_ref = &kind;
        let chunk = (nt + n_threads - 1) / n_threads;
        thread::scope(|s| {
            let mut handles = Vec::with_capacity(n_threads);
            for ti in 0..n_threads {
                let start = ti * chunk;
                let end = (start + chunk).min(nt);
                handles.push(s.spawn(move || {
                    let mut local = Vec::new();
                    let mut tmp = Vec::new();
                    for t in start..end {
                        if big_ref[t] == 0 {
                            continue;
                        }
                        let t3 = t * 3;
                        let a = idx_ref[t3] as usize * 3;
                        let b = idx_ref[t3 + 1] as usize * 3;
                        let c = idx_ref[t3 + 2] as usize * 3;
                        if let PassKind::Things { .. } = kind_ref {
                            if (nrm_ref[a + 2] as f64) < 0.95 {
                                continue;
                            }
                        }
                        let ax = pos_ref[a];
                        let ay = pos_ref[a + 1];
                        let az = pos_ref[a + 2];
                        let bx = pos_ref[b];
                        let by = pos_ref[b + 1];
                        let bz = pos_ref[b + 2];
                        let cx = pos_ref[c];
                        let cy = pos_ref[c + 1];
                        let cz = pos_ref[c + 2];
                        let lox = ax.min(bx).min(cx);
                        let loy = ay.min(by).min(cy);
                        let loz = az.min(bz).min(cz);
                        let hix = ax.max(bx).max(cx);
                        let hiy = ay.max(by).max(cy);
                        let hiz = az.max(bz).max(cz);
                        let i0 = cell(lox);
                        let i1 = cell(hix);
                        let j0 = cell(loy);
                        let j1 = cell(hiy);
                        let k0 = cell(loz);
                        let k1 = cell(hiz);
                        tmp.clear();
                        match kind_ref {
                            PassKind::Lamps { lamps, reach, .. } => {
                                let nx = nrm_ref[a] as f64;
                                let ny = nrm_ref[a + 1] as f64;
                                let nz = nrm_ref[a + 2] as f64;
                                for i in i0..=i1 {
                                    for j in j0..=j1 {
                                        for k in k0..=k1 {
                                            if let Some(list) = grid_ref.get(&cell_key(i, j, k)) {
                                                for &li in list {
                                                    let l = lamps[li as usize];
                                                    if (l[0] - ax) * nx + (l[1] - ay) * ny + (l[2] - az) * nz > 0.01
                                                        && l[0] > lox - reach
                                                        && l[0] < hix + reach
                                                        && l[1] > loy - reach
                                                        && l[1] < hiy + reach
                                                        && l[2] > loz - reach
                                                        && l[2] < hiz + reach
                                                    {
                                                        if !tmp.contains(&li) {
                                                            tmp.push(li);
                                                        }
                                                    }
                                                }
                                            }
                                        }
                                    }
                                }
                            }
                            PassKind::Things { things, .. } => {
                                for i in i0..=i1 {
                                    for j in j0..=j1 {
                                        for k in k0..=k1 {
                                            if let Some(list) = grid_ref.get(&cell_key(i, j, k)) {
                                                for &oi in list {
                                                    let o = things[oi as usize];
                                                    let r = o[3];
                                                    if o[2] > loz - 0.06
                                                        && o[2] < hiz + 0.06
                                                        && o[0] > lox - r
                                                        && o[0] < hix + r
                                                        && o[1] > loy - r
                                                        && o[1] < hiy + r
                                                    {
                                                        if !tmp.contains(&oi) {
                                                            tmp.push(oi);
                                                        }
                                                    }
                                                }
                                            }
                                        }
                                    }
                                }
                            }
                        }
                        if !tmp.is_empty() {
                            local.push((t, tmp.clone()));
                        }
                    }
                    local
                }));
            }
            handles.into_iter().map(|h| h.join().unwrap()).collect()
        })
    };

    let mut near_map: HashMap<usize, Vec<u32>> = HashMap::new();
    for v in per_thread_near {
        for (t, list) in v {
            near_map.insert(t, list);
        }
    }

    // Merge twin near lists (about(t) = near(t) U near(twin(t)))
    let mut about_map: HashMap<usize, Vec<u32>> = HashMap::with_capacity(near_map.len());
    let mut active_tris: Vec<usize> = Vec::with_capacity(near_map.len());
    let mut visited = HashSet::with_capacity(near_map.len());
    for (&t, list) in &near_map {
        if !visited.insert(t) {
            continue;
        }
        let mut combined = list.clone();
        if let Some(&w) = twin.get(&(t as u32)) {
            let wu = w as usize;
            if let Some(tw) = near_map.get(&wu) {
                for &x in tw {
                    if !combined.contains(&x) {
                        combined.push(x);
                    }
                }
            }
            if visited.insert(wu) {
                about_map.insert(wu, combined.clone());
                active_tris.push(wu);
            }
        }
        about_map.insert(t, combined);
        active_tris.push(t);
    }
    if active_tris.is_empty() {
        return (0, 0);
    }

    // 5. Filter out slender (thin cable/rod) triangles when thin > 0
    let still = if thin > 0.0 {
        slender(pos, idx, least, thin, &active_tris)
    } else {
        HashSet::new()
    };

    // 6. Subdivide touched triangles in exact order
    let mut mid_map: HashMap<u64, u32> = HashMap::new();
    let mut out_idx: Vec<u32> = Vec::with_capacity(idx.len() + active_tris.len() * 12);
    let mut at = vec![0u32; nt + 1];
    let mut touched = 0u32;

    let mut list: Vec<[u32; 3]> = Vec::with_capacity(64);
    let mut next: Vec<[u32; 3]> = Vec::with_capacity(64);

    for t in 0..nt {
        at[t] = out_idx.len() as u32;
        let t3 = t * 3;
        let a0 = idx[t3];
        let b0 = idx[t3 + 1];
        let c0 = idx[t3 + 2];
        if still.contains(&t) {
            out_idx.extend_from_slice(&[a0, b0, c0]);
            continue;
        }
        let Some(those) = about_map.get(&t) else {
            out_idx.extend_from_slice(&[a0, b0, c0]);
            continue;
        };
        let has_twin = twin.contains_key(&(t as u32));
        list.clear();
        list.push([a0, b0, c0]);
        for _ in 0..ROUNDS {
            let mut cuts = 0u32;
            next.clear();
            for &[a, b, c] in &list {
                let mut m = [-1i32; 3];
                for (ei, (p, q, o)) in [(a, b, c), (b, c, a), (c, a, b)].into_iter().enumerate() {
                    let p3 = p as usize * 3;
                    let q3 = q as usize * 3;
                    let dx = pos[q3] - pos[p3];
                    let dy = pos[q3 + 1] - pos[p3 + 1];
                    let dz = pos[q3 + 2] - pos[p3 + 2];
                    let l = (dx * dx + dy * dy + dz * dz).sqrt();
                    let want = if l > least {
                        match kind {
                            PassKind::Lamps { lamps, reach, least, share, .. } => {
                                let mut hit = false;
                                for &li in those {
                                    let lm = lamps[li as usize];
                                    let d = dist_pt_seg(pos, p3, q3, lm[0], lm[1], lm[2]);
                                    if d < reach && l > least.max(share * d) {
                                        hit = true;
                                        break;
                                    }
                                }
                                hit
                            }
                            PassKind::Things { things, .. } => {
                                let mut hit = false;
                                for &oi in those {
                                    let th = things[oi as usize];
                                    if dist_pt_seg(pos, p3, q3, th[0], th[1], th[2]) < th[3] {
                                        hit = true;
                                        break;
                                    }
                                }
                                hit
                            }
                        }
                    } else {
                        false
                    };
                    if want {
                        let key = if p < q {
                            ((p as u64) << 28) | (q as u64)
                        } else {
                            ((q as u64) << 28) | (p as u64)
                        };
                        let mv = if let Some(&existing) = mid_map.get(&key) {
                            existing
                        } else {
                            let nv = (pos.len() / 3) as u32;
                            mid_map.insert(key, nv);
                            mids_out.push([p, q, o]);
                            pos.push((pos[p3] + pos[q3]) * 0.5);
                            pos.push((pos[p3 + 1] + pos[q3 + 1]) * 0.5);
                            pos.push((pos[p3 + 2] + pos[q3 + 2]) * 0.5);
                            let mut nx = nrm[p3] as f64 + nrm[q3] as f64;
                            let mut ny = nrm[p3 + 1] as f64 + nrm[q3 + 1] as f64;
                            let mut nz = nrm[p3 + 2] as f64 + nrm[q3 + 2] as f64;
                            if (nx * nx + ny * ny + nz * nz).sqrt() < 1e-3 {
                                let o3 = o as usize * 3;
                                let ux = pos[q3] - pos[p3];
                                let uy = pos[q3 + 1] - pos[p3 + 1];
                                let uz = pos[q3 + 2] - pos[p3 + 2];
                                let vx = pos[o3] - pos[p3];
                                let vy = pos[o3 + 1] - pos[p3 + 1];
                                let vz = pos[o3 + 2] - pos[p3 + 2];
                                let fx = uy * vz - uz * vy;
                                let fy = uz * vx - ux * vz;
                                let fz = ux * vy - uy * vx;
                                if (fx * fx + fy * fy + fz * fz).sqrt() > 1e-9 {
                                    nx = fx;
                                    ny = fy;
                                    nz = fz;
                                } else {
                                    nx = nrm[p3] as f64;
                                    ny = nrm[p3 + 1] as f64;
                                    nz = nrm[p3 + 2] as f64;
                                }
                            }
                            let nl = (nx * nx + ny * ny + nz * nz).sqrt();
                            nrm.push((nx / nl) as f32);
                            nrm.push((ny / nl) as f32);
                            nrm.push((nz / nl) as f32);
                            nv
                        };
                        m[ei] = mv as i32;
                    }
                }
                let n = (m[0] >= 0) as u32 + (m[1] >= 0) as u32 + (m[2] >= 0) as u32;
                if n == 0 {
                    next.push([a, b, c]);
                    continue;
                }
                cuts += 1;
                if n == 3 {
                    let (x, y, z) = (m[0] as u32, m[1] as u32, m[2] as u32);
                    next.push([a, x, z]);
                    next.push([x, b, y]);
                    next.push([z, y, c]);
                    next.push([x, y, z]);
                } else if n == 2 {
                    let (aa, bb, cc, xx, yy) = if m[0] < 0 {
                        (b, c, a, m[1] as u32, m[2] as u32)
                    } else if m[1] < 0 {
                        (c, a, b, m[2] as u32, m[0] as u32)
                    } else {
                        (a, b, c, m[0] as u32, m[1] as u32)
                    };
                    let use_other = if has_twin {
                        let d = edge_len(pos, aa as usize, yy as usize)
                            - edge_len(pos, cc as usize, xx as usize);
                        if d.abs() > 1e-7 {
                            d > 0.0
                        } else {
                            let a3 = aa as usize * 3;
                            let c3 = cc as usize * 3;
                            let bcmp = if pos[a3] != pos[c3] {
                                pos[a3] - pos[c3]
                            } else if pos[a3 + 1] != pos[c3 + 1] {
                                pos[a3 + 1] - pos[c3 + 1]
                            } else {
                                pos[a3 + 2] - pos[c3 + 2]
                            };
                            bcmp > 0.0
                        }
                    } else {
                        false
                    };
                    if use_other {
                        next.push([xx, bb, yy]);
                        next.push([aa, xx, cc]);
                        next.push([xx, yy, cc]);
                    } else {
                        next.push([xx, bb, yy]);
                        next.push([aa, xx, yy]);
                        next.push([aa, yy, cc]);
                    }
                } else {
                    let (aa, bb, cc, xx) = if m[0] >= 0 {
                        (a, b, c, m[0] as u32)
                    } else if m[1] >= 0 {
                        (b, c, a, m[1] as u32)
                    } else {
                        (c, a, b, m[2] as u32)
                    };
                    next.push([aa, xx, cc]);
                    next.push([xx, bb, cc]);
                }
            }
            std::mem::swap(&mut list, &mut next);
            if cuts == 0 {
                break;
            }
        }
        if list.len() > 1 {
            touched += 1;
        }
        for tri in &list {
            out_idx.extend_from_slice(tri);
        }
    }
    at[nt] = out_idx.len() as u32;
    for r in part_ranges.iter_mut() {
        r[0] = at[(r[0] / 3) as usize];
        r[1] = at[(r[1] / 3) as usize];
    }
    let more = (out_idx.len() / 3 - nt) as u32;
    *idx = out_idx;
    (touched, more)
}

pub fn cmd_finer_file(in_path: &str, out_path: &str) {
    let raw = fs::read(in_path).expect("read finer input");
    let mut off = 0usize;
    let ru32 = |off: &mut usize| -> u32 {
        let v = u32::from_le_bytes(raw[*off..*off + 4].try_into().unwrap());
        *off += 4;
        v
    };
    let rf64 = |off: &mut usize| -> f64 {
        let v = f64::from_le_bytes(raw[*off..*off + 8].try_into().unwrap());
        *off += 8;
        v
    };

    let nv = ru32(&mut off) as usize;
    let nt = ru32(&mut off) as usize;
    let n_lamps = ru32(&mut off) as usize;
    let n_things = ru32(&mut off) as usize;
    let n_parts = ru32(&mut off) as usize;
    let _pad = ru32(&mut off);
    let reach = rf64(&mut off);
    let least = rf64(&mut off);
    let share = rf64(&mut off);
    let thin = rf64(&mut off);
    let foot = rf64(&mut off);

    let mut pos = vec![0.0f64; nv * 3];
    for v in &mut pos {
        *v = rf64(&mut off);
    }
    let mut nrm = vec![0.0f32; nv * 3];
    for v in &mut nrm {
        *v = f32::from_le_bytes(raw[off..off + 4].try_into().unwrap());
        off += 4;
    }
    let mut idx = vec![0u32; nt * 3];
    for v in &mut idx {
        *v = ru32(&mut off);
    }
    let mut lamps = vec![[0.0f64; 3]; n_lamps];
    for l in &mut lamps {
        l[0] = rf64(&mut off);
        l[1] = rf64(&mut off);
        l[2] = rf64(&mut off);
    }
    let mut things = vec![[0.0f64; 4]; n_things];
    for t in &mut things {
        t[0] = rf64(&mut off);
        t[1] = rf64(&mut off);
        t[2] = rf64(&mut off);
        t[3] = rf64(&mut off);
    }
    let mut part_ranges = vec![[0u32; 2]; n_parts];
    for r in &mut part_ranges {
        r[0] = ru32(&mut off);
        r[1] = ru32(&mut off);
    }
    drop(raw);

    let mut mids_out: Vec<[u32; 3]> = Vec::new();
    let (touched1, more1) = run_pass(
        &mut pos,
        &mut nrm,
        &mut idx,
        &mut part_ranges,
        &mut mids_out,
        PassKind::Lamps { lamps: &lamps, reach, least, share, thin },
    );
    let (touched2, more2) = run_pass(
        &mut pos,
        &mut nrm,
        &mut idx,
        &mut part_ranges,
        &mut mids_out,
        PassKind::Things { things: &things, foot },
    );

    let new_nt = (idx.len() / 3) as u32;
    let out_bytes = 24 + mids_out.len() * 12 + part_ranges.len() * 8 + idx.len() * 4;
    let mut out = Vec::with_capacity(out_bytes);
    for v in [touched1, more1, touched2, more2, mids_out.len() as u32, new_nt] {
        out.extend_from_slice(&v.to_le_bytes());
    }
    for m in &mids_out {
        out.extend_from_slice(&m[0].to_le_bytes());
        out.extend_from_slice(&m[1].to_le_bytes());
        out.extend_from_slice(&m[2].to_le_bytes());
    }
    for r in &part_ranges {
        out.extend_from_slice(&r[0].to_le_bytes());
        out.extend_from_slice(&r[1].to_le_bytes());
    }
    for &i in &idx {
        out.extend_from_slice(&i.to_le_bytes());
    }
    fs::write(out_path, &out).expect("write finer output");
}
