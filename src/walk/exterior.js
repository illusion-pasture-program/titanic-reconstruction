import {toCreasedNormals} from 'three/addons/utils/BufferGeometryUtils.js';
import {Batch,along,raise,polygon} from './batch.js';
import {height,pairs} from './structure.js';
import {drawScrews} from './drive.js';
import {SHIP as S} from '../ship/shipDef.js';
import {rigging} from './rigging.js';
import {shellBreadth} from '../ship/sidelights.js';
import {PROFILE,xAft} from '../ship/hull.js';
import {parts} from '../ship/rudderFitMesh.js';
import * as T from 'three';

import {bowerCastings} from './hawse.js';
import {letterShell,hullPaint as namePaint} from './shellMarks.js';
import {skin as shell} from './plating.js';
import {renderBoats} from './boats.js';
import {weatherSides,rimSegment,boatBulwark} from './weatherFront.js';

export function guard(batch,a,b,{posts=true,wood=true,h=1.01,n=3}={}){
  if(posts)batch.rod('white',a,raise(a,h),.026,6);
  for(let k=1;k<n;k++)batch.rod('paint',raise(a,k*h/n),raise(b,k*h/n),.012,5);
  batch.beam(wood?'oak':'paint',raise(a,h),raise(b,h),.085,.052);
}

function promenade(batch,model,d){
  weatherSides(batch,model,d);
  for(const {points} of model.ship.floors.find(f=>f.d===d).edges){
    let length=10;
    for(const pair of pairs(points)){
      const [a,b]=rimSegment(model,d,...pair);
      if(d==='boat'){
        const {bridge,cabs}=model.houses.boat;
        if(Math.abs(a[0]-bridge.b)<1e-5&&Math.abs(b[0]-bridge.b)<1e-5)continue;
        if(Math.min(a[0],b[0])>cabs[0].a-.001&&Math.min(Math.abs(a[1]),Math.abs(b[1]))>=12.03)continue;
      }
      const raised=d==='B'&&(a[0]<=PROFILE.poopEnd||a[0]>=PROFILE.fcStart);
      if(d==='A'&&Math.abs(a[1])===model.weather.width&&a[1]===b[1])continue;
      if(d==='boat'&&(Math.min(a[0],b[0])>=model.weather.boat.b-.01||(
        Math.abs(a[1])===model.weather.width&&a[1]===b[1]&&
        (a[0]<model.weather.boat.a+44||a[0]>model.weather.b-49)))){
        boatBulwark(batch,a,b);continue;
      }
      const gap=Math.hypot(a[0]-b[0],a[1]-b[1]);
      if(gap<.001)continue;
      const n=Math.ceil(gap/1.3);
      for(let k=0;k<n;k++){
        const start=along(a,b,k/n),end=along(a,b,(k+1)/n);
        const cut=model.runs.some(q=>q.edge&&q.to===d&&Math.min(...[start,end].map(p=>Math.hypot(p[0]-q.c.flights[0].finish[0],p[1]-q.y)))<q.width*.65);
        if(d==='B'&&model.houses.B){
          const {a,b}=model.houses.B.side,x=(start[0]+end[0])/2;
          if(x>a&&x<b)continue;
        }
        if(cut)continue;
        guard(batch,start,end,{posts:length>=1.05,n:raised?5:3,wood:!raised});
        length=(length>=1.05?0:length)+gap/n;
      }
    }
  }
}

function stacks(batch,model){
  for(const f of model.funnels.stack){
    const {a,b,x,z0,z1,rake}=f;
    const point=(t,q,r=0)=>{
      const d=(a+r)*Math.cos(q),z=z0+(z1-z0)*t;
      return [x-(z-z0)*rake+d,(b+r)*Math.sin(q),z+t*d*rake];
    };
    const ring=(t,r=0)=>Array.from({length:56},(_,i)=>point(t,i*2*Math.PI/56,r));
    const d=height(model,'boat',x)+f.support.rise;
    const base=ring(0,.1),bottom=base.map(([u,v])=>[u,v,height(model,'boat',u,v)+f.support.rise-.075]);
    batch.loft('ivory',bottom,base);
    batch.loft('buff',ring(0),ring(f.band));batch.loft('black',ring(f.band),ring(1));
    batch.loft('iron',ring(.88,-.16),ring(1,-.16));
    batch.face('void',ring(.88,-.16));batch.loft('iron',ring(1,-.16),ring(1,.06));
    for(const t of [0,.045,f.band-.005,.985]){
      batch.loft(t>.72?'iron':'gunmetal',ring(t,.06),ring(t+.008,.06));
    }
    for(const sign of [-1,1]){
      const vent=(t,offset=0)=>{
        const [x,,z]=point(t,sign<0?Math.PI:0,.31);
        return [x,offset,z];
      };
      batch.rod('buff',vent(0),vent(f.band),.167,16);
      batch.rod('iron',vent(f.band),vent(.89),.167,16,.167,1,true);
      for(const t of [.06,.35,.62,f.band,.81]){
        batch.rod('iron',vent(t),vent(t+.006),.218,16);
        batch.beam('iron',vent(t),point(t,sign<0?Math.PI:0),.157,.087);
      }
      if(sign<0)continue;
      const base=vent(f.band);
      batch.box('iron',base[0]+.16,0,base[2]-.18,.81,1.62,.13);
      for(const j of [-1,0,1]){
        const a=vent(f.band,j*.42);a[0]+=.267;
        batch.rod('brass',raise(a,-.106),raise(a,.151),.089,12);
        batch.rod('brass',raise(a,.144),raise(a,.89-j*.153),.164,16,.176,1,true);
      }
    }
  }
  for(const {foot,head} of model.funnels.stays){
    const v=t=>along(foot,head,t);
    batch.rod('iron',foot,head,.019,6);
    batch.rod('paint',foot,raise(foot,.071),.157,10,.127,1,true);
    batch.rod('iron',v(.003),v(.014),.064,10,.049,1,true);
    batch.rod('gunmetal',v(.027),v(.068),.042,8,.042,1,true);
    for(const t of [.026,.067,.953,.99])batch.rod('iron',v(t),v(t+.005),.056,10,.056,1,true);
  }
}
// Different material strips, drilled openings and the return at the
// counter have no common triangle grid. Differentiate the same form at
// each vertex, following the raked after edge at constant distance.
function fairNormals(mesh){
  const {position:p,normal:n}=mesh.geometry.attributes;
  // Assembly may replace the geometry when it trims overlapping faces.
  mesh.userData.preserveNormals=true;
  const h=.048,v=new T.Vector3();
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
    const aft=x<0,from=aft?xAft(z):0;
    const s=Math.sign(y)||Math.sign(n.getY(i))||1;
    const x0=aft?Math.max(from,x-h):x-h;
    const slope=(shellBreadth(x+h,z)-shellBreadth(x0,z))/(x+h-x0);
    const lower=aft?xAft(z-h)-from:0,upper=aft?xAft(z+h)-from:0;
    const rise=(shellBreadth(x+upper,z+h)-shellBreadth(x+lower,z-h)-slope*(upper-lower))/(2*h);
    v.set(-slope,s,-rise).normalize();
    n.setXYZ(i,v.x,v.y,v.z);
  }
}

export function outside(root,model,palette){
  const skin=new Batch();shell(skin,model.ports.concat(model.groundTackle.sides));
  bowerCastings(skin,model.groundTackle);
  // Submerged paint belongs on the outboard side only. Keep the
  // reverse of the same triangles as interior steel, including the bilge.
  const hullPaint=palette.oxide.clone();
  const back='vec3('+palette.steel.color.toArray().map(v=>v.toFixed(6)).join(',')+')';
  hullPaint.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',
      'if (!gl_FrontFacing) diffuseColor.rgb = '+back+';\n#include <map_fragment>');
  };
  const markings=letterShell(skin,model.ports);
  const hull=skin.finish({...palette,oxide:hullPaint},'Shell');
  for(const m of hull.children)if(['black','ivory','gold'].includes(m.name))fairNormals(m);
  const text=markings.b.finish({letters:namePaint(markings.layout)},'Names, draught and load marks');
  text.children.forEach(m=>m.castShadow=false);
  hull.add(text);
  if(model.houses.tankTop?.drive){
    const b=new Batch();drawScrews(b,model.houses.tankTop.drive);
    const screws=b.finish(palette,'Shafts and propellers');
    for(const m of screws.children)m.geometry=toCreasedNormals(m.geometry,1.018);
    hull.add(screws);
  }
  parts((role,id,geo)=>{
    const part=new T.Mesh(geo,palette.rudder);
    const tint=[];
    const pos=geo.attributes.position;
    for(let i=0;i<pos.count;i++){
      const paint=pos.getZ(i)<S.draft?palette.oxide:palette.black;
      tint.push(...paint.color.toArray());
    }
    geo.setAttribute('color',new T.Float32BufferAttribute(tint,3));
    hull.add(part);
  });
  const b=new Batch();stacks(b,model);rigging(b,model);
  const upper=b.finish(palette,'Stacks and rigging');
  const rails=['B','A','boat'].map(d=>{
    const beam=new Batch();promenade(beam,model,d);
    if(d==='boat')renderBoats(beam,model);
    return beam.finish(palette,d+' rails');
  });
  root.add(hull,upper,...rails);
  return {hull,upper,rails};
}
