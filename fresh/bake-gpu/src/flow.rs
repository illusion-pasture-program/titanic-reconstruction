// The order of the work: windows, what can be seen from where, bright places
// beside lamps, where points look from, and then the two rounds of rays.
// The why of each step stands in fresh/bake/src (windows.rs, main.rs `Seen`,
// gather.rs, points.rs); here it is only put into lists for the card.
use super::*;
use super::card::Card;
use super::points::*;
use super::read::Draft;
use std::sync::atomic::{AtomicU32, Ordering};

const NONE: u32 = u32::MAX;
const REACH: f32 = 16.0;
const LEAST: f32 = 1e-3;
const FAINT: f32 = 1e-4;
const SMALLEST: f32 = 0.03;
const TOGETHER: f32 = 0.4;
const SMALL: f32 = 1.4;
/// Rays one item of work follows at most. Points that need more get more items.
const PIECE: usize = 32;

struct Window { p: V, n: V, area: f32, wide: f32, first: u32, count: u32, flags: u32 }

/// Glass that lies together. Gives the windows, their parts (area so far, and
/// the triangle), and for every pane which it belongs to.
fn find(s: &Scene, d: &Draft, port_grid: &Grid) -> (Vec<Window>, Vec<[u32; 2]>, Vec<u32>) {
    let mut of = vec![NONE; s.tris.len() - s.solid]; if !s.windows { return (vec![], vec![], of); }
    let mut sorted: std::collections::BTreeMap<[i32; 7], Vec<u32>> = Default::default();
    let corner = |i: u32| [0, 1, 2].map(|k| d.pos[s.tris[i as usize][k] as usize]);
    let face = |i: u32| { let p = corner(i); cross(sub(p[1], p[0]), sub(p[2], p[0])) };
    let middle = |i: u32| { let p = corner(i); mul(add(add(p[0], p[1]), p[2]), 1.0 / 3.0) };
    for i in s.solid as u32..s.tris.len() as u32 {
        let own = unit(face(i)); let k = [0, 1, 2].into_iter().fold(0, |a, k| if own[k].abs() > own[a].abs() + 1e-3 { k } else { a });
        let n = if own[k] < 0.0 { mul(own, -1.0) } else { own }; let m = middle(i); let c = m.map(|v| (v / 1.5).floor() as i32);
        sorted.entry([(n[0] * 5.0).round() as i32, (n[1] * 5.0).round() as i32, (n[2] * 5.0).round() as i32, (dot(n, m) / 0.3).floor() as i32, c[0], c[1], c[2]]).or_default().push(i);
    }
    let (mut list, mut parts) = (vec![], vec![]);
    for tris in sorted.into_values() {
        let (mut mine, mut area, mut p) = (vec![], 0.0f32, [0.0f32; 3]);
        for &i in &tris { let c = face(i); let a = 0.5 * dot(c, c).sqrt(); area += a; mine.push([area.to_bits(), i]); p = add(p, mul(middle(i), a)); }
        if area < SMALLEST { continue; }
        let p = mul(p, 1.0 / area); let n = unit(face(tris[0]));
        // A side light already has a disc of its own (g.port).
        if port_grid.at(p).iter().any(|&k| { let h = &s.ports[k as usize]; let d = sub(p, h.p); let off = dot(d, h.n); off.abs() < 0.4 && dot(d, d) - off * off < (h.radius * 1.2 + 0.05).powi(2) }) { continue; }
        let wide = tris.iter().flat_map(|&i| corner(i)).map(|q| { let d = sub(q, p); dot(d, d).sqrt() }).fold(0.0, f32::max);
        for &i in &tris { of[i as usize - s.solid] = list.len() as u32; }
        list.push(Window { p, n, area, wide, first: parts.len() as u32, count: mine.len() as u32, flags: 0 }); parts.extend(mine);
    }
    (list, parts, of)
}

/// The small boxes of the ship, and which of them anything stands in.
struct Cells { lo: V, dim: [usize; 3], used: Vec<u32> }
impl Cells {
    fn new(s: &Scene, d: &Draft, from: &[V], windows: &[Window]) -> Cells {
        let mut lo = [f32::MAX; 3]; let mut hi = [f32::MIN; 3];
        for (p, reach) in s.lamps.iter().map(|l| (l.p, 16.0)).chain(s.ports.iter().map(|l| (l.p, 9.0))).chain(windows.iter().map(|w| (w.p, REACH))) { for k in 0..3 { lo[k] = lo[k].min(p[k] - reach); hi[k] = hi[k].max(p[k] + reach); } }
        if lo[0] > hi[0] { return Cells { lo: [0.0; 3], dim: [0; 3], used: vec![] }; }
        let dim = [0, 1, 2].map(|k| ((hi[k] - lo[k]) / SMALL) as usize + 1);
        let marks: Vec<AtomicU32> = (0..dim[0] * dim[1] * dim[2]).map(|_| AtomicU32::new(0)).collect();
        // Points look from up to a hand's breadth beside their surface.
        const MORE: f32 = 0.09;
        let range = |a: V, b: V| { let mut r = [(0i32, -1i32); 3]; for k in 0..3 { r[k] = ((((a[k] - MORE - lo[k]) / SMALL).floor() as i32).max(0), (((b[k] + MORE - lo[k]) / SMALL).floor() as i32).min(dim[k] as i32 - 1)); } r };
        all(s.tris.len(), |i| {
            let p = [0, 1, 2].map(|k| d.pos[s.tris[i][k] as usize]); let n = unit(cross(sub(p[1], p[0]), sub(p[2], p[0])));
            let a = [0, 1, 2].map(|k| p[0][k].min(p[1][k]).min(p[2][k])); let b = [0, 1, 2].map(|k| p[0][k].max(p[1][k]).max(p[2][k]));
            let half = (SMALL * 0.5 + MORE) * (n[0].abs() + n[1].abs() + n[2].abs()); let r = range(a, b);
            for z in r[2].0..=r[2].1 { for y in r[1].0..=r[1].1 { for x in r[0].0..=r[0].1 {
                let m = [0, 1, 2].map(|k| lo[k] + ([x, y, z][k] as f32 + 0.5) * SMALL);
                if dot(sub(m, p[0]), n).abs() <= half { marks[(z as usize * dim[1] + y as usize) * dim[0] + x as usize].store(1, Ordering::Relaxed); }
            } } }
        });
        let mut c = Cells { lo, dim, used: vec![] };
        for &p in from { if let Some(i) = c.of(p) { marks[i].store(1, Ordering::Relaxed); } }
        c.used = marks.iter().enumerate().filter(|m| m.1.load(Ordering::Relaxed) == 1).map(|m| m.0 as u32).collect(); c
    }
    fn of(&self, p: V) -> Option<usize> {
        let mut c = [0usize; 3]; for k in 0..3 { let v = (p[k] - self.lo[k]) / SMALL; if v < 0.0 || v as usize >= self.dim[k] { return None; } c[k] = v as usize; }
        Some((c[2] * self.dim[1] + c[1]) * self.dim[0] + c[0])
    }
    fn middle(&self, i: usize) -> V { let c = [i % self.dim[0], i / self.dim[0] % self.dim[1], i / (self.dim[0] * self.dim[1])]; [0, 1, 2].map(|k| self.lo[k] + (c[k] as f32 + 0.5) * SMALL) }
}

/// What can be seen from each box: lamps, side lights, windows with sky behind
/// them, panes with daylight behind them, one after the other in one list.
#[derive(Default)]
struct Seen { found: [Vec<[u32; 2]>; 4], at: Vec<u32>, list: Vec<u32> }
impl Seen {
    fn put(&mut self, cells: usize) {
        let mut count = vec![0u32; cells * 4 + 1]; for (k, f) in self.found.iter().enumerate() { for v in f { count[v[0] as usize * 4 + k + 1] += 1; } }
        for i in 1..count.len() { count[i] += count[i - 1]; }
        let mut next = count.clone(); self.list = vec![0; *count.last().unwrap() as usize];
        for (k, f) in self.found.iter().enumerate() { for v in f { let n = &mut next[v[0] as usize * 4 + k]; self.list[*n as usize] = v[1]; *n += 1; } }
        self.at = count;
    }
    /// What each window in the list could give its box, summed up along the list.
    fn gives(&self, cells: &Cells, windows: &[Window]) -> Vec<f32> {
        let mut out = vec![0.0f32; self.list.len()];
        for &c in &cells.used {
            let c = c as usize; let m = cells.middle(c); let (a, b) = (self.at[c * 4 + 2] as usize, self.at[c * 4 + 3] as usize); if a == b { continue; }
            let (mut sum, mut near) = (0.0f32, false);
            for i in a..b {
                let w = &windows[self.list[i] as usize]; let e = sub(w.p, m); let d2 = dot(e, e); let far = d2.sqrt().max(1e-3); let edge = 2.0 * w.wide + SMALL * 0.87;
                near |= d2 < edge * edge; sum += w.area * (dot(e, w.n).abs().max(SMALL * 0.4) / far + 0.1).min(1.0) / (d2 + w.area + 0.5); out[i] = sum;
            }
            if near { out[b - 1] = -sum; }
        }
        out
    }
}

/// Puts lamps that hang together into groups: where, and how strong.
fn groups(lamps: &mut [Lamp]) -> Vec<(V, f32)> {
    let mut list: Vec<(V, f32)> = vec![]; let mut boxes: std::collections::HashMap<[i32; 3], Vec<u32>> = Default::default();
    for l in lamps.iter_mut() {
        let c = l.p.map(|v| (v / TOGETHER).floor() as i32); let mut mine = None;
        for x in -1..=1 { for y in -1..=1 { for z in -1..=1 { for &g in boxes.get(&[c[0] + x, c[1] + y, c[2] + z]).into_iter().flatten() {
            let d = sub(list[g as usize].0, l.p); if dot(d, d) < TOGETHER * TOGETHER && mine.is_none_or(|m| g < m) { mine = Some(g); }
        } } } }
        let g = mine.unwrap_or_else(|| { list.push((l.p, 0.0)); let g = list.len() as u32 - 1; boxes.entry(c).or_default().push(g); g });
        l.group = g; list[g as usize].1 += l.color[0] + l.color[1];
    }
    list
}

/// Everything the card holds, by the names of rays.wgsl.
struct Held { pos: wgpu::Buffer, tris: wgpu::Buffer, pane: wgpu::Buffer, mats: wgpu::Buffer, lamps: wgpu::Buffer, ports: wgpu::Buffer, windows: wgpu::Buffer, parts: wgpu::Buffer, seen_at: wgpu::Buffer, seen: wgpu::Buffer, groups: wgpu::Buffer, group_at: wgpu::Buffer, group_list: wgpu::Buffer, glows: wgpu::Buffer, stand: wgpu::Buffer, slope: wgpu::Buffer, known: wgpu::Buffer, column: wgpu::Buffer, box_z: wgpu::Buffer, box_point: wgpu::Buffer, some: wgpu::Buffer, gives: wgpu::Buffer }
struct Frame<'a> { s: &'a Scene, points: usize, cells: ([f32; 3], [usize; 3]), group: ([f32; 3], [usize; 3]), boxes: ([i32; 2], [u32; 2]), frost: bool }
/// Rays for each side of a frosted pane, in helpings of FROST_EACH.
const FROST: usize = 512;
const FROST_EACH: usize = 64;
/// How often the frosted panes are lit: once more for each frosted one behind another.
const FROST_ROUNDS: usize = 3;
impl Held {
    fn bind(&self, card: &Card, f: &Frame) -> wgpu::BindGroup {
        let s = f.s; let mut set: Vec<u32> = vec![]; let v = |v: V, w: f32| [v[0].to_bits(), v[1].to_bits(), v[2].to_bits(), w.to_bits()]; let i = |v: [usize; 3]| [v[0] as u32, v[1] as u32, v[2] as u32, 0];
        set.extend(v(f.cells.0, SMALL)); set.extend(i(f.cells.1)); set.extend(v(f.group.0, CELL)); set.extend(i(f.group.1));
        for c in [s.sun, s.sun_color, s.zenith, s.horizon, s.sea] { set.extend(v(c, 0.0)); }
        let k = &s.knobs;
        set.extend([s.solid as u32, f.points as u32, k.deck as u32, k.panes as u32, k.ask as u32, (k.share as f32 / 100.0).to_bits(), (k.next as f32 / 100.0).to_bits(), SIDE.to_bits()]);
        set.extend(f.boxes.0.map(|v| v as u32)); set.extend(f.boxes.1); set.extend([k.direct as u32, (s.tris.len() - s.solid) as u32, f.frost as u32, k.once as u32]);
        card.bind(&set, [&self.pos, &self.tris, &self.pane, &self.mats, &self.lamps, &self.ports, &self.windows, &self.parts, &self.seen_at, &self.seen, &self.groups, &self.group_at, &self.group_list, &self.glows, &self.stand, &self.slope, &self.known, &self.column, &self.box_z, &self.box_point, &self.some, &self.gives])
    }
}
/// The small boxes that points are sorted into, to find neighbours.
const SIDE: f32 = 0.25;

fn f4(a: V, b: f32) -> [f32; 4] { [a[0], a[1], a[2], b] }
fn window_words(list: &[Window]) -> Vec<[u32; 12]> { list.iter().map(|w| { let f = |v: f32| v.to_bits(); [f(w.p[0]), f(w.p[1]), f(w.p[2]), f(w.area), f(w.n[0]), f(w.n[1]), f(w.n[2]), f(w.wide), w.first, w.count, w.flags, 0] }).collect() }

pub fn light(card: &mut Card, s: &mut Scene, d: &Draft, rays: usize, trial: Option<&[f32]>, mask: Option<(&[bool], &[bool])>) -> (Vec<Lit>, usize) {
    let tell = std::env::var("BAKE_TELL").is_ok(); let began = Instant::now(); let mark = |what: &str| if tell { println!("{:7.1}s {what}", began.elapsed().as_secs_f32()); };
    let index = |t: &[[u32; 4]]| t.iter().flat_map(|t| [t[0], t[1], t[2]]).collect::<Vec<u32>>();
    card.plant(&d.pos, &index(&s.tris[..s.solid]), &index(&s.tris[s.solid..])); mark("tree");
    let ports: Vec<V> = s.ports.iter().map(|l| l.p).collect(); let port_grid = Grid::new(&ports, 9.0);
    let (mut windows, parts, pane) = find(s, d, &port_grid);
    let list = groups(&mut s.lamps); let group_grid = Grid::new(&list.iter().map(|g| g.0).collect::<Vec<_>>(), 7.0);
    let mut group_at = vec![0u32]; let mut group_list: Vec<u32> = vec![]; for c in &group_grid.cells { group_list.extend(c); group_at.push(group_list.len() as u32); }
    let group_words = |glows: &[(u32, u32)]| list.iter().zip(glows).map(|(g, n)| [g.0[0].to_bits(), g.0[1].to_bits(), g.0[2].to_bits(), g.1.to_bits(), n.0, n.1, 0, 0]).collect::<Vec<[u32; 8]>>();
    let none: [u32; 0] = [];
    // Behind the windows of the panes stands what each frosted one sends out:
    // away from its slope (day, lamp), then the other way.
    let mut pane = pane; let panes = pane.len();
    let frosted: Vec<u32> = (0..panes as u32).filter(|&k| s.mats[s.tris[s.solid + k as usize][3] as usize].spread).collect();
    if !frosted.is_empty() { pane.resize(panes * 5, 0); }
    let mut held = Held {
        pos: card.buffer(&d.pos), tris: card.buffer(&s.tris), pane: card.buffer(&pane),
        mats: card.buffer(&s.mats.iter().map(|m| [f4(m.albedo, 0.0), f4(m.pass, m.spread as u32 as f32)]).collect::<Vec<_>>()),
        lamps: card.buffer(&s.lamps.iter().map(|l| [f4(l.p, l.radius), f4(l.color, f32::from_bits(l.group))]).collect::<Vec<_>>()),
        ports: card.buffer(&s.ports.iter().map(|l| [f4(l.p, l.radius), f4(l.n, 0.0), f4(l.color, 0.0)]).collect::<Vec<_>>()),
        windows: card.buffer(&window_words(&windows)), parts: card.buffer(&parts), seen_at: card.buffer(&none), seen: card.buffer(&none),
        groups: card.buffer(&group_words(&vec![(0, 0); list.len()])), group_at: card.buffer(&group_at), group_list: card.buffer(&group_list), glows: card.buffer(&none),
        stand: card.buffer(&none), slope: card.buffer(&none), known: card.buffer(&none), column: card.buffer(&none), box_z: card.buffer(&none), box_point: card.buffer(&none), some: card.buffer(&none), gives: card.buffer(&none),
    };
    let mut frame = Frame { s, points: d.lit, cells: ([0.0; 3], [0; 3]), group: (group_grid.lo, group_grid.dim), boxes: ([0; 2], [0; 2]), frost: !frosted.is_empty() };
    mark(&format!("windows sorted, {} frosted panes", frosted.len()));

    // Where the points look from.
    let first = same(d); mark("points in one place");
    let ways = ways_in(d, &first); let mut from: Vec<V> = (0..d.lit).map(|i| add(d.pos[i], mul(d.nrm[i], 0.006))).collect();
    let due: Vec<u32> = (0..d.lit as u32).filter(|&i| first[i as usize] == i && ways[i as usize].is_some()).collect();
    let work: Vec<u32> = due.iter().flat_map(|&i| { let i = i as usize; let (way, size) = ways[i].unwrap(); [f4(from[i], size), f4(way, 0.0), f4(d.nrm[i], 0.0)].concat() }).map(f32::to_bits).collect();
    card.run("stands", &held.bind(card, &frame), &work, 12, 3, |_| 24.0, |a, v| for (k, q) in v.chunks_exact(3).enumerate() { from[due[a + k] as usize] = [q[0], q[1], q[2]]; });
    let over: Vec<bool> = (0..d.lit).map(|i| ways[i].is_some_and(|(way, _)| dot(sub(from[i], add(d.pos[i], mul(d.nrm[i], 0.006))), way) < -0.003)).collect();
    let step = steps(d, &first); mark("where points stand");

    // Which windows see the sky, then what can be seen from where.
    let sides: Vec<u32> = (0..windows.len() as u32).flat_map(|k| [k, 0, 0, 0, k, 1, 0, 0]).collect();
    let mut open = vec![false; windows.len()];
    card.run("finds_sky", &held.bind(card, &frame), &sides, 4, 1, |_| 128.0, |a, v| for (k, q) in v.iter().enumerate() { open[(a + k) / 2] |= *q >= 3.0; });
    for (w, o) in windows.iter_mut().zip(open) { w.flags = o as u32; }
    held.windows = card.buffer(&window_words(&windows));
    let cells = Cells::new(frame.s, d, &from, &windows); let total = cells.dim[0] * cells.dim[1] * cells.dim[2]; frame.cells = (cells.lo, cells.dim);
    let lamp_grid = Grid::new(&frame.s.lamps.iter().map(|l| l.p).collect::<Vec<_>>(), 16.0); let window_grid = Grid::new(&windows.iter().map(|w| w.p).collect::<Vec<_>>(), REACH);
    let mut seen = Seen::default(); seen.put(total); held.seen_at = card.buffer(&seen.at);
    mark(&format!("{} boxes of {total} in use, {} windows, {} with sky", cells.used.len(), windows.len(), windows.iter().filter(|w| w.flags == 1).count()));
    // Sees `kinds` of things from every box in use.
    let look = |held: &Held, frame: &Frame, windows: &[Window], seen: &mut Seen, kinds: std::ops::Range<u32>| {
        let s = frame.s; let scene = held.bind(card, frame);
        let large = |w: &Window, m: V| { let e = sub(w.p, m); let d2 = dot(e, e); (d2 < REACH * REACH && w.area > LEAST * d2.max(1.0)).then_some(d2.max(1.0)) };
        for some in cells.used.chunks(1 << 15) {
            let work: Vec<u32> = all(some.len(), |c| {
                let i = some[c]; let m = cells.middle(i as usize); let mut out = vec![];
                for kind in kinds.clone() { match kind {
                    0 => for &k in lamp_grid.at(m) { let l = &s.lamps[k as usize]; let e = sub(l.p, m); let d2 = dot(e, e); let give = (l.color[0] + l.color[1]) / d2.max(1.0); if d2 <= 256.0 && give >= 0.012 { out.extend([i, 0, k, (300.0 * give).clamp(28.0, 800.0) as u32]); } },
                    1 => for &k in port_grid.at(m) { let l = &s.ports[k as usize]; let e = sub(m, l.p); if dot(e, e) <= 81.0 && dot(e, l.n) >= -1.3 { out.extend([i, 1, k, 160]); } },
                    2 => for &k in window_grid.at(m) { let w = &windows[k as usize]; if w.flags & 1 == 0 { continue; } if let Some(d2) = large(w, m) { out.extend([i, 2, k, (4000.0 * w.area / d2).clamp(32.0, 400.0) as u32]); } },
                    _ => for &k in window_grid.at(m) { let w = &windows[k as usize]; if w.flags & 6 == 0 { continue; } if let Some(d2) = large(w, m) { out.extend([i, 3, k, (1000.0 * w.area / d2).clamp(32.0, 100.0) as u32]); } },
                } }
                out
            }).concat();
            card.run("sees", &scene, &work, 4, 1, |k| work[k * 4 + 3] as f32, |a, v| for (k, q) in v.iter().enumerate() { if *q > 0.5 { let w = &work[(a + k) * 4..]; seen.found[w[1] as usize].push([w[0], w[2]]); } });
        }
        seen.put(total);
    };
    look(&held, &frame, &windows, &mut seen, 0..3); held.seen_at = card.buffer(&seen.at); held.seen = card.buffer(&seen.list); held.gives = card.buffer(&seen.gives(&cells, &windows)); mark("lamps and windows seen");
    if frame.frost {
        let work: Vec<u32> = frosted.iter().flat_map(|&k| (0..2 * (FROST / FROST_EACH) as u32).flat_map(move |q| [k, q % 2, q / 2, FROST_EACH as u32])).collect();
        for _ in 0..FROST_ROUNDS {
            let mut sum = vec![[0.0f32; 6]; frosted.len() * 2]; let each = 2 * (FROST / FROST_EACH);
            card.run("frosted", &held.bind(card, &frame), &work, 4, 6, |_| FROST_EACH as f32 * 6.0, |a, v| for (k, q) in v.chunks_exact(6).enumerate() { let i = a + k; let t = &mut sum[i / each * 2 + i % 2]; for j in 0..6 { t[j] += q[j]; } });
            for (i, t) in sum.iter().enumerate() {
                let k = frosted[i / 2] as usize; let pass = frame.s.mats[frame.s.tris[frame.s.solid + k][3] as usize].pass; let f = FROST_EACH as f32 / FROST as f32;
                for (j, c) in [[t[0], t[1], t[2]], [t[3], t[4], t[5]]].into_iter().enumerate() { pane[panes + k * 4 + i % 2 * 2 + j] = u32::from_le_bytes(rgbe([c[0] * pass[0] * f, c[1] * pass[1] * f, c[2] * pass[2] * f])); }
            }
            held.pane = card.buffer(&pane);
        }
        mark("frosted panes lit");
    }
    if frame.s.knobs.deck > 0 && !windows.is_empty() {
        let mut behind = vec![[0.0f32; 2]; windows.len()];
        card.run("daylight_behind", &held.bind(card, &frame), &sides, 4, 1, |_| 1024.0, |a, v| for (k, q) in v.iter().enumerate() { behind[(a + k) / 2][(a + k) % 2] = *q; });
        for (w, b) in windows.iter_mut().zip(behind) { for k in 0..2 { if b[k] > FAINT && b[k] * 2.0 > b[1 - k] { w.flags |= 2 << k; } } }
        held.windows = card.buffer(&window_words(&windows));
        look(&held, &frame, &windows, &mut seen, 3..4); held.seen_at = card.buffer(&seen.at); held.seen = card.buffer(&seen.list); held.gives = card.buffer(&seen.gives(&cells, &windows)); mark("daylight behind panes");
    }

    // The bright places beside lamps.
    if frame.s.knobs.ask > 0 && !frame.s.lamps.is_empty() {
        let s = frame.s; let mut of = vec![vec![]; list.len()]; for (i, l) in s.lamps.iter().enumerate() { of[l.group as usize].push(i as u32); }
        let mut work = vec![]; for (g, own) in of.iter().enumerate() { let each = (s.knobs.glow / own.len()).max(48) as u32; for &k in own { for i in 0..each { work.extend([k, i, each, g as u32]); } } }
        let mut glows: Vec<[f32; 12]> = vec![]; let mut range = vec![(0u32, 0u32); list.len()];
        card.run("glow", &held.bind(card, &frame), &work, 4, 12, |_| 2.0, |a, v| for (k, q) in v.chunks_exact(12).enumerate() { if q[3] > 0.0 { let g = &mut range[work[(a + k) * 4 + 3] as usize]; if g.1 == 0 { g.0 = glows.len() as u32; } g.1 += 1; glows.push(q.try_into().unwrap()); } });
        held.glows = card.buffer(&glows); held.groups = card.buffer(&group_words(&range)); mark(&format!("{} bright places", glows.len()));
    }

    // The two rounds (points.rs, light).
    let within = |i: u32, more: f32| {
        if first[i as usize] != i { return false; }
        if let Some((dirty, halo)) = mask { return if more > 0.0 { halo[i as usize] } else { dirty[i as usize] }; }
        trial.is_none_or(|b| b.chunks(6).any(|b| (0..3).all(|k| d.pos[i as usize][k] >= b[k] - more && d.pos[i as usize][k] <= b[k + 3] + more)))
    };
    // BAKE_NEAR, boxes like BAKE_BOX: a draft that one place will be looked at in.
    // There everything is as ever; elsewhere the first round, with fewer rays, is
    // all there is, so the rest of the ship is grainy but as bright as it should be.
    let near_boxes: Option<Vec<f32>> = std::env::var("BAKE_NEAR").ok().map(|v| v.split_whitespace().map(|n| n.parse().unwrap()).collect());
    let near = |i: u32| near_boxes.as_ref().is_none_or(|b| b.chunks(6).any(|b| (0..3).all(|k| d.pos[i as usize][k] >= b[k] && d.pos[i as usize][k] <= b[k + 3])));
    let mut own: Vec<u32> = (0..d.lit as u32).filter(|&i| within(i, 3.0)).collect();
    // Sort vertices by (spatial cell, normal octant) so adjacent GPU threads in a warp
    // share the same BVH subtrees, seen_at[cell] lamp/window lists, and hemisphere directions.
    own.sort_unstable_by_key(|&i| {
        let c = cells.of(from[i as usize]).unwrap_or(usize::MAX) as u64;
        let n = d.nrm[i as usize];
        let oct = ((n[0] >= 0.0) as u64) | (((n[1] >= 0.0) as u64) << 1) | (((n[2] >= 0.0) as u64) << 2);
        (c << 3) | oct
    });
    let (rough, rays) = (if frame.s.knobs.first > 0 { frame.s.knobs.first } else { (rays / 2).max(8) }, rays * 2);
    held.stand = card.buffer(&(0..d.lit).map(|i| f4(from[i], (step[i] * 0.5).min(0.5))).collect::<Vec<_>>());
    held.slope = card.buffer(&(0..d.lit).map(|i| f4(d.nrm[i], step[i])).collect::<Vec<_>>());
    let boxes = Boxes::new(SIDE, &d.pos, own.iter().copied()); let (lo, dim, column, box_z) = boxes.columns(&d.pos);
    held.column = card.buffer(&column); held.box_z = card.buffer(&box_z); held.box_point = card.buffer(&boxes.order); frame.boxes = (lo, dim);
    let mut at = vec![u32::MAX; d.lit]; for (k, &i) in own.iter().enumerate() { at[i as usize] = k as u32; }
    let to_panes: Vec<bool> = own.iter().map(|&i| cells.of(from[i as usize]).is_some_and(|c| seen.at[c * 4 + 3] < seen.at[c * 4 + 4])).collect();
    mark("points sorted");
    let deck = frame.s.knobs.deck;
    // One round for the points of `own` that get any rays. Gives soft light, and
    // for the second round the straight light too.
    let round = |held: &Held, frame: &Frame, each: &(dyn Fn(usize) -> usize + Sync), again: bool| -> Vec<Lit> {
        let scene = held.bind(card, frame); let mut got = vec![DARK; own.len()]; let mut sum = vec![[0.0f32; 12]; own.len()]; let top = (again as u32) << 31;
        let split = |k: usize, of: usize, all: usize, work: &mut Vec<u32>, who: &mut Vec<u32>| { let mut a = 0; while a < of { let n = PIECE.min(of - a); work.extend([own[k], a as u32, n as u32, all as u32 | top]); who.push(k as u32); a += n; } };
        // Not all in one list: with many rays it would not fit.
        for some in (0..own.len()).collect::<Vec<_>>().chunks(1 << 20) {
            let (mut work, mut who) = (vec![], vec![]);
            for &k in some { let n = each(k); if n > 0 { split(k, n, n, &mut work, &mut who); } }
            card.run("soft", &scene, &work, 4, 12, |k| work[k * 4 + 2] as f32, |a, v| for (k, q) in v.chunks_exact(12).enumerate() { let s = &mut sum[who[a + k] as usize]; for j in 0..12 { s[j] += q[j]; } });
            let (mut work, mut who) = (vec![], vec![]); let mut aimed = std::collections::HashMap::<u32, [f32; 8]>::new();
            if deck > 0 { for &k in some { let n = each(k); if n > 0 && to_panes[k] { split(k, (n * deck / 100).max(1), n, &mut work, &mut who); } } }
            card.run("aim", &scene, &work, 4, 8, |k| work[k * 4 + 2] as f32, |a, v| for (k, q) in v.chunks_exact(8).enumerate() { let s = aimed.entry(who[a + k]).or_default(); for j in 0..8 { s[j] += q[j]; } });
            for &k in some {
                let n = each(k) as f32; if n == 0.0 { continue; } let v = &sum[k]; let mut g = DARK; let f = 1.0 / n;
                g.soft_day = [v[0], v[1], v[2]]; g.soft_lamp = [v[3], v[4], v[5]]; g.buried = v[8]; g.open = 1.0 - v[9]; g.tight = v[10]; g.reach = 1.0 / v[11].max(1e-3);
                let whole = [v[0] + v[1] + v[2], v[3] + v[4] + v[5]]; g.spread = [0, 1].map(|k| ((v[6 + k] - whole[k] * whole[k] * f) * n).max(0.0));
                if let Some(q) = aimed.get(&(k as u32)) {
                    g.soft_day = add(g.soft_day, [q[0], q[1], q[2]]); g.soft_lamp = add(g.soft_lamp, [q[3], q[4], q[5]]); let whole = [q[0] + q[1] + q[2], q[3] + q[4] + q[5]]; let many = (each(k) * deck / 100).max(1) as f32;
                    for k in 0..2 { g.spread[k] += ((q[6 + k] - whole[k] * whole[k] / many) * n).max(0.0); }
                }
                got[k] = g;
            }
            let who: Vec<u32> = some.iter().filter(|&&k| each(k) > 0).map(|&k| k as u32).collect(); let work: Vec<u32> = who.iter().flat_map(|&k| [own[k as usize], each(k as usize) as u32, again as u32, 0]).collect();
            card.run("straight", &scene, &work, 4, 9, |_| if again { 200.0 } else { 30.0 }, |a, v| for (k, q) in v.chunks_exact(9).enumerate() { let g = &mut got[who[a + k] as usize]; g.day = [q[0], q[1], q[2]]; g.lamp = [q[3], q[4], q[5]]; g.soft_lamp = add(g.soft_lamp, [q[6], q[7], q[8]]); });
        }
        got
    };
    let clean = |held: &mut Held, frame: &Frame, some: &mut [Lit]| {
        let mut v = vec![[0.0f32; 8]; d.lit]; for (g, &i) in some.iter().zip(&own) { v[i as usize] = [g.soft_day[0], g.soft_day[1], g.soft_day[2], g.buried, g.soft_lamp[0], g.soft_lamp[1], g.soft_lamp[2], g.reach]; }
        held.some = card.buffer(&v); let work: Vec<u32> = own.iter().flat_map(|&i| [i, 0, 0, 0]).collect();
        card.run("share", &held.bind(card, frame), &work, 4, 6, |_| 24.0, |a, v| for (g, q) in some[a..].iter_mut().zip(v.chunks_exact(6)) { g.soft_day = [q[0], q[1], q[2]]; g.soft_lamp = [q[3], q[4], q[5]]; });
    };
    let some = round(&held, &frame, &|k| if near(own[k]) { rough } else { (rough / 6).clamp(24.min(rough), rough) }, false); mark("first round");
    let mut known = some.clone(); clean(&mut held, &frame, &mut known);
    let mut got = vec![DARK; d.lit];
    for (g, &i) in known.iter().zip(&own) { got[i as usize] = Lit { day: g.soft_day, lamp: g.soft_lamp, ..*g }; }
    settle(d, &mut got, &first, &over, false);
    // An exponent of 1 is as good as black, and tells a dark point from an unknown one.
    let pack = |c: V| { let mut e = rgbe(c); e[3] = e[3].max(1); u32::from_le_bytes(e) };
    held.known = card.buffer(&got.iter().enumerate().map(|(i, g)| if g.buried > 0.5 || at[first[i] as usize] == u32::MAX { [0, 0] } else { [pack(g.day), pack(g.lamp)] }).collect::<Vec<[u32; 2]>>());
    mark("first round cleaned");
    let due = |k: usize| within(own[k], 0.0) && near(own[k]) && some[k].buried <= 0.65;
    let need_of = Need { knobs: &frame.s.knobs, fine: frame.s.knobs.fine, most: frame.s.knobs.most, step: &step, d, boxes: &boxes, at: &at, some: &some };
    let mut each = all(own.len(), |k| if due(k) { need_of.rays(own[k] as usize, rays) } else { 0 });
    if tell { println!("second round: {:.2} times the least number of rays", each.iter().sum::<usize>() as f32 / (each.iter().filter(|&&e| e > 0).count() * rays).max(1) as f32); }
    let mut new = round(&held, &frame, &|k| each[k], true); mark("second round");
    // A third round, for places that see day only as a small bright patch far off: the white walls of the hall on C
    // have it from the sun through one side light, and one ray in 700 finds that. A point then had three times its
    // due or a third of it, and stood on the wall as a bright diamond or a stain (walk-2, note 178). The first round is
    // too thin to know such places; the second has seen enough of them to say what they need. What gets a third
    // round is lit wholly anew, with BAKE_THIRD times the least number of rays at most, to within BAKE_CALM hundredths.
    if frame.s.knobs.third > 1 && !frame.s.even {
        let need_of = Need { knobs: &frame.s.knobs, fine: frame.s.knobs.calm, most: frame.s.knobs.third, step: &step, d, boxes: &boxes, at: &at, some: &new };
        let more = all(own.len(), |k| if each[k] == 0 { 0 } else { let n = need_of.rays(own[k] as usize, rays); if n * 2 > each[k] * 3 { n } else { 0 } });
        let again = round(&held, &frame, &|k| more[k], true);
        if tell { println!("third round: {} of {} points, {:.2} times the rays of the second", more.iter().filter(|&&n| n > 0).count(), each.iter().filter(|&&n| n > 0).count(), more.iter().sum::<usize>() as f32 / each.iter().sum::<usize>().max(1) as f32); }
        for (k, g) in again.into_iter().enumerate() { if more[k] > 0 { new[k] = g; each[k] = more[k]; } }
        mark("third round");
    }
    for (k, g) in new.iter_mut().enumerate() {
        if each[k] == 0 { *g = Lit { day: [0.0; 3], lamp: [0.0; 3], ..some[k] }; continue; }
        let (u, v) = (rough as f32 * 0.4, each[k] as f32); let mix = |a: V, b: V| mul(add(mul(a, u), mul(b, v)), 1.0 / (u + v));
        g.soft_day = mix(some[k].soft_day, g.soft_day); g.soft_lamp = mix(some[k].soft_lamp, g.soft_lamp);
    }
    clean(&mut held, &frame, &mut new); got.fill(DARK);
    for (g, &i) in new.iter().zip(&own) { if within(i, 0.0) { got[i as usize] = Lit { day: add(g.day, g.soft_day), lamp: add(g.lamp, g.soft_lamp), ..*g }; } }
    let hidden = settle(d, &mut got, &first, &over, true); mark("done");
    (got, hidden)
}
