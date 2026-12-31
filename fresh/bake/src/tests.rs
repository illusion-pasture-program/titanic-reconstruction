// Rooms of a few plates, small enough to follow every ray to its end.
use super::*;
use super::read::{read, Draft};

struct Room { points: Vec<(V, V)>, idx: Vec<u32>, lines: String }
impl Room {
    fn new() -> Room { Room { points: vec![], idx: vec![], lines: "sun 0 0 1 0 0 0\nsky 0 0 0 0 0 0 0 0 0\nmat .7 .7 .7 0 0 0 0\n".into() } }
    /// A plate from `o` along `u` and `v`, cut into pieces no longer than `step`.
    fn plate(&mut self, o: V, u: V, v: V, step: f32) -> std::ops::Range<usize> {
        let n = unit(cross(u, v)); let cut = |e: V| (dot(e, e).sqrt() / step).ceil() as u32;
        let (a, b) = (cut(u), cut(v)); let from = self.points.len() as u32;
        for j in 0..=b { for i in 0..=a { self.points.push((add(o, add(mul(u, i as f32 / a as f32), mul(v, j as f32 / b as f32))), n)); } }
        for j in 0..b { for i in 0..a { let k = from + j * (a + 1) + i; self.idx.extend([k, k + 1, k + a + 2, k, k + a + 2, k + a + 1]); } }
        from as usize..self.points.len()
    }
    /// Six plates that face inwards.
    fn inside(&mut self, lo: V, hi: V, step: f32) {
        let d = sub(hi, lo); let (x, y, z) = ([d[0], 0.0, 0.0], [0.0, d[1], 0.0], [0.0, 0.0, d[2]]);
        self.plate(lo, x, y, step); self.plate([lo[0], lo[1], hi[2]], y, x, step);
        self.plate(lo, z, x, step); self.plate([lo[0], hi[1], lo[2]], x, z, step);
        self.plate(lo, y, z, step); self.plate([hi[0], lo[1], lo[2]], z, y, step);
    }
    fn lamp(&mut self, p: V) { self.lines += &format!("lamp {} {} {} 1 .8 .5 .02\n", p[0], p[1], p[2]); }
    fn read(&self) -> (Scene, Draft) { self.read_with(usize::MAX) }
    /// Points from number `second` on are of the second material.
    fn read_with(&self, second: usize) -> (Scene, Draft) {
        let mut raw = vec![];
        for (i, (p, n)) in self.points.iter().enumerate() {
            for v in p { raw.extend(v.to_le_bytes()); }
            raw.extend(n.map(|v| (v * 127.0).round() as i8 as u8)); raw.extend([0u8; 9]);
            raw.extend(((i >= second) as u32).to_le_bytes()); raw.extend([0u8; 4]);
        }
        for i in &self.idx { raw.extend(i.to_le_bytes()); }
        read(&format!("count {} {}\n{}", self.points.len(), self.idx.len(), self.lines), &raw)
    }
}
fn mean(l: impl Iterator<Item = V>) -> f32 { let (s, n) = l.fold((0.0, 0), |a, v| (a.0 + v[1], a.1 + 1)); s / n as f32 }

/// Two rooms on one floor and under one ceiling, a wall 2 cm thick between
/// them at x = 3, and a lamp in the first.
fn two_rooms() -> (Scene, Draft) {
    let mut room = Room::new(); room.inside([0.0; 3], [6.0, 2.5, 2.4], 0.23); room.lamp([2.8, 1.2, 2.1]);
    let (y, z) = ([0.0, 2.5, 0.0], [0.0, 0.0, 2.4]);
    room.plate([2.99, 0.0, 0.0], z, y, 0.3); room.plate([3.01, 0.0, 0.0], y, z, 0.3);
    room.read()
}

#[test]
fn no_light_comes_through_a_thin_wall() {
    let (mut s, d) = two_rooms(); let got = points::light(&mut s, &d, 96, None, false).0;
    let lit = mean((0..d.lit).filter(|&i| d.pos[i][0] < 2.9).map(|i| got[i].lamp));
    let dark = (0..d.lit).filter(|&i| d.pos[i][0] > 3.005).map(|i| got[i].lamp[1]).fold(0.0, f32::max);
    println!("lit room {lit}, most in the dark room {dark}");
    for i in (0..d.lit).filter(|&i| d.pos[i][0] > 3.005 && got[i].lamp[1] > 0.0).take(12) { println!("light at {:?} facing {:?}: {}", d.pos[i], d.nrm[i], got[i].lamp[1]); }
    assert!(lit > 0.1); assert_eq!(dark, 0.0);
}

#[test]
fn a_wall_of_no_thickness_keeps_its_two_sides_apart() {
    // The same, with both sides of the wall in one place. The hollow frame on
    // it is built twice too, and there the back may take the light of the front.
    // A cupboard stands close to the dark side: the wall behind it is a hollow.
    let mut room = Room::new(); room.inside([0.0; 3], [6.0, 2.5, 2.4], 0.23); room.lamp([2.8, 1.2, 2.1]);
    let (y, z) = ([0.0, 2.5, 0.0], [0.0, 0.0, 2.4]);
    room.plate([3.0, 0.0, 0.0], z, y, 0.3); let far = room.plate([3.0, 0.0, 0.0], y, z, 0.3);
    let (a, b) = ([0.0, 0.3, 0.0], [0.0, 0.0, 0.3]);
    room.plate([1.0, 1.0, 0.7], a, b, 0.1); let back = room.plate([1.0, 1.0, 0.7], b, a, 0.1);
    room.plate([0.97, 1.0, 0.7], a, b, 0.1); room.plate([0.97, 1.0, 0.7], b, a, 0.1);
    let (c, e) = ([0.0, 1.0, 0.0], [0.0, 0.0, 1.2]);
    room.plate([3.03, 0.8, 0.4], c, e, 0.2); room.plate([3.03, 0.8, 0.4], e, c, 0.2);
    let (mut s, d) = room.read(); let got = points::light(&mut s, &d, 96, None, false).0;
    let hollow = |i: usize| far.contains(&i) && d.pos[i][1] > 0.8 && d.pos[i][1] < 1.8 && d.pos[i][2] > 0.4 && d.pos[i][2] < 1.6;
    let dark = (0..d.lit).filter(|&i| (d.pos[i][0] > 3.005 || far.contains(&i)) && !hollow(i)).map(|i| got[i].lamp[1]).fold(0.0, f32::max);
    for i in (0..d.lit).filter(|&i| (d.pos[i][0] > 3.005 || far.contains(&i)) && got[i].lamp[1] > 0.0).take(12) { println!("light at {:?} facing {:?}: {}", d.pos[i], d.nrm[i], got[i].lamp[1]); }
    assert_eq!(dark, 0.0); assert!(back.clone().all(|i| got[i].lamp[1] > 0.05), "{:?}", back.map(|i| got[i].lamp[1]).collect::<Vec<_>>());
}

#[test]
fn walls_in_line_that_meet_in_a_partition_keep_their_own_light() {
    // Two cabins one behind the other. Their side walls, floors and ceilings end
    // in one place, on the line of the plan, 5 cm behind the lining of either.
    let mut room = Room::new();
    room.inside([0.0; 3], [3.0, 3.0, 2.4], 0.4); let dark = room.points.len(); room.inside([0.0, 3.0, 0.0], [3.0, 6.0, 2.4], 0.4);
    let (x, z) = ([3.0, 0.0, 0.0], [0.0, 0.0, 2.4]); room.lamp([1.5, 1.5, 2.1]);
    room.plate([0.0, 2.95, 0.0], x, z, 0.4); room.plate([0.0, 3.05, 0.0], z, x, 0.4);
    // One wall in two pieces, a cupboard before the joint: no step shows there.
    let a = room.plate([0.5, 0.0, 0.01], [1.0, 0.0, 0.0], [0.0, 0.8, 0.0], 0.2); let b = room.plate([1.5, 0.0, 0.01], [1.0, 0.0, 0.0], [0.0, 0.8, 0.0], 0.2);
    let (o, w) = ([1.4, 0.3, 0.0], 0.2); for (o, u, v) in [([o[0], o[1], 0.2], [w, 0.0, 0.0], [0.0, w, 0.0]), (o, [w, 0.0, 0.0], [0.0, 0.0, w]), ([o[0], o[1] + w, 0.0], [0.0, 0.0, w], [w, 0.0, 0.0]), (o, [0.0, 0.0, w], [0.0, w, 0.0]), ([o[0] + w, o[1], 0.0], [0.0, w, 0.0], [0.0, 0.0, w])] { room.plate(o, u, v, 0.2); }
    let (mut s, d) = room.read(); let got = points::light(&mut s, &d, 96, None, false).0;
    let most = (dark..d.lit).filter(|&i| d.pos[i][1] >= 3.0 && d.nrm[i][1].abs() < 0.5).map(|i| got[i].lamp[1]).fold(0.0, f32::max);
    for i in (dark..d.lit).filter(|&i| got[i].lamp[1] > 0.0 && d.pos[i][1] >= 3.0).take(12) { println!("light at {:?} facing {:?}: {}", d.pos[i], d.nrm[i], got[i].lamp[1]); }
    // The corner of the hollow sees a trace by itself; nobody can.
    let lit = mean((0..dark).filter(|&i| d.pos[i][1] < 2.9).map(|i| got[i].lamp));
    println!("most in the dark cabin {most}, mean in the lit one {lit}"); assert!(lit > 0.1 && most < 0.005 * lit);
    for i in a.filter(|&i| d.pos[i][0] == 1.5) { for j in b.clone().filter(|&j| d.pos[j] == d.pos[i]) { assert!(got[i].lamp == got[j].lamp && got[i].lamp[1] > 0.0, "a step at {:?}", d.pos[i]); } }
}

#[test]
fn a_narrow_edge_through_a_wall_takes_the_light_of_its_own_side() {
    // The edge of a stile goes right through a door and comes 4 mm out on either
    // face. All of it that is close to the dark face lies within the door, so its
    // points there asked the other end, and a bright line stood in the dark room.
    let mut room = Room::new(); room.inside([0.0; 3], [6.0, 2.5, 2.4], 0.23); room.lamp([2.8, 1.2, 2.1]);
    let (y, z) = ([0.0, 2.5, 0.0], [0.0, 0.0, 2.4]);
    room.plate([2.99, 0.0, 0.0], z, y, 0.3); room.plate([3.01, 0.0, 0.0], y, z, 0.3);
    let (x, up) = ([0.029, 0.0, 0.0], [0.0, 0.0, 1.0]);
    let edge = room.plate([2.985, 1.0, 0.7], up, x, 0.1); room.plate([2.985, 0.95, 0.7], x, up, 0.1);
    let (mut s, d) = room.read(); let got = points::light(&mut s, &d, 96, None, false).0;
    let most = |far: bool| edge.clone().filter(|&i| (d.pos[i][0] > 3.0) == far).map(|i| got[i].lamp[1]).fold(0.0, f32::max);
    println!("bright side {}, dark side {}", most(false), most(true));
    assert!(d.nrm[edge.start][1] > 0.9 && most(false) > 0.05); assert_eq!(most(true), 0.0);
}

#[test]
fn every_run_gives_the_same() {
    let run = || { let (mut s, d) = two_rooms(); points::light(&mut s, &d, 32, None, false).0.iter().map(|g| (rgbe(g.day), rgbe(g.lamp))).collect::<Vec<_>>() };
    assert!(run() == run());
}

#[test]
fn shade_under_a_table_stays() {
    // A plate .7 m up, with the lamp over it: the edge of its shade is sharp.
    let mut room = Room::new(); room.inside([0.0; 3], [4.0, 4.0, 2.4], 0.1); room.lamp([2.0, 2.0, 2.2]);
    room.plate([1.5, 1.5, 0.7], [1.0, 0.0, 0.0], [0.0, 1.0, 0.0], 0.2); room.plate([1.5, 1.5, 0.69], [0.0, 1.0, 0.0], [1.0, 0.0, 0.0], 0.2);
    let (mut s, d) = room.read(); let got = points::light(&mut s, &d, 96, None, false).0; let plain = points::light(&mut s, &d, 32768, Some(&[0.9, 1.7, -0.1, 2.1, 2.3, 0.1]), true).0;
    let near = |l: &[points::Lit], x: f32| mean((0..d.lit).filter(|&i| d.pos[i][2] == 0.0 && (d.pos[i][0] - x).abs() < 0.03 && (d.pos[i][1] - 2.0).abs() < 0.25).map(|i| l[i].lamp));
    for x in [1.0, 1.2, 1.3, 1.5, 1.8, 2.0] {
        let (a, b) = (near(&got, x), near(&plain, x)); println!("floor at {x}: {a} and {b}");
        assert!((a / b - 1.0).abs() < 0.06);
    }
    // The step from light to shade, within 10 cm, is as high as it should be.
    let step = |l: &[points::Lit]| near(l, 1.2) / near(l, 1.3); assert!(step(&plain) > 1.5 && step(&got) > 0.95 * step(&plain));
}

/// The share of a place's whole view, weighed by slope, that a rectangle takes
/// up which lies level with it: corner by corner, from the usual formula.
fn level(x: (f32, f32), y: (f32, f32), far: f32) -> f32 {
    let f = |a: f32, b: f32| { let (a, b) = (a / far, b / far); let (p, q) = ((1.0 + a * a).sqrt(), (1.0 + b * b).sqrt()); (a / p * (b / p).atan() + b / q * (a / q).atan()) / (2.0 * std::f32::consts::PI) };
    f(x.1, y.1) - f(x.0, y.1) - f(x.1, y.0) + f(x.0, y.0)
}
/// The same for one that stands on edge: `out` along the surface, from height
/// z.0 to z.1 above it.
fn upright(x: (f32, f32), out: f32, z: (f32, f32)) -> f32 {
    let f = |a: f32, h: f32| { let k = (out * out + h * h).sqrt(); ((a / out).atan() - out / k * (a / k).atan()) / (2.0 * std::f32::consts::PI) };
    f(x.1, z.1) - f(x.0, z.1) - f(x.1, z.0) + f(x.0, z.0)
}

#[test]
fn a_window_gives_what_can_be_reckoned_by_hand() {
    // A black room, 4 x 3 x 2.4 m, one window of 1.2 x 1 m in the wall at y = 0,
    // glazed twice, and a sky of 1 everywhere. The glass lets through .81 in all.
    let mut room = Room::new(); room.lines = "sun 0 0 1 0 0 0\nsky 1 1 1 1 1 1 1 1 1\nmat 0 0 0 0 0 0 0\nmat 0 0 0 .9 .9 .9 1\n".into();
    let (x, z) = ((1.4, 2.6), (0.9, 1.9));
    let floor = room.plate([0.0; 3], [4.0, 0.0, 0.0], [0.0, 3.0, 0.0], 0.5);
    room.plate([0.0, 0.0, 2.4], [0.0, 3.0, 0.0], [4.0, 0.0, 0.0], 0.5);
    let wall = room.plate([0.0, 3.0, 0.0], [4.0, 0.0, 0.0], [0.0, 0.0, 2.4], 0.5);
    for side in [0.0, 4.0] { room.plate([side, 0.0, 0.0], [0.0, 3.0, 0.0], [0.0, 0.0, 2.4], 0.5); }
    for (a, b, c, d) in [(0.0, x.0, 0.0, 2.4), (x.1, 4.0, 0.0, 2.4), (x.0, x.1, 0.0, z.0), (x.0, x.1, z.1, 2.4)] { room.plate([a, 0.0, c], [b - a, 0.0, 0.0], [0.0, 0.0, d - c], 0.5); }
    let clear = room.points.len();
    for y in [0.0, -0.05] { room.plate([x.0, y, z.0], [x.1 - x.0, 0.0, 0.0], [0.0, 0.0, z.1 - z.0], 0.4); }
    let (mut s, d) = room.read_with(clear);
    assert!(!s.windows.is_empty());
    let got = points::light(&mut s, &d, 96, None, false).0;
    let mut most = 0.0f32; let mut whole = (0.0f32, 0.0f32);
    for i in floor.chain(wall) {
        let p = d.pos[i]; let at = (x.0 - p[0], x.1 - p[0]);
        // Not in the corners, where a point looks from a little way in.
        if p[0] < 0.1 || p[0] > 3.9 || p[1] < 0.3 || (p[1] > 2.9 && p[2] < 0.1) || (p[1] > 2.9 && p[2] > 2.3) || (p[1] < 3.0 && p[1] > 2.9) { continue; }
        let right = 0.81 * if p[2] == 0.0 { upright(at, p[1], z) } else { level(at, (z.0 - p[2], z.1 - p[2]), 3.0) };
        let off = got[i].day[1] / right - 1.0; most = most.max(off.abs()); whole = (whole.0 + right, whole.1 + got[i].day[1]);
        if (p[0] - 2.0).abs() < 0.01 { println!("{p:?}: by hand {right:.5}, baked {:.5}", got[i].day[1]); }
    }
    let mean = whole.1 / whole.0; println!("farthest off {most}, on the whole {mean}");
    assert!((mean - 1.0).abs() < 0.01, "{mean}"); assert!(most < 0.08, "{most}");
}

/// A black room, 4 x 3 x 2.4 m, one opening in the ceiling, x 1.4 to 2.6 and y 1
/// to 2, with a pane in it, frosted or clear, that keeps half. The sun stands high
/// in a black sky. `lamp`: one hangs over the pane, outside.
fn under_a_skylight(frosted: bool, lamp: bool) -> (Scene, Draft, std::ops::Range<usize>, std::ops::Range<usize>) {
    let mut room = Room::new(); room.lines = format!("sun .6 0 .8 5 5 5\nsky 0 0 0 0 0 0 0 0 0\nmat 0 0 0 0 0 0 0\nmat 0 0 0 .5 .5 .5 1 {}\n", frosted as u8);
    let floor = room.plate([0.0; 3], [4.0, 0.0, 0.0], [0.0, 3.0, 0.0], 0.25);
    let wall = room.plate([0.0, 3.0, 0.0], [4.0, 0.0, 0.0], [0.0, 0.0, 2.4], 0.4);
    room.plate([0.0; 3], [0.0, 0.0, 2.4], [4.0, 0.0, 0.0], 0.4); room.plate([0.0; 3], [0.0, 3.0, 0.0], [0.0, 0.0, 2.4], 0.4); room.plate([4.0, 0.0, 0.0], [0.0, 0.0, 2.4], [0.0, 3.0, 0.0], 0.4);
    for (a, b, c, d) in [(0.0, 1.4, 0.0, 3.0), (2.6, 4.0, 0.0, 3.0), (1.4, 2.6, 0.0, 1.0), (1.4, 2.6, 2.0, 3.0)] { room.plate([a, c, 2.4], [0.0, d - c, 0.0], [b - a, 0.0, 0.0], 0.5); }
    if lamp { room.lamp([2.0, 1.5, 2.9]); }
    let glass = room.points.len(); room.plate([1.4, 1.0, 2.4], [1.2, 0.0, 0.0], [0.0, 1.0, 0.0], 0.25);
    let (s, d) = room.read_with(glass); (s, d, floor, wall)
}

#[test]
fn frosted_glass_overhead_scatters_the_sun_and_the_lamps_behind_it() {
    let (mut s, d, floor, _) = under_a_skylight(true, false);
    let got = points::light(&mut s, &d, 96, None, false).0; let mut whole = (0.0f32, 0.0f32); let mut most = 0.0f32;
    // On the glass falls 5 x .8, half of it comes through, alike to all sides.
    for i in floor {
        let p = d.pos[i]; if p[0] < 0.1 || p[0] > 3.9 || p[1] < 0.1 || p[1] > 2.9 { continue; }
        let right = 2.0 * level((1.4 - p[0], 2.6 - p[0]), (1.0 - p[1], 2.0 - p[1]), 2.4);
        whole = (whole.0 + right, whole.1 + got[i].day[1]); most = most.max((got[i].day[1] / right - 1.0).abs());
    }
    let mean = whole.1 / whole.0; println!("floor under frosted glass: farthest off {most}, on the whole {mean}");
    assert!((mean - 1.0).abs() < 0.02, "{mean}"); assert!(most < 0.1, "{most}");
    // Clear glass lets the beam by: this light is the renderer's own, so the floor has none here.
    let (mut s, d, floor, _) = under_a_skylight(false, false); let got = points::light(&mut s, &d, 96, None, false).0;
    assert!(floor.clone().all(|i| got[i].day[1] < 1e-4));
    // A lamp over the glass: no point of it is seen below, all of the pane shines.
    let (mut s, d, floor, wall) = under_a_skylight(true, true);
    let quick = points::light(&mut s, &d, 96, None, false).0; let plain = points::light(&mut s, &d, 16384, None, true).0;
    for (name, r) in [("floor", floor), ("wall", wall)] {
        let (a, b) = (mean_of(&quick, r.clone()), mean_of(&plain, r)); println!("{name} by the lamp over it: {a} and {b}"); assert!(b > 0.0 && (a / b - 1.0).abs() < 0.03, "{name}: {a} and {b}");
    }
}
fn mean_of(l: &[points::Lit], r: std::ops::Range<usize>) -> f32 { mean(r.map(|i| l[i].lamp)) }

/// Two rooms side by side, glass between them at y = 0, and glass from the outer
/// one (a covered deck, 5 m wide) to the sky at y = -5. No sky can be seen from
/// the inner one: the sill of the outer window stands too high. A white card
/// stands just inside the inner window and faces it.
fn covered_deck() -> (Scene, Draft, std::ops::Range<usize>, std::ops::Range<usize>) {
    let mut room = Room::new(); room.lines = "sun 0 0 1 0 0 0\nsky 1 1 1 1 1 1 .3 .3 .3\nmat .7 .7 .7 0 0 0 0\nmat 0 0 0 .8 .8 .8 1\n".into();
    // Every plate with both its faces, .02 apart, so that no back is looked at.
    let two = |room: &mut Room, o: V, u: V, v: V| { let n = mul(unit(cross(u, v)), 0.02); let a = room.plate(add(o, n), u, v, 0.3); room.plate(o, v, u, 0.3); a };
    for (y, long) in [(0.0f32, 3.0f32), (-5.0, 5.0)] {
        two(&mut room, [0.0, y, 0.0], [4.0, 0.0, 0.0], [0.0, long, 0.0]); two(&mut room, [0.0, y, 2.4], [0.0, long, 0.0], [4.0, 0.0, 0.0]);
        two(&mut room, [0.0, y, 0.0], [0.0, long, 0.0], [0.0, 0.0, 2.4]); two(&mut room, [4.0, y, 0.0], [0.0, 0.0, 2.4], [0.0, long, 0.0]);
    }
    let back = two(&mut room, [0.0, 3.0, 0.0], [4.0, 0.0, 0.0], [0.0, 0.0, 2.4]);
    for (y, z) in [(0.0f32, (0.9f32, 1.7f32)), (-5.0, (1.75, 2.35))] {
        for (a, b, c, d) in [(0.0, 1.4, 0.0, 2.4), (2.6, 4.0, 0.0, 2.4), (1.4, 2.6, 0.0, z.0), (1.4, 2.6, z.1, 2.4)] { two(&mut room, [a, y, c], [b - a, 0.0, 0.0], [0.0, 0.0, d - c]); }
    }
    let card = two(&mut room, [1.85, 0.4, 1.1], [0.3, 0.0, 0.0], [0.0, 0.0, 0.4]);
    let clear = room.points.len();
    room.plate([1.4, 0.0, 0.9], [1.2, 0.0, 0.0], [0.0, 0.0, 0.8], 0.4); room.plate([1.4, -5.0, 1.75], [1.2, 0.0, 0.0], [0.0, 0.0, 0.6], 0.4);
    let (s, d) = room.read_with(clear); (s, d, card, back)
}

#[test]
fn a_window_onto_a_covered_deck_lights_the_room() {
    let (mut s, d, card, back) = covered_deck();
    let inner = s.windows.iter().find(|w| w.p[1].abs() < 0.1).expect("the inner pane is a window");
    assert!(inner.from[(inner.n[1] > 0.0) as usize], "daylight waits on the side of the deck"); assert!(!inner.from[(inner.n[1] < 0.0) as usize]);
    let plain = points::light(&mut s, &d, 65536, Some(&[1.0, 0.2, 0.0, 3.0, 3.1, 2.3]), true).0;
    let mut run = |deck: usize| { s.knobs.deck = deck; s.knobs.most = 1; points::light(&mut s, &d, 96, None, false).0 };
    let aimed = run(25);
    // One round of light, by itself, tells how much the rays scatter.
    let day = |l: &[points::Lit], r: std::ops::Range<usize>| mean(r.filter(|&i| plain[i].day[1] > 0.0).map(|i| l[i].day));
    for (name, r) in [("card", card), ("back wall", back)] {
        let (a, b) = (day(&aimed, r.clone()), day(&plain, r)); println!("{name}: {a} and {b}");
        assert!(b > 0.0 && (a / b - 1.0).abs() < 0.05, "{name}: {a} and {b}");
    }
    let mut scatter = |deck: usize| {
        s.knobs.deck = deck; let (p, n) = ([2.0, 0.37, 1.3], [0.0, -1.0, 0.0]); let q = [2.9, 2.97, 1.3];
        [p, q].map(|p| { let v: Vec<f32> = (0..400).map(|i| s.gather(p, n, 1.0, 96, true, &mut Rng(i * 7919 + 1)).day[1]).collect(); let m = v.iter().sum::<f32>() / 400.0;
            // From the worst tenth to the best, as for a bell curve: one ray in 38,000 that finds the open sky by luck would else outweigh all.
            let mut w = v; w.sort_by(f32::total_cmp); ((w[360] - w[40]) / 2.56 / m, m) })
    };
    let (none, some) = (scatter(0), scatter(25));
    println!("scatter and mean at the card and the back wall: without {none:?}, with {some:?}");
    assert!(some[1].0 < 0.7 * none[1].0); for k in 0..2 { assert!((some[k].1 / none[k].1 - 1.0).abs() < 0.03); }
}

#[test]
fn quick_way_gives_as_much_light_as_the_plain_way() {
    // A passage with a lamp close to its wall.
    let mut room = Room::new(); room.inside([0.0; 3], [6.0, 1.4, 2.3], 0.4); room.lamp([3.0, 0.12, 1.9]);
    let (mut s, d) = room.read();
    let quick = points::light(&mut s, &d, 96, None, false).0; let plain = points::light(&mut s, &d, 32768, None, true).0;
    let good = |i: &usize| quick[*i].buried < 0.5 && dot(sub(d.pos[*i], [3.0, 0.12, 1.9]), sub(d.pos[*i], [3.0, 0.12, 1.9])) > 0.5;
    let at: Vec<usize> = (0..d.lit).filter(good).collect();
    let mut far = at.clone(); far.sort_by_key(|&i| ((quick[i].lamp[1] / plain[i].lamp[1] - 1.0).abs() * -1e6) as i64);
    for &i in far.iter().step_by(9).take(9) { println!("  {:?} {:?}: {} and {}", d.pos[i], d.nrm[i], quick[i].lamp[1], plain[i].lamp[1]); }
    let (a, b) = (mean(at.iter().map(|&i| quick[i].lamp)), mean(at.iter().map(|&i| plain[i].lamp)));
    let mut off: Vec<f32> = at.iter().map(|&i| (quick[i].lamp[1] / plain[i].lamp[1] - 1.0).abs()).collect(); off.sort_by(|a, b| a.partial_cmp(b).unwrap());
    println!("quick {a} plain {b}, off {} {}", off[off.len() / 2], off[off.len() * 9 / 10]);
    // Since the plain way follows light to its end the quick one is 1.5 % darker:
    // before, both left out the last of it and agreed to 1.5 and 8 hundredths.
    assert!((a / b - 1.0).abs() < 0.02, "quick {a} plain {b}");
    assert!(off[off.len() * 9 / 10] < 0.09, "{off:?}");
}
