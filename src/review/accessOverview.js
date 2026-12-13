import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {elevation} from '../ship/escapeStudy.js';
import {halfBreadth,keelZ,hullTop,X_STERN,X_BOW} from '../ship/hull.js';
import {span} from './accessReview.js';

const V=([x,y,z])=>new T.Vector3(x,z,-y);
const close=points=>[...points,points[0]];
const windows={
  'All flights':[X_STERN,X_BOW],'After wells':[14,74],'Engine rooms':[60,124],
  'Boiler paths':[99,194],'Forward decks':[174,240],'Stewards':[101,111]
};

export function overview(model,openRun){
  const el=document.querySelector('#overview'),canvas=el.querySelector('canvas');
  const scene=new T.Scene(),cam=new T.OrthographicCamera(-1,1,1,-1,.1,1100);
  const renderer=new T.WebGLRenderer({canvas,antialias:true});
  renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.setClearColor(0x0d222c);
  const controls=new OrbitControls(cam,canvas),targets=[];
  const cast=new T.Raycaster();
  let current='All flights',down,hot;
  const draw=()=>renderer.render(scene,cam);
  controls.addEventListener('change',draw);
  function lines(paths,color,opacity){
    const data=paths.flatMap(p=>p.slice(1).flatMap((v,j)=>[V(p[j]),V(v)]));
    const obj=new T.LineSegments(new T.BufferGeometry().setFromPoints(data),
      new T.LineBasicMaterial({color,transparent:true,opacity,depthWrite:false}));
    scene.add(obj);return obj;
  }
  function mesh(polys,color,opacity=1){
    const data=[];
    for(const p of polys)for(let i=2;i<p.length;i++)data.push(V(p[0]),V(p[i-1]),V(p[i]));
    const obj=new T.Mesh(new T.BufferGeometry().setFromPoints(data),
      new T.MeshBasicMaterial({side:T.DoubleSide,color,transparent:opacity<1,opacity,depthWrite:opacity===1}));
    scene.add(obj);return obj;
  }
  const {ship}=model;
  const shell=[];
  for(let x=0;x<260;x+=6){
    const p=[];
    for(let j=0;j<=18;j++){
      const z=keelZ(x)+(hullTop(x)-keelZ(x))*j/18;
      const y=halfBreadth(x,z);
      if(y>0)p.push([x,y,z]);
    }
    if(p.length)shell.push([...p.slice().reverse(),...p.map(([a,b,z])=>[a,-b,z])]);
  }
  lines(shell,0x76aec0,.17);
  for(const f of ship.floors){
    lines(f.edges.map(e=>close(e.points)),0x79b5c5,.42);
    mesh([...f.faces,...f.changes],0x66a4b8,.032);
  }
  const other=[];
  for(const c of model.report.climbs){
    const polys=c.flights.flatMap(f=>f.treads.map(t=>t.polygon.map(p=>[...p,t.z])));
    if(c.landing)polys.push(c.landing.map(p=>[...p,c.z]));
    if(!c.trial){other.push(...polys);continue;}
    const q=model.runs.find(q=>q.id===c.name);
    const m=mesh(polys,0xffac50);
    const f=c.flights[0],edge=(p,z)=>q.across?[[q.a,p[1],z],[q.b,p[1],z]]:[[p[0],q.lo,z],[p[0],q.hi,z]];
    const a=edge(f.start,c.bottom),b=edge(f.finish,c.top);
    const back=mesh([[...a,b[1],b[0]]],0xd27d31,.78);
    for(const target of [m,back]){target.userData.run=q;targets.push(target);}
    lines([[a[0],b[0]],[a[1],b[1]]],0xffca71,.95);
  }
  for(const t of [...model.report.spirals.flat(),...model.report.passage.exits])
    other.push(t.polygon.map(p=>[...p,t.z]));
  mesh(other,0x89bbd5,.63);
  for(const w of model.walks){
    const on=([x,y])=>[x,y,elevation(ship,w.d,x,y)+.03];
    mesh(w.parts.map(p=>p.polygon.map(on)),w.clear?0x59edbc:0xff7777,.83);
    lines([w.points.map(on)],0x83ffcd,1);
  }
  for(const c of model.study.cases.filter(i=>i.routes))
    for(const r of c.routes){
      const [x,y,z]=r.door;
      const loop=[[x-.34,y,z],[x-.34,y,z+1.78],[x+.34,y,z+1.78],[x+.34,y,z]];
      lines([loop],0xb6ffe2,1);mesh([loop],0x64debd,.75);
    }
  lines(ship.spans.flatMap(s=>s.walls.filter((_,i)=>s.kind!=='shaft'||i%12===0).map(p=>[p[0],p.at(-1)])),0x75a0b5,.24);
  function resize(){
    const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;
    const [a,b]=windows[current],ratio=w/h;
    renderer.setSize(w,h,false);
    const height=Math.max(current==='Stewards'?23:44,(b-a+7)/ratio);
    cam.top=height/2;cam.bottom=-cam.top;cam.right=cam.top*ratio;cam.left=-cam.right;
    cam.updateProjectionMatrix();draw();
  }
  new ResizeObserver(resize).observe(canvas);
  function select(name){
    current=name;
    const [a,b]=windows[name];
    renderer.clippingPlanes=[new T.Plane(new T.Vector3(1,0,0),-a),new T.Plane(new T.Vector3(-1,0,0),b)];
    const close=name==='Stewards';
    if(close)renderer.clippingPlanes.push(new T.Plane(new T.Vector3(0,0,1),4),new T.Plane(new T.Vector3(0,0,-1),4));
    controls.target.set((a+b)/2,close?21:15,0);
    cam.position.copy(controls.target).add(close?new T.Vector3(-150,59,-74):new T.Vector3(-44,113,310));
    cam.zoom=1;controls.update();resize();
    el.querySelectorAll('nav button').forEach(b=>b.setAttribute('aria-pressed',b.textContent===name));
    highlight(null);
  }
  function highlight(q){
    hot=q;
    for(const t of targets)t.material.color.set(t.userData.run===q?0xfff7b9:t.material.transparent?0xd27d31:0xffac50);
    el.querySelector('output').textContent=q?q.title+' · '+span(q)+' · click to inspect':
      'Select an orange flight to open its drawings. Drag to orbit and scroll to zoom.';
    draw();
  }
  function pick(e){
    const [a,b]=windows[current];
    cast.setFromCamera(new T.Vector2(e.offsetX/canvas.clientWidth*2-1,1-e.offsetY/canvas.clientHeight*2),cam);
    const hit=cast.intersectObjects(targets).find(h=>h.point.x>=a&&h.point.x<=b);
    if(hit)return hit.object.userData.run;
    // Keep thin edge-on ladders selectable even at full ship scale.
    const mouse=new T.Vector2(e.offsetX,e.offsetY);
    function screen(p){
      const v=V(p).project(cam);
      return new T.Vector2((1+v.x)*canvas.clientWidth/2,(1-v.y)*canvas.clientHeight/2);
    }
    let best=8,run=null;
    for(const q of model.runs)if(q.x>=a&&q.x<=b){
      const f=q.c.flights[0],u=screen([...f.start,f.lo]),v=screen([...f.finish,f.hi]).sub(u);
      const t=T.MathUtils.clamp(mouse.clone().sub(u).dot(v)/Math.max(1e-8,v.lengthSq()),0,1);
      const gap=mouse.distanceTo(u.addScaledVector(v,t));
      if(gap<best){best=gap;run=q;}
    }
    return run;
  }
  canvas.onpointerdown=e=>down=[e.offsetX,e.offsetY];
  canvas.onpointermove=e=>{if(!e.buttons){const q=pick(e);if(q!==hot)highlight(q);}};
  canvas.onpointerup=e=>{
    if(!down||Math.hypot(e.offsetX-down[0],e.offsetY-down[1])>4)return;
    const q=pick(e);
    if(q){el.close();openRun(q);}
  };
  for(const name in windows){
    const b=document.createElement('button');b.textContent=name;b.onclick=()=>select(name);
    el.querySelector('nav').append(b);
  }
  return ()=>{el.showModal();select(current);};
}
