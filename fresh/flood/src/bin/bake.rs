// Turns a run of the solver into something a page can play back.
//
//   bake <public/pack folder> [error in m]
//
// Every cell's depth over the night is a line drawn through a few points in
// time, as few as keep it within the error at every frame the solver wrote.
// Cells that never get wet are left out; the rest lie together in boxes of
// 8 x 8 m on a deck, so that the page need only look at the boxes in view.
//
// Writes flood/flood.bin (little-endian words, the arrays given in flood.json):
//   cells  8 words: floor, ceiling; column i | j << 16; first knot; four sides
//   sides  4 words a cell: the neighbour there, or 0xffffffff
//   knots  2 words: time in 1/4 s (16 bits) | depth in mm (16 bits); speed
//          forward and to port in 1/16 m/s (8 bits each), knot spare
//   boxes  8 words: first cell, count, low corner, high corner
//   pose   4 floats a frame: time, sea level amidships, trim, list
use std::fs::{self, File};
use std::io::{BufReader, Read, Seek, SeekFrom};
use std::thread;

fn words(b: &[u8]) -> Vec<u32> { b.chunks_exact(4).map(|c| u32::from_le_bytes([c[0], c[1], c[2], c[3]])).collect() }
fn read(p: &str) -> Vec<u32> { words(&fs::read(p).unwrap_or_else(|e| panic!("{p}: {e}"))) }
#[inline] fn f(w: u32) -> f32 { f32::from_bits(w) }

// One cell while it is followed: the last knot, and the slopes that still fit.
#[derive(Clone, Copy)]
struct Track { t: f32, v: [f32; 3], lo: [f32; 3], hi: [f32; 3], last_t: f32, last: [f32; 3], wet: bool }

fn main() {
    let dir = std::env::args().nth(1).expect("folder"); let error: f32 = std::env::args().nth(2).map_or(0.008, |v| v.parse().unwrap());
    let w = read(&format!("{dir}/flood/cells.bin")); let (n, m, nx) = (w[0] as usize, w[1] as usize, w[2] as usize); let (dx, x0, y0) = (f(w[4]), f(w[5]), f(w[6]));
    let col = &w[8..8 + n]; let lo: Vec<f32> = w[8 + n..8 + 2 * n].iter().map(|&v| f(v)).collect(); let hi: Vec<f32> = w[8 + 2 * n..8 + 3 * n].iter().map(|&v| f(v)).collect(); let sea = &w[8 + 3 * n..8 + 4 * n];
    let l = 8 + 4 * n; let (la, lb, ls, lh, ld) = (&w[l..l + m], &w[l + m..l + 2 * m], &w[l + 2 * m..l + 3 * m], &w[l + 3 * m..l + 4 * m], &w[l + 5 * m..l + 6 * m]);
    let walls: Vec<u16> = fs::read(format!("{dir}/flood/walls.bin")).unwrap().chunks_exact(2).map(|c| u16::from_le_bytes([c[0], c[1]])).collect();
    let came = read(&format!("{dir}/flood/came.bin"));

    // Frames, one after another; the cells are shared out among the threads.
    let mut file = BufReader::with_capacity(1 << 22, File::open(format!("{dir}/flood/frames.bin")).unwrap()); let size = 16 + 4 * n as u64;
    let frames = (fs::metadata(format!("{dir}/flood/frames.bin")).unwrap().len() / size) as usize;
    let mut pose = vec![0f32; frames * 4]; let threads = thread::available_parallelism().map_or(8, |v| v.get()).saturating_sub(6).max(4); let part = n.div_ceil(threads);
    let empty = Track { t: 0.0, v: [0.0; 3], lo: [-1e9; 3], hi: [1e9; 3], last_t: 0.0, last: [0.0; 3], wet: false };
    let mut track = vec![empty; n]; let mut knots: Vec<Vec<(f32, [f32; 3])>> = vec![vec![]; n];
    let mut raw = vec![0u8; size as usize]; file.seek(SeekFrom::Start(0)).unwrap(); let mut first = true;
    for k in 0..frames {
        file.read_exact(&mut raw).unwrap(); let head = words(&raw[..16]); for i in 0..4 { pose[k * 4 + i] = f(head[i]); } let t = pose[k * 4]; let data = &raw[16..];
        thread::scope(|sc| { for (b, (tr, kn)) in track.chunks_mut(part).zip(knots.chunks_mut(part)).enumerate() { let (data, came, lo, hi, sea) = (&data[b * part * 4..], &came[b * part..], &lo[b * part..], &hi[b * part..], &sea[b * part..]);
            sc.spawn(move || for c in 0..tr.len() { if sea[c] == 1 { continue; }
                let d = &data[c * 4..c * 4 + 4]; let mut v = [u16::from_le_bytes([d[0], d[1]]) as f32 / 2000.0, d[2] as i8 as f32 * 0.06, d[3] as i8 as f32 * 0.06];
                let full = hi[c] - lo[c]; if v[0] >= full { v = [full + 0.004, v[1], v[2]]; }
                let q = &mut tr[c]; if !q.wet { if v[0] < 0.002 { q.last_t = t; continue; }
                    // It begins when the water came, not at the next frame.
                    // The last frame may follow hard on the one before.
                    let from = q.last_t.max(0.0); let at = (f(came[c]) - 0.001).clamp(from, (t - 0.25).max(from)); kn[c].push((at, [0.0; 3])); *q = Track { t: at, last_t: at, wet: true, ..empty }; }
                let allow = [error + 0.02 * v[0].min(0.6) + if v[0] > 1.0 { 0.01 } else { 0.0 }, 0.35 + 0.3 * v[1].abs(), 0.35 + 0.3 * v[2].abs()];
                let dt = t - q.t; if dt <= 0.0 { continue; } let mut ok = true;
                for i in 0..3 { let s = (v[i] - q.v[i]) / dt; if s < q.lo[i] || s > q.hi[i] { ok = false; } }
                if !ok { // the line ends at the frame before this one
                    let s = q.last_t - q.t; let mut p = q.last; if s > 0.0 { for i in 0..3 { p[i] = (q.v[i] + ((q.last[i] - q.v[i]) / s).clamp(q.lo[i], q.hi[i]) * s).max(if i == 0 { 0.0 } else { -9.0 }); } }
                    if q.last_t > q.t { kn[c].push((q.last_t, p)); } *q = Track { t: q.last_t, v: p, ..empty }; q.wet = true; q.last_t = t; q.last = v; }
                let dt = (t - q.t).max(1e-3); for i in 0..3 { q.lo[i] = q.lo[i].max((v[i] - allow[i] - q.v[i]) / dt); q.hi[i] = q.hi[i].min((v[i] + allow[i] - q.v[i]) / dt); }
                q.last_t = t; q.last = v;
            }); } });
        if first { first = false; }
    }
    let end = pose[(frames - 1) * 4]; for c in 0..n { if track[c].wet { knots[c].push((end, track[c].last)); } }

    // Into boxes.
    let mut order: Vec<usize> = (0..n).filter(|&c| track[c].wet).collect(); let bx = (8.0 / dx) as usize;
    let key = |c: usize| { let (i, j) = (col[c] as usize % nx, col[c] as usize / nx); (((lo[c] + 3.0) / 2.7) as usize, j / bx, i / bx, j, i) }; order.sort_by_key(|&c| key(c));
    let mut place = vec![u32::MAX; n]; for (k, &c) in order.iter().enumerate() { place[c] = k as u32; }
    let mut side = vec![[u32::MAX; 4]; order.len()]; let mut sill = vec![[f32::MAX; 4]; order.len()]; let mut tall = vec![[0f32; 4]; order.len()];
    for k in 0..m { let (a, b, d) = (la[k] as usize, lb[k] as usize, (ld[k] & 1) as usize); let (s, h) = (f(ls[k]), f(lh[k]) - f(ls[k]));
        for (p, q, at) in [(a, b, d * 2 + 1), (b, a, d * 2)] { if place[p] == u32::MAX { continue; } let i = place[p] as usize; if h > tall[i][at] { tall[i][at] = h; sill[i][at] = s; side[i][at] = if sea[q] == 1 { u32::MAX - 1 } else { place[q] }; } } }
    let mut cells: Vec<u32> = vec![]; let mut sides: Vec<u32> = vec![]; let mut kn: Vec<u32> = vec![]; let mut boxes: Vec<u32> = vec![]; let mut was = None; let mut corner = [[0f32; 3]; 2];
    for (k, &c) in order.iter().enumerate() {
        let (i, j) = (col[c] as usize % nx, col[c] as usize / nx); let q = key(c); let q = (q.0, q.1, q.2);
        if was != Some(q) { if !boxes.is_empty() { let o = boxes.len() - 8; for z in 0..3 { boxes[o + 2 + z] = corner[0][z].to_bits(); boxes[o + 5 + z] = corner[1][z].to_bits(); } } was = Some(q); boxes.extend([k as u32, 0, 0, 0, 0, 0, 0, 0]); corner = [[1e9; 3], [-1e9; 3]]; }
        let o = boxes.len() - 8; boxes[o + 1] += 1; let p = [x0 + (i as f32 + 0.5) * dx, y0 + (j as f32 + 0.5) * dx]; let deep = knots[c].iter().map(|v| v.1[0]).fold(0.0, f32::max);
        for z in 0..2 { corner[0][z] = corner[0][z].min(p[z] - dx); corner[1][z] = corner[1][z].max(p[z] + dx); } corner[0][2] = corner[0][2].min(lo[c] - 0.1); corner[1][2] = corner[1][2].max(lo[c] + deep.min(hi[c] - lo[c]) + 0.1);
        // A side: how far its wall stands and how it lies (a byte each), and how
        // high its sill is over the floor, in 2 cm.
        let s: Vec<u32> = (0..4).map(|z| { let up = if side[k][z] == u32::MAX { 255 } else { (((sill[k][z] - lo[c]) * 50.0).round() as i32).clamp(0, 254) as u32 }; walls[c * 4 + z] as u32 | up << 16 }).collect();
        // The level of the wall byte fits three to a cell of four words, so each side has a word.
        cells.extend([lo[c].to_bits(), hi[c].to_bits(), i as u32 | (j as u32) << 16, (kn.len() / 2) as u32]); cells.extend(s); sides.extend(side[k]);
        for (t, v) in &knots[c] { let b = |v: f32| ((v * 16.0).round() as i32).clamp(-127, 127) as u32 & 255; kn.extend([((t * 4.0).round() as u32).min(65535) | ((v[0] * 1000.0).round() as u32).min(65535) << 16, b(v[1]) | b(v[2]) << 8]); }
    }
    let o = boxes.len() - 8; for z in 0..3 { boxes[o + 2 + z] = corner[0][z].to_bits(); boxes[o + 5 + z] = corner[1][z].to_bits(); }
    cells.extend([0, 0, 0, (kn.len() / 2) as u32, 0, 0, 0, 0]); // where the last cell's knots end
    let pose: Vec<u32> = pose.iter().map(|v| v.to_bits()).collect();
    let mut out: Vec<u8> = vec![]; let mut said = vec![];
    for (name, a) in [("cells", &cells), ("sides", &sides), ("knots", &kn), ("boxes", &boxes), ("pose", &pose)] { said.push(format!("\"{name}\": [{}, {}]", out.len(), a.len() * 4)); for v in a { out.extend(v.to_le_bytes()); } }
    let doors: Vec<String> = fs::read_to_string(format!("{dir}/flood/log.txt")).unwrap().lines().filter_map(|s| { let p: Vec<&str> = s.split(' ').collect(); match p[0] { "door" => Some(format!("[{}, {}, \"{}\"]", p[1], p[2], p[3])), "coal" => Some(format!("[0, {}, \"coal\"]", p[1])), _ => None } }).collect();
    fs::write(format!("{dir}/flood/flood.bin"), &out).unwrap();
    fs::write(format!("{dir}/flood/flood.json"), format!("{{\"dx\": {dx}, \"x0\": {x0}, \"y0\": {y0}, \"mid\": 129.54, \"end\": {end}, \"error\": {error}, \"count\": {}, \"boxes\": {}, \"frames\": {frames}, \"at\": {{{}}}, \"doors\": [{}]}}\n", order.len(), boxes.len() / 8, said.join(", "), doors.join(", "))).unwrap();
    println!("{} of {n} cells get wet, {} knots ({:.1} a cell), {} boxes, {} frames, {:.0} MB", order.len(), kn.len() / 2, kn.len() as f64 / 2.0 / order.len() as f64, boxes.len() / 8, frames, out.len() as f64 / 1e6);
}
