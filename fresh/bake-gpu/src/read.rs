// Reads what build.mjs wrote: bake.txt (materials, lamps, side lights, sky)
// and geometry.bin (points, then triangles). As fresh/bake/src/read.rs, but
// without a tree: that is the card's.
use super::*;

pub struct Draft { pub pos: Vec<V>, pub nrm: Vec<V>, pub idx: Vec<u32>, pub lit: usize }

fn knob(name: &str, d: usize) -> usize { std::env::var(name).ok().map(|v| v.parse().unwrap()).unwrap_or(d) }

pub fn read(text: &str, raw: &[u8]) -> (Scene, Draft) {
    let mut mats: Vec<Material> = vec![]; let mut lamps = vec![]; let mut ports = vec![]; let mut even = false;
    let (mut nv, mut ni, mut lit) = (0usize, 0usize, 0usize);
    let (mut sun, mut sun_color, mut zenith, mut horizon, mut sea) = ([0.0; 3], [0.0; 3], [0.0; 3], [0.0; 3], [0.0; 3]);
    for line in text.lines() {
        let w: Vec<&str> = line.split_whitespace().collect();
        if w.is_empty() { continue; }
        let f = |i: usize| -> V { [w[i].parse().unwrap(), w[i + 1].parse().unwrap(), w[i + 2].parse().unwrap()] };
        match w[0] {
            "count" => { nv = w[1].parse().unwrap(); ni = w[2].parse().unwrap(); lit = w.get(3).map(|v| v.parse().unwrap()).unwrap_or(nv); }
            "sun" => { sun = unit(f(1)); sun_color = f(4); }
            "sky" => { zenith = f(1); horizon = f(4); sea = f(7); }
            "mat" => mats.push(Material { albedo: f(1), pass: f(4), glass: w[7] == "1", spread: w[7] == "1" && w.get(8) == Some(&"1") }),
            "lamp" => lamps.push(Lamp { p: f(1), color: f(4), radius: w[7].parse().unwrap(), group: 0 }),
            "port" => ports.push(Port { p: f(1), n: unit(f(4)), color: [0.8, 0.83, 0.82], radius: w[7].parse().unwrap() }),
            "even" => even = true,
            _ => {}
        }
    }
    if even { sun_color = [0.0; 3]; zenith = [1.0; 3]; horizon = [1.0; 3]; sea = [0.55; 3]; }
    const STRIDE: usize = 32;
    let points = points::all(nv, |i| {
        let r = &raw[i * STRIDE..(i + 1) * STRIDE]; let f = |k: usize| f32::from_le_bytes(r[k..k + 4].try_into().unwrap()); let b = |k: usize| r[12 + k] as i8 as f32 / 127.0;
        ([f(0), f(4), f(8)], unit([b(0), b(1), b(2)]), u32::from_le_bytes(r[24..28].try_into().unwrap()) & 0xffff)
    });
    let idx: Vec<u32> = raw[nv * STRIDE..(nv * STRIDE + ni * 4)].chunks_exact(4).map(|b| u32::from_le_bytes(b.try_into().unwrap())).collect();
    // Solid triangles first, then glass, each with the number of its material.
    let kinds = points::all(ni / 3, |k| {
        let t = &idx[k * 3..k * 3 + 3]; let p = [0, 1, 2].map(|q| points[t[q] as usize].0); let n = cross(sub(p[1], p[0]), sub(p[2], p[0]));
        if dot(n, n) < 1e-16 { 0u8 } else if mats[points[t[0] as usize].2 as usize].glass { 2 } else { 1 }
    });
    let mut tris = Vec::with_capacity(ni / 3); let mut solid = 0;
    for kind in [1, 2] { for (t, _) in idx.chunks_exact(3).zip(&kinds).filter(|v| *v.1 == kind) { tris.push([t[0], t[1], t[2], points[t[0] as usize].2]); } if kind == 1 { solid = tris.len(); } }
    let d = Draft { pos: points.iter().map(|p| p.0).collect(), nrm: points.iter().map(|p| p.1).collect(), idx, lit: lit.min(nv) };
    let knobs = Knobs { deck: knob("BAKE_DECK", 25), fine: knob("BAKE_FINE", 8), most: knob("BAKE_MOST", 8), panes: knob("BAKE_PANES", 48), direct: knob("BAKE_DIRECT", 0), first: knob("BAKE_FIRST", 0), ask: knob("BAKE_ASK", 24), glow: knob("BAKE_GLOW", 512), share: knob("BAKE_SHARE", 40), next: knob("BAKE_NEXT", 150), once: knob("BAKE_PORTS_ONCE", 0), third: knob("BAKE_THIRD", 32), calm: knob("BAKE_CALM", 4) };
    (Scene { even, windows: !even && knob("BAKE_WINDOWS", 1) != 0, knobs, step: vec![], tris, solid, mats, lamps, ports, sun, sun_color, zenith, horizon, sea }, d)
}
