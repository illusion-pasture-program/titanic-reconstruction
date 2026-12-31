// Multi-threaded Rust BVH implementation of openEnds() visibility checks
// (replaces round() + shut() + WAYS 72-ray scan in fresh/crew/tools/open-ends.mjs).
use crate::geom::*;
use crate::Reader;
use std::thread;

const TOUCH: f64 = 0.035;
const SEE: f64 = 1.5;

#[derive(Clone, Copy)]
struct OpenTri {
    chunk: i32, // -1 for placed props
    tri_off: u32,
    v0: [f64; 3],
    v1: [f64; 3],
    v2: [f64; 3],
    lo: [f64; 3],
    hi: [f64; 3],
    cen: [f64; 3],
}

struct OpenNode {
    lo: [f64; 3],
    hi: [f64; 3],
    left: u32,  // count == 0: the RIGHT child (the left one is the next node); else start in tris
    count: u32,
}

fn build_open_bvh(tris: &mut [OpenTri]) -> Vec<OpenNode> {
    let mut nodes = Vec::with_capacity(tris.len() / 4 + 16);
    if tris.is_empty() {
        return nodes;
    }
    fn rec(tris: &mut [OpenTri], start: usize, end: usize, nodes: &mut Vec<OpenNode>) -> u32 {
        let mut lo = [f64::INFINITY; 3];
        let mut hi = [f64::NEG_INFINITY; 3];
        let mut clo = [f64::INFINITY; 3];
        let mut chi = [f64::NEG_INFINITY; 3];
        for t in &tris[start..end] {
            for k in 0..3 {
                if t.lo[k] < lo[k] { lo[k] = t.lo[k]; }
                if t.hi[k] > hi[k] { hi[k] = t.hi[k]; }
                if t.cen[k] < clo[k] { clo[k] = t.cen[k]; }
                if t.cen[k] > chi[k] { chi[k] = t.cen[k]; }
            }
        }
        let idx = nodes.len() as u32;
        let count = end - start;
        if count <= 8 {
            nodes.push(OpenNode { lo, hi, left: start as u32, count: count as u32 });
            return idx;
        }
        let ext = [chi[0] - clo[0], chi[1] - clo[1], chi[2] - clo[2]];
        let axis = if ext[0] >= ext[1] && ext[0] >= ext[2] {
            0
        } else if ext[1] >= ext[2] {
            1
        } else {
            2
        };
        if ext[axis] < 1e-9 {
            nodes.push(OpenNode { lo, hi, left: start as u32, count: count as u32 });
            return idx;
        }
        let mid = start + count / 2;
        tris[start..end].select_nth_unstable_by(mid - start, |a, b| {
            a.cen[axis].partial_cmp(&b.cen[axis]).unwrap_or(std::cmp::Ordering::Equal)
        });
        nodes.push(OpenNode { lo, hi, left: 0, count: 0 });
        // The left child always follows its parent (idx + 1). The right one comes after the
        // whole left subtree, so its place has to be kept.
        rec(tris, start, mid, nodes);
        let right = rec(tris, mid, end, nodes);
        nodes[idx as usize].left = right;
        idx
    }
    rec(tris, 0, tris.len(), &mut nodes);
    nodes
}

#[inline(always)]
fn ray_aabb_range(p: [f64; 3], inv_d: [f64; 3], lo: [f64; 3], hi: [f64; 3], t0_lim: f64, t1_lim: f64) -> bool {
    let mut tmin = t0_lim;
    let mut tmax = t1_lim;
    for k in 0..3 {
        let a = (lo[k] - p[k]) * inv_d[k];
        let b = (hi[k] - p[k]) * inv_d[k];
        let (x0, x1) = if a < b { (a, b) } else { (b, a) };
        if x0 > tmin { tmin = x0; }
        if x1 < tmax { tmax = x1; }
        if tmax < tmin { return false; }
    }
    true
}

#[inline(always)]
fn meet_ray(p: [f64; 3], d: [f64; 3], t: &OpenTri) -> f64 {
    let u = sub(t.v1, t.v0);
    let v = sub(t.v2, t.v0);
    let h = cross(d, v);
    let m = dot(u, h);
    if m.abs() < 1e-13 { return -1.0; }
    let s = sub(p, t.v0);
    let a = dot(s, h) / m;
    if a < 0.0 || a > 1.0 { return -1.0; }
    let w = cross(s, u);
    let b = dot(d, w) / m;
    if b < 0.0 || a + b > 1.0 { return -1.0; }
    dot(v, w) / m
}

fn any_hit(
    nodes: &[OpenNode],
    tris: &[OpenTri],
    p: [f64; 3],
    d: [f64; 3],
    t_min: f64,
    t_max: f64,
    skip: &[(i32, u32, u32)],
) -> bool {
    if nodes.is_empty() { return false; }
    let inv_d = [
        if d[0].abs() < 1e-18 { 1e18 } else { 1.0 / d[0] },
        if d[1].abs() < 1e-18 { 1e18 } else { 1.0 / d[1] },
        if d[2].abs() < 1e-18 { 1e18 } else { 1.0 / d[2] },
    ];
    let mut stack = [0u32; 64];
    let mut sp = 0usize;
    if ray_aabb_range(p, inv_d, nodes[0].lo, nodes[0].hi, t_min, t_max) {
        stack[0] = 0;
        sp = 1;
    }
    while sp > 0 {
        sp -= 1;
        let at = stack[sp] as usize;
        let n = &nodes[at];
        if n.count > 0 {
            let s = n.left as usize;
            for tr in &tris[s..s + n.count as usize] {
                if tr.chunk >= 0 && skip.iter().any(|&(c, a, b)| c == tr.chunk && tr.tri_off >= a && tr.tri_off < b) {
                    continue;
                }
                let t = meet_ray(p, d, tr);
                if t >= t_min && t <= t_max {
                    return true;
                }
            }
        } else {
            let l = at + 1;
            let r = n.left as usize;
            if ray_aabb_range(p, inv_d, nodes[l].lo, nodes[l].hi, t_min, t_max) {
                stack[sp] = l as u32;
                sp += 1;
            }
            if ray_aabb_range(p, inv_d, nodes[r].lo, nodes[r].hi, t_min, t_max) {
                stack[sp] = r as u32;
                sp += 1;
            }
        }
    }
    false
}

struct Place {
    p: [f64; 3],
    d: [f64; 3],
    r: f64,
    skip: Vec<(i32, u32, u32)>,
}

pub fn cmd_open_ends(input: &[u8]) -> Vec<u8> {
    let mut rd = Reader::new(input);

    // 1. Places to test
    let n_places = rd.u32() as usize;
    let mut places = Vec::with_capacity(n_places);
    for _ in 0..n_places {
        let p = rd.v3();
        let d = rd.v3();
        let r = rd.f64();
        let n_skip = rd.u32() as usize;
        let mut skip = Vec::with_capacity(n_skip);
        for _ in 0..n_skip {
            skip.push((rd.i32(), rd.u32(), rd.u32()));
        }
        places.push(Place { p, d, r, skip });
    }
    if places.is_empty() {
        return vec![0, 0, 0, 0];
    }

    // Spatial bounds of all places + SEE margin to skip irrelevant triangles immediately
    let mut plo = [f64::INFINITY; 3];
    let mut phi = [f64::NEG_INFINITY; 3];
    for q in &places {
        for k in 0..3 {
            if q.p[k] - SEE - 0.5 < plo[k] { plo[k] = q.p[k] - SEE - 0.5; }
            if q.p[k] + SEE + 0.5 > phi[k] { phi[k] = q.p[k] + SEE + 0.5; }
        }
    }

    // 2. Chunks (flat f32 pos + u32 idx)
    let n_chunks = rd.u32() as usize;
    let mut tris = Vec::new();
    for c in 0..n_chunks {
        let n_pos = rd.u32() as usize; // number of f32 floats
        let mut pos = Vec::with_capacity(n_pos);
        for _ in 0..n_pos {
            pos.push(rd.f32() as f64);
        }
        let n_idx = rd.u32() as usize;
        let mut idx = Vec::with_capacity(n_idx);
        for _ in 0..n_idx {
            idx.push(rd.u32() as usize);
        }
        let mut i = 0;
        while i + 2 < n_idx {
            let a = idx[i] * 3;
            let b = idx[i + 1] * 3;
            let cc = idx[i + 2] * 3;
            let v0 = [pos[a], pos[a + 1], pos[a + 2]];
            let v1 = [pos[b], pos[b + 1], pos[b + 2]];
            let v2 = [pos[cc], pos[cc + 1], pos[cc + 2]];
            let lo = [v0[0].min(v1[0]).min(v2[0]), v0[1].min(v1[1]).min(v2[1]), v0[2].min(v1[2]).min(v2[2])];
            let hi = [v0[0].max(v1[0]).max(v2[0]), v0[1].max(v1[1]).max(v2[1]), v0[2].max(v1[2]).max(v2[2])];
            if !aabb_disjoint(lo, hi, plo, phi) {
                let cen = [(lo[0] + hi[0]) * 0.5, (lo[1] + hi[1]) * 0.5, (lo[2] + hi[2]) * 0.5];
                tris.push(OpenTri { chunk: c as i32, tri_off: i as u32, v0, v1, v2, lo, hi, cen });
            }
            i += 3;
        }
    }

    // 3. Kind meshes + placed instances (already filtered near places or filtered here)
    let n_kinds = rd.u32() as usize;
    let mut kind_meshes: Vec<(f64, Vec<(Vec<f64>, Vec<usize>)>)> = Vec::with_capacity(n_kinds);
    for _ in 0..n_kinds {
        let n_sub = rd.u32() as usize;
        let mut subs = Vec::with_capacity(n_sub);
        let mut far2 = 0.0_f64;
        for _ in 0..n_sub {
            let n_pos = rd.u32() as usize;
            let mut pos = Vec::with_capacity(n_pos);
            for _ in 0..n_pos { pos.push(rd.f32() as f64); }
            let mut j = 0;
            while j + 2 < n_pos {
                let d2 = pos[j] * pos[j] + pos[j + 1] * pos[j + 1] + pos[j + 2] * pos[j + 2];
                if d2 > far2 { far2 = d2; }
                j += 3;
            }
            let n_idx = rd.u32() as usize;
            let mut idx = Vec::with_capacity(n_idx);
            for _ in 0..n_idx { idx.push(rd.u32() as usize); }
            subs.push((pos, idx));
        }
        kind_meshes.push((far2.sqrt(), subs));
    }

    let n_placed = rd.u32() as usize;
    for _ in 0..n_placed {
        let ki = rd.u32() as usize;
        let qp = rd.v3();
        let sc = rd.v3();
        let turn = rd.f64();
        let (far, subs) = &kind_meshes[ki];
        let r_bound = sc[0].max(sc[1]).max(sc[2]) * far + SEE + 0.4;
        if !places.iter().any(|q| (q.p[0] - qp[0]).abs() < r_bound && (q.p[1] - qp[1]).abs() < r_bound && (q.p[2] - qp[2]).abs() < r_bound) {
            continue;
        }
        let ct = turn.cos();
        let st = turn.sin();
        for (pos, idx) in subs {
            let mut i = 0;
            while i + 2 < idx.len() {
                let mut v = [[0.0; 3]; 3];
                for k in 0..3 {
                    let o = idx[i + k] * 3;
                    let x = pos[o] * sc[0];
                    let y = pos[o + 1] * sc[1];
                    v[k] = [qp[0] + x * ct - y * st, qp[1] + x * st + y * ct, qp[2] + pos[o + 2] * sc[2]];
                }
                let lo = [v[0][0].min(v[1][0]).min(v[2][0]), v[0][1].min(v[1][1]).min(v[2][1]), v[0][2].min(v[1][2]).min(v[2][2])];
                let hi = [v[0][0].max(v[1][0]).max(v[2][0]), v[0][1].max(v[1][1]).max(v[2][1]), v[0][2].max(v[1][2]).max(v[2][2])];
                let cen = [(lo[0] + hi[0]) * 0.5, (lo[1] + hi[1]) * 0.5, (lo[2] + hi[2]) * 0.5];
                tris.push(OpenTri { chunk: -1, tri_off: 0, v0: v[0], v1: v[1], v2: v[2], lo, hi, cen });
                i += 3;
            }
        }
    }

    let nodes = build_open_bvh(&mut tris);

    // Precompute WAYS (72 rays)
    let mut ways = Vec::with_capacity(72);
    for (i, &up) in [-50.0_f64, -30.0, -10.0, 10.0, 30.0, 50.0].iter().enumerate() {
        let u = up.to_radians();
        for k in 0..12 {
            let a = (k as f64 + (i % 2) as f64 * 0.5) * std::f64::consts::PI / 6.0;
            ways.push([a.cos() * u.cos(), a.sin() * u.cos(), u.sin()]);
        }
    }

    let mut keep = vec![0u8; places.len()];
    let n_threads = thread::available_parallelism().map(|n| n.get()).unwrap_or(4).min(places.len().max(1));
    let chunk = (places.len() + n_threads - 1) / n_threads;

    thread::scope(|sc| {
        for (k_slice, p_slice) in keep.chunks_mut(chunk.max(1)).zip(places.chunks(chunk.max(1))) {
            let nodes = &nodes;
            let tris = &tris;
            let ways = &ways;
            sc.spawn(move || {
                for (slot, q) in k_slice.iter_mut().zip(p_slice.iter()) {
                    // 1. shut() check
                    let back = q.r + 0.1;
                    let ref_v = if q.d[2].abs() > 0.9 { [1.0, 0.0, 0.0] } else { [0.0, 0.0, 1.0] };
                    let x_ax = unit(cross(ref_v, q.d));
                    let y_ax = cross(q.d, x_ax);
                    let hit = |o: [f64; 3]| -> bool {
                        let from = add(o, mul(q.d, -back));
                        any_hit(nodes, tris, from, q.d, 0.0, back + TOUCH, &q.skip)
                    };
                    if hit(q.p) {
                        continue;
                    }
                    let mut shut_n = 0;
                    for i in 0..6 {
                        let ang = (i as f64) * std::f64::consts::PI / 3.0;
                        let o = add(add(q.p, mul(x_ax, 0.9 * q.r * ang.cos())), mul(y_ax, 0.9 * q.r * ang.sin()));
                        if hit(o) {
                            shut_n += 1;
                            if shut_n >= 3 { break; }
                        }
                    }
                    if shut_n >= 3 {
                        continue;
                    }

                    // 2. WAYS 72-ray visibility check
                    let from = add(q.p, mul(q.d, 0.01));
                    let mut free = 0;
                    for &w in ways {
                        if !any_hit(nodes, tris, from, w, 0.0020001, SEE - 1e-9, &q.skip) {
                            free += 1;
                            if free > 2 {
                                *slot = 1;
                                break;
                            }
                        }
                    }
                }
            });
        }
    });

    let surviving: Vec<u32> = keep.iter().enumerate().filter_map(|(i, &k)| if k != 0 { Some(i as u32) } else { None }).collect();
    let mut out = Vec::with_capacity(4 + surviving.len() * 4);
    out.extend_from_slice(&(surviving.len() as u32).to_le_bytes());
    for idx in surviving {
        out.extend_from_slice(&idx.to_le_bytes());
    }
    out
}
