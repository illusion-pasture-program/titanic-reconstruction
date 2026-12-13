// A plan's picture with its correction applied, for the tools that show the
// plans in the browser, and the correction run backwards.
// (control.js has its own copy of the warp, from before this was shared.)

// Ship metres -> the place on the drawing that the correction sends there.
// The correction is close to doing nothing, so stepping by the miss converges fast.
export function invert(fit, X, Y) {
  if (!fit) return [X, Y];
  let x = X, y = Y;
  // A local correction can stretch paper enough to defeat fixed-point iteration.
  for (let k=0;k<18;k++) {
    const [fx,fy]=fit.map(x,y), dx=X-fx,dy=Y-fy;
    if(Math.max(Math.abs(dx),Math.abs(dy))<1e-8)break;
    if(k===0){x+=dx;y+=dy;continue;}
    const h=1e-5,[u,v]=fit.map(x+h,y),[p,q]=fit.map(x,y+h);
    const a=(u-fx)/h,b=(p-fx)/h,c=(v-fy)/h,d=(q-fy)/h,det=a*d-b*c;
    if(Math.abs(det)<1e-8){x+=dx;y+=dy;continue;}
    const sx=(d*dx-b*dy)/det, sy=(a*dy-c*dx)/det;
    let step=1;
    while(step>1/64){
      const [nx,ny]=fit.map(x+step*sx,y+step*sy);
      if(Math.hypot(nx-X,ny-Y)<Math.hypot(dx,dy))break;
      step/=2;
    }
    x+=sx*step;y+=sy*step;
  }
  return [x, y];
}

// A box { x0, x1, y0, y1 } through `f` (x, y) -> [x, y]: its four corners are
// sent through and each side is put midway between its two. The same rule as
// tools/connections.mjs, so a stair is in the same place in both.
export function mapBox(b, f) {
  const c = [[b.x0, b.y0], [b.x0, b.y1], [b.x1, b.y0], [b.x1, b.y1]].map(([x, y]) => f(x, y));
  return { x0: (c[0][0] + c[1][0]) / 2, x1: (c[2][0] + c[3][0]) / 2, y0: (c[0][1] + c[2][1]) / 2, y1: (c[1][1] + c[3][1]) / 2 };
}

// The picture goes over in small tiles, each with the straight-line version of
// the correction over its own area (about 3 m of ship: the correction is all
// but straight over that). `K` pixels a metre, `X0` the picture's left edge in
// metres, `YT` its top edge. Returns { canvas, pad }: `pad` px of margin all
// round, for a picture the correction moves past its own edges.
export function warpPicture(img, fit, { K, X0, YT }, SLICE = 96) {
  const pad = 96, canvas = document.createElement('canvas'), h = canvas.getContext('2d');
  canvas.width = img.width + 2 * pad; canvas.height = img.height + 2 * pad;
  const nx = Math.ceil(img.width / SLICE), ny = Math.ceil(img.height / SLICE), n = (nx + 1) * (ny + 1);
  const P = new Float64Array(n), Q = new Float64Array(n);
  for (let j = 0; j <= ny; j++) {
    for (let i = 0; i <= nx; i++) {
      const [X, Y] = fit.map(X0 + Math.min(i * SLICE, img.width) / K, YT - Math.min(j * SLICE, img.height) / K);
      P[j * (nx + 1) + i] = (X - X0) * K + pad; Q[j * (nx + 1) + i] = (YT - Y) * K + pad;
    }
  }
  for (let j = 0; j < ny; j++) {
    for (let i = 0; i < nx; i++) {
      const p0 = i * SLICE, q0 = j * SLICE, w = Math.min(SLICE, img.width - p0), t = Math.min(SLICE, img.height - q0);
      const k = j * (nx + 1) + i, l = k + nx + 1; // corners k, k + 1 above; l, l + 1 below
      const a = (P[k + 1] - P[k] + P[l + 1] - P[l]) / (2 * w), b = (Q[k + 1] - Q[k] + Q[l + 1] - Q[l]) / (2 * w);
      const c = (P[l] - P[k] + P[l + 1] - P[k + 1]) / (2 * t), d = (Q[l] - Q[k] + Q[l + 1] - Q[k + 1]) / (2 * t);
      const pc = p0 + w / 2, qc = q0 + t / 2, mx = (P[k] + P[k + 1] + P[l] + P[l + 1]) / 4, my = (Q[k] + Q[k + 1] + Q[l] + Q[l + 1]) / 4;
      h.setTransform(a, b, c, d, mx - a * pc - c * qc, my - b * pc - d * qc);
      h.drawImage(img, p0, q0, w + 1, t + 1, p0, q0, w + 1, t + 1);
    }
  }
  return { canvas, pad };
}
