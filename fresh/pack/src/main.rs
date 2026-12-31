// Packs the surface pictures for the graphics card: BC7 blocks, a byte a pixel
// in place of four, with every smaller size already made.
//
//   fresh-pack <folder with PNGs> [--out <folder>] [--force] [--check] [--report] [name ...]
//
// <name>.color.png and <name>.normal.png become <name>.color.bin and
// <name>.normal.bin. A picture is packed only when its PNG, or this program's
// VERSION, is not the one its packed file was made from. --check packs nothing
// and fails if anything is out of date. --report unpacks the result and says
// how far it is from the PNG.
//
// The file: 64 bytes of head, then the sizes from the largest to 1 x 1, each as
// rows of blocks. The head, little-endian: "TBC7", VERSION, width, sizes, maps
// (1 if the PNG carries the mark of crate `app/sheets.ts`), bytes of the PNG,
// and at 32 a hash of the PNG (8 bytes).
use block_compression::{decode::decompress_blocks_as_rgba8, encode::compress_rgba8, BC7Settings, CompressionVariant};
use std::sync::atomic::{AtomicUsize, Ordering};
use std::{fs, path::{Path, PathBuf}, process::exit, sync::Mutex, time::Instant};

// Raise it when the files would come out differently, so that all are made anew.
const VERSION: u32 = 1;
const HEAD: usize = 64;
const MARK: (&str, &str) = ("maps", "occlusion metal");

// FNV-1a, enough to see that a file has changed.
fn hash(b: &[u8]) -> u64 { b.iter().fold(0xcbf29ce484222325, |h, v| (h ^ *v as u64).wrapping_mul(0x100000001b3)) }
fn fail(s: String) -> ! { eprintln!("{s}"); exit(1) }

struct Picture { n: usize, px: Vec<u8>, maps: bool }

fn read(path: &Path, file: &[u8]) -> Picture {
    let bad = |e: String| -> ! { fail(format!("{}: {e}", path.display())) };
    let mut d = png::Decoder::new(file);
    d.set_transformations(png::Transformations::EXPAND | png::Transformations::STRIP_16);
    let mut r = d.read_info().unwrap_or_else(|e| bad(e.to_string()));
    let (w, h) = (r.info().width as usize, r.info().height as usize);
    if w != h || !w.is_power_of_two() || w < 4 { bad(format!("must be square and a power of two, not {w} x {h}")) }
    let mut b = vec![0; r.output_buffer_size()];
    let info = r.next_frame(&mut b).unwrap_or_else(|e| bad(e.to_string()));
    let c = info.color_type.samples();
    let px = b[..info.buffer_size()].chunks(c).flat_map(|p| match c { 1 => [p[0], p[0], p[0], 255], 2 => [p[0], p[0], p[0], p[1]], 3 => [p[0], p[1], p[2], 255], _ => [p[0], p[1], p[2], p[3]] }).collect();
    let maps = r.info().uncompressed_latin1_text.iter().any(|t| t.keyword == MARK.0 && t.text == MARK.1);
    Picture { n: w, px, maps }
}

// The page made its smaller sizes so: each the mean of four, rounded to a byte,
// from the size above, and an exact half goes down (98 in 100 did, read back
// from the card). All channels are plain numbers, none is a curve.
fn half(p: &[u8], n: usize) -> Vec<u8> {
    let m = n / 2;
    let mut out = vec![0; m * m * 4];
    for y in 0..m { for x in 0..m { for c in 0..4 {
        let at = |i: usize, j: usize| p[((y * 2 + j) * n + x * 2 + i) * 4 + c] as u32;
        out[(y * m + x) * 4 + c] = ((at(0, 0) + at(1, 0) + at(0, 1) + at(1, 1) + 1) / 4) as u8;
    } } }
    out
}

// Sizes below 4 still take a whole block.
fn whole(p: &[u8], n: usize) -> (Vec<u8>, usize) {
    if n >= 4 { return (p.to_vec(), n) }
    ((0..16).flat_map(|i| { let q = ((i / 4 % n) * n + i % 4 % n) * 4; p[q..q + 4].to_vec() }).collect(), 4)
}

// A block of one even colour, exact to the level: mode 5, whose third-way point
// between two 7-bit ends can hit every byte. The encoder misses some by one,
// which shows as squares in dark plain cloth.
struct Even([(u8, u8); 256]);
impl Even {
    fn new() -> Self {
        let (wide, mut t) = (|v: u32| v << 1 | v >> 6, [(0, 0); 256]);
        for a in 0..128 { for b in 0..128 { t[((43 * wide(a) + 21 * wide(b) + 32) >> 6) as usize] = (a as u8, b as u8) } }
        Even(t)
    }
    fn block(&self, c: [u8; 4]) -> [u8; 16] {
        mode5(std::array::from_fn(|k| self.0[c[k] as usize]), (c[3], c[3]), [1; 16], [0; 16])
    }
}
// Ends of 7 bits for the colour and 8 for alpha, and which of the four steps
// between them each pixel takes. The first pixel must be in the lower half.
fn mode5(mut ends: [(u8, u8); 3], mut alpha: (u8, u8), mut step: [u8; 16], mut lift: [u8; 16]) -> [u8; 16] {
    if step[0] > 1 { for e in &mut ends { *e = (e.1, e.0) } step = step.map(|s| 3 - s) }
    if lift[0] > 1 { alpha = (alpha.1, alpha.0); lift = lift.map(|s| 3 - s) }
    let (mut bits, mut at) = (1u128 << 5, 8);
    let mut put = |v: u8, n: u32| { bits |= (v as u128) << at; at += n };
    for (a, b) in ends { put(a, 7); put(b, 7) }
    put(alpha.0, 8); put(alpha.1, 8);
    for s in [step, lift] { put(s[0], 1); for v in &s[1..] { put(*v, 2) } }
    bits.to_le_bytes()
}
// Four steps from the darkest pixel to the lightest, ends fitted by least
// squares and then tried one up and one down as the card will read them.
fn ramp(px: &[&[u8]], mean: [f32; 4], weigh: [f32; 4]) -> [u8; 16] {
    const W: [f32; 4] = [0., 21., 43., 64.];
    let steps = |v: Vec<f32>| -> [u8; 16] { let (lo, hi) = v.iter().fold((f32::MAX, f32::MIN), |(l, h), x| (l.min(*x), h.max(*x))); std::array::from_fn(|i| ((v[i] - lo) / (hi - lo).max(1e-6) * 3.).round() as u8) };
    let step = steps(px.iter().map(|p| (0..3).map(|c| (p[c] as f32 - mean[c]) * weigh[c]).sum()).collect());
    let ends = std::array::from_fn(|c| {
        let (mut aa, mut ab, mut bb, mut ap, mut bp) = (0., 0., 0., 0., 0.);
        for (p, s) in px.iter().zip(step) { let (b, v) = (W[s as usize] / 64., p[c] as f32); let a = 1. - b; aa += a * a; ab += a * b; bb += b * b; ap += a * v; bp += b * v }
        let d = aa * bb - ab * ab;
        let (e, f) = if d > 1e-4 { ((ap * bb - bp * ab) / d, (bp * aa - ap * ab) / d) } else { (mean[c], mean[c]) };
        let near = |v: f32| { let q = (v.clamp(0., 255.) / 2.) as i32; (q - 1).max(0)..=(q + 1).min(127) };
        let (mut best, mut least) = ((0, 0), f32::MAX);
        for a in near(e) { for b in near(f) {
            let wide = |v: i32| v << 1 | v >> 6;
            let off = px.iter().zip(step).map(|(p, s)| { let w = W[s as usize] as i32; (((64 - w) * wide(a) + w * wide(b) + 32 >> 6) - p[c] as i32).pow(2) as f32 }).sum::<f32>();
            if off < least { least = off; best = (a as u8, b as u8) }
        } }
        best
    });
    let (lo, hi) = px.iter().fold((255, 0), |(l, h), p| (p[3].min(l), p[3].max(h)));
    mode5(ends, (lo, hi), step, steps(px.iter().map(|p| p[3] as f32).collect()))
}
// Blocks that are nearly even are made again in both ways, and the best kept.
// `dark`: a level counts for more in a dark colour. Colours are stored as light,
// not as the eye sees it, so 5 against 6 is a step to be seen, 205 against 206
// is not.
fn even_out(even: &Even, a: &[u8], b: &mut [u8], m: usize, bc7: CompressionVariant, dark: bool) {
    for (i, block) in b.chunks_mut(16).enumerate() {
        let (x, y) = (i % (m / 4) * 4, i / (m / 4) * 4);
        let px: Vec<&[u8]> = (0..16).map(|k| { let q = ((y + k / 4) * m + x + k % 4) * 4; &a[q..q + 4] }).collect();
        if px.iter().any(|p| (0..4).any(|c| p[c].abs_diff(px[0][c]) > 8)) { continue }
        let mean: [f32; 4] = std::array::from_fn(|c| px.iter().map(|p| p[c] as f32).sum::<f32>() / 16.);
        let weigh = mean.map(|v| if dark { 1. / (v + 4.) } else { 1. });
        // The block as a whole must be right as well as each pixel: a shift of
        // all sixteen shows as a square, noise does not.
        let off = |q: &[u8; 16]| -> f32 {
            let mut o = [0; 64];
            decompress_blocks_as_rgba8(bc7, 4, 4, q, &mut o);
            (0..4).map(|c| { let (mut one, mut all) = (0., 0.); for (p, q) in px.iter().zip(o.chunks(4)) { let d = p[c] as f32 - q[c] as f32; one += d * d; all += d } (one + all * all / 4.) * weigh[c] * weigh[c] }).sum()
        };
        let was: [u8; 16] = (&*block).try_into().unwrap();
        let mut best = (off(&was), was);
        for q in [even.block(mean.map(|v| v.round() as u8)), ramp(&px, mean, weigh)] { let o = off(&q); if o < best.0 { best = (o, q) } }
        block.copy_from_slice(&best.1);
    }
}

fn pack(levels: &[Vec<u8>], n: usize, bc7: CompressionVariant, dark: bool, threads: usize) -> Vec<Vec<u8>> {
    let full: Vec<_> = levels.iter().enumerate().map(|(i, p)| whole(p, n >> i)).collect();
    let mut out: Vec<Vec<u8>> = full.iter().map(|(_, m)| vec![0; m * m]).collect();
    const ROWS: usize = 16;
    // Strips of 16 rows, handed out one by one.
    let strips: Vec<_> = full.iter().zip(&mut out).flat_map(|((p, m), o)| p.chunks(m * 4 * ROWS).zip(o.chunks_mut(m * ROWS)).map(|(a, b)| Mutex::new((a, b, *m)))).collect();
    let (next, even) = (AtomicUsize::new(0), Even::new());
    std::thread::scope(|s| for _ in 0..threads { s.spawn(|| while let Some(q) = strips.get(next.fetch_add(1, Ordering::Relaxed)) {
        let mut g = q.lock().unwrap();
        let (a, b, m) = &mut *g;
        compress_rgba8(bc7, a, b, *m as u32, (a.len() / (*m * 4)) as u32, *m as u32 * 4);
        even_out(&even, a, b, *m, bc7, dark);
    }); });
    out
}

// Difference in levels of 255, by channel: mean, the one in a thousand, worst.
fn report(name: &str, levels: &[Vec<u8>], packed: &[Vec<u8>], n: usize, bc7: CompressionVariant) {
    for (i, what) in [(0, "full size"), (2, "quarter")] {
        let (m, a) = (n >> i, &levels[i]);
        let mut b = vec![0; m * m * 4];
        decompress_blocks_as_rgba8(bc7, m as u32, m as u32, &packed[i], &mut b);
        let mut line = format!("  {name:32} {what:9}");
        for c in 0..4 {
            let mut count = [0usize; 256];
            for (p, q) in a.chunks(4).zip(b.chunks(4)) { count[p[c].abs_diff(q[c]) as usize] += 1 }
            let mean = count.iter().enumerate().map(|(v, k)| v * k).sum::<usize>() as f64 / (m * m) as f64;
            let (mut left, mut rare) = (m * m / 1000, 255);
            while count[rare] <= left && rare > 0 { left -= count[rare]; rare -= 1 }
            line += &format!("  {} {mean:.2} {rare} {}", ["R", "G", "B", "A"][c], count.iter().rposition(|k| *k > 0).unwrap());
        }
        println!("{line}");
    }
}

#[test]
fn an_even_block_is_exact() {
    let even = Even::new();
    for v in 0..=255u8 {
        let (c, mut out) = ([v, 255 - v, v ^ 85, v.wrapping_mul(7)], [0; 64]);
        decompress_blocks_as_rgba8(CompressionVariant::BC7(BC7Settings::alpha_basic()), 4, 4, &even.block(c), &mut out);
        assert_eq!(out.to_vec(), c.repeat(16));
    }
}

fn main() {
    let (mut dir, mut out, mut names) = (None::<PathBuf>, None::<PathBuf>, vec![]);
    let (mut force, mut check, mut tell) = (false, false, false);
    let mut args = std::env::args().skip(1);
    while let Some(a) = args.next() { match a.as_str() {
        "--force" => force = true, "--check" => check = true, "--report" => tell = true,
        "--out" => out = args.next().map(Into::into),
        a if a.starts_with("--") => fail(format!("Unknown: {a}")),
        a if dir.is_none() => dir = Some(a.into()),
        a => names.push(a.to_string()),
    } }
    let dir = dir.unwrap_or_else(|| fail("fresh-pack <folder with PNGs> [--out <folder>] [--force] [--check] [--report] [name ...]".into()));
    let out = out.unwrap_or_else(|| dir.clone());
    if !check { fs::create_dir_all(&out).unwrap_or_else(|e| fail(e.to_string())) }
    let mut list: Vec<String> = fs::read_dir(&dir).unwrap_or_else(|e| fail(format!("{}: {e}", dir.display()))).filter_map(|e| e.ok()?.file_name().into_string().ok())
        .filter_map(|f| f.strip_suffix(".png").map(str::to_string)).filter(|f| [".color", ".normal"].iter().any(|k| f.strip_suffix(k).is_some_and(|n| names.is_empty() || names.iter().any(|m| m == n)))).collect();
    list.sort();
    if let Some(n) = names.iter().find(|n| !list.contains(&format!("{n}.color")) || !list.contains(&format!("{n}.normal"))) { fail(format!("No pictures called {n}")) }
    let threads = std::thread::available_parallelism().map_or(4, |n| n.get()).saturating_sub(2).max(1);
    let (began, mut done, mut old) = (Instant::now(), 0, vec![]);
    for name in &list {
        let (from, to) = (dir.join(format!("{name}.png")), out.join(format!("{name}.bin")));
        let file = fs::read(&from).unwrap_or_else(|e| fail(format!("{}: {e}", from.display())));
        let mut head = [0u8; HEAD];
        head[..4].copy_from_slice(b"TBC7");
        head[4..8].copy_from_slice(&VERSION.to_le_bytes());
        head[20..24].copy_from_slice(&(file.len() as u32).to_le_bytes());
        head[32..40].copy_from_slice(&hash(&file).to_le_bytes());
        let same = |b: &[u8]| b.len() > HEAD && b[..8] == head[..8] && b[20..24] == head[20..24] && b[32..40] == head[32..40];
        if !force && fs::read(&to).is_ok_and(|b| same(&b)) { continue }
        if check { old.push(name.clone()); continue }
        let mut p = read(&from, &file);
        let normal = name.ends_with(".normal");
        // The old packing keeps a height in alpha which nobody reads. Without it
        // the slopes have the block to themselves.
        if normal && !p.maps { for q in p.px.chunks_mut(4) { q[3] = 255 } }
        let clear = p.px.chunks(4).all(|q| q[3] == 255);
        // The slow settings take three times as long and gain nothing: the same
        // error within .01 of a level on every picture tried.
        let bc7 = CompressionVariant::BC7(if clear { BC7Settings::opaque_basic() } else { BC7Settings::alpha_basic() });
        let mut levels = vec![p.px];
        while p.n >> levels.len() > 0 { levels.push(half(levels.last().unwrap(), p.n >> (levels.len() - 1))) }
        let packed = pack(&levels, p.n, bc7, !normal, threads);
        head[8..12].copy_from_slice(&(p.n as u32).to_le_bytes());
        head[12..16].copy_from_slice(&(levels.len() as u32).to_le_bytes());
        head[16..20].copy_from_slice(&(p.maps as u32).to_le_bytes());
        // Written aside and then put in place, so that a page never reads half.
        let aside = out.join(format!("{name}.bin.{}", std::process::id()));
        fs::write(&aside, [&head[..], &packed.concat()].concat()).and_then(|_| fs::rename(&aside, &to)).unwrap_or_else(|e| fail(format!("{}: {e}", to.display())));
        if tell { report(name, &levels, &packed, p.n, bc7) }
        done += 1;
    }
    if !old.is_empty() { fail(format!("Not packed since they changed: {}", old.join(", "))) }
    println!("{done} of {} pictures packed, {:.1} s", list.len(), began.elapsed().as_secs_f64());
}
