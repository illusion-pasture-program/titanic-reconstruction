// Reads what build.mjs wrote: bake.txt (materials, lamps, side lights, sky)
// and geometry.bin (points, then triangles).
use super::*;

pub struct Draft { pub pos: Vec<V>, pub nrm: Vec<V>, pub mat: Vec<u32>, pub idx: Vec<u32>, pub lit: usize }

fn knob(name: &str, d: usize) -> usize { std::env::var(name).ok().map(|v| v.parse().unwrap()).unwrap_or(d) }

pub fn read(text: &str, raw: &[u8]) -> (Scene, Draft) {
    let mut mats = vec![]; let mut lamps = vec![]; let mut ports = vec![]; let mut even = false;
    let (mut nv, mut ni, mut lit) = (0usize, 0usize, 0usize);
    let (mut sun, mut sun_color, mut zenith, mut horizon, mut sea) = ([0.0; 3], [0.0; 3], [0.0; 3], [0.0; 3], [0.0; 3]);
    for line in text.lines() {
        let w: Vec<&str> = line.split_whitespace().collect();
        if w.is_empty() { continue; }
        let f = |i: usize| -> V { [w[i].parse().unwrap(), w[i + 1].parse().unwrap(), w[i + 2].parse().unwrap()] };
        match w[0] {
            // Points past the third number only cast shade. They need no light.
            "count" => { nv = w[1].parse().unwrap(); ni = w[2].parse().unwrap(); lit = w.get(3).map(|v| v.parse().unwrap()).unwrap_or(nv); }
            "sun" => { sun = unit(f(1)); sun_color = f(4); }
            "sky" => { zenith = f(1); horizon = f(4); sea = f(7); }
            "mat" => mats.push(Material { albedo: f(1), pass: f(4), glass: w[7] == "1", spread: w[7] == "1" && w.get(8) == Some(&"1") }),
            "lamp" => lamps.push(Lamp { p: f(1), color: f(4), radius: w[7].parse().unwrap(), group: 0 }),
            "port" => ports.push(Port { p: f(1), n: unit(f(4)), color: [0.8, 0.83, 0.82], radius: w[7].parse().unwrap() }),
            // Everything the same brightness all round, for things lit on their own.
            "even" => even = true,
            _ => {}
        }
    }
    let f32at = |o: usize| f32::from_le_bytes(raw[o..o + 4].try_into().unwrap());
    let u32at = |o: usize| u32::from_le_bytes(raw[o..o + 4].try_into().unwrap());
    const STRIDE: usize = 32;
    let mut d = Draft { pos: Vec::with_capacity(nv), nrm: Vec::with_capacity(nv), mat: Vec::with_capacity(nv), idx: vec![], lit: lit.min(nv) };
    for i in 0..nv {
        let o = i * STRIDE;
        d.pos.push([f32at(o), f32at(o + 4), f32at(o + 8)]);
        let b = |k: usize| raw[o + 12 + k] as i8 as f32 / 127.0;
        d.nrm.push(unit([b(0), b(1), b(2)]));
        d.mat.push(u32at(o + 24) & 0xffff);
    }
    d.idx = (0..ni).map(|i| u32at(nv * STRIDE + i * 4)).collect();
    let mut tris = Vec::with_capacity(ni / 3);
    for t in d.idx.chunks(3) {
        let p = [0, 1, 2].map(|k| d.pos[t[k] as usize]);
        let n = cross(sub(p[1], p[0]), sub(p[2], p[0]));
        if dot(n, n) < 1e-16 { continue; }
        // The corner where the longest and the shortest edge meet comes first,
        // so that patches on a sliver are few (cells.rs).
        let long = [0, 1, 2].map(|k| { let e = sub(p[(k + 1) % 3], p[k]); dot(e, e) });
        let most = (0..3).fold(0, |a, k| if long[k] > long[a] { k } else { a });
        let (a, b, c) = if long[(most + 2) % 3] <= long[(most + 1) % 3] { (most, (most + 1) % 3, (most + 2) % 3) } else { ((most + 1) % 3, most, (most + 2) % 3) };
        tris.push(Tri { a: p[a], e1: sub(p[b], p[a]), e2: sub(p[c], p[a]), n: unit(n), mat: d.mat[t[0] as usize], at: [t[a], t[b], t[c]] });
    }
    let nodes = tree::fours(&tree::build(&mut tris));
    if even { sun_color = [0.0; 3]; zenith = [1.0; 3]; horizon = [1.0; 3]; sea = [0.55; 3]; }
    let lamp_grid = Grid::new(&lamps.iter().map(|l: &Lamp| l.p).collect::<Vec<_>>(), 16.0);
    let port_grid = Grid::new(&ports.iter().map(|l: &Port| l.p).collect::<Vec<_>>(), 9.0);
    let seen = Seen::new(&lamps, &ports, &[]);
    let groups = gather::groups(&mut lamps);
    let group_grid = Grid::new(&groups.iter().map(|g| g.p).collect::<Vec<_>>(), 7.0);
    let knobs = Knobs { deck: knob("BAKE_DECK", 25), fine: knob("BAKE_FINE", 12), most: knob("BAKE_MOST", 1), panes: knob("BAKE_PANES", 48), direct: knob("BAKE_DIRECT", 0), first: knob("BAKE_FIRST", 0), ask: knob("BAKE_ASK", 24), glow: knob("BAKE_GLOW", 512), share: knob("BAKE_SHARE", 40), next: knob("BAKE_NEXT", 150) };
    let mut s = Scene { frost: vec![], knobs, from: vec![], step: vec![], known: vec![], cells: cells::Cells::new(&tris), groups, group_grid, seen, windows: vec![], pane: vec![], window_grid: Grid::new(&[], 0.0), tris, nodes, mats, lamps, ports, lamp_grid, port_grid, sun, sun_color, zenith, horizon, sea };
    // Things lit on their own under an even sky have no windows.
    let (list, pane) = if even || knob("BAKE_WINDOWS", 1) == 0 { (vec![], vec![windows::NONE; s.tris.len()]) } else { windows::find(&s) };
    s.window_grid = Grid::new(&list.iter().map(|w| w.p).collect::<Vec<_>>(), windows::REACH);
    s.seen = Seen::new(&s.lamps, &s.ports, &list); s.windows = list; s.pane = pane;
    s.frost = windows::frosted(&s);
    if s.knobs.deck > 0 {
        let from = windows::outside(&s); for (w, f) in s.windows.iter_mut().zip(from) { w.from = f; }
        s.seen = Seen::new(&s.lamps, &s.ports, &s.windows);
    }
    if s.knobs.ask > 0 { s.glow(); }
    (s, d)
}
