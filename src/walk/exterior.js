import {tube} from './plantParts.js';
import {stackPoint,escapePoint,whistleSet,whistlePoint} from '../ship/fireWatch.js';
export {whistleSet};
import {keelFaces} from '../ship/bilgeKeels.js';
import {Batch,along,raise,polygon} from './batch.js';
import {height,pairs} from './structure.js';
import {mountScrews} from './screws.js';
import {SHIP as S} from '../ship/shipDef.js';
import {rigging} from './rigging.js';
import {shellBreadth} from '../ship/sidelights.js';
import {PROFILE,xAft} from '../ship/hull.js';
import {parts} from '../ship/rudderFitMesh.js';
import {fit as rudderFit} from '../ship/rudderFit.js';
import * as T from 'three';

import {bowerCastings,anchorStudy} from './hawse.js';
import {letterShell,hullPaint as namePaint} from './shellMarks.js';
import {skin as shell} from './plating.js';
import {shellFinish} from './shellFinish.js';
import {tile} from './materials.js';
import {launchGear} from './launches.js';
import {boatRails} from '../ship/lifeboats.js';
import {mitredRun,roundRail} from './curves.js';
import {weatherSides,rimSegment,boatBulwark,bulwarkEyes} from './weatherFront.js';

export function guard(batch,a,b,{posts=true,wood=true,h=1.01,n=3}={}){
  if(posts){
    batch.rod('white',a,raise(a,h),.026,6);
    batch.waterPosts?.push({x:a[0],y:a[1],z:a[2],h});
  }
  for(let k=1;k<n;k++)batch.rod('paint',raise(a,k*h/n),raise(b,k*h/n),.012,5);
  batch.grips?.push([raise(a,h),raise(b,h)]);
  batch.beam(wood?'oak':'paint',raise(a,h),raise(b,h),.085,.052);
}

// Trim the transverse rails to the *edges* of each open stair head.
// Omitting a whole post bay at either end can leave a three-metre gap
// above a one-metre flight. Both breaks are clear in st0311 and 0402.
export function railIntervals(a,b,runs){
  let parts=[[0,1]];
  const span=b[1]-a[1];
  if(Math.abs(span)<.001||Math.abs(b[0]-a[0])>.001)return parts;
  for(const q of runs){
    if(!q.edge||q.to!=='B'||Math.abs(a[0]-q.c.flights[0].finish[0])>.002)continue;
    const mid=(q.y-a[1])/span,r=q.width*.5/Math.abs(span);
    parts=parts.flatMap(([l,h])=>[[l,Math.min(h,mid-r)],[Math.max(l,mid+r),h]])
      .filter(([l,h])=>h-l>.0001);
  }
  return parts;
}

// End the cap on the inside jamb of each lookout. The transverse
// deck rim continues behind the cabin and must not carry a second rail.
export function wingPath(points,bridge,cab){
  const s=cab.side,inner=Math.min(Math.abs(cab.lo),Math.abs(cab.hi));
  const pts=points.filter(([x,y])=>x>=cab.b-.0001&&s*y<inner&&s*y>=bridge.hi-.0001&&x<bridge.b-.001)
    .sort((a,b)=>s*(b[1]-a[1]));
  if(pts.length<2)return [];
  const path=new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p))).getPoints((pts.length-1)*6).map(p=>p.toArray());
  path.unshift([cab.b,s*(inner-.038),pts[0][2]]);
  // The bridge return runs parallel to the last short deck edge.
  // Butt into its outside face, clear of the window frame.
  const last=path.at(-1);
  while(path.length&&path.at(-1)[1]*s<bridge.hi+.08)path.pop();
  path.push([last[0],s*bridge.hi,last[2]]);
  return path;
}

function wingRails(batch,points,{bridge,cabs}){
  for(const cab of cabs){
    const path=wingPath(points,bridge,cab);
    if(!path.length)continue;
    const h=bridge.wingCap;
    mitredRun(batch,'ivory',path.map(p=>raise(p,h/2)),.037,h);
    mitredRun(batch,'walnut',path.map(p=>raise(p,h)),.112,.043);
    roundRail(batch,'walnut',path.map(p=>raise(p,h+.014)),.042,16);
  }
}

function promenade(batch,model,d){
  weatherSides(batch,model,d);
  const ends=model.weather.ends;
  if(d==='boat'||d==='A')bulwarkEyes(batch,model,d);
  const limits=d==='boat'?boatRails(model.boats):null;
  for(const {points} of model.ship.floors.find(f=>f.d===d).edges){
    if(d==='boat')wingRails(batch,points,model.houses.boat);
    let length=10;
    for(const pair of pairs(points)){
      const [a,b]=rimSegment(model,d,...pair);
      if(d==='boat'){
        const {bridge,cabs}=model.houses.boat;
        if(Math.abs(a[0]-bridge.b)<1e-5&&Math.abs(b[0]-bridge.b)<1e-5)continue;
        if(Math.min(a[0],b[0])>cabs[0].a-.001&&Math.min(Math.abs(a[1]),Math.abs(b[1]))>=12.03)continue;
      }
      const raised=d==='B'&&(a[0]<=PROFILE.poopEnd||a[0]>=PROFILE.fcStart);
        if(d==='A'&&Math.abs(a[0]-model.weather.A.b)<.001&&a[0]===b[0])continue;
      if(d==='A'&&Math.abs(a[1])===model.weather.width&&a[1]===b[1])continue;
      if(d==='boat'&&Math.min(a[0],b[0])>=model.weather.boat.b-.01){
        continue; // continuous wing cap above
      }
      if(limits&&Math.abs(a[1])===model.weather.width&&a[1]===b[1]){
        const [p,q]=a[0]<b[0]?[a,b]:[b,a];
        const cuts=[p,...limits.filter(x=>x>p[0]&&x<q[0]).map(x=>along(p,q,(x-p[0])/(q[0]-p[0]))),q];
        for(let i=1;i<cuts.length;i++){
          const u=cuts[i-1],v=cuts[i],x=(u[0]+v[0])/2;
          const zone=limits.filter(t=>t<x).length;
          if(zone===2||zone===4){
            boatBulwark(batch,u,v);
            if(length>=1.18){
              const foot=[u[0],u[1]-Math.sign(u[1])*.052,u[2]];
              batch.beam('paint',foot,raise(foot,1.02),.061,.083);
              length=0;
            }
          }else if(!zone)guard(batch,u,v,{posts:length>=1.18,n:5});
          if(length>=1.18)length=0;
          length+=v[0]-u[0];
        }
        continue;
      }
      if(d==='B'&&Math.abs(a[0]-b[0])>.0001&&
          ends.some(t=>t.dir*(a[0]-t.anchor)>-.001&&t.dir*(a[0]-t.edge)<.001||
            t.dir*(b[0]-t.anchor)>-.001&&t.dir*(b[0]-t.edge)<.001)&&
          Math.min(Math.abs(a[1]),Math.abs(b[1]))>11.9)continue;
      const gap=Math.hypot(a[0]-b[0],a[1]-b[1]);
      if(gap<.001)continue;
      for(const [lo,hi] of d==='B'?railIntervals(a,b,model.runs):[[0,1]]){
        const exposed=d==='B'&&Math.abs(a[0]-b[0])<.00001&&ends.find(q=>Math.abs(q.edge-a[0])<.001);
        const n=Math.ceil(gap*(hi-lo)/(exposed&&!exposed.front?2.22:1.3));
        const at=k=>along(a,b,lo+(hi-lo)*k/n);
        if(lo>0||gap>1.3)length=10;
        for(let k=0;k<n;k++){
          const start=at(k),end=at(k+1);
          if(d==='B'&&model.houses.B){
            const {a,b}=model.houses.B.side,x=(start[0]+end[0])/2;
            if(x>a&&x<b)continue;
          }
          if(exposed){
              if(exposed.front){
                boatBulwark(batch,start,end,exposed.h);
                if(lo===0||k>0)batch.rod('paint',start,raise(start,exposed.h),.038,8);
                const p=along(start,end,.5);
                const foot=[p[0]-.287,p[1],p[2]+.028];
                batch.rod('white',foot,raise(p,.851),.021);
              }else{
                // Five intermediate rails and deep toe board behind
                // the Caldwell family at the aft starboard corner.
                guard(batch,start,end,{posts:lo===0||k>0,h:exposed.h,n:6});
                batch.beam('ivory',raise(start,.068),raise(end,.068),.063,.129);
                for(const t of [1,2,3,4,5])
                  batch.rod('paint',raise(start,t*exposed.h/6-.031),raise(start,t*exposed.h/6+.031),.037,8);
                batch.box('paint',start[0]+.026,start[1],start[2]+.008,.147,.139,.028);
              }
              continue;
          }
          const posts=(lo===0||k>0)&&(length>=1.05||n>1);
          guard(batch,start,end,{posts,n:raised||d==='A'||d==='boat'?5:3,wood:!raised});
          length=(posts?0:length)+gap*(hi-lo)/n;
        }
      }
    }
  }
}

// st0393 and st0394 resolve three unequal-height paired returns
// on the after face of No. 3. Do not repeat them on the other stacks.
// Service and below-deck route unknown. Follow the rake and oval skin.
function returns(b,f){
  const seat=(y,h,r)=>[f.x-h*f.rake-(f.a+r)*Math.sqrt(1-(y/f.b)**2),y,f.z0+h];
  for(const [side,top] of [[1.948,6.836],[.803,5.454],[-1.948,6.836]]){
    for(const radius of [.247,.363]){
      const head=top-radius;
      const bend=t=>seat(side+radius*Math.cos(t),head+radius*Math.sin(t),.114);
      tube(b,'buff',Array.from({length:23},(_,j)=>bend(j*Math.PI/22)),.053,10);
      for(const dir of [-1,1]){
        const y=side+dir*radius;
        b.rod('buff',seat(y,0,.114),seat(y,head,.114),.053,9);
        for(let h=.45;h<head;h+=1.46){
          b.rod('buff',seat(y,h,0),seat(y,h,.114),.036,6);
          b.rod('buff',seat(y,h-.029,.114),seat(y,h+.031,.114),.072,9,.072,.68,true);
        }
      }
    }
  }
}

// st0290/0367 show similar silhouettes aft. The text identifies only
// the two forward sets as installed. Do not infer a working air or
// steam connection on the after pair from the external shapes.
// The front ladder and the short cradle follow the sloping cylinder.
function whistles(b,f,vent){
  const base=vent(f.band),p=(x,y,z)=>[base[0]+x,y,base[2]+z];
  for(const s of [-1,1]){
    b.beam('iron',p(.486,s*.597,.017),p(-.357,s*.597,-.51),.069,.065);
    b.beam('iron',p(.476,s*.597,.017),p(-.352,s*.597,.017),.076,.079);
    const ladder=t=>vent(t,s*.206).map((v,j)=>j===0?v+.237:v);
    b.rod('buff',ladder(0),ladder(f.band),.024,7);
    for(const k of [.041,.257,.54,.827,.973]){
      const t=f.band*k,a=ladder(t);
      b.rod('buff',a,[a[0]-.683,a[1],a[2]],.026,7);
      if(k<.14||k>.88)continue;
      const v=vent(t-.031);
      const foot=[v[0]-.521,s*.808,v[2]];
      b.rod('iron',a,foot,.032,7);
      b.rod('iron',foot,[v[0]-.408,s*.808,v[2]],.081,9,.048,1,true);
    }
    // Narrow side hangers under the whistle platform, st0262.
    b.rod('iron',p(.196,s*.723,0),p(.196,s*.723,-1.89),.031,7);
    b.beam('iron',p(.196,s*.723,-1.89),p(-.506,s*.723,-1.89),.063,.062);
  }
  const n=Math.round((f.collar-f.z0)/.316);
  const rung=(t,y)=>{const a=vent(t,y);a[0]+=.235;return a;};
  for(let j=1;j<n;j++){
    const t=f.band*j/n;
    b.rod('buff',rung(t,-.217),rung(t,.217),.018,6);
  }
  b.box('iron',base[0]+.114,0,base[2]+.034,.841,1.612,.091);
  const P=(y,h)=>whistlePoint(f,y,h);
  for(const {y,r,h} of whistleSet){
    const point=z=>P(y,z);
    const disc=(k,z,z1,rad,end=rad)=>b.rod(k,point(z),point(z1),rad,24,end,1,true,true);
    if(y){
      const s=Math.sign(y),a=point(.248);
      const elbow=t=>P(y-s*.066*(1-Math.sin(t)),.183-.066*Math.cos(t));
      b.rod('iron',P(0,.117),elbow(0),.041,14);
      tube(b,'iron',Array.from({length:9},(_,i)=>elbow(i*Math.PI/16)),.041,12);
      b.rod('iron',elbow(Math.PI/2),a,.041,14);
    }else{
      disc('iron',0,.291,.066);
      disc('iron',0,.044,.126);
      for(const s of [-1,1]){
        b.rod('steel',P(.101*s,.024),P(.101*s,.059),.016,8,.016,1,true);
        b.rod('iron',P(.052*s,.234),P(.126*s,.234),.048,9,.032,1,true);
      }
    }
    disc('iron',.219,.269,r*.55);
    disc('brass',.263,.302,r*.33);
    disc('brass',.301,.389,r*.35,r*1.04);
    disc('brass',.389,.404,r*1.05);
    disc('iron',.404,.513,r*.289);
    disc('brass',.404+2*r*.258,h-.093,r);
    for(let j=0;j<8;j++){
      const a=j*Math.PI/16,c=(j+1)*Math.PI/16;
      disc('brass',h-.093+.092*Math.sin(a),h-.093+.092*Math.sin(c),r*Math.cos(a),Math.max(.001,r*Math.cos(c)));
    }
    disc('iron',h-.011,h+.013,.034);
    disc('brass',h+.013,h+.032,.021,.01);
  }
}

function stacks(batch,model){
  for(const f of model.funnels.stack){
    const point=(t,q,r=0)=>stackPoint(f,t,q,r);
    const segments=128;
    const ring=(t,r=0)=>Array.from({length:segments},(_,i)=>point(t,i*2*Math.PI/segments,r));
    // Unroll the oval once. Both colours share the same seam and rake.
    const rim=ring(0),arc=[0],heightSpan=f.z1-f.z0;
    for(let i=0;i<segments;i++){
      const [x,y]=rim[i],next=rim[(i+1)%segments];
      arc.push(arc[i]+Math.hypot(next[0]-x,next[1]-y));
    }
    const wraps=Math.max(1,Math.round(arc[segments]/4));
    const uv=(i,t)=>[arc[i]/arc[segments]*wraps,t*heightSpan];
    // Smooth around the raked ellipse, keeping the band lips sharp.
    const casing=(key,lo,hi)=>{
      const a=ring(lo),b=ring(hi);
      const normals=a.map((p,i)=>{
        const tangent=new T.Vector3(...a[(i+1)%segments]).sub(new T.Vector3(...a[(i+segments-1)%segments]));
        return tangent.cross(new T.Vector3(...b[i]).sub(new T.Vector3(...p))).normalize().toArray();
      });
      for(let i=0;i<segments;i++){
        const j=(i+1)%segments;
        batch.face(key,[a[i],a[j],b[j],b[i]],1,[uv(i,lo),uv(i+1,lo),uv(i+1,hi),uv(i,hi)],
          null,null,[normals[i],normals[j],normals[j],normals[i]]);
      }
    };
    if(f.support===model.houses.boat.uptake[2])returns(batch,f);
    const base=ring(0,.1),bottom=base.map(([u,v])=>[u,v,height(model,'boat',u,v)+f.support.rise-.075]);
    batch.loft('ivory',bottom,base);
    casing('stackBuff',0,f.band);casing('stackBlack',f.band,1);
    batch.loft('iron',ring(.88,-.16),ring(1,-.16));
    batch.face('void',ring(.88,-.16));batch.loft('iron',ring(1,-.16),ring(1,.06));
    for(const t of [0,.045,f.band-.005,.985]){
      batch.loft(t>.72?'iron':'gunmetal',ring(t,.06),ring(t+.008,.06));
    }
    for(const sign of [-1,1]){
      const vent=(t,offset=0)=>{
        const [x,,z]=escapePoint(f,sign,t);
        return [x,offset,z];
      };
      batch.rod('buff',vent(0),vent(f.band),.167,32,.167,1,false,true);
      batch.rod('iron',vent(f.band),vent(.89),.167,32,.167,1,true,true);
      for(const t of [.06,.35,.62,f.band,.81]){
        batch.rod('iron',vent(t),vent(t+.006),.218,32,.218,1,true,true);
        batch.beam('iron',vent(t),point(t,sign<0?Math.PI:0),.157,.087);
      }
      if(sign<0)continue;
      whistles(batch,f,vent);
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
  const skin=new Batch();
  shell(skin,model.ports.concat(model.groundTackle.sides,model.gangways.doors).sort((a,b)=>a.x-b.x));
  const gear=model.groundTackle;
  bowerCastings(skin,{...gear,sides:[]});
  // Submerged paint belongs on the outboard side only. Keep the
  // reverse of the same triangles as interior steel, including the bilge.
  const hullPaint=palette.oxide.clone();
  const back='vec3('+palette.steel.color.toArray().map(v=>v.toFixed(6)).join(',')+')';
  hullPaint.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',
      'if (!gl_FrontFacing) diffuseColor.rgb = '+back+';\n#include <map_fragment>');
  };
  const markings=letterShell(skin,model.ports);
  const hull=skin.finish({...palette,glass:palette.sideGlass,...shellFinish(palette,tile),oxide:hullPaint},'Shell');
  for(const m of hull.children)if(['black','ivory','gold'].includes(m.name))fairNormals(m);
  const text=markings.b.finish({letters:namePaint(markings.layout)},'Names, draught and load marks');
  text.children.forEach(m=>m.castShadow=false);
  hull.add(text);
  const keels=new Batch();
  keelFaces(model.bilgeKeels,t=>keels.face('oxide',t,.85));
  hull.add(keels.finish(palette,'Bilge keels'));
  const rotors=mountScrews(hull,palette,model.houses.tankTop?.drive);
  const blade=new T.Group();
  blade.position.x=rudderFit.axis;hull.add(blade);
  parts((role,id,geo)=>{
    const part=new T.Mesh(geo,palette.rudder);
    const tint=[];
    const pos=geo.attributes.position;
    for(let i=0;i<pos.count;i++){
      const paint=pos.getZ(i)<S.draft?palette.oxide:palette.black;
      tint.push(...paint.color.toArray());
    }
    geo.setAttribute('color',new T.Float32BufferAttribute(tint,3));
    if(['web','rib','shaft','eye'].includes(role)){
      part.position.x=-rudderFit.axis;blade.add(part);
    }else hull.add(part);
  });
  const b=new Batch();stacks(b,model);rigging(b,model);
  const upper=b.finish(palette,'Stacks and rigging');
  let launches;
  const rails=['B','A','boat'].map(d=>{
    const beam=new Batch();beam.waterPosts=[];beam.grips=[];promenade(beam,model,d);
    if(d==='boat')launches=launchGear(beam,model,palette);
    const group=beam.finish(palette,d+' rails');
    if(d==='boat')group.add(launches.group);
    group.userData.waterPosts=beam.waterPosts;
    group.userData.grips=beam.grips;
    return group;
  });
  root.add(hull,upper,...rails);
  return {hull,upper,rails,launches,rotors,blade,anchor:anchorStudy(hull,gear,palette)};
}
