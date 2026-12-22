import * as T from 'three';
import {paint,shellMarks} from '../ship/shellMarks.js';
import {xFwd} from '../ship/hull.js';
import {Batch} from './batch.js';

const tiles={
  name:[16,10,1510,150],registry:[16,192,1510,132],
  starboard:[10,349,565,370],port:[620,349,565,370],bar:[1240,371,211,26],
  forward:[1580,24,72,1970],after:[1770,28,84,1576]
};
const size=2048,foot=.3048;
export function hullPaint(layout){
  const el=document.createElement('canvas');el.width=el.height=size;
  const g=el.getContext('2d');
  function word(label,x,y,w,h){
    const bounds=g.measureText(label);
    g.save();
    g.translate(x,y);
    g.scale(w/Math.max(1,bounds.actualBoundingBoxLeft+bounds.actualBoundingBoxRight),h/Math.max(1,bounds.actualBoundingBoxAscent));
    g.fillText(label,bounds.actualBoundingBoxLeft,0);
    g.restore();
  }
  g.fillStyle='#ffcc58';g.font='160px Arial';
  for(const [name,text] of [['name','TITANIC'],['registry','LIVERPOOL']]){
    const [x,y,w,h]=tiles[name];
    const width=h*.746;
    for(let i=0;i<text.length;i++){
      const u=x+width/2+(w-width)*i/(text.length-1),l=text[i]==='I'?h*.11:width;
      word(text[i],u-l/2,y+h,l,h);
    }
  }
  g.fillStyle='#fef9ed';g.strokeStyle=g.fillStyle;
  g.fillRect(...tiles.bar);
  g.font='bold 160px Arial';
  for(const [name,list] of [['forward',layout.bowScale],['after',layout.aftScale]]){
    const [x,y,w,h]=tiles[name];
    for(const [i,t] of list.entries())word(String(t.number),x+w*.13,y+h*(1-(i+.035)/list.length),w*.74,h/list.length/2);
  }
  // b053, dimension string. The annotation stays upright on each side.
  for(const [name,side] of [['port',1],['starboard',-1]]){
    const [x,y,w,h]=tiles[name];
    g.save();g.translate(x+w/2,y+h*.55);g.scale(w/45,w/45);
    const c=side*10;
    g.lineWidth=1;
    g.beginPath();g.arc(c,0,5.5,0,Math.PI*2);g.stroke();
    g.fillRect(c-9,-.5,18,1);
    const a=c-side*21;
    g.fillRect(a-.5,-7,1,10.6);
    g.fillRect(Math.min(a,a+side*9),-7,9,1);
    for(const v of [-.5,2.6])g.fillRect(Math.min(a,a-side*9),v,9,1);
    for(const [s,p,q] of [['B',c-8.7,-1],['T',c+7,-1],['FW',a+side*6-2,-7.6],['S',a-side*8-.69,-1.1],['W',a-side*8-1,2.2]])
      word(s,p,q,s==='FW'?3.9:1.66,2.12);
    g.restore();
  }
  const map=new T.CanvasTexture(el);map.anisotropy=8;map.colorSpace=T.SRGBColorSpace;
  return new T.MeshStandardMaterial({map,alphaTest:.28,alphaToCoverage:true,roughness:.61,metalness:.04,
    side:T.FrontSide,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2});
}

// Clip the atlas to the actual plate triangles. This also preserves holes
// and local curvature on the counter. No rectangular sign floating at sea.
function cut(p,axis,v,sign){
  const out=[];
  for(let j=0;j<p.length;j++){
    const a=p[j],b=p[(j+1)%p.length],u=(a[axis]-v)*sign,w=(b[axis]-v)*sign;
    if(u>=0)out.push(a);
    if((w>=0)!==(u>=0))out.push(a.map((k,i)=>k+u*(b[i]-k)/(u-w)));
  }
  return out;
}
export function letterShell(skin,ports){
  const b=new Batch(),layout=shellMarks(ports),coverage=new Map();
  function mark(tile,points,project){
    let ring=points.map(p=>[...p,...project(...p)]);
    for(const [k,v,s] of [[3,0,1],[3,1,-1],[4,0,1],[4,1,-1]]){
      ring=cut(ring,k,v,s);if(ring.length<3)return;
    }
    const [x,y,w,h]=tiles[tile];
    for(let i=2;i<ring.length;i++){
      const t=[ring[0],ring[i-1],ring[i]];
      const [p,q,r]=t;
      const area=Math.abs((q[3]-p[3])*(r[4]-p[4])-(r[3]-p[3])*(q[4]-p[4]))/2;
      if(area<1e-9)continue;
      // U runs to the observer's right and V upwards on both sides
      // and across the counter. The skin itself is double sided.
      if((q[3]-p[3])*(r[4]-p[4])<(r[3]-p[3])*(q[4]-p[4]))t.reverse();
      coverage.set(tile,(coverage.get(tile)??0)+area);
      b.face('letters',t.map(p=>p.slice(0,3)),1,t.map(p=>[(x+p[3]*w)/size,1-(y+(1-p[4])*h)/size]));
    }
  }
  const {bow,bowName,registry,sternName,centre,draft,post}=layout;
  for(const key of ['black','oxide']){
    const pos=skin.groups.get(key).pos;
    for(let i=0;i<pos.length;i+=9){
      const lo=Math.min(pos[i],pos[i+3],pos[i+6]),hi=Math.max(pos[i],pos[i+3],pos[i+6]);
      const top=Math.max(pos[i+2],pos[i+5],pos[i+8]);
      if(hi<236&&lo> -4&&(lo>centre+2||hi<centre-2))continue;
      const points=[0,3,6].map(k=>pos.slice(i+k,i+k+3)),s=Math.sign(points[0][1]+points[1][1]+points[2][1]);
      if(!s)continue;
      if(hi>bow-3&&lo<bow+3&&top>21)mark('name',points,(x,y,z)=>[.5-s*(x-bow)/bowName.w,(z-bowName.base(x))/bowName.h]);
      if(lo< -4&&top>20)for(const ref of [registry,sternName])
        mark(ref===registry?'registry':'name',points,(x,y,z)=>[.5-y/ref.w,(z-ref.z)/ref.h]);
      if(hi>251&&top>3.6)mark('forward',points,(x,y,z)=>[.5-s*(x-xFwd(z)+.357)/.32,(z-layout.bowScale[0].z)/(layout.bowScale.length*foot)]);
      if(lo<centre+1&&hi>centre-1){
        mark(s===1?'port':'starboard',points,(x,y,z)=>[.5+10*s/45-s*(x-centre)/1.143,.45+(z-draft)/.749]);
        for(const q of layout.freeboards)mark('bar',points,(x,y,z)=>[.5+(x-q.x)/paint.freeboard,(z-q.z)/paint.bar+1]);
      }
    }
  }
  for(const s of [-1,1]){
    const x=layout.aftScale[0].x,z=layout.aftScale[0].z,end=z+layout.aftScale.length*foot;
    const points=[[-1,z],[1,z],[1,end],[-1,end]].map(([a,u])=>[x+a*.141,s*(post.width/2+.001),u]);
    mark('after',points,(u,v,h)=>[.5-s*(u-x)/.282,(h-z)/(end-z)]);
  }
  return {b,coverage,layout};
}
