use flate2::write::GzEncoder;
use flate2::Compression;
use std::collections::{BTreeMap, HashMap, HashSet};
use std::env;
use std::fs::{self, File};
use std::io::{BufWriter, Write};
use std::path::Path;
use std::sync::atomic::{AtomicUsize, Ordering};
use std::thread;
use std::time::Instant;

const STRIDE: usize = 32;
const LIGHT_STRIDE: usize = 8;

#[derive(Clone, Copy)]
struct GroupSpec {
    from: u32,
    count: u32,
    flags: u32,
}

struct KindRangeSpec {
    from: u32,
    count: u32,
    flags: u32,
}

struct KindSpec {
    pack_id: u32,
    ranges: Vec<KindRangeSpec>,
}

struct LeafSpec {
    row: u32,
    mid: [f32; 3],
    side: [f32; 2],
    z: f32,
}

struct Plan {
    nv: u32,
    ni: u32,
    kv: u32,
    ki: u32,
    groups: Vec<GroupSpec>,
    mat_tex: Vec<u16>,
    kinds: Vec<KindSpec>,
    leaves: Vec<LeafSpec>,
}

struct Reader<'a> {
    buf: &'a [u8],
    pos: usize,
}

impl<'a> Reader<'a> {
    fn new(buf: &'a [u8]) -> Self {
        Self { buf, pos: 0 }
    }
    fn u32(&mut self) -> u32 {
        let v = u32::from_le_bytes(self.buf[self.pos..self.pos + 4].try_into().unwrap());
        self.pos += 4;
        v
    }
    fn u16(&mut self) -> u16 {
        let v = u16::from_le_bytes(self.buf[self.pos..self.pos + 2].try_into().unwrap());
        self.pos += 2;
        v
    }
    fn f32(&mut self) -> f32 {
        let v = f32::from_le_bytes(self.buf[self.pos..self.pos + 4].try_into().unwrap());
        self.pos += 4;
        v
    }
}

fn read_plan(path: &Path) -> Plan {
    let data = fs::read(path).expect("read plan");
    let mut r = Reader::new(&data);
    let nv = r.u32();
    let ni = r.u32();
    let kv = r.u32();
    let ki = r.u32();
    let ng = r.u32() as usize;
    let mut groups = Vec::with_capacity(ng);
    for _ in 0..ng {
        groups.push(GroupSpec {
            from: r.u32(),
            count: r.u32(),
            flags: r.u32(),
        });
    }
    let nm = r.u32() as usize;
    let mut mat_tex = Vec::with_capacity(nm);
    for _ in 0..nm {
        mat_tex.push(r.u16());
    }
    let nk = r.u32() as usize;
    let mut kinds = Vec::with_capacity(nk);
    for _ in 0..nk {
        let pack_id = r.u32();
        let nr = r.u32() as usize;
        let mut ranges = Vec::with_capacity(nr);
        for _ in 0..nr {
            ranges.push(KindRangeSpec {
                from: r.u32(),
                count: r.u32(),
                flags: r.u32(),
            });
        }
        kinds.push(KindSpec { pack_id, ranges });
    }
    let nl = r.u32() as usize;
    let mut leaves = Vec::with_capacity(nl);
    for _ in 0..nl {
        leaves.push(LeafSpec {
            row: r.u32(),
            mid: [r.f32(), r.f32(), r.f32()],
            side: [r.f32(), r.f32()],
            z: r.f32(),
        });
    }
    Plan {
        nv,
        ni,
        kv,
        ki,
        groups,
        mat_tex,
        kinds,
        leaves,
    }
}

#[inline]
fn f32_at(buf: &[u8], off: usize) -> f32 {
    f32::from_le_bytes(buf[off..off + 4].try_into().unwrap())
}

#[inline]
fn u32_at(buf: &[u8], off: usize) -> u32 {
    u32::from_le_bytes(buf[off..off + 4].try_into().unwrap())
}

fn shuffle_bytes(src: &[u8], count: usize, stride: usize) -> Vec<u8> {
    let mut dst = vec![0u8; count * stride];
    for b in 0..stride {
        let base = b * count;
        for i in 0..count {
            dst[base + i] = src[i * stride + b];
        }
    }
    dst
}

fn write_gz(path: &Path, payload: &[u8]) -> usize {
    let file = File::create(path).expect("create gz");
    let mut enc = GzEncoder::new(BufWriter::new(file), Compression::new(6));
    enc.write_all(payload).expect("write gz");
    let inner = enc.finish().expect("finish gz");
    drop(inner);
    fs::metadata(path).map(|m| m.len() as usize).unwrap_or(0)
}

fn encode_cell_payload(verts: &[u8], lights: &[u8], indices: &[u32], nv: usize) -> Vec<u8> {
    let ni = indices.len();
    let use_u16 = nv <= 65535;
    let idx_stride = if use_u16 { 2 } else { 4 };
    let mut out = Vec::with_capacity(16 + nv * (STRIDE + LIGHT_STRIDE) + ni * idx_stride);
    out.extend_from_slice(&0x4C4C4543u32.to_le_bytes()); // "CELL"
    out.extend_from_slice(&(nv as u32).to_le_bytes());
    out.extend_from_slice(&(ni as u32).to_le_bytes());
    out.extend_from_slice(&(if use_u16 { 1u32 } else { 0u32 }).to_le_bytes());
    out.extend_from_slice(&shuffle_bytes(verts, nv, STRIDE));
    out.extend_from_slice(&shuffle_bytes(lights, nv, LIGHT_STRIDE));
    if use_u16 {
        let mut raw = vec![0u8; ni * 2];
        for (i, &v) in indices.iter().enumerate() {
            let bytes = (v as u16).to_le_bytes();
            raw[i * 2] = bytes[0];
            raw[i * 2 + 1] = bytes[1];
        }
        out.extend_from_slice(&shuffle_bytes(&raw, ni, 2));
    } else {
        let mut raw = vec![0u8; ni * 4];
        for (i, &v) in indices.iter().enumerate() {
            let bytes = v.to_le_bytes();
            raw[i * 4..i * 4 + 4].copy_from_slice(&bytes);
        }
        out.extend_from_slice(&shuffle_bytes(&raw, ni, 4));
    }
    out
}

fn compute_door_lit(
    geo: &[u8],
    light: &[u8],
    nv: usize,
    leaves: &[LeafSpec],
    out_path: &Path,
) -> usize {
    if leaves.is_empty() {
        return write_gz(out_path, &0u32.to_le_bytes());
    }
    let mut by_row: HashMap<u32, usize> = HashMap::with_capacity(leaves.len() * 2);
    for (i, l) in leaves.iter().enumerate() {
        by_row.insert(l.row, i);
    }
    let mut of: HashMap<u32, [Vec<u32>; 2]> = HashMap::new();
    for v in 0..nv {
        let off = v * STRIDE;
        let word = u32_at(geo, off + 28);
        let leaf = (word >> 13) & 0x23fff;
        if leaf == 0 || leaf >= 0x20000 {
            continue;
        }
        let Some(&li) = by_row.get(&leaf) else {
            continue;
        };
        let d = &leaves[li];
        let nx = geo[off + 12] as i8 as f32;
        let ny = geo[off + 13] as i8 as f32;
        let o = (nx * d.side[0] + ny * d.side[1]) / 127.0;
        if o.abs() < 0.9 {
            continue;
        }
        let entry = of.entry(leaf).or_insert_with(|| [Vec::new(), Vec::new()]);
        entry[if o > 0.0 { 0 } else { 1 }].push(v as u32);
    }

    let rgbe_at = |v: u32, k: usize| -> [f32; 3] {
        let o = v as usize * 8 + k * 4;
        let m = 2.0f32.powi(light[o + 3] as i32 - 136);
        [
            light[o] as f32 * m,
            light[o + 1] as f32 * m,
            light[o + 2] as f32 * m,
        ]
    };

    let mut faces: HashMap<u32, [Option<[f32; 8]>; 2]> = HashMap::with_capacity(of.len());
    for (&leaf, lists) in &of {
        let mut pair: [Option<[f32; 8]>; 2] = [None, None];
        for s in 0..2 {
            let list = &lists[s];
            if list.is_empty() {
                continue;
            }
            let mut out = [0.0f32; 8];
            let mut ind_count = 0usize;
            for &v in list {
                if (u32_at(geo, v as usize * STRIDE + 28) >> 31) != 0 {
                    ind_count += 1;
                }
            }
            for k in 0..2 {
                let mut c: Vec<[f32; 3]> = list.iter().map(|&v| rgbe_at(v, k)).collect();
                c.sort_by(|a, b| {
                    (a[0] + a[1] + a[2])
                        .partial_cmp(&(b[0] + b[1] + b[2]))
                        .unwrap_or(std::cmp::Ordering::Equal)
                });
                let pick = c[((c.len() - 1) as f64 * 0.67).floor() as usize];
                out[k * 4] = pick[0];
                out[k * 4 + 1] = pick[1];
                out[k * 4 + 2] = pick[2];
                out[k * 4 + 3] = if k == 0 && ind_count * 5 >= list.len() {
                    1.0
                } else {
                    0.0
                };
            }
            pair[s] = Some(out);
        }
        faces.insert(leaf, pair);
    }

    let mut cells: HashMap<(i32, i32), Vec<u32>> = HashMap::new();
    for &leaf in of.keys() {
        let d = &leaves[by_row[&leaf]];
        cells
            .entry((d.mid[0].floor() as i32, d.mid[1].floor() as i32))
            .or_default()
            .push(leaf);
    }

    let mut keys: Vec<u32> = of.keys().copied().collect();
    keys.sort_unstable();
    let mut records: Vec<(u32, [f32; 16])> = Vec::new();
    for leaf in keys {
        let d = &leaves[by_row[&leaf]];
        let pair = faces[&leaf];
        let mut resolved = [None, None];
        for s in 0..2 {
            if pair[s].is_some() {
                resolved[s] = pair[s];
            } else {
                let cx = d.mid[0].floor() as i32;
                let cy = d.mid[1].floor() as i32;
                'search: for i in -1..=1 {
                    for j in -1..=1 {
                        if let Some(list) = cells.get(&(cx + i, cy + j)) {
                            for &o in list {
                                if o == leaf {
                                    continue;
                                }
                                let q = &leaves[by_row[&o]];
                                if (q.mid[0] - d.mid[0]).hypot(q.mid[1] - d.mid[1]) > 0.12
                                    || (q.z - d.z).abs() > 0.5
                                {
                                    continue;
                                }
                                let dot = q.side[0] * d.side[0] + q.side[1] * d.side[1];
                                let f = faces[&o][if dot > 0.0 { s } else { 1 - s }];
                                if f.is_some() {
                                    resolved[s] = f;
                                    break 'search;
                                }
                            }
                        }
                    }
                }
            }
        }
        if let (Some(a), Some(b)) = (resolved[0], resolved[1]) {
            let mut full = [0.0f32; 16];
            full[0..8].copy_from_slice(&a);
            full[8..16].copy_from_slice(&b);
            records.push((leaf, full));
        }
    }

    let mut payload = Vec::with_capacity(4 + records.len() * 68);
    payload.extend_from_slice(&(records.len() as u32).to_le_bytes());
    for (row, vals) in records {
        payload.extend_from_slice(&row.to_le_bytes());
        for f in vals {
            payload.extend_from_slice(&f.to_le_bytes());
        }
    }
    write_gz(out_path, &payload)
}

struct CellRangeOut {
    flags: u32,
    from: u32,
    count: u32,
    lo: [f32; 3],
    hi: [f32; 3],
}

struct CellOut {
    id: usize,
    out: bool,
    lo: [f32; 3],
    hi: [f32; 3],
    nv: u32,
    ni: u32,
    bytes: usize,
    textures: Vec<u16>,
    ranges: Vec<CellRangeOut>,
    shell_from: u32,
    shell_count: u32,
}

struct KindPackOut {
    id: u32,
    bytes: usize,
    nv: u32,
    ni: u32,
}

struct KindMetaOut {
    id: usize,
    pack: u32,
    textures: Vec<u16>,
    ranges: Vec<(u32, u32, u32)>, // (flags, from, count)
}

fn main() {
    let args: Vec<String> = env::args().collect();
    if args.len() < 5 {
        eprintln!("Usage: fresh-stream-pack <srcDir> <outDir> <planBin> <resultJson>");
        std::process::exit(2);
    }
    let src_dir = Path::new(&args[1]);
    let out_dir = Path::new(&args[2]);
    let plan_path = Path::new(&args[3]);
    let result_path = Path::new(&args[4]);

    let t0 = Instant::now();
    let plan = read_plan(plan_path);
    fs::create_dir_all(out_dir.join("cells")).expect("mkdir cells");
    fs::create_dir_all(out_dir.join("kinds")).expect("mkdir kinds");

    let nthreads = thread::available_parallelism()
        .map(|n| n.get())
        .unwrap_or(4);
    println!(
        "stream-pack: {} ship verts, {} ship tris, {} kind verts, {} kinds ({} threads)",
        plan.nv,
        plan.ni / 3,
        plan.kv,
        plan.kinds.len(),
        nthreads
    );

    // -------------------------------------------------------------------------
    // Phase 1: Ship geometry + light -> door-lit, spatial cells, and shell
    // -------------------------------------------------------------------------
    let geo_bytes = fs::read(src_dir.join("geometry.bin")).expect("read geometry.bin");
    let light_bytes = fs::read(src_dir.join("light.bin")).expect("read light.bin");
    let nv = plan.nv as usize;
    let ni = plan.ni as usize;
    let vbytes = nv * STRIDE;
    let vbuf = &geo_bytes[0..vbytes];
    let ibuf_bytes = &geo_bytes[vbytes..vbytes + ni * 4];
    let indices: Vec<u32> = ibuf_bytes
        .chunks_exact(4)
        .map(|c| u32::from_le_bytes(c.try_into().unwrap()))
        .collect();

    let door_lit_bytes = compute_door_lit(
        vbuf,
        &light_bytes,
        nv,
        &plan.leaves,
        &out_dir.join("door-lit.bin.gz"),
    );
    println!(
        "  door-lit.bin.gz: {:.1} KB ({:.2}s)",
        door_lit_bytes as f64 / 1024.0,
        t0.elapsed().as_secs_f64()
    );

    // Assign every triangle to a spatial cell key: (is_out, ix, iy, iz)
    let mut cell_buckets: BTreeMap<(u8, i32, i32, i32), Vec<(u32, u32, u32, u32)>> =
        BTreeMap::new();
    for g in &plan.groups {
        let is_out = (g.flags & 1) != 0;
        let start = g.from as usize;
        let end = start + g.count as usize;
        let mut i = start;
        while i + 2 < end {
            let a = indices[i];
            let b = indices[i + 1];
            let c = indices[i + 2];
            let oa = a as usize * STRIDE;
            let ob = b as usize * STRIDE;
            let oc = c as usize * STRIDE;
            let cx = (f32_at(vbuf, oa) + f32_at(vbuf, ob) + f32_at(vbuf, oc)) / 3.0;
            let cy = (f32_at(vbuf, oa + 4) + f32_at(vbuf, ob + 4) + f32_at(vbuf, oc + 4)) / 3.0;
            let cz = (f32_at(vbuf, oa + 8) + f32_at(vbuf, ob + 8) + f32_at(vbuf, oc + 8)) / 3.0;
            let key = if is_out {
                (1u8, ((cx + 12.0) / 24.0).floor() as i32, 0i32, 0i32)
            } else {
                (
                    0u8,
                    ((cx + 12.0) / 16.0).floor() as i32,
                    ((cy + 16.0) / 12.0).floor() as i32,
                    ((cz + 1.0) / 3.2).floor() as i32,
                )
            };
            cell_buckets.entry(key).or_default().push((g.flags, a, b, c));
            i += 3;
        }
    }

    let cell_entries: Vec<((u8, i32, i32, i32), Vec<(u32, u32, u32, u32)>)> =
        cell_buckets.into_iter().collect();
    let n_cells = cell_entries.len();
    println!(
        "  partitioned into {} cells ({:.2}s)",
        n_cells,
        t0.elapsed().as_secs_f64()
    );

    // Process cells in parallel: build compressed cell files + collect shell triangles per cell
    let next_cell = AtomicUsize::new(0);
    let cell_results: Vec<std::sync::Mutex<Option<(CellOut, Vec<(u32, u32, u32)>)>>> =
        (0..n_cells).map(|_| std::sync::Mutex::new(None)).collect();

    thread::scope(|s| {
        for _ in 0..nthreads {
            s.spawn(|| loop {
                let id = next_cell.fetch_add(1, Ordering::Relaxed);
                if id >= n_cells {
                    break;
                }
                let ((is_out_u8, _, _, _), tris) = &cell_entries[id];
                let is_out = *is_out_u8 != 0;
                // Group triangles by pass flags
                let mut by_flags: BTreeMap<u32, Vec<(u32, u32, u32)>> = BTreeMap::new();
                for &(flags, a, b, c) in tris {
                    by_flags.entry(flags).or_default().push((a, b, c));
                }

                let mut remap: HashMap<u32, u32> = HashMap::with_capacity(tris.len());
                let mut local_verts: Vec<u8> = Vec::new();
                let mut local_lights: Vec<u8> = Vec::new();
                let mut local_idx: Vec<u32> = Vec::with_capacity(tris.len() * 3);
                let mut tex_set: HashSet<u16> = HashSet::new();
                let mut ranges: Vec<CellRangeOut> = Vec::new();
                let mut clo = [f32::INFINITY; 3];
                let mut chi = [f32::NEG_INFINITY; 3];

                let mut shell_tris: Vec<(u32, u32, u32)> = Vec::new();

                for (flags, list) in by_flags {
                    let from = local_idx.len() as u32;
                    let mut rlo = [f32::INFINITY; 3];
                    let mut rhi = [f32::NEG_INFINITY; 3];
                    let is_glass = (flags & 4) != 0;
                    let is_by_day = (flags & 2) != 0;
                    let as_code = (flags >> 4) & 15;
                    let keep_for_shell = !is_glass && !is_by_day && as_code == 0;

                    for (a, b, c) in list {
                        for gv in [a, b, c] {
                            let lv = *remap.entry(gv).or_insert_with(|| {
                                let idx = (local_verts.len() / STRIDE) as u32;
                                let vo = gv as usize * STRIDE;
                                let lo = gv as usize * LIGHT_STRIDE;
                                local_verts.extend_from_slice(&vbuf[vo..vo + STRIDE]);
                                local_lights.extend_from_slice(&light_bytes[lo..lo + LIGHT_STRIDE]);
                                let mat = u32_at(vbuf, vo + 24) as usize;
                                if mat < plan.mat_tex.len() && plan.mat_tex[mat] != u16::MAX {
                                    tex_set.insert(plan.mat_tex[mat]);
                                }
                                idx
                            });
                            local_idx.push(lv);
                            let vo = gv as usize * STRIDE;
                            for k in 0..3 {
                                let w = f32_at(vbuf, vo + k * 4);
                                if w < rlo[k] {
                                    rlo[k] = w;
                                }
                                if w > rhi[k] {
                                    rhi[k] = w;
                                }
                                if w < clo[k] {
                                    clo[k] = w;
                                }
                                if w > chi[k] {
                                    chi[k] = w;
                                }
                            }
                        }

                        if keep_for_shell {
                            // Keep exterior, floor/stair triangles (|nz| > 0.5), or large structural walls (edge > 0.55m)
                            let oa = a as usize * STRIDE;
                            let ob = b as usize * STRIDE;
                            let oc = c as usize * STRIDE;
                            let pa = [f32_at(vbuf, oa), f32_at(vbuf, oa + 4), f32_at(vbuf, oa + 8)];
                            let pb = [f32_at(vbuf, ob), f32_at(vbuf, ob + 4), f32_at(vbuf, ob + 8)];
                            let pc = [f32_at(vbuf, oc), f32_at(vbuf, oc + 4), f32_at(vbuf, oc + 8)];
                            let mut keep = is_out;
                            if !keep {
                                let ux = pb[0] - pa[0];
                                let uy = pb[1] - pa[1];
                                let uz = pb[2] - pa[2];
                                let vx = pc[0] - pa[0];
                                let vy = pc[1] - pa[1];
                                let vz = pc[2] - pa[2];
                                let nx = uy * vz - uz * vy;
                                let ny = uz * vx - ux * vz;
                                let nz = ux * vy - uy * vx;
                                let n2 = nx * nx + ny * ny + nz * nz;
                                if n2 > 1e-10 && nz * nz > 0.25 * n2 {
                                    keep = true; // floor / stair / ramp
                                } else {
                                    let e1 = ux * ux + uy * uy + uz * uz;
                                    let e2 = vx * vx + vy * vy + vz * vz;
                                    let dx = pc[0] - pb[0];
                                    let dy = pc[1] - pb[1];
                                    let dz = pc[2] - pb[2];
                                    let e3 = dx * dx + dy * dy + dz * dz;
                                    if e1.max(e2).max(e3) > 1.2 * 1.2 {
                                        keep = true; // large wall/bulkhead
                                    }
                                }
                            }
                            if keep {
                                shell_tris.push((a, b, c));
                            }
                        }
                    }

                    ranges.push(CellRangeOut {
                        flags,
                        from,
                        count: local_idx.len() as u32 - from,
                        lo: rlo,
                        hi: rhi,
                    });
                }

                let cnv = local_verts.len() / STRIDE;
                let cni = local_idx.len();
                let payload = encode_cell_payload(&local_verts, &local_lights, &local_idx, cnv);
                let bytes = write_gz(&out_dir.join(format!("cells/c{}.bin.gz", id)), &payload);
                let mut textures: Vec<u16> = tex_set.into_iter().collect();
                textures.sort_unstable();

                *cell_results[id].lock().unwrap() = Some((
                    CellOut {
                        id,
                        out: is_out,
                        lo: clo,
                        hi: chi,
                        nv: cnv as u32,
                        ni: cni as u32,
                        bytes,
                        textures,
                        ranges,
                        shell_from: 0,
                        shell_count: 0,
                    },
                    shell_tris,
                ));
            });
        }
    });

    // Assemble shell.bin.gz from per-cell shell triangles (quantized spatial snapping)
    let mut cells_out: Vec<CellOut> = Vec::with_capacity(n_cells);
    let mut shell_remap: HashMap<(i32, i32, i32, u8), u32> = HashMap::new();
    let mut shell_verts: Vec<u8> = Vec::new();
    let mut shell_lights: Vec<u8> = Vec::new();
    let mut shell_idx: Vec<u32> = Vec::new();

    for id in 0..n_cells {
        let (mut cell, st) = cell_results[id].lock().unwrap().take().unwrap();
        let sfrom = shell_idx.len() as u32;
        let mut seen_tri: HashSet<(u32, u32, u32)> = HashSet::new();
        for (a, b, c) in st {
            let oa = a as usize * STRIDE;
            let ob = b as usize * STRIDE;
            let oc = c as usize * STRIDE;
            let pa = [f32_at(vbuf, oa), f32_at(vbuf, oa + 4), f32_at(vbuf, oa + 8)];
            let pb = [f32_at(vbuf, ob), f32_at(vbuf, ob + 4), f32_at(vbuf, ob + 8)];
            let pc = [f32_at(vbuf, oc), f32_at(vbuf, oc + 4), f32_at(vbuf, oc + 8)];
            let ux = pb[0] - pa[0];
            let uy = pb[1] - pa[1];
            let uz = pb[2] - pa[2];
            let vx = pc[0] - pa[0];
            let vy = pc[1] - pa[1];
            let vz = pc[2] - pa[2];
            let nx = uy * vz - uz * vy;
            let ny = uz * vx - ux * vz;
            let nz = ux * vy - uy * vx;
            let n2 = nx * nx + ny * ny + nz * nz;
            let is_floor = n2 > 1e-10 && nz * nz > 0.25 * n2;
            let (qxy, qz, tag) = if is_floor {
                (1.0f32, 0.06f32, 1u8)
            } else {
                (1.2f32, 1.2f32, 0u8)
            };

            let mut sv = [0u32; 3];
            for (j, gv) in [a, b, c].into_iter().enumerate() {
                let vo = gv as usize * STRIDE;
                let px = f32_at(vbuf, vo);
                let py = f32_at(vbuf, vo + 4);
                let pz = f32_at(vbuf, vo + 8);
                let key = (
                    (px / qxy).round() as i32,
                    (py / qxy).round() as i32,
                    (pz / qz).round() as i32,
                    tag,
                );
                sv[j] = *shell_remap.entry(key).or_insert_with(|| {
                    let idx = (shell_verts.len() / STRIDE) as u32;
                    let lo = gv as usize * LIGHT_STRIDE;
                    shell_verts.extend_from_slice(&vbuf[vo..vo + STRIDE]);
                    shell_lights.extend_from_slice(&light_bytes[lo..lo + LIGHT_STRIDE]);
                    idx
                });
            }
            if sv[0] == sv[1] || sv[1] == sv[2] || sv[0] == sv[2] {
                continue;
            }
            let mut sorted = sv;
            sorted.sort_unstable();
            if !seen_tri.insert((sorted[0], sorted[1], sorted[2])) {
                continue;
            }
            shell_idx.extend_from_slice(&sv);
        }
        cell.shell_from = sfrom;
        cell.shell_count = shell_idx.len() as u32 - sfrom;
        cells_out.push(cell);
    }

    let shell_nv = shell_verts.len() / STRIDE;
    let shell_ni = shell_idx.len();
    let shell_payload = encode_cell_payload(&shell_verts, &shell_lights, &shell_idx, shell_nv);
    let shell_bytes = write_gz(&out_dir.join("shell.bin.gz"), &shell_payload);

    let total_cell_bytes: usize = cells_out.iter().map(|c| c.bytes).sum();
    println!(
        "  {} cells: {:.2} MB total gz | shell: {} verts, {} tris, {:.2} MB gz ({:.2}s)",
        n_cells,
        total_cell_bytes as f64 / 1e6,
        shell_nv,
        shell_ni / 3,
        shell_bytes as f64 / 1e6,
        t0.elapsed().as_secs_f64()
    );

    // Free ship geometry memory before loading kinds.bin
    drop(geo_bytes);
    drop(light_bytes);
    drop(indices);
    drop(cell_entries);
    drop(shell_verts);
    drop(shell_lights);
    drop(shell_idx);
    drop(shell_payload);

    // -------------------------------------------------------------------------
    // Phase 2: Kinds geometry + light -> compressed kind packs
    // -------------------------------------------------------------------------
    let mut kind_packs_out: Vec<KindPackOut> = Vec::new();
    let mut kind_meta_out: Vec<KindMetaOut> = Vec::new();

    if plan.kv > 0 && !plan.kinds.is_empty() {
        let kgeo_bytes = fs::read(src_dir.join("kinds.bin")).expect("read kinds.bin");
        let klight_bytes = fs::read(src_dir.join("kinds-light.bin")).expect("read kinds-light.bin");
        let kv = plan.kv as usize;
        let ki = plan.ki as usize;
        let kvbytes = kv * STRIDE;
        let kvbuf = &kgeo_bytes[0..kvbytes];
        let kibuf_bytes = &kgeo_bytes[kvbytes..kvbytes + ki * 4];
        let kindices: Vec<u32> = kibuf_bytes
            .chunks_exact(4)
            .map(|c| u32::from_le_bytes(c.try_into().unwrap()))
            .collect();

        // Group kind indices by pack_id
        let mut by_pack: BTreeMap<u32, Vec<usize>> = BTreeMap::new();
        for (ki_idx, k) in plan.kinds.iter().enumerate() {
            by_pack.entry(k.pack_id).or_default().push(ki_idx);
        }
        let pack_entries: Vec<(u32, Vec<usize>)> = by_pack.into_iter().collect();
        let n_packs = pack_entries.len();

        let next_pack = AtomicUsize::new(0);
        let pack_results: Vec<std::sync::Mutex<Option<(KindPackOut, Vec<KindMetaOut>)>>> =
            (0..n_packs).map(|_| std::sync::Mutex::new(None)).collect();

        thread::scope(|s| {
            for _ in 0..nthreads {
                s.spawn(|| loop {
                    let pi = next_pack.fetch_add(1, Ordering::Relaxed);
                    if pi >= n_packs {
                        break;
                    }
                    let (pack_id, kind_ids) = &pack_entries[pi];
                    let mut p_verts: Vec<u8> = Vec::new();
                    let mut p_lights: Vec<u8> = Vec::new();
                    let mut p_idx: Vec<u32> = Vec::new();
                    let mut records: Vec<(u32, u32, u32, u32, u32)> =
                        Vec::with_capacity(kind_ids.len());
                    let mut metas: Vec<KindMetaOut> = Vec::with_capacity(kind_ids.len());
                    let mut max_kind_nv = 0usize;

                    for &kid in kind_ids {
                        let ks = &plan.kinds[kid];
                        let v_off = (p_verts.len() / STRIDE) as u32;
                        let i_off = p_idx.len() as u32;
                        let mut remap: HashMap<u32, u32> = HashMap::new();
                        let mut tex_set: HashSet<u16> = HashSet::new();
                        let mut k_ranges: Vec<(u32, u32, u32)> = Vec::with_capacity(ks.ranges.len());

                        for r in &ks.ranges {
                            let r_from = (p_idx.len() as u32) - i_off;
                            let start = r.from as usize;
                            let end = start + r.count as usize;
                            for i in start..end {
                                let gv = kindices[i];
                                let lv = *remap.entry(gv).or_insert_with(|| {
                                    let local = (p_verts.len() / STRIDE) as u32 - v_off;
                                    let vo = gv as usize * STRIDE;
                                    let lo = gv as usize * LIGHT_STRIDE;
                                    p_verts.extend_from_slice(&kvbuf[vo..vo + STRIDE]);
                                    p_lights.extend_from_slice(&klight_bytes[lo..lo + LIGHT_STRIDE]);
                                    let mat = u32_at(kvbuf, vo + 24) as usize;
                                    if mat < plan.mat_tex.len() && plan.mat_tex[mat] != u16::MAX {
                                        tex_set.insert(plan.mat_tex[mat]);
                                    }
                                    local
                                });
                                p_idx.push(lv);
                            }
                            k_ranges.push((r.flags, r_from, r.count));
                        }

                        let knv = (p_verts.len() / STRIDE) as u32 - v_off;
                        let kni = (p_idx.len() as u32) - i_off;
                        if knv as usize > max_kind_nv {
                            max_kind_nv = knv as usize;
                        }
                        records.push((kid as u32, v_off, knv, i_off, kni));
                        let mut textures: Vec<u16> = tex_set.into_iter().collect();
                        textures.sort_unstable();
                        metas.push(KindMetaOut {
                            id: kid,
                            pack: *pack_id,
                            textures,
                            ranges: k_ranges,
                        });
                    }

                    let total_nv = p_verts.len() / STRIDE;
                    let total_ni = p_idx.len();
                    let use_u16 = max_kind_nv <= 65535;
                    let idx_stride = if use_u16 { 2 } else { 4 };
                    let mut payload = Vec::with_capacity(
                        20 + records.len() * 20
                            + total_nv * (STRIDE + LIGHT_STRIDE)
                            + total_ni * idx_stride,
                    );
                    payload.extend_from_slice(&0x4341504Bu32.to_le_bytes()); // "KPAC"
                    payload.extend_from_slice(&(records.len() as u32).to_le_bytes());
                    payload.extend_from_slice(&(total_nv as u32).to_le_bytes());
                    payload.extend_from_slice(&(total_ni as u32).to_le_bytes());
                    payload.extend_from_slice(&(if use_u16 { 1u32 } else { 0u32 }).to_le_bytes());
                    for (kid, v_off, knv, i_off, kni) in records {
                        payload.extend_from_slice(&kid.to_le_bytes());
                        payload.extend_from_slice(&v_off.to_le_bytes());
                        payload.extend_from_slice(&knv.to_le_bytes());
                        payload.extend_from_slice(&i_off.to_le_bytes());
                        payload.extend_from_slice(&kni.to_le_bytes());
                    }
                    payload.extend_from_slice(&shuffle_bytes(&p_verts, total_nv, STRIDE));
                    payload.extend_from_slice(&shuffle_bytes(&p_lights, total_nv, LIGHT_STRIDE));
                    if use_u16 {
                        let mut raw = vec![0u8; total_ni * 2];
                        for (i, &v) in p_idx.iter().enumerate() {
                            let bytes = (v as u16).to_le_bytes();
                            raw[i * 2] = bytes[0];
                            raw[i * 2 + 1] = bytes[1];
                        }
                        payload.extend_from_slice(&shuffle_bytes(&raw, total_ni, 2));
                    } else {
                        let mut raw = vec![0u8; total_ni * 4];
                        for (i, &v) in p_idx.iter().enumerate() {
                            let bytes = v.to_le_bytes();
                            raw[i * 4..i * 4 + 4].copy_from_slice(&bytes);
                        }
                        payload.extend_from_slice(&shuffle_bytes(&raw, total_ni, 4));
                    }

                    let bytes =
                        write_gz(&out_dir.join(format!("kinds/k{}.bin.gz", pack_id)), &payload);
                    *pack_results[pi].lock().unwrap() = Some((
                        KindPackOut {
                            id: *pack_id,
                            bytes,
                            nv: total_nv as u32,
                            ni: total_ni as u32,
                        },
                        metas,
                    ));
                });
            }
        });

        for pi in 0..n_packs {
            let (pout, mut metas) = pack_results[pi].lock().unwrap().take().unwrap();
            kind_packs_out.push(pout);
            kind_meta_out.append(&mut metas);
        }
        kind_meta_out.sort_by_key(|m| m.id);
        let total_kp_bytes: usize = kind_packs_out.iter().map(|p| p.bytes).sum();
        println!(
            "  {} kind packs: {:.2} MB total gz ({:.2}s)",
            n_packs,
            total_kp_bytes as f64 / 1e6,
            t0.elapsed().as_secs_f64()
        );
    }

    // Write result JSON cleanly without external serde crate
    let mut f = BufWriter::new(File::create(result_path).expect("create result json"));
    writeln!(f, "{{").unwrap();
    writeln!(
        f,
        "  \"shell\": {{\"nv\": {}, \"ni\": {}, \"bytes\": {}}},",
        shell_nv, shell_ni, shell_bytes
    )
    .unwrap();
    writeln!(f, "  \"doorLitBytes\": {},", door_lit_bytes).unwrap();
    writeln!(f, "  \"cells\": [").unwrap();
    for (i, c) in cells_out.iter().enumerate() {
        write!(
            f,
            "    {{\"id\":{},\"out\":{},\"lo\":[{:.4},{:.4},{:.4}],\"hi\":[{:.4},{:.4},{:.4}],\"nv\":{},\"ni\":{},\"bytes\":{},\"shellFrom\":{},\"shellCount\":{},\"textures\":[",
            c.id,
            c.out,
            c.lo[0],
            c.lo[1],
            c.lo[2],
            c.hi[0],
            c.hi[1],
            c.hi[2],
            c.nv,
            c.ni,
            c.bytes,
            c.shell_from,
            c.shell_count
        )
        .unwrap();
        for (ti, t) in c.textures.iter().enumerate() {
            if ti > 0 {
                write!(f, ",").unwrap();
            }
            write!(f, "{}", t).unwrap();
        }
        write!(f, "],\"ranges\":[").unwrap();
        for (ri, r) in c.ranges.iter().enumerate() {
            if ri > 0 {
                write!(f, ",").unwrap();
            }
            write!(
                f,
                "{{\"flags\":{},\"from\":{},\"count\":{},\"lo\":[{:.4},{:.4},{:.4}],\"hi\":[{:.4},{:.4},{:.4}]}}",
                r.flags, r.from, r.count, r.lo[0], r.lo[1], r.lo[2], r.hi[0], r.hi[1], r.hi[2]
            )
            .unwrap();
        }
        writeln!(f, "]}}{}", if i + 1 < cells_out.len() { "," } else { "" }).unwrap();
    }
    writeln!(f, "  ],").unwrap();
    writeln!(f, "  \"kindPacks\": [").unwrap();
    for (i, p) in kind_packs_out.iter().enumerate() {
        writeln!(
            f,
            "    {{\"id\":{},\"bytes\":{},\"nv\":{},\"ni\":{}}}{}",
            p.id,
            p.bytes,
            p.nv,
            p.ni,
            if i + 1 < kind_packs_out.len() { "," } else { "" }
        )
        .unwrap();
    }
    writeln!(f, "  ],").unwrap();
    writeln!(f, "  \"kindMeta\": [").unwrap();
    for (i, m) in kind_meta_out.iter().enumerate() {
        write!(
            f,
            "    {{\"id\":{},\"pack\":{},\"textures\":[",
            m.id, m.pack
        )
        .unwrap();
        for (ti, t) in m.textures.iter().enumerate() {
            if ti > 0 {
                write!(f, ",").unwrap();
            }
            write!(f, "{}", t).unwrap();
        }
        write!(f, "],\"ranges\":[").unwrap();
        for (ri, (fl, fr, co)) in m.ranges.iter().enumerate() {
            if ri > 0 {
                write!(f, ",").unwrap();
            }
            write!(f, "[{},{},{}]", fl, fr, co).unwrap();
        }
        writeln!(f, "]}}{}", if i + 1 < kind_meta_out.len() { "," } else { "" }).unwrap();
    }
    writeln!(f, "  ]").unwrap();
    writeln!(f, "}}").unwrap();
    f.flush().unwrap();
}
