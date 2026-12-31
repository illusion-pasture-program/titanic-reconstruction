// The light that comes to a point by way of other surfaces.
//
// Rays go out from the point and read the patches they land on (cells.rs).
// One thing they do badly: the wall and the ceiling just beside a lamp are so
// bright and so small that one ray in a hundred hits them, and that one makes
// a blotch. So those bright places are treated as lights of their own. Every
// lamp sends out rays in advance, and where they land close by they leave a
// spot that is known to be bright. A point asks a few of those spots straight
// away, and leaves the same light out when one of its own rays lands there.
use super::*;
use super::cells::Spot;

/// Lamps closer together than this are one group.
const TOGETHER: f32 = 0.4;
/// What lies this near a group of lamps is a bright place of that group.
pub const BESIDE: f32 = 1.3;
/// Rays that landed nearer than this are too close for a patch to tell how the
/// light falls off, so the lamps are asked at the very place.
const CLOSE: f32 = 0.4;

pub struct Glow { p: V, n: V, out: V, size: f32 }
pub struct Group { pub p: V, power: f32, pub glows: Vec<Glow> }
/// `reach` is how far away things stand, the near ones counting most.
/// `spread`: how much single rays differ (their variance), by day and by lamps.
pub struct Gathered { pub day: V, pub lamp: V, pub buried: f32, pub reach: f32, pub open: f32, pub tight: f32, pub spread: [f32; 2] }
/// Most rays from a point in a narrow hollow end nearer than this (`tight`).
pub const NARROW: f32 = 0.12;

/// Sky, or a frosted pane: day, lamp, how far off.
enum Seen1 { Sky(V, V, f32), Hit(Spot, f32, V, bool), Lost }

/// Puts lamps that hang together into groups.
pub fn groups(lamps: &mut [Lamp]) -> Vec<Group> {
    let mut list: Vec<Group> = vec![]; let mut boxes: std::collections::HashMap<[i32; 3], Vec<u32>> = Default::default();
    for l in lamps.iter_mut() {
        let c = l.p.map(|v| (v / TOGETHER).floor() as i32); let mut mine = None;
        for x in -1..=1 { for y in -1..=1 { for z in -1..=1 { for &g in boxes.get(&[c[0] + x, c[1] + y, c[2] + z]).into_iter().flatten() {
            let d = sub(list[g as usize].p, l.p); if dot(d, d) < TOGETHER * TOGETHER && mine.is_none_or(|m| g < m) { mine = Some(g); }
        } } } }
        let g = mine.unwrap_or_else(|| { list.push(Group { p: l.p, power: 0.0, glows: vec![] }); let g = list.len() as u32 - 1; boxes.entry(c).or_default().push(g); g });
        l.group = g; list[g as usize].power += l.color[0] + l.color[1];
    }
    list
}

impl Scene {
    pub fn blocked(&self, o: V, d: V, far: f32) -> bool { let c = self.clear(o, d, far); c[0] + c[1] + c[2] <= 0.0 }

    /// The group whose bright place this is: the nearest one.
    pub fn group_near(&self, p: V) -> Option<u32> {
        let mut best = (BESIDE * BESIDE, None);
        for &g in self.group_grid.at(p) { let d = sub(self.groups[g as usize].p, p); let d2 = dot(d, d); if d2 < best.0 { best = (d2, Some(g)); } }
        best.1
    }

    /// Sends out rays from every lamp and notes the bright places beside it.
    pub fn glow(&mut self) {
        let mut of = vec![vec![]; self.groups.len()];
        for (i, l) in self.lamps.iter().enumerate() { of[l.group as usize].push(i); }
        let s = &*self; let next = AtomicUsize::new(0);
        let mut found: Vec<(usize, Vec<Glow>)> = std::thread::scope(|scope| {
            let hands: Vec<_> = (0..hands()).map(|_| scope.spawn(|| {
                let mut done = vec![];
                loop {
                    let g = next.fetch_add(1, Ordering::Relaxed);
                    if g >= of.len() { return done; }
                    let mut list = vec![]; let each = (s.knobs.glow / of[g].len()).max(48);
                    let mut r = Rng((g as u64 + 5).wrapping_mul(0x9E3779B97F4A7C15) | 1); for _ in 0..4 { r.next(); }
                    for &k in &of[g] {
                        let l = &s.lamps[k]; let spin = (r.next(), r.next()); let share = 4.0 * std::f32::consts::PI / each as f32;
                        for i in 0..each {
                            let z = 1.0 - 2.0 * ((i as f32 + 0.5) / each as f32); let f = 6.2831853 * (i as f32 * 0.618034 + spin.0).fract(); let q = (1.0 - z * z).max(0.0).sqrt();
                            let d = [q * f.cos(), q * f.sin(), z];
                            // The last two centimetres never shade a lamp (one_lamp).
                            let o = add(add(l.p, mul([r.next() - 0.5, r.next() - 0.5, r.next() - 0.5], 2.0 * l.radius)), mul(d, 0.02));
                            let Seen1::Hit(h, t, pass, _) = s.shoot(o, d, 2.0 * BESIDE, &[]) else { continue; };
                            let Some(c) = s.patch(&s.beside(&h, &mut r)) else { continue; };
                            if s.group_near(c.p) != Some(g as u32) { continue; }
                            let m = &s.mats[s.tris[h.tri].mat as usize]; let t2 = (t + 0.02) * (t + 0.02);
                            let out = mul(had(had(l.color, pass), m.albedo), share * t2 / t2.max(0.04) / std::f32::consts::PI);
                            // Its size, for points so near that it is no longer a point.
                            let size = share * t2 / (-dot(d, h.n)).max(0.2) / std::f32::consts::PI;
                            list.push(Glow { p: h.p, n: h.n, out, size });
                        }
                    }
                    done.push((g, list));
                }
            })).collect();
            hands.into_iter().flat_map(|h| h.join().unwrap()).collect()
        });
        found.sort_by_key(|f| f.0);
        for (g, list) in found { self.groups[g].glows = list; }
    }

    /// Follows a ray through glass to the first thing it meets. Sky behind one
    /// of `windows` is left out: the place asks those itself (windows.rs).
    fn shoot(&self, o: V, d: V, far: f32, windows: &[u32]) -> Seen1 { self.shoot_on(o, d, far, windows, None).0 }
    /// Also whether it went through a pane that rays are aimed at.
    fn shoot_by(&self, o: V, d: V, far: f32, windows: &[u32], aim: &crate::windows::Aim) -> (Seen1, bool) { self.shoot_on(o, d, far, windows, Some(aim)) }
    fn shoot_on(&self, mut o: V, d: V, far: f32, windows: &[u32], aim: Option<&crate::windows::Aim>) -> (Seen1, bool) {
        let mut glass = false; let seen = self.shoot_into(&mut o, d, far, windows, aim, &mut glass); (seen, glass)
    }
    fn shoot_into(&self, o: &mut V, d: V, far: f32, windows: &[u32], aim: Option<&crate::windows::Aim>, glass: &mut bool) -> Seen1 {
        let mut o = *o; let mut pass = [1.0; 3]; let mut gone = 0.0; let mut asked = false;
        for _ in 0..9 {
            let Some(h) = self.hit(o, d, far - gone) else { return if far < 500.0 || asked { Seen1::Lost } else { Seen1::Sky(had(pass, self.sky(d)), [0.0; 3], 600.0) }; };
            asked |= self.pane[h.tri] != crate::windows::NONE && windows.contains(&self.pane[h.tri]);
            *glass |= aim.is_some_and(|a| a.has(self.pane[h.tri]));
            let t = &self.tris[h.tri]; let m = &self.mats[t.mat as usize];
            gone += h.t;
            if m.spread { let [day, lamp] = self.frost_on(h.tri, d); return Seen1::Sky(if asked { [0.0; 3] } else { had(pass, day) }, had(pass, lamp), gone); }
            if m.glass { pass = had(pass, m.pass); o = add(o, mul(d, h.t + 1e-3)); gone += 1e-3; continue; }
            let facing = dot(t.n, d) < 0.0; let n = if facing { t.n } else { mul(t.n, -1.0) };
            return Seen1::Hit(Spot { p: add(self.landing(&h, o, d), mul(n, 0.004)), n, tri: h.tri, back: !facing, u: h.u, v: h.v }, gone, pass, facing);
        }
        Seen1::Lost
    }

    /// Straight light where a ray landed, without what `asked` groups gave already.
    /// Places that are `near` were left to the rays.
    fn landed(&self, h: &Spot, near: bool, asked: &[u32], r: &mut Rng) -> (V, V) {
        if near { let g = self.direct_at(h.p, h.n, 1, None, r); return (g.day, g.lamp); }
        let h = &self.beside(h, r); let patch = self.patch(h);
        let g = match patch.filter(|c| self.speaks(h, c)) {
            Some(c) => self.direct_on(h, &c),
            None => self.direct_at(h.p, h.n, 1, patch.and_then(|c| self.group_near(c.p)), r),
        };
        let lamp = if g.group.is_some_and(|k| asked.contains(&k)) { sub(g.lamp, g.near).map(|v| v.max(0.0)) } else { g.lamp };
        (g.day, lamp)
    }

    /// The rest of the way after a landing, for want of a patch. Light is
    /// followed until the lot ends it, as the plain way does; 40 is only a guard.
    fn further(&self, h: &Spot, r: &mut Rng) -> (V, V) {
        let turns = 40;
        let (mut day, mut lamp, mut left, mut h) = ([0.0; 3], [0.0; 3], [1.0f32; 3], *h);
        for turn in 1..=turns {
            let d = lobe(h.n, r, 0, 0, (0.0, 0.0));
            match self.shoot(h.p, d, 600.0, self.seen.at(self, h.p).2) {
                Seen1::Sky(c, e, _) => { day = add(day, had(left, c)); lamp = add(lamp, had(left, e)); break; }
                Seen1::Lost => break,
                Seen1::Hit(to, t, pass, _) => {
                    left = had(had(left, pass), self.mats[self.tris[to.tri].mat as usize].albedo);
                    let (a, b) = self.landed(&to, t < CLOSE, &[], r);
                    day = add(day, had(left, a)); lamp = add(lamp, had(left, b));
                    if turn == turns { break; }
                    let keep = left[0].max(left[1]).max(left[2]).min(0.95);
                    if r.next() > keep { break; }
                    left = mul(left, 1.0 / keep); h = to;
                }
            }
        }
        (day, lamp)
    }

    /// Light at a point from the sky and from other surfaces. The first round
    /// follows every ray to its end. `again`: where a ray lands it reads what
    /// the first round found there.
    /// `half`: rays that go further than this count as open.
    pub fn gather(&self, p: V, n: V, half: f32, rays: usize, again: bool, r: &mut Rng) -> Gathered {
        let (mut shut, mut tight) = (0, 0);
        let (mut day, mut lamp, mut buried, mut close) = ([0.0; 3], [0.0; 3], 0, 0.0);
        let mut asked = [0u32; 6]; let mut many = 0;
        if self.knobs.ask > 0 {
            // The groups that could give most, by strength and distance.
            let mut best = [(0.0f32, 0u32); 6];
            for &g in self.group_grid.at(p) {
                let d = sub(self.groups[g as usize].p, p); let w = self.groups[g as usize].power / dot(d, d).max(0.3);
                if dot(d, n) < -BESIDE || self.groups[g as usize].glows.is_empty() { continue; }
                if w > best[5].0 { best[5] = (w, g); best.sort_by(|a, b| b.0.partial_cmp(&a.0).unwrap()); }
            }
            for b in best { if b.0 > best[0].0 * 0.02 { asked[many] = b.1; many += 1; } }
            let give = |k: &Glow| -> f32 {
                let d = sub(k.p, p); let d2 = dot(d, d); let a = dot(d, n); let b = -dot(d, k.n);
                if a <= 0.0 || b <= 0.0 || d2 < CLOSE * CLOSE { 0.0 } else { a * b / (d2 * (d2 + k.size)) }
            };
            // What each would give if nothing stood between, for all groups in
            // one row, and then rays to places evenly spaced along that sum.
            let row = || asked[..many].iter().flat_map(|&g| self.groups[g as usize].glows.iter());
            let give: Vec<f32> = row().map(give).collect();
            let total: f32 = row().zip(&give).map(|(k, g)| g * (k.out[0] + k.out[1])).sum();
            if total > 0.0 {
                let step = total / self.knobs.ask.min(rays) as f32; let mut next = r.next() * step; let mut sum = 0.0;
                for (k, g) in row().zip(&give) {
                    let w = g * (k.out[0] + k.out[1]); sum += w; let mut times = 0;
                    while next < sum && w > 0.0 { times += 1; next += step; }
                    if times == 0 { continue; }
                    let d = sub(k.p, p); let far = dot(d, d).sqrt();
                    let see = self.clear(p, mul(d, 1.0 / far), far - 0.002);
                    lamp = add(lamp, mul(had(k.out, see), g * step / w * times as f32));
                }
            }
        }
        let asked = &asked[..many]; let spin = (r.next(), r.next()); let f = 1.0 / rays as f32;
        let windows = self.seen.at(self, p).2;
        let whole = |c: V| c[0] + c[1] + c[2]; let (mut sum, mut square) = ([0.0f32; 2], [0.0f32; 2]);
        let mut note = |k: usize, c: V| { let v = whole(c); sum[k] += v; square[k] += v * v; };
        // Some rays go straight at the panes with daylight behind them. What lies
        // that way can then be found by either kind, so each find is weighed by
        // both chances together, and the sum stays right.
        let aim = self.aim(self.seen.at(self, p).3, p, n, rays); let even = rays as f32 / std::f32::consts::PI;
        for i in 0..rays {
            let d = lobe(n, r, i, rays, spin); let (seen, glass) = self.shoot_by(p, d, 600.0, windows, &aim);
            let f = if !glass { f } else {
                let far = match &seen { Seen1::Hit(_, t, _, _) => *t, Seen1::Sky(_, _, t) => t + 0.002, _ => 600.0 }; let own = even * dot(n, d).max(1e-4);
                f * own / (own + self.aimed(&aim, p, d, far))
            };
            match seen {
                Seen1::Sky(c, e, _) => { day = add(day, mul(c, f)); note(0, mul(c, f)); lamp = add(lamp, mul(e, f)); note(1, mul(e, f)); }
                Seen1::Lost => {}
                Seen1::Hit(h, t, pass, facing) => {
                    if !facing && t < 0.25 { buried += 1; }
                    if t < half { shut += 1; } if t < NARROW { tight += 1; }
                    close += 1.0 / t.max(0.005);
                    let left = mul(had(pass, self.mats[self.tris[h.tri].mat as usize].albedo), f);
                    // Bright places this near are left to the rays: they look large from here.
                    let (a, b) = self.landed(&h, t < CLOSE, asked, r);
                    // And in a corner most rays would read the same one point, with its error.
                    let known = if again && t > CLOSE { self.round_at(&h, r) } else { None };
                    let (c, e) = known.unwrap_or_else(|| self.further(&h, r));
                    let (a, b) = (had(left, add(a, c)), had(left, add(b, e))); note(0, a); note(1, b);
                    day = add(day, a); lamp = add(lamp, b);
                }
            }
        }
        let mut spread = [0, 1].map(|k| ((square[k] - sum[k] * sum[k] * f) * rays as f32).max(0.0));
        if aim.rays > 0 {
            let (mut sum, mut square) = ([0.0f32; 2], [0.0f32; 2]); let mut note = |k: usize, c: V| { let v = whole(c); sum[k] += v; square[k] += v * v; };
            for (d, to) in self.ways(&aim, p, r) {
                let c = dot(n, d); if c <= 0.0 { continue; }
                let (seen, glass) = self.shoot_by(p, d, 600.0, windows, &aim); if !glass { continue; }
                let far = match &seen { Seen1::Hit(_, t, _, _) => *t, Seen1::Sky(_, _, t) => t + 0.002, Seen1::Lost => continue };
                if to > far + 0.003 && matches!(seen, Seen1::Sky(..)) { continue; } // aimed at a pane behind a frosted one
                let chance = self.aimed(&aim, p, d, far); if chance <= 0.0 { continue; }
                let g = c / std::f32::consts::PI / (chance + even * c);
                match seen {
                    Seen1::Sky(c, e, _) => { day = add(day, mul(c, g)); note(0, mul(c, g)); lamp = add(lamp, mul(e, g)); note(1, mul(e, g)); }
                    Seen1::Hit(h, t, pass, _) => {
                        let left = mul(had(pass, self.mats[self.tris[h.tri].mat as usize].albedo), g);
                        let (a, b) = self.landed(&h, t < CLOSE, asked, r);
                        let known = if again && t > CLOSE { self.round_at(&h, r) } else { None };
                        let (c, e) = known.unwrap_or_else(|| self.further(&h, r));
                        let (a, b) = (had(left, add(a, c)), had(left, add(b, e))); note(0, a); note(1, b);
                        day = add(day, a); lamp = add(lamp, b);
                    }
                    Seen1::Lost => {}
                }
            }
            // Per ray sent at random, as the rest of it.
            for k in 0..2 { spread[k] += ((square[k] - sum[k] * sum[k] / aim.rays as f32) * rays as f32).max(0.0); }
        }
        Gathered { spread, day, lamp, buried: buried as f32 * f, reach: 1.0 / (close * f).max(1e-3), open: 1.0 - shut as f32 * f, tight: tight as f32 * f }
    }
}
