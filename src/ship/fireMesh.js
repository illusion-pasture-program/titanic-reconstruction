import * as T from 'three';
import {plate,rod} from './stairMesh.js';
import {rect} from './stairAnchors.js';
import {halfBreadth} from './hull.js';
import {tankTopHalfBreadth} from './structures.js';

export const colors={
  port:0xeda653,starboard:0x63cedf,rail:0xf4d6a0,post:0x435b64,
  floor:0x42bca1,wall:0x6ba8aa,roof:0x75a1ab,edge:0xba93ca,door:0xffcd79,
  deck:0x659cab,hull:0x6b99b3,hatch:0xd6a86c,arrow:0xfff8d9,base:0x536a7e,cut:0x6fdbcf
};
const box=(x,y,z,X,Y,Z)=>new T.BoxGeometry(X-x,Y-y,Z-z).translate((x+X)/2,(y+Y)/2,(z+Z)/2);
const around=(x,y,r)=>new T.Path().absarc(x,y,r,0,Math.PI*2,true);
const slab=(x,y,X,Y,z,holes)=>{
  const shape=new T.Shape(rect(x,y,X,Y).map(p=>new T.Vector2(...p)));
  for(const {x,y,r} of holes)shape.holes.push(around(x,y,r+.028));
  return new T.ExtrudeGeometry(shape,{depth:.065,bevelEnabled:false,curveSegments:32}).translate(0,0,z-.065);
};

// The viewer and the review receive the very same Z-up solids. Context
// (shell, flats, hatches and bulkheads) already exists on the full ship.
export function fireParts(u,add,{context=false,spirals=true,rails=true,arrows=false,section=false}={}){
  const {shafts,B,C,D,a,b,entry,h,w,roof,floor,tank,openings}=u;
  const panel=(kind,...coords)=>add(box(...coords),kind);
  if(spirals)for(const [i,q] of shafts.entries()){
    const side=i?'starboard':'port';
    const emit=(geo,kind,j)=>add(geo,kind,side,j);
    emit(plate(q.landing,q.levels[0],q.levels[0]-.055),side,0);
    emit(rod([q.x,q.y,floor],[q.x,q.y,q.levels[0]+.9],.057),'post');
    q.treads.forEach((t,k)=>{
      emit(plate(t.polygon,t.z,t.base),side,t.turn);
      const next=q.treads[k+1];
      if(rails){
        // Stop the handrail short of the two entrance edges.
        if(k>=2&&next&&k<q.treads.length-2)emit(rod(t.rail,next.rail,.021),'rail',t.turn);
        if(k%3===2&&k<q.treads.length-1)emit(rod([t.rail[0],t.rail[1],t.z-.018],t.rail,.014),'post',t.turn);
      }
      if(arrows&&next&&t.turn===next.turn&&Math.abs(t.z-(q.levels[t.turn]+q.levels[t.turn+1])/2)<(t.z-t.base)*2){
        const A=new T.Vector3(...t.path),Z=new T.Vector3(...next.path);
        const dir=Z.sub(A).normalize();
        const head=new T.ConeGeometry(.085,.25,14);
        head.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),dir));
        emit(head.translate(A.x,A.y,A.z+.24),'arrow',t.turn);
      }
    });
  }
  add(plate(u.run,floor,floor-.08),'floor');
  for(const [x,X,y] of [[entry,D,h],[D,a,w],[a,B,b]]){
    panel('base',x,-y,tank-.07,X,y,tank);
    if(x!==a)panel('roof',x,-y,roof,X,y,roof+.06);
    for(const sign of [-1,1])panel('wall',x,sign*y-.025,tank,X,sign*y+.025,x===a?shafts[0].levels[3]:roof);
  }
  // Both flares connect to the long parallel walls. Leave the middle clear.
  for(const sign of [-1,1]){
    const strip=(x,y,Y,z,Z)=>panel('wall',x-.025,sign>0?y:-Y,z,x+.025,sign>0?Y:-y,Z);
    strip(a,w,b,tank,roof);
  }
  panel('wall',a-.025,-b,roof,a+.025,b,shafts[0].levels[3]);
  for(const {x,half,top} of openings){
    const span=x===entry?h:x===D?h+.48:w+1.35;
    if(context||x===entry){
      panel('edge',x-.035,-span,tank,x+.035,-half,roof+.54);
      panel('edge',x-.035,half,tank,x+.035,span,roof+.54);
      panel('edge',x-.035,-half,top,x+.035,half,roof+.54);
      panel('edge',x-.035,-half,tank,x+.035,half,floor-.08);
    }
    for(const sign of [-1,1])panel('door',x-.05,sign*half-.025,floor,x+.05,sign*half+.025,top);
    panel('door',x-.05,-half,top-.035,x+.05,half,top+.035);
  }
  if(arrows)for(const x of [B-3,C+3,D+4,entry+.7]){
    const head=new T.ConeGeometry(.21,.58,16).rotateZ(Math.PI/2);
    add(head.translate(x,0,floor+.24),'arrow');
    add(rod([x+.2,0,floor+.24],[x+1.6,0,floor+.24],.045),'arrow');
  }
  if(!context)return;
  panel('edge',B-.026,-b,tank,B+.026,b,shafts[0].levels[0]);
  if(spirals){
    const limit=u.hatches[0].x[0];
    for(const [i,z] of shafts[0].levels.slice(0,5).entries()){
      if(i===4){
        // The orlop abuts the enclosed stair trunk. No false landing.
        panel('deck',a-1,-b,z-.07,a,b,z);
        for(const sign of [-1,1])panel('deck',a,sign>0?b:-b-.75,z-.07,B,sign>0?b+.75:-b,z);
      }else add(slab(a-1,-b-.65,limit,b+.65,z,shafts),'deck',null,i);
    }
  }
  for(const hatch of u.hatches){
    const [x,X]=hatch.x,y=hatch.halfBreadth,[lo,hi]=hatch.perDeck.profile.z;
    panel('hatch',x,-y,lo,X,y,Math.min(hi,shafts[0].levels[0]));
  }
  // Section at C. Draw the cut faces on the section plane, including
  // the shell return and inner bottom, so clipped sheet edges stay visible.
  if(section){
    const x=C,outer=tankTopHalfBreadth(C);
    panel('cut',x-.08,-outer,tank-.085,x-.07,outer,tank);
    for(const sign of [-1,1]){
      for(let i=0;i<20;i++){
        const lo=tank+i*.3,hi=lo+.3;
        const side=z=>[x-.08,sign*halfBreadth(x,z),z];
        add(rod(side(lo),side(hi),.04),'cut');
      }
      panel('cut',x-.08,sign*w-.035,tank,x-.07,sign*w+.035,roof);
    }
    for(const z of [floor,roof])panel('cut',x-.08,-w,z-.04,x-.07,w,z+.04);
  }
  // A ruled patch along the actual bottom and both sides of the hull.
  const vertices=[];
  function point(i,j,sign){
    const x=entry-1+(B-entry+2)*i/68,z=tank+(roof+1.4-tank)*j/12;
    return [x,sign*(j?halfBreadth(x,z):tankTopHalfBreadth(x)),z];
  }
  for(const sign of [-1,1])for(let i=0;i<68;i++)for(let j=0;j<12;j++){
    const p=point(i,j,sign),q=point(i+1,j,sign),r=point(i+1,j+1,sign),s=point(i,j+1,sign);
    vertices.push(p,q,r,p,r,s);
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(vertices.flat(),3));
  g.computeVertexNormals();add(g,'hull');
}
