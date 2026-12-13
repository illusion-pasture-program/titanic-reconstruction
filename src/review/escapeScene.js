import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {elevation} from '../ship/escapeStudy.js';
const V=([x,y,z])=>new T.Vector3(x,z,-y);
const gold=0xffab4c,blue=0x88bdd6;
export function escapeScene(el,study){
  const {ship}=study;
  const scene=new T.Scene(),group=new T.Group(),cam=new T.OrthographicCamera(-1,1,1,-1,.1,250);
  const renderer=new T.WebGLRenderer({canvas:el,antialias:true});
  renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.setClearColor(0x10252c);
  const controls=new OrbitControls(cam,el);
  controls.minZoom=.25;controls.maxZoom=12;
  const draw=()=>renderer.render(scene,cam);
  controls.addEventListener('change',draw);scene.add(group);
  let size=14,home,eye;
  function resize(){
    const w=el.clientWidth,h=el.clientHeight;if(!(w&&h))return;
    renderer.setSize(w,h,false);
    const a=w/h,t=size*.5/Math.min(1,a);
    Object.assign(cam,{left:-t*a,right:t*a,top:t,bottom:-t});
    cam.updateProjectionMatrix();draw();
  }
  new ResizeObserver(resize).observe(el);
  function reset(){
    if(!home)return;
    cam.zoom=1;controls.target.copy(home);cam.position.copy(home).add(eye);controls.update();resize();
  }
  function line(p,color,dashed=false){
    const mat=dashed?new T.LineDashedMaterial({color,dashSize:.19,gapSize:.11}):new T.LineBasicMaterial({color});
    const l=new T.Line(new T.BufferGeometry().setFromPoints(p.map(V)),mat);
    if(dashed)l.computeLineDistances();
    group.add(l);
  }
  function faces(polys,color,opacity){
    const v=[];
    for(const p of polys)for(let i=2;i<p.length;i++)v.push(V(p[0]),V(p[i-1]),V(p[i]));
    if(v.length)group.add(new T.Mesh(new T.BufferGeometry().setFromPoints(v),new T.MeshBasicMaterial({
      side:T.DoubleSide,transparent:true,depthWrite:false,opacity,color})));
  }
  function ring([x,y,z],color,r=.34){
    const p=Array.from({length:33},(_,i)=>[x+r*Math.cos(i*Math.PI/16),y+r*Math.sin(i*Math.PI/16),z+.02]);
    line(p,color);faces([p],color,.5);
  }
  function set(c,trunk,compare=false){
    for(const o of group.children){o.geometry.dispose();o.material.dispose();}group.clear();
    const engine=!!c.rings,boiler=!!c.routes,high=engine||boiler;
    const [x,y]=trunk?[trunk.x,trunk.y]:c.focus;
    const ends=c.levels,depth=high?11:trunk?3:c.shafts?9:c.id==='E-D'?3.4:5;
    const width=high?(boiler?12:7):trunk?2.5:5;
    const z=d=>elevation(ship,d,c.id==='A-bow'&&d==='orlop'?c.base:x,y);
    const h=trunk?trunk.lines[0].p[0][2]:z(ends[0]),top=z(ends.at(-1));
    home=V([x,y,(h+top)/2]);
    size=high?(boiler?29:25):trunk?15:c.id==='B-A'?16:c.id==='E-D'?9:12.5;
    eye=new T.Vector3(high?14:-26,high?29:trunk?22:46,65);
    if(boiler)eye.set(-12,24,65);
    if(compare){
      // Look down on the same rim or rail frame as the two plan views.
      home=V(engine?[x,y,top]:[(c.band[0]+study.fits[c.id].model[1][0])/2,c.ys[1],(h+top)/2]);
      size=engine?9:5.1;eye.set(0,65,.01);
    }
    renderer.clippingPlanes=[new T.Plane(new T.Vector3(1,0,0),-x+width),new T.Plane(new T.Vector3(-1,0,0),x+width),
      new T.Plane(new T.Vector3(0,0,1),y+depth),new T.Plane(new T.Vector3(0,0,-1),depth-y)];
    for(const d of ends){
      if(compare&&engine&&d!=='boat')continue;
      const f=ship.floors.find(f=>f.d===d);
      faces([...f.faces,...f.changes].filter(p=>p.some(q=>q[0]>=x-width)&&p.some(q=>q[0]<=x+width)),0x70b6bf,high?.105:.21);
      for(const hole of f.holes)if(hole.a<x+width&&hole.b>x-width){
        if(engine&&hole.name===c.id)continue;
        const rim=[...hole.outline,hole.outline[0]].map(([u,v])=>[u,v,elevation(ship,d,u,v)+.01]);
        line(rim,boiler&&hole.name===c.id?0x74e0c7:0x4c879a);
      }
    }
    if(c.shafts)for(const p of c.shafts){
      const a=p.map(([u,v])=>[u,v,elevation(ship,'G',u,v)]);
      for(let j=0;j<a.length;j+=6)line([a[j],[a[j][0],a[j][1],top]],blue,true);
    }
    for(const l of compare&&engine?c.lines.slice(-1):trunk?.lines??c.lines){
      const {p,role}=l,col=role==='gap'?0xff6880:role==='old'||compare?blue:gold;
      if(compare&&role==='wall')continue;
      if(p.length===1){ring(p[0],col);continue;}
      line(p,col,role==='old');
      if(role==='door')faces([p],gold,.72);
      if(!engine&&['band','wall'].includes(role)&&p.length>3)faces([p.slice(0,4)],col,.37);
    }
    if(c.clashes){
      const wall=[[x,-3.4,h],[x,3.4,h],[x,3.4,top],[x,-3.4,top]];
      faces([wall],blue,.36);line([...wall,wall[0]],blue,true);
      for(const [j,limits] of [c.limits,[...c.limits].reverse()].entries()){
        line([[limits[0],0,h],[limits[1],0,top]],gold);
        ring([x,0,c.clashes[j].z],0xff526d,.19);
      }
    }
    if(c.band){
      line([[c.x,y-1,h],[c.x,y-1,top]],blue,true);
      const frame=study.fits[c.id].model;
      for(const j of [1,2,5]){
        const [tip,v]=frame[j];
        const end=u=>[u,v,elevation(ship,'E',u,v)];
        const limit=Math.max(c.band[1],Math.min(tip,c.upper));
        line([end(c.band[1]),end(limit)],compare?blue:gold);
        if(tip>limit)line([end(limit),end(tip)],0xff6880);
      }
      if(compare&&study.fits[c.id].overhang>0){
        const edge=x=>c.ys.map(v=>[x,v,elevation(ship,'E',x,v)]);
        faces([[edge(c.upper)[0],edge(frame[1][0])[0],edge(frame[1][0])[2],edge(c.upper)[2]]],0xff526d,.84);
      }
      line([1,2].map(i=>[...frame[i],elevation(ship,'E',...frame[i])]),compare?blue:gold);
    }
    if(c.id==='Turbine'){
      const bore=ship.cuts.find(c=>c.name==='steer engineer stair port'&&c.deck==='boat');
      line([...bore.outline,bore.outline[0]].map(([u,v])=>[u,v,elevation(ship,'boat',u,v)+.02]),blue);
    }
    if(trunk)line([[x,y,h],[x,y,top]],blue,true);
    if(boiler)for(const q of c.routes)ring(q.door,gold,.39);
    el.parentNode.querySelector('span').textContent=compare?(engine?'Boat rim and spiral':'Rail tips · '+Math.round(study.fits[c.id].overhang*100)+' cm past return'):trunk?'Readings only · dashed axis':boiler?'E doors · symbolic height':engine?'Casing rims · G to Boat':
      c.clashes?'Red · wall crossings':c.band?'Trial rise and D return':c.shafts?'Blue · existing wall':'Unconnected readings';
    reset();
  }
  return {set,reset};
}
