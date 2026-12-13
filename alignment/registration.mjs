import {calibratedProjection,macroReceipt} from './profile-datum.mjs';
import {scan} from './network.mjs';
// Stage two fits ink to the shared geometry. Each pin constrains only the
// measured axis. A compact kernel spreads its correction to nearby pixels.
// The same triangular mesh drives rendering, forward mapping and inversion.
const reach = 4;
const kernel = (x, y) => {
  const d = Math.sqrt(x*x + y*y) / reach;
  return d < 1 ? (1-d)**4 * (1+4*d) : 0;
};

function stencil(grid, x, y) {
  const u = Math.min(grid.cols, Math.max(0, (x-grid.x0)/grid.dx));
  const v = Math.min(grid.rows, Math.max(0, (y-grid.y0)/grid.dy));
  const i = Math.min(grid.cols-1, Math.floor(u));
  const j = Math.min(grid.rows-1, Math.floor(v));
  const a = u-i, b = v-j, stride = grid.cols+1, k = j*stride+i;
  return a+b <= 1
    ? [[k,1-a-b],[k+1,a],[k+stride,b]]
    : [[k+1+stride,a+b-1],[k+stride,1-a],[k+1,1-b]];
}

export function meshMap(grid, x, y) {
  let X=x, Y=y;
  for (const [i,w] of stencil(grid,x,y)) {
    X += grid.offsets[2*i]*w;
    Y += grid.offsets[2*i+1]*w;
  }
  return [X,Y];
}

// Solve K*a = target - smooth, using the same interpolation as the image.
// A small diagonal term lets coincident observations disagree without a singular solve.
function adjust(grid, pins, axis) {
  const stride = grid.cols+1;
  const rows = pins.map(({point, target, weight}) => {
    const nodes = stencil(grid,...point).filter(([,w]) => w>1e-9).map(([k,w]) =>
      ({i:k%stride,j:Math.floor(k/stride),w}));
    return {nodes, delta:target-meshMap(grid,...point)[axis], weight};
  });
  const L = [], a = new Float64Array(rows.length);
  for (const [i,p] of rows.entries()) {
    L[i] = new Float64Array(i+1);
    for (let j=0;j<=i;j++) {
      let sum = i===j ? 0.0005/p.weight : 0;
      for (const u of p.nodes) for (const v of rows[j].nodes)
        sum += u.w*v.w*kernel((u.i-v.i)*grid.dx,(u.j-v.j)*grid.dy);
      for (let k=0;k<j;k++) sum -= L[i][k]*L[j][k];
      L[i][j] = i===j ? Math.sqrt(Math.max(sum,1e-12)) : sum/L[j][j];
    }
    let value=p.delta;
    for(let j=0;j<i;j++) value-=L[i][j]*a[j];
    a[i]=value/L[i][i];
  }
  for(let i=rows.length-1;i>=0;i--){
    for(let j=i+1;j<rows.length;j++) a[i]-=L[j][i]*a[j];
    a[i]/=L[i][i];
  }
  const rx=Math.ceil(reach/grid.dx), ry=Math.ceil(reach/grid.dy);
  for (const [index,row] of rows.entries()) for(const node of row.nodes){
    for(let j=Math.max(0,node.j-ry);j<=Math.min(grid.rows,node.j+ry);j++){
      for(let i=Math.max(0,node.i-rx);i<=Math.min(grid.cols,node.i+rx);i++){
        grid.offsets[2*(j*stride+i)+axis]+=a[index]*node.w*kernel((i-node.i)*grid.dx,(j-node.j)*grid.dy);
      }
    }
  }
}

// Enforce positive signed area on both triangles of every image cell.
// Incompatible marks relax locally and remain measurable in the residuals.
function protectMesh(grid, base) {
  const {cols,rows,dx,dy,offsets}=grid, stride=cols+1;
  let minDet=Infinity;
  for(let pass=0;pass<32;pass++){
    const relax=new Set();
    minDet=Infinity;
    for(let j=0;j<rows;j++) for(let i=0;i<cols;i++){
      const k=j*stride+i;
      for(const sign of [1,-1]){
        const v=sign===1?k:k+stride+1, x=v+sign, y=v+sign*stride;
        const det=((sign*dx+offsets[2*x]-offsets[2*v])*(sign*dy+offsets[2*y+1]-offsets[2*v+1])
          -(offsets[2*y]-offsets[2*v])*(offsets[2*x+1]-offsets[2*v+1]))/(dx*dy);
        minDet=Math.min(minDet,det);
        if(det<0.15){relax.add(v);relax.add(x);relax.add(y);}
      }
    }
    if(!relax.size)return minDet;
    for(const k of relax)for(let axis=0;axis<2;axis++){
      const i=2*k+axis;
      offsets[i]=base[i]+0.7*(offsets[i]-base[i]);
    }
  }
  grid.offsets=base;
  return null;
}

export function registerSheet(plan, smooth, constraints, {independent=false}={}) {
  const datum=independent?null:calibratedProjection(plan,scan);
  if(datum)smooth=datum;
  const width=plan.x1-plan.x0, height=plan.height/plan.pxPerM;
  const cols=Math.ceil(width*2), rows=Math.ceil(height*2);
  const grid={x0:plan.x0,y0:plan.yTop-height,cols,rows,dx:width/cols,dy:height/rows,
    offsets:new Float64Array(2*(cols+1)*(rows+1))};
  let k=0;
  for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
    const x=grid.x0+i*grid.dx,y=grid.y0+j*grid.dy;
    const [X,Y]=smooth(x,y);
    grid.offsets[k++]=X-x;
    grid.offsets[k++]=Y-y;
  }
  const base=grid.offsets.slice();
  if(datum)grid.calibration=macroReceipt.scope;
  else for(let axis=0;axis<2;axis++)adjust(grid,constraints.filter(p=>p.axis===axis),axis);
  grid.minDet=protectMesh(grid,base);
  grid.residuals={};
  for(const {id,point,target,axis} of constraints){
    const error=Math.abs(meshMap(grid,...point)[axis]-target);
    grid.residuals[id]=Math.max(grid.residuals[id]??0,error);
  }
  return grid;
}
