import {limits} from './uptakeSources.js';
export const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
export const wrap=v=>((v+180)%360+360)%360-180;
const rad=Math.PI/180;
export const point=(link,id)=>link?.marks[id]?.kind==='point'?link.marks[id].points[0]:null;

// A section on Fig. 44 combines opposite directions at different frames.
// Transverse guides use distance from centre only. Never silently assign
// the section a longitudinal station or solve depth from the photograph.
export function projections(m){
  const a=m.axes;
  const sx=1832,sy=4098,ppm=118;
  const from=(key,p)=>{
    if(key==='section')return {offset:Math.abs(p[0]-sx)/ppm,z:m.axis+(sy-p[1])/ppm};
    if(key!=='plan'&&key!=='elevation'){
      const axes=extra.get(key),data={};
      if(axes?.x)data.x=axes.x.read(p[0]);
      if(axes?.z)data.z=axes.z.read(p[1]);
      if(axes?.y){data.y=axes.y.read(p[1]);data.offset=Math.abs(data.y);}
      return data;
    }
    const [x,y,z]=a.world(p,key==='elevation');
    return key==='plan'?{x,y,offset:Math.abs(y)}:{x,z};
  };
  // For additional deck drawings, learn a linear axis only from explicit
  // ties to Plate VI or Fig. 44. Never infer depth or use workshop photos.
  // Require two distinct, separated anchors. Each axis stands on its own.
  const extra=new Map();
  const decks=['boat','A','B','C','D','E','F','G','Orlop','Tank top'];
  function calibrate(links){
    extra.clear();
    for(const id of [...decks,'profile']){
      const axes={};
      for(const key of id==='profile'?['x','z']:['x','y']){
        const samples=[];
        for(const l of links){
          const p=point(l,id);
          if(!p||!(l.relation==='same'||key==='x'&&l.relation==='station'||key==='z'&&l.relation==='height'))continue;
          const values=[];
          for(const view of ['plan','elevation','section']){
            const q=point(l,view);
            if(!q)continue;
            const v=from(view,q)[key];
            if(v!=null)values.push(v);
          }
          if(values.length)samples.push([p[key==='x'?0:1],values.reduce((a,b)=>a+b,0)/values.length]);
        }
        if(samples.length<2)continue;
        const mean=i=>samples.reduce((sum,p)=>sum+p[i],0)/samples.length;
        const u=mean(0),v=mean(1),spread=samples.reduce((sum,[a])=>sum+(a-u)**2,0);
        if(spread<200)continue;
        const slope=samples.reduce((sum,[a,b])=>sum+(a-u)*(b-v),0)/spread;
        if(Math.abs(slope)<.0001)continue;
        axes[key]={read:x=>v+slope*(x-u),pixel:t=>u+(t-v)/slope,n:samples.length};
      }
      if(Object.keys(axes).length)extra.set(id,axes);
    }
  }
  function measure(link){
    const data={};
    for(const id of ['plan','elevation','section',...extra.keys()]){
      const p=point(link,id);
      if(p)data[id]=from(id,p);
    }
    const {plan:p,elevation:e,section:s}=data;
    const xyz=p&&e?[(p.x+e.x)/2,p.y,e.z]:null;
    const delta={};
    if(p&&e)delta.station=p.x-e.x;
    if(p&&s)delta.offset=p.offset-s.offset;
    if(e&&s)delta.height=e.z-s.z;
    return {xyz,delta,data};
  }
  function guides(key,{x,offset,z}){
    const xs=[],ys=[];
    if(key==='plan'){
      if(x!=null)xs.push(a.plan.pixel(x));
      if(offset!=null)ys.push(a.y.pixel(offset),a.y.pixel(-offset));
    }
    if(key==='elevation'){
      if(x!=null)xs.push(a.elev.pixel(x));
      if(z!=null)ys.push(a.z.pixel(z));
    }
    if(key==='section'){
      if(offset!=null)xs.push(sx-ppm*offset,sx+ppm*offset);
      if(z!=null)ys.push(sy-ppm*(z-m.axis));
    }
    const axes=extra.get(key);
    if(axes?.x&&x!=null)xs.push(axes.x.pixel(x));
    if(axes?.y&&offset!=null)ys.push(axes.y.pixel(offset),axes.y.pixel(-offset));
    if(axes?.z&&z!=null)ys.push(axes.z.pixel(z));
    return {xs,ys};
  }
  return {from,measure,guides,calibrate,extra};
}

// Camera in ship axes. Azimuth zero looks aft from the bow. Rotating
// the camera to the other end keeps the physical left/right handedness.
export function camera(pose){
  const {yaw,tilt,roll,scale,distance,u,v}=pose;
  const c=Math.cos(yaw*rad),s=Math.sin(yaw*rad),ct=Math.cos(tilt*rad),st=Math.sin(tilt*rad);
  const cr=Math.cos(roll*rad),sr=Math.sin(roll*rad);
  return ([x,y,z])=>{
    x-=114.5;z-=11.6;
    const d=x*c+y*s,across=-x*s+y*c,down=d*st-z*ct,depth=distance-d*ct-z*st;
    const factor=scale*distance/Math.max(.1,depth);
    return [u+factor*(across*cr-down*sr),v+factor*(down*cr+across*sr),depth];
  };
}
export function fitPairs(links,projection){
  const pairs=[];
  for(const link of links){
    const photo=point(link,'photo'),{xyz}=projection.measure(link);
    if(link.fit&&link.relation==='same'&&xyz&&photo)pairs.push({xyz,photo,id:link.id});
  }
  return pairs;
}
export function residuals(pose,pairs){
  const project=camera(pose);
  return pairs.flatMap(({xyz,photo})=>{
    const [x,y]=project(xyz);
    return [x-photo[0],y-photo[1]];
  });
}
export const rms=(pose,pairs)=>Math.hypot(...residuals(pose,pairs))/Math.sqrt(pairs.length||1);
function solve(matrix){
  const n=matrix.length;
  for(let i=0;i<n;i++){
    let k=i;
    for(let j=i+1;j<n;j++)if(Math.abs(matrix[j][i])>Math.abs(matrix[k][i]))k=j;
    [matrix[k],matrix[i]]=[matrix[i],matrix[k]];
    const d=matrix[i][i];
    if(Math.abs(d)<1e-10)return null;
    for(let j=i;j<=n;j++)matrix[i][j]/=d;
    for(let j=0;j<n;j++)if(j!==i){
      const f=matrix[j][i];
      for(let t=i;t<=n;t++)matrix[j][t]-=matrix[i][t]*f;
    }
  }
  return matrix.map(row=>row[n]);
}
// Fit a camera only to user-designated landmarks. Use the current and
// opposite end as initial poses. Reject collinear or clustered data.
export function fitCamera(pose,pairs){
  if(pairs.length<4)throw Error('Include four or more matching points in plan, elevation and photo.');
  const [p,...rest]=pairs.map(a=>a.photo);
  const span=rest.reduce((a,q)=>Math.hypot(q[0]-p[0],q[1]-p[1])>Math.hypot(a[0]-p[0],a[1]-p[1])?q:a,p);
  if(!rest.some(q=>Math.abs((span[0]-p[0])*(q[1]-p[1])-(span[1]-p[1])*(q[0]-p[0]))>5000))
    throw Error('Spread the photo points across the width and height of the assembly.');
  const keys=['u','v','yaw','tilt','scale','roll','distance'];
  const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);
  let best=pose;
  for(const offset of [0,180]){
    let p={...pose,yaw:wrap(pose.yaw+offset)},lambda=.01;
    for(let i=0;i<65;i++){
      const r=residuals(p,pairs);
      const cols=keys.map(k=>residuals({...p,[k]:p[k]+.001},pairs).map((v,j)=>(v-r[j])*1000));
      const step=solve(cols.map((col,j)=>[...cols.map((b,k)=>dot(col,b)*(j===k?1+lambda:1)), -dot(col,r)]));
      if(!step)break;
      const trial={...p};
      keys.forEach((k,j)=>{const v=p[k]+step[j];trial[k]=k==='yaw'?wrap(v):clamp(v,...limits[k]);});
      if(rms(trial,pairs)<rms(p,pairs)){p=trial;lambda=Math.max(1e-7,lambda*.35);}
      else lambda*=6;
      if(lambda>1e8||Math.hypot(...step)<1e-6)break;
    }
    if(rms(p,pairs)<rms(best,pairs))best=p;
  }
  if(best===pose&&rms(best,pairs)>1)throw Error('No better fit. Check the linked points or adjust the angle.');
  return best;
}
