// Panes, domes and skylights as sources of daylight.
//
// A ray sent at random seldom finds a window. So the glass that sees the sky is
// sorted into windows, and every point sends rays straight at those it can see,
// spread over their true shape. What such a ray finds behind the glass is what
// comes in: sky, sea, or nothing where a deck or a boat is in the way.
//
// Nothing counts twice: for each point the light that comes from the sky through
// one of its windows belongs to this file alone. The rays that look round at
// random (gather.rs) drop it. Light that reaches the glass off a deck or a wall
// outside is soft light and belongs to gather.rs, which aims a part of its rays
// at the panes too. Those of the promenades see no sky at all: a deck is over
// them, and all they get comes off white paint and planks. They are on a list
// of their own (`outside`), as is every pane with daylight behind it.
//
// One line of sight may cross several panes that all are aimed at: a leaded
// inner light and the clear one behind it, or both faces of a thick pane. The
// ray is then weighed by all the ways in which it could have been chosen.
use super::*;

/// `sky`: whether sky can be seen through it. `from`: whether daylight waits on
/// the side `n` points to, and on the other.
pub struct Window { pub p: V, pub n: V, pub area: f32, pub wide: f32, pub sky: bool, pub from: [bool; 2], parts: Vec<(f32, u32)> }

/// How a point spreads its aimed rays over the panes of `list`.
pub struct Aim<'a> { list: &'a [u32], give: Vec<f32>, total: f32, pub rays: usize }
impl Aim<'_> { pub fn has(&self, pane: u32) -> bool { self.rays > 0 && pane != NONE && self.list.contains(&pane) } }

/// No pane, in `Scene::pane`.
pub const NONE: u32 = u32::MAX;
/// How far a window is looked for. Beyond, or if it looks smaller than LEAST
/// (its size over the square of its distance), random rays find it well enough.
pub const REACH: f32 = 16.0;
const LEAST: f32 = 1e-3;
/// Less daylight than this behind a pane is not worth rays of its own. The sky
/// is about 1, and a lamp close by about .0001 beside it.
const FAINT: f32 = 1e-4;
/// Less flat glass than this in one place is no window.
const SMALLEST: f32 = 0.03;

/// Finds the windows. Gives them, and for every triangle which it belongs to.
pub fn find(s: &Scene) -> (Vec<Window>, Vec<u32>) {
    let mut of = vec![NONE; s.tris.len()];
    let mut sorted: std::collections::BTreeMap<[i32; 7], Vec<u32>> = Default::default();
    for (i, t) in s.tris.iter().enumerate() {
        if !s.mats[t.mat as usize].glass { continue; }
        // Both faces of a pane go together.
        let k = [0, 1, 2].into_iter().fold(0, |a, k| if t.n[k].abs() > t.n[a].abs() + 1e-3 { k } else { a });
        let n = if t.n[k] < 0.0 { mul(t.n, -1.0) } else { t.n };
        let m = add(t.a, mul(add(t.e1, t.e2), 1.0 / 3.0)); let c = m.map(|v| (v / 1.5).floor() as i32);
        sorted.entry([(n[0] * 5.0).round() as i32, (n[1] * 5.0).round() as i32, (n[2] * 5.0).round() as i32, (dot(n, m) / 0.3).floor() as i32, c[0], c[1], c[2]]).or_default().push(i as u32);
    }
    let sorted: Vec<Vec<u32>> = sorted.into_values().collect();
    let found = points::all(sorted.len(), |k| {
        let (mut parts, mut area, mut p) = (vec![], 0.0f32, [0.0f32; 3]);
        for &i in &sorted[k] {
            let t = &s.tris[i as usize]; let c = cross(t.e1, t.e2); let a = 0.5 * dot(c, c).sqrt();
            area += a; parts.push((area, i)); p = add(p, mul(add(t.a, mul(add(t.e1, t.e2), 1.0 / 3.0)), a));
        }
        if area < SMALLEST { return None; }
        let p = mul(p, 1.0 / area); let n = s.tris[parts[0].1 as usize].n;
        // A side light already has a disc of its own (g.port).
        if s.port_grid.at(p).iter().any(|&k| { let h = &s.ports[k as usize]; let d = sub(p, h.p); let off = dot(d, h.n); off.abs() < 0.4 && dot(d, d) - off * off < (h.radius * 1.2 + 0.05).powi(2) }) { return None; }
        let mut wide = 0.0f32;
        for &(_, i) in &parts { let t = &s.tris[i as usize]; for q in [t.a, add(t.a, t.e1), add(t.a, t.e2)] { let d = sub(q, p); wide = wide.max(dot(d, d).sqrt()); } }
        let mut w = Window { p, n, area, wide, sky: false, from: [false; 2], parts };
        let mut r = Rng((k as u64 + 3).wrapping_mul(0x9E3779B97F4A7C15) | 1); for _ in 0..4 { r.next(); }
        let open = |o: V, d: V| { let c = s.clear(o, d, 600.0); c[0] + c[1] + c[2] > 0.0 };
        w.sky = [1.0f32, -1.0].iter().any(|&side| (0..64).filter(|_| { let (o, n) = w.face(s, side, &mut r); open(o, lobe(n, &mut r, 0, 0, (0.0, 0.0))) }).count() >= 3);
        Some(w)
    });
    let list: Vec<Window> = found.into_iter().flatten().collect();
    for (k, w) in list.iter().enumerate() { for &(_, i) in &w.parts { of[i as usize] = k as u32; } }
    (list, of)
}

/// What every frosted pane sends out to either side: all that falls on its far
/// side, from sun, sky, lamps and other surfaces, followed to the end as plain.rs
/// does, less what the glass keeps. Side 0 is that of the slope.
pub fn frosted(s: &Scene) -> Vec<[[V; 2]; 2]> {
    const PLACES: usize = 8; const RAYS: usize = 64;
    if !s.tris.iter().any(|t| s.mats[t.mat as usize].spread) { return vec![]; }
    points::all(s.tris.len(), |k| {
        let t = &s.tris[k]; let m = &s.mats[t.mat as usize]; if !m.spread { return [[[0.0; 3]; 2]; 2]; }
        let mut r = Rng((k as u64 + 17).wrapping_mul(0x9E3779B97F4A7C15) | 1); for _ in 0..4 { r.next(); }
        // Out on the side of the slope comes what falls on the other one.
        [-1.0f32, 1.0].map(|side| {
            let n = mul(t.n, side); let mut sum = [[0.0f32; 3]; 2];
            for _ in 0..PLACES {
                let (mut u, mut v) = (r.next(), r.next()); if u + v > 1.0 { u = 1.0 - u; v = 1.0 - v; }
                let p = add(add(t.a, add(mul(t.e1, u), mul(t.e2, v))), mul(n, 0.004));
                let g = plain::light(s, p, n, 1.0, &points::lamps_for(s, p, n), RAYS, &mut r);
                for _ in 0..4 { sum[0] = add(sum[0], mul(s.sunlight(p, n, &mut r), 0.25)); }
                sum[0] = add(sum[0], g.0); sum[1] = add(sum[1], g.1);
            }
            sum.map(|c| mul(had(c, m.pass), 1.0 / PLACES as f32))
        })
    })
}

/// Now that the sky's own windows are known: how much daylight lies behind each
/// pane, on either side. Reckoned, not guessed from a few looks: a pane comes in
/// pieces, and a piece left out would leave a cloud of its own.
pub fn outside(s: &Scene) -> Vec<[bool; 2]> {
    points::all(s.windows.len(), |k| {
        let w = &s.windows[k]; let mut r = Rng((k as u64 + 11).wrapping_mul(0x9E3779B97F4A7C15) | 1); for _ in 0..4 { r.next(); }
        let light = [1.0f32, -1.0].map(|side| (0..64).map(|_| {
            let (o, n) = w.face(s, side, &mut r); let d = lobe(n, &mut r, 0, 0, (0.0, 0.0)); let c = s.clear(o, d, 600.0); let frost = s.frost_ahead(o, d).map(|(stop, light)| had(s.clear(o, d, stop - 0.001), light[0]));
            // Behind a frosted pane nothing is looked for. If a wall stands before it, that wall counts.
            let c = if let Some(c) = frost.filter(|c| c[0] + c[1] + c[2] > 0.0) { c } else if c[0] + c[1] + c[2] > 0.0 { had(c, s.sky(d)) } else { match s.behind(o, d) {
                Some((q, n, white)) => had(white, add(s.sunlight(q, n, &mut r), s.through_windows(q, n, 8, &mut r).0)), None => [0.0; 3],
            } };
            (c[0] + c[1] + c[2]) / 192.0
        }).sum::<f32>());
        // Not the dark side of a pane: a room gets nothing back from itself.
        [0, 1].map(|k| light[k] > FAINT && light[k] * 2.0 > light[1 - k])
    })
}

impl Window {
    /// A place on it, `x` of the way through its area, and the triangle.
    pub fn place(&self, s: &Scene, x: f32, r: &mut Rng) -> (V, usize) { self.at(s, x, r.next(), r.next()) }
    /// A place a hair off it, on the side of `n` (1) or the other (-1), and the way out.
    fn face(&self, s: &Scene, side: f32, r: &mut Rng) -> (V, V) {
        let (q, t) = self.place(s, r.next(), r); let own = s.tris[t].n; let n = mul(own, if dot(own, self.n) < 0.0 { -side } else { side });
        (add(q, mul(n, 0.003)), n)
    }
    fn at(&self, s: &Scene, x: f32, mut u: f32, mut v: f32) -> (V, usize) {
        let i = self.parts.partition_point(|p| p.0 < x * self.area).min(self.parts.len() - 1);
        let t = &s.tris[self.parts[i].1 as usize];
        if u + v > 1.0 { u = 1.0 - u; v = 1.0 - v; }
        (add(t.a, add(mul(t.e1, u), mul(t.e2, v))), self.parts[i].1 as usize)
    }
}

impl Scene {
    /// Whether a window is worth asking for from about here.
    pub fn looks_large(&self, w: &Window, p: V) -> bool {
        let d = sub(w.p, p); let d2 = dot(d, d);
        d2 < REACH * REACH && w.area > LEAST * d2.max(1.0)
    }

    /// The first solid thing a ray meets behind any glass: a hair before it, its
    /// slope, and how much of the light on it comes this way.
    fn behind(&self, mut o: V, d: V) -> Option<(V, V, V)> {
        let mut pass = [1.0; 3];
        for _ in 0..9 {
            let h = self.hit(o, d, 600.0)?; let t = &self.tris[h.tri]; let m = &self.mats[t.mat as usize];
            if m.spread { return None; }
            if m.glass { pass = had(pass, m.pass); o = add(o, mul(d, h.t + 1e-3)); continue; }
            let n = if dot(t.n, d) < 0.0 { t.n } else { mul(t.n, -1.0) };
            return Some((add(add(o, mul(d, h.t)), mul(n, 0.004)), n, had(pass, m.albedo)));
        }
        None
    }

    /// Rays of the soft light aimed at the panes with daylight behind them.
    pub fn aim<'a>(&self, list: &'a [u32], p: V, n: V, rays: usize) -> Aim<'a> {
        let give: Vec<f32> = list.iter().map(|&k| {
            let w = &self.windows[k as usize]; let d = sub(w.p, p); let d2 = dot(d, d); let far = d2.sqrt().max(1e-3); let off = dot(d, w.n);
            // Only from the dark side of it.
            if dot(d, n) + w.wide <= 0.0 || !(w.from[0] && off > -0.02 || w.from[1] && off < 0.02) { return 0.0; }
            w.area * ((dot(d, n) + w.wide) / far).clamp(0.0, 1.0) * (off.abs() / far + 0.1).min(1.0) / (d2 + w.area)
        }).collect();
        let total: f32 = give.iter().sum();
        Aim { list, give, total, rays: if total > 0.0 { (rays * self.knobs.deck / 100).max(1) } else { 0 } }
    }
    /// How thickly aimed rays go the way of `d`, over the panes nearer than `far`.
    pub fn aimed(&self, a: &Aim, p: V, d: V, far: f32) -> f32 {
        let mut chance = 0.0;
        self.along(p, d, far, |tri, t, _, _| {
            let k = self.pane[tri];
            if k != NONE && t < far { if let Some(at) = a.list.iter().position(|&w| w == k) {
                chance += a.rays as f32 * a.give[at] / a.total * t * t / (self.windows[k as usize].area * dot(self.tris[tri].n, d).abs().max(1e-4));
            } }
            tree::Then::Far(far)
        });
        chance
    }
    /// The ways of the aimed rays, evenly spaced along what the panes could give,
    /// and how far off the place aimed at is.
    pub fn ways(&self, a: &Aim, p: V, r: &mut Rng) -> Vec<(V, f32)> {
        if a.rays == 0 { return vec![]; }
        let turn = (r.next(), r.next()); let step = a.total / a.rays as f32; let (mut next, mut before) = (r.next() * step, 0.0); let mut out = Vec::with_capacity(a.rays);
        for (&k, &g) in a.list.iter().zip(&a.give) {
            while next < before + g && g > 0.0 && out.len() < a.rays {
                let i = out.len() as f32 + 1.0; let x = ((next - before) / g).clamp(0.0, 1.0); next += step;
                let d = sub(self.windows[k as usize].at(self, x, (turn.0 + i * 0.754878).fract(), (turn.1 + i * 0.56984).fract()).0, p);
                out.push((unit(d), dot(d, d).sqrt()));
            }
            before += g;
        }
        out
    }

    /// Light from the sky through the windows that this place can see, by `most`
    /// rays. Also how many of them met something solid, and how many were sent.
    pub fn through_windows(&self, p: V, n: V, most: usize, r: &mut Rng) -> (V, usize, usize) {
        let list = &self.seen.at(self, p).2; let none = ([0.0; 3], 0, 0);
        if list.is_empty() { return none; }
        let mut close = false; let mut total = 0.0;
        let give: Vec<f32> = list.iter().map(|&k| {
            let w = &self.windows[k as usize]; let d = sub(w.p, p); let d2 = dot(d, d); let far = d2.sqrt().max(1e-3);
            // The most of it that may stand above this surface.
            let up = ((dot(d, n) + w.wide) / far).clamp(0.0, 1.0); if dot(d, n) + w.wide <= 0.0 { return 0.0; }
            if d2 < 4.0 * w.wide * w.wide { close = true; }
            let g = w.area * up * (dot(d, w.n).abs() / far + 0.1).min(1.0) / (d2 + w.area); total += g; g
        }).collect();
        if total <= 0.0 { return none; }
        // Right beside a pane one ray aimed at it may weigh far too much. A few
        // rays all round, of which only those through a window count, share it.
        let round = if close { (most / 3).max(1) } else { 0 };
        let pi = std::f32::consts::PI;
        // `aim`: how far off the place aimed at is, 0 for a ray all round. The ray ends
        // at a frosted pane, and one aimed at a pane behind that gives nothing:
        // `chance` leaves it out too.
        let look = |d: V, aim: f32| -> Option<V> {
            let c = dot(n, d); if c <= 0.0 { return Some([0.0; 3]); }
            let frost = self.frost_ahead(p, d); let stop = frost.map_or(600.0, |f| f.0 + 1e-4);
            let mut pass = [1.0f32; 3]; let mut seen = [-1.0f32; 12]; let mut many = 0; let mut shut = false; let mut chance = 0.0f32;
            self.along(p, d, stop, |tri, t, _, _| {
                let tr = &self.tris[tri]; let m = &self.mats[tr.mat as usize];
                if !m.glass { shut = true; return tree::Then::Stop; }
                // A pane drawn from both sides is one pane.
                if !m.spread && !seen.iter().any(|q| (q - t).abs() < 1e-3) { pass = had(pass, m.pass); seen[many % 12] = t; many += 1; }
                let k = self.pane[tri];
                if k != NONE { if let Some(at) = list.iter().position(|&w| w == k) {
                    chance += most as f32 * give[at] / total * t * t / (self.windows[k as usize].area * dot(tr.n, d).abs().max(1e-4));
                } }
                tree::Then::Far(stop)
            });
            if shut { return None; }
            if chance <= 0.0 || (frost.is_some() && aim > stop + 0.003) { return Some([0.0; 3]); }
            Some(mul(had(frost.map_or_else(|| self.sky(d), |f| f.1[0]), pass), c / pi / (chance + round as f32 * c / pi)))
        };
        let (mut sum, mut hidden, mut sent) = ([0.0; 3], 0, 0);
        // Evenly spaced along the sum of what they could give, and on each
        // triangle by a row of numbers that never bunches.
        let turn = (r.next(), r.next());
        let step = total / most as f32; let mut next = r.next() * step; let mut before = 0.0;
        for (&k, &g) in list.iter().zip(&give) {
            while next < before + g && g > 0.0 && sent < most {
                let x = ((next - before) / g).clamp(0.0, 1.0); next += step; sent += 1;
                let (q, _) = self.windows[k as usize].at(self, x, (turn.0 + sent as f32 * 0.754878).fract(), (turn.1 + sent as f32 * 0.56984).fract());
                let to = sub(q, p); match look(unit(to), dot(to, to).sqrt()) { Some(c) => sum = add(sum, c), None => hidden += 1 }
            }
            before += g;
        }
        let spin = (r.next(), r.next());
        for i in 0..round { if let Some(c) = look(lobe(n, r, i, round, spin), 0.0) { sum = add(sum, c); } }
        (sum, hidden, sent)
    }
}
