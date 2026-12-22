import * as T from 'three';

const {clamp,lerp,smoothstep}=T.MathUtils;

// Measure the outer coat in an upright pose. Use the actual skinned
// triangles, since a rest-pose sleeve changes shape when the arm drops.
// Return a small reusable pattern, never retain the triangles or the rig.
export function fitLifebelt(mesh,beltFrame,fit){
  const {position,skinIndex,skinWeight}=mesh.geometry.attributes;
  const index=mesh.geometry.index;
  const toBelt=beltFrame.clone().invert().multiply(mesh.matrixWorld);
  const excluded=mesh.skeleton.bones.map(b=>/Head|head|ForeArm|Hand|^(Left|Right)Arm$/.test(b.name));
  const points=[],otherWeight=[];
  for(let i=0;i<position.count;i++){
    const p=mesh.getVertexPosition(i,new T.Vector3()).applyMatrix4(toBelt);
    points.push(p);
    let other=0;
    for(let j=0;j<4;j++)if(excluded[skinIndex.getComponent(i,j)])other+=skinWeight.getComponent(i,j);
    otherWeight.push(other);
  }
  const {width,crown,centre}=fit;
  const top=crown-.121;
  const triangles=[];
  for(let i=0;i<index.count;i+=3){
    const ia=index.getX(i),ib=index.getX(i+1),ic=index.getX(i+2);
    if(Math.min(otherWeight[ia],otherWeight[ib],otherWeight[ic])>.53)continue;
    const a=points[ia],b=points[ib],c=points[ic];
    const lo=Math.min(a.z,b.z,c.z),hi=Math.max(a.z,b.z,c.z);
    if(hi<0||lo>crown+.035)continue;
    triangles.push({a,b,c,lo,hi,weights:new T.Vector3(otherWeight[ia],otherWeight[ib],otherWeight[ic]),
      left:Math.min(a.y,b.y,c.y),right:Math.max(a.y,b.y,c.y)});
  }
  const ray=new T.Ray(),hit=new T.Vector3();
  function radius(x,y,z,dx,dz){
    ray.origin.set(x,y,z);
    ray.direction.set(dx,0,dz);
    let d=0;
    for(const tri of triangles){
      if(y<tri.left||y>tri.right||z>tri.hi||(!dz&&z<tri.lo))continue;
      if(ray.intersectTriangle(tri.a,tri.b,tri.c,false,hit)&&hit.z<crown+.034)
        d=Math.max(d,(hit.x-x)*dx+(hit.z-z)*dz);
    }
    return d;
  }

  // Each row records front and back depths at evenly spaced stations
  // across the body. Bridge small folds, buttons and gaps at the armpit.
  const across=12,rows=12;
  function panel(k){
    const grid=[];
    for(let i=0;i<=rows;i++){
      const z=lerp(.012,top,i/rows),t=z/top;
      const depth=k>0?lerp(fit.front,fit.chest,t):lerp(fit.back,fit.blades,t);
      const row=[];
      for(let j=0;j<=across;j++){
        const u=2*j/across-1;
        const sample=radius(0,u*width,z,k,0);
        const fallback=depth*(1-.31*u*u);
        row.push(sample?clamp(sample,fallback-.045,fallback+.033):fallback);
      }
      grid.push(row);
    }
    const smooth=grid.map((row,i)=>row.map((q,j)=>{
      const v=(grid[Math.max(0,i-1)][j]+grid[Math.min(rows,i+1)][j]+2*q)/4;
      const u=(row[Math.max(0,j-1)]+row[Math.min(across,j+1)]+2*q)/4;
      return Math.max(q-.004,(v+u)/2);
    }));
    return smooth;
  }
  const front=panel(1),back=panel(-1);
  // Fit the free portion of each tie to the side of the coat. Probe
  // only the torso, or a lowered arm would be trapped inside the tape.
  const bary=new T.Vector3();
  const sides=[-1,1].map(sign=>Array.from({length:rows+1},(_,i)=>{
    const z=lerp(.012,top,i/rows);
    return Array.from({length:17},(_,j)=>{
      const x=(j-8)*.025;
      ray.origin.set(x,0,z);
      ray.direction.set(0,sign,0);
      let size=width;
      for(const tri of triangles){
        if(tri.lo>z||tri.hi<z||!ray.intersectTriangle(tri.a,tri.b,tri.c,false,hit))continue;
        // The armpit shares triangles with the sleeve. Classify the
        // actual point of contact rather than discarding the whole face.
        T.Triangle.getBarycoord(hit,tri.a,tri.b,tri.c,bary);
        if(bary.dot(tri.weights)<.48)
          size=Math.max(size,Math.min(width+.037,sign*hit.y+.008));
      }
      return size;
    });
  }));
  function breadth(sign,x,z){
    const g=sides[sign>0?1:0],u=clamp(8+x/.025,0,16);
    const h=clamp((z-.012)/(top-.012),0,1)*rows;
    const j=Math.min(15,Math.floor(u)),i=Math.min(rows-1,Math.floor(h));
    return Math.max(g[i][j],g[i][j+1],g[i+1][j],g[i+1][j+1]);
  }
  // A free layer hanging down from the head can be welded to the coat
  // in the mesh. Detect a pronounced overhang behind the shoulder
  // blades and continue the lower back surface beneath it.
  const mid=across/2;
  const overhang=back[rows][mid]-back[rows/2][mid]>.05 &&
    back[rows][mid]-Math.max(back[rows][0],back[rows][across])>.045;
  if(overhang)for(let i=rows/2+1;i<=rows;i++){
    for(let j=0;j<=across;j++)back[i][j]=Math.min(back[i][j],back[rows/2][j]+.012);
  }
  function depth(k,y,z){
    const g=k>0?front:back;
    const f=clamp((z-.012)/(top-.012),0,1)*rows;
    const h=clamp(.5+.5*y/width,0,1)*across;
    const i=Math.min(rows-1,Math.floor(f)),j=Math.min(across-1,Math.floor(h));
    return lerp(lerp(g[i][j],g[i][j+1],h-j),lerp(g[i+1][j],g[i+1][j+1],h-j),f-i);
  }

  // Cast a fan over each shoulder, independently at both hems and
  // through the middle. A tape bends down across the shoulder as well
  // as over it. It widens where it is sewn to the two cork panels.
  function shoulder(side){
    const steps=28,columns=5;
    const grid=[];
    for(let i=0;i<=steps;i++){
      const a=i*Math.PI/steps,dx=Math.cos(a),dz=Math.sin(a);
      const k=i<=steps/2?1:-1;
      const edge=Math.min(i,steps-i);
      const open=smoothstep(edge,0,4);
      const row=[];
      for(let j=0;j<=columns;j++){
        const w=j/columns;
        const y=side*width*lerp(.016+.613*open,.985,w);
        const seam=depth(k,y,top)+.022-k*centre;
        const sample=radius(centre,y,top,dx,dz);
        const estimate=1/Math.hypot(dx/Math.max(.071,seam),dz/(crown-top));
        const limit=overhang&&dx<0?estimate-.006:estimate+.068;
        const d=clamp(sample||estimate,estimate-.04,limit);
        row.push({r:edge?d+.006+.005*(1-w)**2:seam,y,dx,dz});
      }
      grid.push(row);
    }
    // A loaded strap bridges hollows in a lapel instead of sinking
    // into each crease. Relax toward neighbouring samples, subject to
    // one-sided contact, with both ends pinned to the pocket seams.
    for(let pass=0;pass<4;pass++)for(let i=1;i<steps;i++){
      for(let j=0;j<=columns;j++){
        const p=grid[i][j];
        const along=(grid[i-1][j].r+grid[i+1][j].r)/2;
        const across=(grid[i][Math.max(0,j-1)].r+grid[i][Math.min(columns,j+1)].r)/2;
        p.r=Math.max(p.r,.62*along+.38*across);
      }
    }
    return grid.map((row,i)=>row.map(({r,y,dx,dz})=>{
      if(!i||i===steps)return [centre+r*dx,y,top-.006];
      return [centre+dx*r,y,top+dz*r];
    }));
  }
  const spine=mesh.skeleton.getBoneByName('Spine').getWorldPosition(new T.Vector3())
    .applyMatrix4(beltFrame.clone().invert()).z;
  return {width,top,depth,breadth,spine,shoulders:[shoulder(-1),shoulder(1)]};
}
