mod finer;
mod geom;
mod open_ends;
mod route;

use geom::*;
use std::collections::HashMap;
use std::io::{self, Read, Write};
use std::thread;

pub(crate) struct Reader<'a> {
    buf: &'a [u8],
    pos: usize,
}
impl<'a> Reader<'a> {
    pub(crate) fn new(buf: &'a [u8]) -> Self {
        Self { buf, pos: 0 }
    }
    #[inline(always)]
    pub(crate) fn u8(&mut self) -> u8 {
        let v = self.buf[self.pos];
        self.pos += 1;
        v
    }
    #[inline(always)]
    pub(crate) fn u32(&mut self) -> u32 {
        let v = u32::from_le_bytes(self.buf[self.pos..self.pos + 4].try_into().unwrap());
        self.pos += 4;
        v
    }
    #[inline(always)]
    pub(crate) fn i32(&mut self) -> i32 {
        let v = i32::from_le_bytes(self.buf[self.pos..self.pos + 4].try_into().unwrap());
        self.pos += 4;
        v
    }
    #[inline(always)]
    pub(crate) fn f32(&mut self) -> f32 {
        let v = f32::from_le_bytes(self.buf[self.pos..self.pos + 4].try_into().unwrap());
        self.pos += 4;
        v
    }
    #[inline(always)]
    pub(crate) fn f64(&mut self) -> f64 {
        let v = f64::from_le_bytes(self.buf[self.pos..self.pos + 8].try_into().unwrap());
        self.pos += 8;
        v
    }
    #[inline(always)]
    pub(crate) fn v3(&mut self) -> [f64; 3] {
        [self.f64(), self.f64(), self.f64()]
    }
}

fn put_u32(out: &mut Vec<u8>, v: u32) {
    out.extend_from_slice(&v.to_le_bytes());
}
fn put_i32(out: &mut Vec<u8>, v: i32) {
    out.extend_from_slice(&v.to_le_bytes());
}
fn put_f64(out: &mut Vec<u8>, v: f64) {
    out.extend_from_slice(&v.to_le_bytes());
}

// =========================================================================
// 1. STEEL-CROSS: exact port of fresh/crew/tools/steel-cross.mjs
// =========================================================================
struct SteelMember {
    parts: Vec<Shape>,
    lo: [f64; 3],
    hi: [f64; 3],
}

struct RunData {
    run_idx: u32,
    is_round: bool,
    r: f64,
    w: f64,
    h: f64,
    line: Vec<[f64; 3]>,
    sides: Vec<[f64; 3]>,
}

fn into_member(run: &RunData, parts: &[Shape], mlo: [f64; 3], mhi: [f64; 3]) -> (f64, [f64; 3]) {
    let mut best_deep = 0.0_f64;
    let mut best_at = [0.0; 3];
    let r = if run.is_round {
        run.r
    } else {
        run.w.hypot(run.h) * 0.5
    };
    for i in 1..run.line.len() {
        let a = run.line[i - 1];
        let b = run.line[i];
        let seg_lo = [
            a[0].min(b[0]) - r,
            a[1].min(b[1]) - r,
            a[2].min(b[2]) - r,
        ];
        let seg_hi = [
            a[0].max(b[0]) + r,
            a[1].max(b[1]) + r,
            a[2].max(b[2]) + r,
        ];
        if aabb_disjoint(seg_lo, seg_hi, mlo, mhi) {
            continue;
        }
        let duct = if !run.is_round {
            let z = unit(sub(b, a));
            let side = if i - 1 < run.sides.len() {
                run.sides[i - 1]
            } else {
                run.sides[i.min(run.sides.len() - 1)]
            };
            let x = unit(sub(side, mul(z, dot(side, z))));
            let y = cross(z, x);
            Some(Obb::new(
                mul(add(a, b), 0.5),
                [x, y, z],
                [run.w * 0.5, run.h * 0.5, len(sub(b, a)) * 0.5],
            ))
        } else {
            None
        };

        for s in parts {
            let (slo, shi) = s.bounds();
            if aabb_disjoint(seg_lo, seg_hi, slo, shi) {
                continue;
            }
            if run.is_round {
                let (off, p) = gap(a, b, s, r - best_deep);
                let deep = r - off;
                if deep > best_deep {
                    best_deep = deep;
                    best_at = p;
                }
            } else {
                let d_obb = duct.unwrap();
                match *s {
                    Shape::Box(bx) => {
                        let deep = overlap(&d_obb, &bx);
                        if deep > best_deep {
                            best_deep = deep;
                            best_at = gap(a, b, s, f64::INFINITY).1;
                        }
                    }
                    Shape::Bar { a: sa, b: sb, r: sr, .. } => {
                        let n = unit(sub(sb, sa));
                        let ref_v = if n[0].abs() > 0.9 {
                            [0.0, 1.0, 0.0]
                        } else {
                            [1.0, 0.0, 0.0]
                        };
                        let u = unit(cross(ref_v, n));
                        let body = Obb::new(
                            mul(add(sa, sb), 0.5),
                            [u, cross(n, u), n],
                            [sr, sr, len(sub(sb, sa)) * 0.5],
                        );
                        let deep = overlap(&d_obb, &body);
                        if deep > best_deep {
                            best_deep = deep;
                            best_at = gap(a, b, &Shape::Box(body), f64::INFINITY).1;
                        }
                    }
                    Shape::Tri { t, .. } => {
                        let hit = t.iter().any(|&p| to_box(p, &d_obb) < 1e-6)
                            || (0..3).any(|k| {
                                gap(t[k], t[(k + 1) % 3], &Shape::Box(d_obb), f64::INFINITY).0
                                    < 1e-6
                            });
                        let deep = if hit { 1.0 } else { 0.0 };
                        if deep > best_deep {
                            best_deep = deep;
                            best_at = t[0];
                        }
                    }
                }
            }
        }
    }
    (best_deep, best_at)
}

fn cmd_steel_cross(input: &[u8]) -> Vec<u8> {
    let mut rd = Reader::new(input);
    let n_steel = rd.u32() as usize;
    let mut members = Vec::with_capacity(n_steel);
    for _ in 0..n_steel {
        let n_parts = rd.u32() as usize;
        let mut parts = Vec::with_capacity(n_parts);
        let mut mlo = [f64::INFINITY; 3];
        let mut mhi = [f64::NEG_INFINITY; 3];
        for _ in 0..n_parts {
            let kind = rd.u8();
            let sh = match kind {
                0 => {
                    let o = rd.v3();
                    let x = [rd.v3(), rd.v3(), rd.v3()];
                    let half = rd.v3();
                    Shape::Box(Obb::new(o, x, half))
                }
                1 => {
                    let a = rd.v3();
                    let b = rd.v3();
                    let r = rd.f64();
                    let lo = [a[0].min(b[0]) - r, a[1].min(b[1]) - r, a[2].min(b[2]) - r];
                    let hi = [a[0].max(b[0]) + r, a[1].max(b[1]) + r, a[2].max(b[2]) + r];
                    Shape::Bar { a, b, r, lo, hi }
                }
                _ => {
                    let t = [rd.v3(), rd.v3(), rd.v3()];
                    let lo = [
                        t[0][0].min(t[1][0]).min(t[2][0]),
                        t[0][1].min(t[1][1]).min(t[2][1]),
                        t[0][2].min(t[1][2]).min(t[2][2]),
                    ];
                    let hi = [
                        t[0][0].max(t[1][0]).max(t[2][0]),
                        t[0][1].max(t[1][1]).max(t[2][1]),
                        t[0][2].max(t[1][2]).max(t[2][2]),
                    ];
                    Shape::Tri { t, lo, hi }
                }
            };
            let (lo, hi) = sh.bounds();
            for k in 0..3 {
                if lo[k] < mlo[k] { mlo[k] = lo[k]; }
                if hi[k] > mhi[k] { mhi[k] = hi[k]; }
            }
            parts.push(sh);
        }
        members.push(SteelMember { parts, lo: mlo, hi: mhi });
    }

    // 2D spatial grid at 2m resolution (matching steel-cross.mjs)
    let at = |v: f64| -> i32 { (v * 0.5).floor() as i32 };
    let mut cells: HashMap<i64, Vec<u32>> = HashMap::new();
    for (i, m) in members.iter().enumerate() {
        for x in at(m.lo[0])..=at(m.hi[0]) {
            for y in at(m.lo[1])..=at(m.hi[1]) {
                let k = (x as i64) * 10000 + (y as i64);
                cells.entry(k).or_default().push(i as u32);
            }
        }
    }

    let n_runs = rd.u32() as usize;
    let mut runs = Vec::with_capacity(n_runs);
    for _ in 0..n_runs {
        let run_idx = rd.u32();
        let is_round = rd.u8() != 0;
        let r = rd.f64();
        let w = rd.f64();
        let h = rd.f64();
        let n_pts = rd.u32() as usize;
        let mut line = Vec::with_capacity(n_pts);
        for _ in 0..n_pts {
            line.push(rd.v3());
        }
        let n_sides = rd.u32() as usize;
        let mut sides = Vec::with_capacity(n_sides);
        for _ in 0..n_sides {
            sides.push(rd.v3());
        }
        runs.push(RunData { run_idx, is_round, r, w, h, line, sides });
    }

    let n_threads = thread::available_parallelism().map(|n| n.get()).unwrap_or(4).min(runs.len().max(1));
    let chunk = (runs.len() + n_threads - 1) / n_threads;

    let mut all_hits: Vec<(u32, u32, f64, [f64; 3], f64)> = Vec::new();
    thread::scope(|sc| {
        let mut handles = Vec::with_capacity(n_threads);
        for slice in runs.chunks(chunk.max(1)) {
            let members = &members;
            let cells = &cells;
            handles.push(sc.spawn(move || {
                let mut local = Vec::new();
                let mut seen = vec![0u32; members.len()];
                let mut stamp = 0u32;
                let mut near = Vec::with_capacity(64);
                for run in slice {
                    stamp += 1;
                    near.clear();
                    let rr = if run.is_round { run.r } else { run.w.hypot(run.h) * 0.5 };
                    for i in 1..run.line.len() {
                        let a = run.line[i - 1];
                        let b = run.line[i];
                        for x in at(a[0].min(b[0]) - rr)..=at(a[0].max(b[0]) + rr) {
                            for y in at(a[1].min(b[1]) - rr)..=at(a[1].max(b[1]) + rr) {
                                if let Some(list) = cells.get(&((x as i64) * 10000 + (y as i64))) {
                                    for &mi in list {
                                        if seen[mi as usize] != stamp {
                                            seen[mi as usize] = stamp;
                                            near.push(mi);
                                        }
                                    }
                                }
                            }
                        }
                    }
                    for &mi in &near {
                        let m = &members[mi as usize];
                        let (deep, p) = into_member(run, &m.parts, m.lo, m.hi);
                        if deep > DEEP {
                            local.push((run.run_idx, mi, deep, p, rr));
                        }
                    }
                }
                local
            }));
        }
        for h in handles {
            all_hits.extend(h.join().unwrap());
        }
    });

    let mut out = Vec::with_capacity(4 + all_hits.len() * 48);
    put_u32(&mut out, all_hits.len() as u32);
    for (ri, mi, deep, p, rr) in all_hits {
        put_u32(&mut out, ri);
        put_u32(&mut out, mi);
        put_f64(&mut out, deep);
        put_f64(&mut out, p[0]);
        put_f64(&mut out, p[1]);
        put_f64(&mut out, p[2]);
        put_f64(&mut out, rr);
    }
    out
}

// =========================================================================
// 2. RUNS-CLASH: exact port of fresh/crew/tools/runs-clash.mjs
// =========================================================================
#[derive(Clone, Copy)]
struct Piece {
    run: u32,
    is_box: bool,
    flange: bool,
    ends: [bool; 2],
    a: [f64; 3],
    b: [f64; 3],
    w_dir: [f64; 3],
    r: f64,
    obb: Obb,
    lo: [f64; 3],
    hi: [f64; 3],
}

#[derive(Clone, Copy)]
struct Joint {
    has_case: bool,
    at: [f64; 3],
    case_lo: [f64; 3],
    case_hi: [f64; 3],
}

#[inline]
fn piece_depth(p: &Piece, q: &Piece) -> Option<(f64, [f64; 3])> {
    if aabb_disjoint(p.lo, p.hi, q.lo, q.hi) {
        return None;
    }
    if !p.is_box && !q.is_box {
        let (off, gx, gy, gs, gt) = apart(p.a, p.b, q.a, q.b);
        let deep = p.r + q.r - off;
        if deep < DEEP {
            return None;
        }
        // Flat cut end check
        for (m, n, s, x, y) in [(p, q, gs, gx, gy), (q, p, gt, gy, gx)] {
            if (m.ends[0] && s < 1e-6) || (m.ends[1] && s > 1.0 - 1e-6) {
                let out = mul(m.w_dir, if s < 0.5 { -1.0 } else { 1.0 });
                let beyond = dot(sub(y, x), out);
                let d_no = dot(n.w_dir, out);
                let reach = n.r * (1.0 - d_no * d_no).max(0.0).sqrt();
                if beyond > 0.0 && reach - beyond < DEEP {
                    return None;
                }
            }
        }
        return Some((deep, mul(add(gx, gy), 0.5)));
    }
    if p.is_box && q.is_box {
        let deep = overlap(&p.obb, &q.obb);
        if deep < DEEP {
            return None;
        }
        return Some((deep, mul(add(p.obb.o, q.obb.o), 0.5)));
    }
    let (bx, rod) = if p.is_box { (p, q) } else { (q, p) };
    let (off, gp) = gap(rod.a, rod.b, &Shape::Box(bx.obb), rod.r);
    if rod.r - off < DEEP {
        None
    } else {
        Some((rod.r - off, gp))
    }
}

#[inline]
fn within_case(lo: [f64; 3], hi: [f64; 3], p: [f64; 3]) -> bool {
    p[0] > lo[0] - 0.001 && p[0] < hi[0] + 0.001
        && p[1] > lo[1] - 0.001 && p[1] < hi[1] + 0.001
        && p[2] > lo[2] - 0.001 && p[2] < hi[2] + 0.001
}

fn fine_subdivide(s: &Piece, out: &mut Vec<Piece>) {
    out.clear();
    if s.flange {
        out.push(*s);
        return;
    }
    let l = len(sub(s.b, s.a));
    let k = (l / 0.05).ceil().max(1.0) as usize;
    let inv = l / (k as f64);
    for t in 0..k {
        let a = add(s.a, mul(s.w_dir, inv * (t as f64)));
        let b = add(s.a, mul(s.w_dir, inv * ((t + 1) as f64)));
        let ends = [s.ends[0] && t == 0, s.ends[1] && t + 1 == k];
        if !s.is_box {
            let lo = [a[0].min(b[0]) - s.r, a[1].min(b[1]) - s.r, a[2].min(b[2]) - s.r];
            let hi = [a[0].max(b[0]) + s.r, a[1].max(b[1]) + s.r, a[2].max(b[2]) + s.r];
            out.push(Piece { a, b, ends, lo, hi, ..*s });
        } else {
            let obb = Obb::new(mul(add(a, b), 0.5), s.obb.x, [s.obb.half[0], s.obb.half[1], inv * 0.5]);
            out.push(Piece { a, b, ends, obb, lo: obb.lo, hi: obb.hi, ..*s });
        }
    }
}

fn cmd_runs_clash(input: &[u8]) -> Vec<u8> {
    let mut rd = Reader::new(input);
    let n_runs = rd.u32() as usize;
    let mut half_reach = vec![0.0_f64; n_runs];
    let mut inside = vec![-1i32; n_runs];
    let mut only_mask = vec![1u8; n_runs];
    let has_only = rd.u8() != 0;
    for i in 0..n_runs {
        half_reach[i] = rd.f64();
        inside[i] = rd.i32();
        only_mask[i] = rd.u8();
    }

    // Joints map keyed by (min(a,b) << 32) | max(a,b)
    let n_jgroups = rd.u32() as usize;
    let mut joints: HashMap<u64, Vec<Joint>> = HashMap::with_capacity(n_jgroups);
    for _ in 0..n_jgroups {
        let a = rd.u32();
        let b = rd.u32();
        let key = ((a.min(b) as u64) << 32) | (a.max(b) as u64);
        let cnt = rd.u32() as usize;
        let mut list = Vec::with_capacity(cnt);
        for _ in 0..cnt {
            let has_case = rd.u8() != 0;
            let at = rd.v3();
            let case_lo = if has_case { rd.v3() } else { [0.0; 3] };
            let case_hi = if has_case { rd.v3() } else { [0.0; 3] };
            list.push(Joint { has_case, at, case_lo, case_hi });
        }
        joints.insert(key, list);
    }

    let n_pieces = rd.u32() as usize;
    let mut pieces = Vec::with_capacity(n_pieces);
    let mut cells: HashMap<i64, Vec<u32>> = HashMap::new();
    for idx in 0..n_pieces {
        let run = rd.u32();
        let flags = rd.u8();
        let is_box = (flags & 1) != 0;
        let flange = (flags & 2) != 0;
        let ends = [(flags & 4) != 0, (flags & 8) != 0];
        let a = rd.v3();
        let b = rd.v3();
        let w_dir = rd.v3();
        let r = rd.f64();
        let (obb, lo, hi) = if is_box {
            let o = rd.v3();
            let x = [rd.v3(), rd.v3(), rd.v3()];
            let half = rd.v3();
            let bx = Obb::new(o, x, half);
            (bx, bx.lo, bx.hi)
        } else {
            let lo = rd.v3();
            let hi = rd.v3();
            (Obb { o: [0.0; 3], x: [[0.0; 3]; 3], half: [0.0; 3], lo, hi }, lo, hi)
        };
        for x in (lo[0].floor() as i64)..=(hi[0].floor() as i64) {
            for y in (lo[1].floor() as i64)..=(hi[1].floor() as i64) {
                for z in (lo[2].floor() as i64)..=(hi[2].floor() as i64) {
                    let c = (x + 100) * 1_000_000 + (y + 100) * 1_000 + (z + 100);
                    cells.entry(c).or_default().push(idx as u32);
                }
            }
        }
        pieces.push(Piece { run, is_box, flange, ends, a, b, w_dir, r, obb, lo, hi });
    }

    let cell_lists: Vec<&Vec<u32>> = cells.values().filter(|l| l.len() > 1).collect();
    let n_threads = thread::available_parallelism().map(|n| n.get()).unwrap_or(4).min(cell_lists.len().max(1));
    let chunk = (cell_lists.len() + n_threads - 1) / n_threads;

    let mut global_best: HashMap<u64, (f64, [f64; 3], bool)> = HashMap::new();
    thread::scope(|sc| {
        let mut handles = Vec::with_capacity(n_threads);
        for slice in cell_lists.chunks(chunk.max(1)) {
            let pieces = &pieces;
            let half_reach = &half_reach;
            let inside = &inside;
            let only_mask = &only_mask;
            let joints = &joints;
            handles.push(sc.spawn(move || {
                let mut best: HashMap<u64, (f64, [f64; 3], bool)> = HashMap::new();
                let mut fp = Vec::with_capacity(16);
                let mut fq = Vec::with_capacity(16);
                let mut record = |key: u64, deep: f64, at: [f64; 3], flange: bool| {
                    match best.get_mut(&key) {
                        Some(was) => {
                            if (was.2 && !flange) || (was.2 == flange && deep > was.0) {
                                *was = (deep, at, flange);
                            }
                        }
                        None => {
                            best.insert(key, (deep, at, flange));
                        }
                    }
                };
                for list in slice {
                    let len_l = list.len();
                    for m in 0..len_l {
                        let p = &pieces[list[m] as usize];
                        for n in (m + 1)..len_l {
                            let q = &pieces[list[n] as usize];
                            if p.run == q.run {
                                continue;
                            }
                            let ra = p.run as usize;
                            let rb = q.run as usize;
                            if has_only && only_mask[ra] == 0 && only_mask[rb] == 0 {
                                continue;
                            }
                            let flange = p.flange || q.flange;
                            // together()
                            if inside[ra] == rb as i32
                                || inside[rb] == ra as i32
                                || (flange && inside[ra] >= 0 && inside[ra] == inside[rb])
                            {
                                continue;
                            }
                            let Some((d_deep, d_at)) = piece_depth(p, q) else {
                                continue;
                            };
                            let key = ((p.run.min(q.run) as u64) << 32) | (p.run.max(q.run) as u64);
                            if let Some(near) = joints.get(&key) {
                                let reach = (2.2 * (half_reach[ra] + half_reach[rb])).max(0.06)
                                    + if flange { 0.1 } else { 0.0 };
                                let all_in = near.iter().any(|j| {
                                    if j.has_case {
                                        within_case(j.case_lo, j.case_hi, p.a)
                                            && within_case(j.case_lo, j.case_hi, p.b)
                                            && within_case(j.case_lo, j.case_hi, q.a)
                                            && within_case(j.case_lo, j.case_hi, q.b)
                                    } else {
                                        len(sub(p.a, j.at))
                                            .max(len(sub(p.b, j.at)))
                                            .max(len(sub(q.a, j.at)))
                                            .max(len(sub(q.b, j.at)))
                                            < reach
                                    }
                                });
                                if all_in {
                                    continue;
                                }
                                fine_subdivide(p, &mut fp);
                                fine_subdivide(q, &mut fq);
                                let is_out = |s: &Piece| -> bool {
                                    let mid = mul(add(s.a, s.b), 0.5);
                                    near.iter().all(|j| {
                                        if j.has_case {
                                            !within_case(j.case_lo, j.case_hi, mid)
                                        } else {
                                            len(sub(mid, j.at)) > reach
                                        }
                                    })
                                };
                                for sp in &fp {
                                    let p_out = is_out(sp);
                                    for sq in &fq {
                                        if p_out || is_out(sq) {
                                            if let Some((fd, fat)) = piece_depth(sp, sq) {
                                                record(key, fd, fat, flange);
                                            }
                                        }
                                    }
                                }
                            } else {
                                record(key, d_deep, d_at, flange);
                            }
                        }
                    }
                }
                best
            }));
        }
        for h in handles {
            for (k, v) in h.join().unwrap() {
                match global_best.get_mut(&k) {
                    Some(was) => {
                        if (was.2 && !v.2) || (was.2 == v.2 && v.0 > was.0) {
                            *was = v;
                        }
                    }
                    None => {
                        global_best.insert(k, v);
                    }
                }
            }
        }
    });

    let mut res: Vec<(u32, u32, f64, [f64; 3], bool)> = global_best
        .into_iter()
        .map(|(k, (deep, at, fl))| ((k >> 32) as u32, k as u32, deep, at, fl))
        .collect();
    res.sort_by(|a, b| b.2.partial_cmp(&a.2).unwrap_or(std::cmp::Ordering::Equal));

    let mut out = Vec::with_capacity(4 + res.len() * 41);
    put_u32(&mut out, res.len() as u32);
    for (a, b, deep, at, fl) in res {
        put_u32(&mut out, a);
        put_u32(&mut out, b);
        put_f64(&mut out, deep);
        put_f64(&mut out, at[0]);
        put_f64(&mut out, at[1]);
        put_f64(&mut out, at[2]);
        out.push(if fl { 1 } else { 0 });
    }
    out
}

// =========================================================================
// 3. BVH-RAYCAST: multi-threaded BVH ray-segment queries for tests & tools
// =========================================================================
#[derive(Clone, Copy)]
struct TriRef {
    part: u32,
    v0: [f64; 3],
    v1: [f64; 3],
    v2: [f64; 3],
    lo: [f64; 3],
    hi: [f64; 3],
    cen: [f64; 3],
}

struct BvhNode {
    lo: [f64; 3],
    hi: [f64; 3],
    left: u32,   // if count == 0: the RIGHT child (the left one is the next node); else start in tris
    count: u32,  // 0 = internal, >0 = leaf count
}

fn build_bvh(tris: &mut [TriRef]) -> Vec<BvhNode> {
    let mut nodes = Vec::with_capacity(tris.len() / 2 + 16);
    if tris.is_empty() {
        return nodes;
    }
    fn rec(tris: &mut [TriRef], start: usize, end: usize, nodes: &mut Vec<BvhNode>) -> u32 {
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
            nodes.push(BvhNode { lo, hi, left: start as u32, count: count as u32 });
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
            nodes.push(BvhNode { lo, hi, left: start as u32, count: count as u32 });
            return idx;
        }
        let mid = start + count / 2;
        tris[start..end].select_nth_unstable_by(mid - start, |a, b| {
            a.cen[axis].partial_cmp(&b.cen[axis]).unwrap_or(std::cmp::Ordering::Equal)
        });
        nodes.push(BvhNode { lo, hi, left: 0, count: 0 });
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
fn ray_aabb(a: [f64; 3], inv_d: [f64; 3], lo: [f64; 3], hi: [f64; 3], max_t: f64) -> bool {
    let mut tmin = 0.0_f64;
    let mut tmax = max_t;
    for k in 0..3 {
        let t0 = (lo[k] - a[k]) * inv_d[k];
        let t1 = (hi[k] - a[k]) * inv_d[k];
        let (a0, a1) = if t0 < t1 { (t0, t1) } else { (t1, t0) };
        if a0 > tmin { tmin = a0; }
        if a1 < tmax { tmax = a1; }
        if tmax < tmin {
            return false;
        }
    }
    true
}

fn cmd_bvh_raycast(input: &[u8]) -> Vec<u8> {
    let mut rd = Reader::new(input);
    let n_verts = rd.u32() as usize;
    let mut pos = Vec::with_capacity(n_verts * 3);
    for _ in 0..n_verts * 3 {
        pos.push(rd.f64());
    }
    let n_parts = rd.u32() as usize;
    let mut tris = Vec::new();
    for p in 0..n_parts {
        let n_idx = rd.u32() as usize;
        let mut idx = Vec::with_capacity(n_idx);
        for _ in 0..n_idx {
            idx.push(rd.u32() as usize);
        }
        let mut t = 0;
        while t + 2 < n_idx {
            let i0 = idx[t] * 3;
            let i1 = idx[t + 1] * 3;
            let i2 = idx[t + 2] * 3;
            let v0 = [pos[i0], pos[i0 + 1], pos[i0 + 2]];
            let v1 = [pos[i1], pos[i1 + 1], pos[i1 + 2]];
            let v2 = [pos[i2], pos[i2 + 1], pos[i2 + 2]];
            let lo = [
                v0[0].min(v1[0]).min(v2[0]),
                v0[1].min(v1[1]).min(v2[1]),
                v0[2].min(v1[2]).min(v2[2]),
            ];
            let hi = [
                v0[0].max(v1[0]).max(v2[0]),
                v0[1].max(v1[1]).max(v2[1]),
                v0[2].max(v1[2]).max(v2[2]),
            ];
            let cen = [
                (lo[0] + hi[0]) * 0.5,
                (lo[1] + hi[1]) * 0.5,
                (lo[2] + hi[2]) * 0.5,
            ];
            tris.push(TriRef { part: p as u32, v0, v1, v2, lo, hi, cen });
            t += 3;
        }
    }
    let nodes = build_bvh(&mut tris);

    let n_rays = rd.u32() as usize;
    let mut rays = Vec::with_capacity(n_rays);
    for _ in 0..n_rays {
        let a = rd.v3();
        let b = rd.v3();
        rays.push((a, b));
    }

    let mut hits = vec![(-1i32, f64::INFINITY); n_rays];
    if !nodes.is_empty() {
        let n_threads = thread::available_parallelism().map(|n| n.get()).unwrap_or(4).min(n_rays.max(1));
        let chunk = (n_rays + n_threads - 1) / n_threads;
        thread::scope(|sc| {
            for (h_slice, r_slice) in hits.chunks_mut(chunk.max(1)).zip(rays.chunks(chunk.max(1))) {
                let nodes = &nodes;
                let tris = &tris;
                sc.spawn(move || {
                    let mut stack = [0u32; 64];
                    for (slot, &(a, b)) in h_slice.iter_mut().zip(r_slice.iter()) {
                        let d = sub(b, a);
                        let inv_d = [
                            if d[0].abs() < 1e-18 { 1e18 } else { 1.0 / d[0] },
                            if d[1].abs() < 1e-18 { 1e18 } else { 1.0 / d[1] },
                            if d[2].abs() < 1e-18 { 1e18 } else { 1.0 / d[2] },
                        ];
                        let mut best_t = 1.000001_f64;
                        let mut best_p = -1i32;
                        let mut sp = 0usize;
                        if ray_aabb(a, inv_d, nodes[0].lo, nodes[0].hi, best_t) {
                            stack[sp] = 0;
                            sp += 1;
                        }
                        while sp > 0 {
                            sp -= 1;
                            let at = stack[sp] as usize;
                            let n = &nodes[at];
                            if n.count > 0 {
                                let start = n.left as usize;
                                for tr in &tris[start..start + n.count as usize] {
                                    if let Some(t) = seg_tri(a, d, tr.v0, tr.v1, tr.v2) {
                                        if t < best_t {
                                            best_t = t;
                                            best_p = tr.part as i32;
                                        }
                                    }
                                }
                            } else {
                                let l = at + 1;
                                let r = n.left as usize;
                                if ray_aabb(a, inv_d, nodes[l].lo, nodes[l].hi, best_t) {
                                    stack[sp] = l as u32;
                                    sp += 1;
                                }
                                if ray_aabb(a, inv_d, nodes[r].lo, nodes[r].hi, best_t) {
                                    stack[sp] = r as u32;
                                    sp += 1;
                                }
                            }
                        }
                        *slot = (best_p, if best_p >= 0 { best_t } else { -1.0 });
                    }
                });
            }
        });
    }

    let mut out = Vec::with_capacity(4 + n_rays * 12);
    put_u32(&mut out, n_rays as u32);
    for (p, t) in hits {
        put_i32(&mut out, p);
        put_f64(&mut out, t);
    }
    out
}

fn main() {
    let cmd = std::env::args().nth(1).unwrap_or_default();
    if cmd == "finer" {
        let in_path = std::env::args().nth(2).expect("finer <in.bin> <out.bin>");
        let out_path = std::env::args().nth(3).expect("finer <in.bin> <out.bin>");
        finer::cmd_finer_file(&in_path, &out_path);
        return;
    }
    let mut input = Vec::new();
    io::stdin().read_to_end(&mut input).unwrap();
    let out = match cmd.as_str() {
        "steel-cross" => cmd_steel_cross(&input),
        "runs-clash" => cmd_runs_clash(&input),
        "bvh-raycast" => cmd_bvh_raycast(&input),
        "open-ends" => open_ends::cmd_open_ends(&input),
        "route" => route::cmd_route(&input),
        _ => {
            eprintln!("usage: fresh-fast <steel-cross|runs-clash|bvh-raycast|open-ends|route|finer>");
            std::process::exit(2);
        }
    };
    io::stdout().write_all(&out).unwrap();
}
