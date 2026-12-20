import {firingDisplay} from '../walk/firing.js';
import {oilDemonstrator} from './oil.js';
import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {engineAssembly} from '../walk/propulsion.js';
import {materials} from '../walk/materials.js';
import {world} from '../walk/batch.js';
import {optics} from '../walk/optics.js';
import {height} from '../walk/structure.js';
import {halfBreadth} from '../ship/hull.js';
import {drawEngineAccess} from '../walk/engineStair.js';
import {tankTopHalfBreadth,tankTopZ} from '../ship/structures.js';
import {medium} from '../ship/steamCircuit.js';
import {batch,add,turn,up,fore,tube} from '../walk/plantParts.js';

import {vessel,boilerFront,drawSmokeBox} from '../walk/steam.js';
import {shaftLines} from '../walk/drive.js';
import {mountScrews,turnScrews} from '../walk/screws.js';
import {flowing} from '../ship/steamCircuit.js';

// Mount the ship's actual boiler bank, thrust lines and screws only when
// requested. The extra geometry stays off the normal inspection path.
function wholePlant(parent,tank,palette){
  const group=new T.Group();parent.add(group);
  const {fronts,shells}=tank.plant;
  const boilers=batch(group,palette,'Boiler ranges',b=>{
    for(const q of shells)vessel(b,q);
    for(const q of tank.plant.sleeves)drawSmokeBox(b,q);
  });
  for(const part of boilerFront().finish(palette,'Furnaces').children){
    const row=new T.InstancedMesh(part.geometry,part.material,fronts.length);
    fronts.forEach((q,i)=>row.setMatrixAt(i,new T.Matrix4().makeRotationZ(q.angle).setPosition(q.x,q.y,q.z)));
    boilers.add(row);
  }
  const lines=batch(group,palette,'Shaft lines',b=>shaftLines(b,tank.drive));
  const rotors=mountScrews(lines,palette,tank.drive);
  return {group,rotors,boilers,lines,firing:firingDisplay(boilers,tank.plant,palette)};
}

function shell(parent,model,palette){
  const tank=model.houses.tankTop,{room:r}=tank.drive;
  const base=r.bottom;
  const casing=model.ship.spans.filter(s=>s.name==='engine casing');
  const floor=d=>model.ship.floors.find(f=>f.d===d);
  const gap=d=>floor(d).holes.find(h=>h.name==='engine casing');
  const stations=Array.from({length:25},(_,i)=>r.L+i/24*(r.K-r.L));
  return batch(parent,palette,'Engine-room surrounds',b=>{
    // Use the actual deck holes, sheer and inclined casing walls, including
    // the two gates already cut in the starboard side for the engineers.
    for(const span of casing)for(const face of span.walls)b.face('paint',face,.761);
    for(const d of ['G','D','tankTop']){
      for(const f of floor(d).faces){
        const x=f.reduce((v,p)=>v+p[0],0)/f.length;
        if(x>=r.L&&x<r.K)b.face(d==='tankTop'?'tread':'steel',f,.831);
      }
    }
    const access=model.engineStair;
    for(const d of ['F','E'])drawEngineAccess(b,model,d);
    for(const {treads} of access.climb.flights)for(const {z,polygon} of treads){
      const [[x,y],,[u,v]]=polygon;
      b.box('tread',(x+u)/2,(y+v)/2,z-.054,u-x,v-y,.054);
    }
    for(const s of [-1,1]){
      let previous;
      for(const [i,x] of stations.entries()){
        const edge=tankTopHalfBreadth(x),low=tankTopZ(x,edge),top=height(model,'G',x,edge);
        const ring=Array.from({length:11},(_,j)=>{
          const z=low+(top-low)*j/10;
          return [x,s*(j?halfBreadth(x,z):edge),z];
        });
        for(let j=1;j<ring.length;j++){
          if(previous)b.face('paint',[previous[j-1],previous[j],ring[j],ring[j-1]],.733);
          b.beam('steel',ring[j-1],ring[j],.123,.151);
        }
        previous=ring;
        if(i===0||i===stations.length-1)continue;
        for(const [from,to] of [['G','F'],['F','E'],['E','D']]){
          const y=gap(from).hi*s,v=to==='D'?y:gap(to).hi*s;
          if(s<0&&access.gates.some(g=>g.d===from&&g.a<x&&g.b>x))continue;
          b.beam('steel',[x,y,height(model,from,x,y)],[x,v,height(model,to,x,v)],.089,.135);
        }
        const z=height(model,'D',x)-.129,w=gap('E').hi;
        const inner=x>gap('D').a?gap('D').hi:0;
        b.box('blued',x,s*(inner+w)/2,z-.127,.112,w-inner,.189);
      }
      const x=s>0?r.K:r.L;
      const door=tank.doors.find(t=>t.ref===(s>0?'K':'L'));
      const w=halfBreadth(x,height(model,'G',x)),z=height(model,'G',x);
      b.box('steel',x,0,base,.045,2*w,z-base,.677);
      for(const [from,to] of [['G','F'],['F','E'],['E','D']]){
        const y=gap(from).hi,v=to==='D'?y:gap(to).hi;
        b.face('paint',[[x,-y,height(model,from,x,-y)],[x,y,height(model,from,x,y)],
          [x,v,height(model,to,x,v)],[x,-v,height(model,to,x,-v)]],.74);
      }
      for(let j=-10;j<=10;j++){
        const y=j*1.243;
        if(Math.abs(y-door.y)<.66)continue;
        const h=height(model,Math.abs(y)>gap('E').hi?'G':'D',x,y)-base;
        b.box('steel',x-s*.081,y,base,.154,.098,h,.71);
      }
      for(const u of [-1,1]){
        const y=door.y+u*door.width*.56;
        b.box('casting',x-s*.179,y,base,.218,.093,door.height+.114);
      }
      b.box('casting',x-s*.178,door.y,base+door.height,.224,door.width+.173,.103);
      b.box('blued',x-s*.092,door.y,base,.134,door.width*1.12,door.height);
      for(let j=-3;j<=3;j++)b.box('iron',x-s*.172,door.y+j*.121,base+.148,.034,.034,door.height-.247);
    }
    b.box('paint',gap('D').x??(gap('D').a+gap('D').b)/2,0,height(model,'boat',gap('D').b),gap('D').b-gap('D').a,2*gap('D').hi,.11);
  });
}
function flowDisplay(root,circuit){
  const tracks=new Map();
  for(const [key,[name,color]] of Object.entries(medium)){
    const runs=circuit.paths.filter(t=>t.key===key);
    const points=[],hues=new T.Color(color);
    const palette={ink:new T.MeshBasicMaterial({color:hues,transparent:true,opacity:.92,side:T.DoubleSide})};
    const body=batch(root,palette,name,b=>{
      for(const path of runs){
        const line=path.line;
        tube(b,'ink',line,Math.max(path.r*1.04,.052),12);
        const curve=new T.CurvePath();
        for(let i=1;i<line.length;i++)curve.add(new T.LineCurve3(new T.Vector3(...line[i-1]),new T.Vector3(...line[i])));
        const length=curve.getLength();
        if(length>.016)points.push({curve,length,path,count:Math.ceil(length/2.04)});
      }
    });
    body.visible=false;
    const dots=new T.InstancedMesh(new T.SphereGeometry(1,8,6),new T.MeshBasicMaterial({color:0xfffbe9,depthTest:false}),
      points.reduce((s,p)=>s+p.count,0));
    dots.frustumCulled=false;dots.renderOrder=10;dots.material.transparent=true;body.add(dots);
    tracks.set(key,{body,points,dots});
  }
  const mt=new T.Matrix4();
  function update(clock){
    for(const [key,{body,points,dots}] of tracks){
      if(!body.visible)continue;
      let i=0;
      for(const {curve,length,count,path} of points){
        if(!flowing(path,clock))continue;
        for(let j=0;j<count;j++){
          const v=curve.getPoint((clock.elapsed*1.31/length+j/count)%1);
          dots.setMatrixAt(i++,mt.makeScale(.102,.102,.102).setPosition(v));
        }
      }
      dots.count=i;dots.instanceMatrix.needsUpdate=true;
    }
  }
  return {update,show(keys){for(const [k,t] of tracks)t.body.visible=!!keys?.includes(k);}};
}
export function display(canvas,model,clock){
  const tank=model.houses.tankTop;
  const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
  renderer.setPixelRatio(Math.min(1.75,devicePixelRatio));
  renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.08;
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(41,1,.035,910);
  scene.background=new T.Color(0x17262c);
  const environment=new RoomEnvironment(),map=new T.PMREMGenerator(renderer);
  scene.environment=map.fromScene(environment,.056).texture;
  environment.dispose();map.dispose();
  const root=new T.Group();root.rotation.x=-Math.PI/2;scene.add(root);
  const orbit=new OrbitControls(camera,canvas);
  orbit.minDistance=.21;orbit.maxDistance=580;orbit.zoomToCursor=true;
  orbit.enableDamping=true;orbit.dampingFactor=.14;
  const palette=materials(model);
  const plant=engineAssembly(root,tank,palette,clock,true);
  const {room,thrust}=tank.drive;
  const walls=shell(root,model,plant.palette);
  const shafts=batch(root,palette,'Wing thrust shafts',b=>{
    for(const q of thrust)b.rod('silver',q.shaft.at(tank.div.M),q.shaft.at(room.L),q.shaft.radius,36,q.shaft.radius,1,true,true);
  });
  const paths=flowDisplay(root,plant.circuit);
  const key=new T.DirectionalLight(0xffe6c4,2.22),rim=new T.DirectionalLight(0xb0deff,1.59);
  scene.add(key,rim,new T.HemisphereLight(0xfff0d6,0x92adb9,.61));
  const bulbs=plant.lights.map(p=>{
    const l=new T.PointLight(0xffd098,11.63,6.78,1.77);
    l.position.set(...p);root.add(l);return l;
  });
  const accent=new T.PointLight(0xffe5bb,2.66,5.731,1.89);scene.add(accent);
  const lens=optics(renderer,scene,camera);
  const drawings=[];
  plant.root.traverse(o=>{
    if(!o.isMesh)return;
    const normal=o.material;
    const ghost=new T.MeshBasicMaterial({color:0xaecdd1,transparent:true,opacity:.044,depthWrite:false,side:T.FrontSide});
    drawings.push({o,normal,ghost});
  });
  let current,side,tab,flight,oil;
  function size(){
    const {clientWidth:w,clientHeight:h}=canvas;
    const previous=camera.aspect;
    renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();lens?.size();
    if(previous&&current&&tab!=='room'&&Math.abs(previous-camera.aspect)>.1){
      const fitFactor=Math.max(1,1.397/camera.aspect)/Math.max(1,1.397/previous);
      camera.position.sub(orbit.target).multiplyScalar(fitFactor).add(orbit.target);
    }
  }
  size();new ResizeObserver(size).observe(canvas);
  function fit(transition=false){
    if(!current)return;
    const narrow=Math.max(1,1.397/camera.aspect);
    const target=world(current.at),eye=world(current.eye);
    if(tab!=='room'||current.open)eye.sub(target).multiplyScalar(narrow).add(target);
    const fov=current.fov??42;
    orbit.enabled=false;
    if(transition&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
      flight={start:performance.now(),initial:camera.position.clone(),aim:orbit.target.clone(),eye,target,from:camera.fov,fov};
    }else{
      flight=null;
      camera.fov=fov;camera.position.copy(eye);orbit.target.copy(target);
      camera.updateProjectionMatrix();orbit.enabled=true;orbit.update();
    }
  }
  function select(item,view,s,cut,transition=false){
    current=item;side=s;tab=view;
    if(item.id==='oil')oil??=oilDemonstrator(root,plant.palette,tank.drive,clock);
    plant.root.visible=item.id!=='oil';
    if(oil)oil.root.visible=!plant.root.visible;
    const all=tab==='plant';
    if(all)plant.context??=wholePlant(plant.root,tank,palette);
    if(plant.context)plant.context.group.visible=all;
    const roomVisible=tab==='room'||all,steam=tab==='circuit',machine=tab==='engine',turbo=tab==='turbine';
    for(const [i,bank] of plant.engines.entries()){
      bank.root.visible=!turbo&&(!machine||s===(i?-1:1));
      bank.section(cut&&machine);
    }
    plant.platforms.visible=plant.controls.root.visible=plant.lamps.visible=roomVisible;
    plant.pipes.visible=roomVisible||steam;
    plant.aft.visible=plant.thrust.root.visible=all||steam||turbo;
    plant.throttles.root.visible=plant.cold.root.visible=plant.valves.visible=plant.pumps.root.visible=roomVisible||steam;
    plant.forward.visible=all||steam;
    plant.recovery.root.visible=all||turbo||steam;
    const isolated=item.id==='bundle';
    for(const [i,c] of plant.recovery.condensers.entries()){
      c.root.visible=isolated?i===(side===1?0:1):all||steam||turbo&&!cut;
      c.section(isolated&&c.root.visible);
    }
    plant.turbine.root.visible=all||turbo||steam;
    shafts.visible=turbo;
    plant.housings.visible=all||turbo||steam;
    walls.visible=!all&&roomVisible&&!item.open;
    key.position.set(2,6,side*3.3);rim.position.set(-4,3,side*-5.1);
    key.intensity=walls.visible?.406:2.392;
    rim.intensity=walls.visible?.298:1.577;
    scene.environmentIntensity=walls.visible?.238:.618;
    for(const l of bulbs)l.intensity=walls.visible?13.41:0;
    for(const {o,normal,ghost} of drawings)o.material=steam?ghost:normal;
    paths.show(item.keys);
    fit(transition);
  }
  function openRotor(open){
    if(current.diagram){shafts.visible=false;return;}
    if(current.id==='bundle'){
      plant.turbine.section(false);
      plant.turbine.root.visible=plant.housings.visible=plant.recovery.root.visible=plant.thrust.root.visible=shafts.visible=plant.aft.visible=false;
      return;
    }
    plant.turbine.section(open);
    plant.housings.visible=plant.recovery.root.visible=plant.thrust.root.visible=shafts.visible=plant.aft.visible=!open;
  }
  const abort=()=>{flight=null;orbit.enabled=true;};
  canvas.addEventListener('pointerdown',abort,true);
  canvas.addEventListener('wheel',abort,true);
  function render(now){
    if(flight){
      const {start,initial,aim,eye,target,from,fov}=flight;
      const u=Math.min(1,(now-start)/632),v=u*u*(3-2*u);
      camera.position.lerpVectors(initial,eye,v);orbit.target.lerpVectors(aim,target,v);
      camera.fov=from+(fov-from)*v;camera.updateProjectionMatrix();
      if(u>=1)abort();
    }
    orbit.update();accent.position.copy(camera.position);
    if(oil?.root.visible)oil.refresh();
    if(plant.context?.group.visible){
      turnScrews(plant.context.rotors,clock);
      plant.context.firing.update(clock,null,true);
    }
    plant.update();paths.update(clock);
    if(lens&&tab!=='circuit')lens.render();
    else renderer.render(scene,camera);
  }
  return {plant,fit,select,openRotor,render,orbit,camera,renderer,scene,root};
}
