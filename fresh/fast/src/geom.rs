// Exact 3D analytic geometry primitives matching fresh/crew/tools/{steel-cross,runs-clash,open-ends}.mjs
// Zero external dependencies; pure f64 for exact parity with Node.js.

pub const DEEP: f64 = 0.005;

#[inline(always)]
pub fn add(a: [f64; 3], b: [f64; 3]) -> [f64; 3] {
    [a[0] + b[0], a[1] + b[1], a[2] + b[2]]
}
#[inline(always)]
pub fn sub(a: [f64; 3], b: [f64; 3]) -> [f64; 3] {
    [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
}
#[inline(always)]
pub fn mul(a: [f64; 3], k: f64) -> [f64; 3] {
    [a[0] * k, a[1] * k, a[2] * k]
}
#[inline(always)]
pub fn dot(a: [f64; 3], b: [f64; 3]) -> f64 {
    a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
}
#[inline(always)]
pub fn cross(a: [f64; 3], b: [f64; 3]) -> [f64; 3] {
    [
        a[1] * b[2] - a[2] * b[1],
        a[2] * b[0] - a[0] * b[2],
        a[0] * b[1] - a[1] * b[0],
    ]
}
#[inline(always)]
pub fn len2(a: [f64; 3]) -> f64 {
    dot(a, a)
}
#[inline(always)]
pub fn len(a: [f64; 3]) -> f64 {
    len2(a).sqrt()
}
#[inline(always)]
pub fn unit(a: [f64; 3]) -> [f64; 3] {
    let l = len(a);
    let d = if l == 0.0 { 1.0 } else { l };
    [a[0] / d, a[1] / d, a[2] / d]
}
#[inline(always)]
pub fn clamp(v: f64, lo: f64, hi: f64) -> f64 {
    v.max(lo).min(hi)
}

#[derive(Clone, Copy)]
pub struct Obb {
    pub o: [f64; 3],
    pub x: [[f64; 3]; 3],
    pub half: [f64; 3],
    pub lo: [f64; 3],
    pub hi: [f64; 3],
}

impl Obb {
    #[inline]
    pub fn new(o: [f64; 3], x: [[f64; 3]; 3], half: [f64; 3]) -> Self {
        let mut lo = [0.0; 3];
        let mut hi = [0.0; 3];
        for k in 0..3 {
            let e = x[0][k].abs() * half[0] + x[1][k].abs() * half[1] + x[2][k].abs() * half[2];
            lo[k] = o[k] - e;
            hi[k] = o[k] + e;
        }
        Self { o, x, half, lo, hi }
    }
}

#[derive(Clone, Copy)]
pub enum Shape {
    Box(Obb),
    Bar { a: [f64; 3], b: [f64; 3], r: f64, lo: [f64; 3], hi: [f64; 3] },
    Tri { t: [[f64; 3]; 3], lo: [f64; 3], hi: [f64; 3] },
}

impl Shape {
    #[inline(always)]
    pub fn bounds(&self) -> ([f64; 3], [f64; 3]) {
        match *self {
            Shape::Box(b) => (b.lo, b.hi),
            Shape::Bar { lo, hi, .. } => (lo, hi),
            Shape::Tri { lo, hi, .. } => (lo, hi),
        }
    }
}

#[inline(always)]
pub fn to_box(p: [f64; 3], b: &Obb) -> f64 {
    let d = sub(p, b.o);
    let mut s = 0.0;
    for i in 0..3 {
        let v = dot(d, b.x[i]).abs() - b.half[i];
        if v > 0.0 {
            s += v * v;
        }
    }
    s.sqrt()
}

#[inline(always)]
pub fn to_bar(p: [f64; 3], a: [f64; 3], b: [f64; 3]) -> f64 {
    let d = sub(b, a);
    let dd = dot(d, d);
    let t = clamp(dot(sub(p, a), d) / if dd == 0.0 { 1.0 } else { dd }, 0.0, 1.0);
    len(sub(p, add(a, mul(d, t))))
}

#[inline]
pub fn to_tri(p: [f64; 3], t: &[[f64; 3]; 3]) -> f64 {
    let u = sub(t[1], t[0]);
    let v = sub(t[2], t[0]);
    let n = cross(u, v);
    let l = dot(n, n);
    if l > 1e-18 {
        let w = sub(p, t[0]);
        let s = dot(cross(w, v), n) / l;
        let q = dot(cross(u, w), n) / l;
        if s >= 0.0 && q >= 0.0 && s + q <= 1.0 {
            return dot(w, n).abs() / l.sqrt();
        }
    }
    to_bar(p, t[0], t[1])
        .min(to_bar(p, t[1], t[2]))
        .min(to_bar(p, t[2], t[0]))
}

#[inline]
pub fn gap(a: [f64; 3], b: [f64; 3], s: &Shape, far: f64) -> (f64, [f64; 3]) {
    let d = sub(b, a);
    let l = len(d);
    let eval = |t: f64| -> f64 {
        let p = add(a, mul(d, t));
        match s {
            Shape::Tri { t, .. } => to_tri(p, t),
            Shape::Box(bx) => to_box(p, bx),
            Shape::Bar { a: ba, b: bb, r, .. } => to_bar(p, *ba, *bb) - *r,
        }
    };
    if eval(0.5) - l * 0.5 > far {
        return (f64::INFINITY, a);
    }
    let mut u = 0.0_f64;
    let mut v = 1.0_f64;
    while (v - u) * l > 1e-4 {
        let s0 = u + (v - u) * 0.382;
        let t0 = u + (v - u) * 0.618;
        if eval(s0) < eval(t0) {
            v = t0;
        } else {
            u = s0;
        }
    }
    let mid = (u + v) * 0.5;
    let f0 = eval(0.0);
    let fm = eval(mid);
    let f1 = eval(1.0);
    let (best_t, best_f) = if f0 <= fm && f0 <= f1 {
        (0.0, f0)
    } else if fm <= f1 {
        (mid, fm)
    } else {
        (1.0, f1)
    };
    (best_f, add(a, mul(d, best_t)))
}

#[inline]
pub fn overlap(a: &Obb, b: &Obb) -> f64 {
    let d = sub(b.o, a.o);
    let mut least = f64::INFINITY;
    let reach = |s: &Obb, n: [f64; 3]| -> f64 {
        dot(s.x[0], n).abs() * s.half[0]
            + dot(s.x[1], n).abs() * s.half[1]
            + dot(s.x[2], n).abs() * s.half[2]
    };
    for i in 0..3 {
        let n = a.x[i];
        let o = reach(a, n) + reach(b, n) - dot(d, n).abs();
        if o <= 0.0 {
            return o;
        }
        if o < least {
            least = o;
        }
    }
    for i in 0..3 {
        let n = b.x[i];
        let o = reach(a, n) + reach(b, n) - dot(d, n).abs();
        if o <= 0.0 {
            return o;
        }
        if o < least {
            least = o;
        }
    }
    for i in 0..3 {
        for j in 0..3 {
            let c = cross(a.x[i], b.x[j]);
            let cl = len(c);
            if cl > 0.01 {
                let n = [c[0] / cl, c[1] / cl, c[2] / cl];
                let o = reach(a, n) + reach(b, n) - dot(d, n).abs();
                if o <= 0.0 {
                    return o;
                }
                if o < least {
                    least = o;
                }
            }
        }
    }
    least
}

#[inline]
pub fn apart(pa: [f64; 3], pb: [f64; 3], qa: [f64; 3], qb: [f64; 3]) -> (f64, [f64; 3], [f64; 3], f64, f64) {
    let d1 = sub(pb, pa);
    let d2 = sub(qb, qa);
    let r = sub(pa, qa);
    let a = dot(d1, d1);
    let e = dot(d2, d2);
    let f = dot(d2, r);
    let c = dot(d1, r);
    let b = dot(d1, d2);
    let den = a * e - b * b;
    let mut s = if den > 1e-12 { clamp((b * f - c * e) / den, 0.0, 1.0) } else { 0.0 };
    let mut t = if e > 1e-12 { (b * s + f) / e } else { 0.0 };
    if t < 0.0 {
        t = 0.0;
        s = clamp(-c / if a == 0.0 { 1.0 } else { a }, 0.0, 1.0);
    } else if t > 1.0 {
        t = 1.0;
        s = clamp((b - c) / if a == 0.0 { 1.0 } else { a }, 0.0, 1.0);
    }
    let x = add(pa, mul(d1, s));
    let y = add(qa, mul(d2, t));
    (len(sub(x, y)), x, y, s, t)
}

#[inline(always)]
pub fn aabb_disjoint(lo1: [f64; 3], hi1: [f64; 3], lo2: [f64; 3], hi2: [f64; 3]) -> bool {
    lo1[0] > hi2[0] || lo2[0] > hi1[0] || lo1[1] > hi2[1] || lo2[1] > hi1[1] || lo1[2] > hi2[2] || lo2[2] > hi1[2]
}

// Segment [a, b] vs triangle [p, q, r]: returns t in [0, 1] or None.
#[inline(always)]
pub fn seg_tri(a: [f64; 3], d: [f64; 3], p: [f64; 3], q: [f64; 3], r: [f64; 3]) -> Option<f64> {
    let e1 = sub(q, p);
    let e2 = sub(r, p);
    let h = cross(d, e2);
    let det = dot(e1, h);
    if det.abs() < 1e-12 {
        return None;
    }
    let inv = 1.0 / det;
    let s = sub(a, p);
    let u = dot(s, h) * inv;
    if u < 0.0 || u > 1.0 {
        return None;
    }
    let w = cross(s, e1);
    let v = dot(d, w) * inv;
    if v < 0.0 || u + v > 1.0 {
        return None;
    }
    let t = dot(e2, w) * inv;
    if t >= 0.0 && t <= 1.0 {
        Some(t)
    } else {
        None
    }
}
