import {compileWalk} from '/src/walk/assembly.js';
import {createScene} from '/src/walk/scene.js';
import {destinations} from '/src/walk/places.js';
import {axes} from '/src/walk/atlas.js';
import {eyeHeight} from '/src/walk/navigation.js';
import * as T from 'three';

const {model,nav,panels}=await compileWalk(await (await fetch('/data/evidence/reconcile-spec.json')).json());
const stops=destinations(model,nav);
const canvas=document.getElementById('screen');
const view=createScene(canvas,model,panels);
const {controls,camera,renderer}=view;
// Retain the full supersampled frame in the interior contact-shadow pass.
camera.userData.capturePixels=canvas.width*canvas.height;
const mix=(x,y,t)=>x*(1-t)+y*t;
const lerp=(a,b,t)=>a.map((x,j)=>mix(x,b[j],t));
const get=id=>stops.find(q=>q.id===id);
const own=([x,y,z])=>new T.Vector3(x,z,-y);
const {plan}=model.report.sheets.D;
function pixel(p){
  const [a,b,c,d,e,f]=plan.toScan;
  const [u,v]=axes(model,'D').pixel(p);
  return [a*u+b*v+c,d*u+e*v+f];
}
const center=get('grand-D').p;
const shots={};
window.info=()=>({
  gl:renderer.getContext().getParameter(renderer.getContext().getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL),
  pos:['grand-A','grand-D','d-dining','cabin-c-98','d-reception','a-lounge','bridge','wheelhouse','boat','f-swimming','f-turkish-cooling','reciprocating-engine-room','boiler-room-2','dome','promenade','b-cafe','b-restaurant','lookout','stacks','a-palm-port'].map(id=>{
    const {p,heading,pitch}=get(id);return [id,p.d,...[p.x,p.y,p.z+eyeHeight,heading,pitch].map(x=>+x.toFixed(3))];
  }),reference:[[151,0],[161,0],[161,10],[161,-10],[171,0]].map(p=>pixel(p)),center,
  floors:model.ship.floors.map(q=>q.d),keys:Object.keys(view)
});
let current,saved;
window.take=(s,t,clock,save=true,expose=null)=>{
  let {id='boat',mode='outside',light=0}=s;
  const stop=get(id);
  if(!stop)throw Error('Unknown stop '+id);
  const {p}=stop;
  if(s.key!==current){
    if(saved){for(const [q,b] of saved)q.visible=b;saved=null;}
    view.setMode(mode,p.d,p);
    for(const l of view.levels3d)for(const obj of [l.deck,l.walls])obj.position.z=0;
    view.lighting(light);
    current=s.key;
  }
  const u=s.key==='trace'?Math.max(0,(t-.25)/.75):t;
  const v=lerp(s.a,s.b,u);
  if(s.key==='trace'){
    for(const l of view.levels3d)if(['C','D','E'].includes(l.d))l.deck.visible=l.walls.visible=true;
    const r=mix(101.27,36,u),theta=.58*u;
    v[0]=v[3]-r*Math.sin(theta)*Math.sin(.335*u);
    v[1]=v[4]-r*Math.sin(theta)*Math.cos(.335*u);
    v[2]=v[5]+r*Math.cos(theta);
    v[6]=360/Math.PI*Math.atan(mix(53.1,37,u)*.28125/r);
  }
  if(s.key==='assemble'){
    saved??=view.root.children.map(q=>[q,q.visible]);
    const layers=new Set();
    for(const l of view.levels3d)for(const part of [l.deck,l.walls]){
      part.visible=true;
      layers.add(part);
      part.position.z=(l.level-5)*11.8*(1-t);
    }
    for(const obj of view.root.children)if(!layers.has(obj))obj.visible=false;
    renderer.shadowMap.needsUpdate=true;
  }
  if(mode==='walk'){
    const [x,y,z,h,tilt]=v;
    view.look({...p,x,y},h,tilt,z);
  }else{
    controls.enableDamping=false;
    controls.minDistance=.1;
    controls.maxPolarAngle=Math.PI*.997;
    controls.target.copy(own(v.slice(3)));
    camera.position.copy(own(v));
    controls.update();
  }
  camera.fov=v.at(-1);
  camera.updateProjectionMatrix();
  if(expose)expose(v);
  else view.render(clock);
  if(save)return canvas.toDataURL('image/jpeg',.974).split(',')[1];
};
window.production={model,view,nav,stops,panels};
window.ready=true;
