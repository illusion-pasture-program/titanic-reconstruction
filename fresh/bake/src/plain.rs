// The plain way: every ray follows the light to its end and asks one lamp at
// each turn. Slow and noisy, but it takes nothing for granted, so with very many
// rays it is the measure for the quick way (BAKE_PLAIN=1).
use super::*;

pub fn light(s: &Scene, p0: V, n0: V, half: f32, near: &[usize], rays: usize, r: &mut Rng) -> (V, V, f32, f32, f32) {
    let (mut shut, mut tight) = (0usize, 0usize);
    let mut day = [0.0; 3]; let mut lamp = [0.0; 3];
    let mut buried = 0usize;
    let spin = (r.next(), r.next());
    let origin = p0;
    let direct = s.knobs.direct.max(if near.len() > 12 { 4usize } else if near.len() > 5 { 6 } else { 10 });
    for &l in near {
        for _ in 0..direct { lamp = add(lamp, mul(s.one_lamp(&s.lamps[l], origin, n0, r), rays as f32 / direct as f32)); }
    }
    for &l in s.seen.at(s, origin).1 {
        let l = &s.ports[l as usize]; let d = sub(l.p, p0);
        if dot(d, d) > 144.0 || dot(d, n0) < -0.3 || dot(d, l.n) > 0.0 { continue; }
        for _ in 0..6 { day = add(day, mul(s.one_port(l, origin, n0, r), rays as f32 / 6.0)); }
    }
    for i in 0..rays {
        let mut o = origin; let mut d = lobe(n0, r, i, rays, spin);
        let mut left = [1.0f32; 3];
        // The end comes by lot, which loses nothing. "Six landings, the rest is a few
        // in a hundred" was true of grey rooms: in a white one it was a fifth.
        let mut bounce = 0; let mut glass = 0;
        loop {
            match s.hit(o, d, 600.0) {
                None => { day = add(day, had(left, s.sky(d))); break; }
                Some(h) => {
                    let t = &s.tris[h.tri]; let m = &s.mats[t.mat as usize];
                    let facing = dot(t.n, d) < 0.0;
                    if m.glass && !m.spread {
                        left = had(left, m.pass); glass += 1;
                        if glass > 8 { break; }
                        o = add(o, mul(d, h.t + 1e-3));
                        continue;
                    }
                    // Frosted glass: the light goes on from its other side, evenly to
                    // all sides, just as it would come back from a wall.
                    let facing = facing != m.spread;
                    if bounce == 0 && !facing && !m.spread && h.t < 0.25 { buried += 1; }
                    if bounce == 0 { if h.t < half { shut += 1; } if h.t < gather::NARROW { tight += 1; } }
                    let n = if facing { t.n } else { mul(t.n, -1.0) };
                    let p = add(s.landing(&h, o, d), mul(n, 0.004));
                    left = had(left, if m.spread { m.pass } else { m.albedo });
                    day = add(day, had(left, s.sunlight(p, n, r)));
                    let (bulbs, holes, ..) = s.seen.at(s, p);
                    if !holes.is_empty() {
                        let k = ((r.next() * holes.len() as f32) as usize).min(holes.len() - 1);
                        day = add(day, had(left, mul(s.one_port(&s.ports[holes[k] as usize], p, n, r), holes.len() as f32)));
                    }
                    if !bulbs.is_empty() {
                        // Pick a lamp by how much it could give here.
                        let mut total = 0.0; let mut chosen = 0; let mut weight = 0.0;
                        for &k in bulbs {
                            let k = k as usize; let l = &s.lamps[k];
                            let q = sub(l.p, p); let w = (l.color[0] + l.color[1]) / dot(q, q).max(0.3);
                            if w < 1e-5 || dot(q, n) <= 0.0 { continue; }
                            total += w;
                            if r.next() * total < w { chosen = k; weight = w; }
                        }
                        if total > 0.0 { lamp = add(lamp, had(left, mul(s.one_lamp(&s.lamps[chosen], p, n, r), total / weight))); }
                    }
                    bounce += 1;
                    if bounce >= 40 { break; }
                    if bounce > 1 {
                        let keep = left[0].max(left[1]).max(left[2]).min(0.95);
                        if r.next() > keep { break; }
                        left = mul(left, 1.0 / keep);
                    }
                    o = p; d = lobe(n, r, 0, 0, spin);
                }
            }
        }
    }
    let k = 1.0 / rays as f32;
    (mul(day, k), mul(lamp, k), buried as f32 * k, 1.0 - shut as f32 * k, tight as f32 * k)
}
