import {plumes} from './plumes.js';
import {firingDisplay} from './firing.js';
import {flueCentre} from '../ship/fireWatch.js';
import {mid} from '../ship/floodHydro.js';
import {structuralFailure,dialMinutes} from '../ship/sinkingTimeline.js';
import {flotation} from './flotation.js';
import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {clockFace} from './art.js';
import {materials} from './materials.js';
import {buildStructure} from './core.js';
import {outside} from './exterior.js';
import {submergedView} from './subsea.js';
import {seascape} from './sea.js';
import {makeWeatherLights} from './weatherLights.js';
import {lookingGlass} from './lookingGlass.js';
import {levels} from '../ship/envelope.js';
import {world} from './batch.js';
import {eyeHeight} from './navigation.js';
import {X_BOW,X_STERN,deckZ} from '../ship/hull.js';
import {shellMarks} from '../ship/shellMarks.js';
import {shellBreadth} from '../ship/sidelights.js';
import {SHIP} from '../ship/shipDef.js';
import {interiorFinish} from './finishes.js';
import {overhead} from './ceilingLights.js';
import {cabinLight} from './lampField.js';
import {optics} from './optics.js';
import {doorDisplay} from './doors.js';
import {furnish} from './furnish.js';
import {periodInteriors} from './period.js';
import {upperWorks} from './upperWorks.js';
import {fitSurfaces} from './surfaceFit.js';
import {liftDisplay} from './lifts.js';
import {roomAt} from './assembly.js';
import {runningPlant} from './propulsion.js';

const skyTimes=[
  {name:'Daylight',sun:[.4,.85,.45],ambient:1.55,direct:2.62,haze:0xb5d0e0,color:0xffefd9,amount:1},
  {name:'Evening',sun:[-.86,.159,-.641],ambient:.81,direct:3.6,haze:0xf69369,color:0xffb86e,amount:.36},
  {name:'Night',sun:[.4,.71,-.48],ambient:.21,direct:0,haze:0x151a1e,color:0xb3caf8,amount:.009}
];

// Align the long side of the shadow texture with the projected keel.
// Fit both axes in light space so the full promenade stays inside at
// low sun too. The ship is fixed in walk coordinates.
export function walkShadowBounds(sun){
  const center=new T.Vector3((X_BOW+X_STERN)/2,32,0);
  const up=sun.clone().cross(new T.Vector3(1,0,0)).normalize();
  const across=up.clone().cross(sun).normalize();
  const extent=v=>Math.abs(v.x)*(SHIP.lengthOA/2+6)+Math.abs(v.y)*36+Math.abs(v.z)*(SHIP.beam/2+9);
  return {center,up,width:extent(across),height:extent(up)};
}

export function createScene(el,model,panels){
  const renderer=new T.WebGLRenderer({canvas:el,antialias:true,powerPreference:'high-performance'});
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.75));
  renderer.toneMapping=T.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.02;
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=T.PCFShadowMap;
  renderer.shadowMap.autoUpdate=false;
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(43,1,.12,4000);
  const env=new RoomEnvironment(),pmrem=new T.PMREMGenerator(renderer);
  scene.environment=pmrem.fromScene(env,.05).texture;
  env.dispose();pmrem.dispose();
  const controls=new OrbitControls(camera,el);
  controls.maxDistance=580;controls.minDistance=.7;
  controls.enableDamping=true;controls.dampingFactor=.11;
  controls.target.set(SHIP.lengthBP/2,20,0);
  const sun=new T.DirectionalLight(),ambient=new T.HemisphereLight(0xfff5ee,0x9594a2);
  sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.normalBias=.024;
  sun.shadow.bias=-.0002;sun.shadow.radius=2;
  const light=new T.PointLight(0xffdeb1,0,8,1.85);
  scene.add(sun,ambient,sun.target,light);
  const water=seascape(scene);
  let subsea;
  const root=new T.Group();root.rotation.x=-Math.PI/2;scene.add(root);
  const body=flotation(root,water,camera);
  const palette=materials(model);
  let dialMinute=610;
  function setClocks(seconds){
    const minutes=seconds==null?610:dialMinutes(seconds);
    if(dialMinute===minutes)return;
    dialMinute=minutes;
    const dial=palette.clock.map;
    clockFace(dial.image.getContext('2d'),dial.image.width,minutes);
    dial.needsUpdate=true;
  }
  // Keep hot glass above the bloom threshold in the HDR pass.
  palette.light.color.multiplyScalar(1.86);
  const levels3d=buildStructure(model,panels,palette,root);
  const shell=outside(root,model,palette);
  const propulsion=runningPlant(root,model,palette,shell.rotors);
  const houses=upperWorks(model,palette,root);
  const furniture=furnish(model,palette,root);
  const period=periodInteriors(model,palette,root);
  const reflectCabin=lookingGlass(model,scene,renderer);
  const doors=doorDisplay(model,palette,root);
  const soffits=overhead(root,'ceiling');
  const finish=Object.values(model.houses).map(p=>interiorFinish(model,p,palette,root,soffits,furniture.contacts));
  furniture.contacts=null;
  const lightDecks=makeWeatherLights(model,palette,shell.upper);
  root.userData.surfaces=fitSurfaces(root);
  const lifts=liftDisplay(model,palette,root);
  const lamps=finish.flatMap(f=>f.lamps).concat(model.weatherLights.walk);
  const firing=firingDisplay(root,model.houses.tankTop.plant,palette);
  const exhaust=plumes(root,model,firing.watch);
  const field=cabinLight(model,root,lamps,renderer);
  let installed=false;
  // The field supplies the steady pools down the whole passage.
  // A short, dim accent adds close specular reflections on polished trim.
  const bulbs=Array.from({length:4},()=>new T.PointLight(0xffd59b,0,3.2,1.8));
  scene.add(...bulbs);
  const lens=optics(renderer,scene,camera);
  let detailed=!!lens;
  let mode='outside',time=0,focus=null,lastShadow=null,cut='boat';
  function resize(){
    const w=el.clientWidth,h=el.clientHeight;
    renderer.setSize(w,h,false);lens?.size();camera.aspect=w/h;camera.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(el);resize();
  function lighting(index){
    time=index%skyTimes.length;
    field.set(mode==='walk',time);
    const t=skyTimes[time];
    water.uniforms.sun.value.fromArray(t.sun).normalize();
    water.uniforms.haze.value.setHex(t.haze);
    water.uniforms.light.value=t.amount;
    ambient.intensity=t.ambient;
    sun.color.setHex(t.color);sun.intensity=t.direct;
    const night=time===2&&(mode==='outside'||mode==='dock');
    scene.environmentIntensity=night?.042:.12+.23*t.amount;
    ambient.color.setHex(night?0xa3c5fb:0xfff5ee);
    const lookingOut=mode==='walk'||mode==='slice';
    palette.gymChecks.lightMapIntensity=[2.08,.51,.005][time];
    palette.gymMap.emissiveIntensity=palette.section.emissiveIntensity=[.25,.48,.73][time];
    palette.gymLight.emissiveIntensity=[2.06,.38,.008][time];
    palette.hammered.emissiveIntensity=[.13,.19,.44][time];
    palette.litPort.emissiveIntensity=lookingOut?0:[0,.81,3.03][time];
    palette.cabinGlass.emissiveIntensity=lookingOut?0:[0,.86,3.24][time];
    for(const key of ['window','screenGlass']){
      palette[key].emissive.setHex(0xffb961);
      palette[key].emissiveIntensity=lookingOut?0:[0,.59,2.46][time]*(key==='screenGlass'?.66:1);
    }
    light.intensity=0;
    for(const l of bulbs)l.userData.power=0;
    lastShadow=null;
    return t.name;
  }
  function shadow(){
    const walk=mode==='walk';
    if(lastShadow&&(walk||controls.target.distanceTo(lastShadow)<15))return;
    const size=sun.shadow.mapSize;
    const resolution=walk?Math.min(6144,renderer.capabilities.maxTextureSize):2048;
    const rows=walk?1536:2048;
    if(size.x!==resolution||size.y!==rows){
      sun.shadow.map?.dispose();
      sun.shadow.map=null;
      size.set(resolution,rows);
    }
    const fit=walk?walkShadowBounds(water.uniforms.sun.value):null;
    const target=fit?.center??controls.target;
    const span=mode==='slice'?48:Math.min(155,Math.max(18,controls.getDistance()*.92));
    const width=fit?.width??span,height=fit?.height??span;
    sun.position.copy(water.uniforms.sun.value).multiplyScalar(225).add(target);
    sun.target.position.copy(target);
    if(walk)sun.shadow.camera.up.copy(fit.up);
    else sun.shadow.camera.up.set(0,1,0);
    Object.assign(sun.shadow.camera,{left:-width,right:width,top:height,bottom:-height,near:1,far:470});
    sun.shadow.camera.updateProjectionMatrix();
    renderer.shadowMap.needsUpdate=true;
    lastShadow=target.clone();
  }
  function setMode(value,d,p,vantage=''){
    mode=value;cut=d;focus=p;
    controls.enabled=mode!=='walk';
    const slice=mode==='slice',walk=mode==='walk';
    root.userData.surfaces.section(slice);
    lifts.mode(slice,d);
    controls.maxPolarAngle=slice?Math.PI*.48:Math.PI*.97;
    camera.near=walk?.048:.17;camera.fov=walk?69:42;
    camera.updateProjectionMatrix();
    shell.hull.visible=shell.upper.visible=!slice;
    houses.top.visible=!slice;
    for(const part of finish){
      part.cut.visible=!slice||part.d===d;
      part.top.visible=!slice;
    }
    houses.cut.visible=!slice||d==='boat';
    shell.rails.forEach((o,i)=>o.visible=!slice||levels.indexOf(d)>=i+8);
    water.ocean.visible=!slice&&mode!=='dock';water.sky.visible=!slice&&mode!=='dock';
    scene.background=mode==='dock'?new T.Color(0x283f50):slice?new T.Color(0x122939):null;
    for(const {level,deck,walls} of levels3d){
      deck.visible=!slice||level===levels.indexOf(d);
      walls.visible=deck.visible;
    }
    if(!walk){
      controls.enableDamping=false;controls.update();
      if(slice){
        controls.target.copy(world([p.x,p.y,p.z]));
        camera.position.copy(controls.target).add(new T.Vector3(-4,26,17));
      }else if(mode==='dock'){
        const [centre,wing]=model.houses.tankTop.drive.driveLines;
        controls.target.copy(world([(centre.from[0]+wing.from[0])/2,0,wing.from[2]+1.347]));
        camera.position.copy(controls.target).addScaledVector(new T.Vector3(-.91,-.108,.405),Math.max(22,30/camera.aspect));
      }else if(vantage){
        const {bow,centre,draft}=shellMarks(model.ports);
        const width=shellBreadth(bow,deckZ('C',bow));
        const bridge=model.moorings.bridge;
        const [fx,,fz]=flueCentre(model.funnels.stack[3]);
        const views={
          funnels:[[fx-8,fz+.6,0],[fx+19,fz+5.7,30]],
          docking:[[bridge.end+.45,bridge.z-.91,0],[bridge.end-14,bridge.z+8.8,15]],
          subsea:[[4,draft-5.6,0],[-19,draft-8.8,11]],
          launch:[[centre+67,27,0],[X_BOW+50,draft+2.43,108]],
          profile:[[centre-2,29,0],[centre-2,29,Math.max(125,385/camera.aspect)]],
          top:[[centre-2,26,0],[centre-2,Math.max(162,392/camera.aspect),.02]],
          forecastle:[[X_BOW-11,22,0],[X_BOW+14,25.2,29]],
          anchor:[[model.groundTackle.sides[0].x,model.groundTackle.sides[0].z,2],[X_BOW+.63,19.6,9.24]],
          bowname:[[bow,deckZ('C',bow)+.32,width],[bow+3,deckZ('C',bow)-.514,width+8]],
          sternname:[[X_STERN+1.94,deckZ('C',X_STERN)+.1,0],[X_STERN-7.43,17.05,0]],
          load:[[centre+.23,draft+.2,shellBreadth(centre,draft)],[centre+.2,draft+.25,17.52]],
          boats:[[model.funnels.stack[2].x,28,8],[model.funnels.stack[2].x+23,37.52,31.6]]
        };
        const [target,pos]=views[vantage]??views.launch;
        controls.target.fromArray(target);
        controls.maxDistance=Math.max(580,600/camera.aspect);
        camera.position.fromArray(pos);
        if(camera.aspect<1.37&&!['top','profile'].includes(vantage))
          camera.position.sub(controls.target).multiplyScalar(1.37/camera.aspect).add(controls.target);
      }else{
        // Aim forward of midships to balance the bow's perspective.
        controls.target.set(SHIP.lengthBP*.594,23,0);
        const dist=Math.max(181,385/camera.aspect);
        controls.maxDistance=Math.max(580,dist*1.3);
        camera.position.copy(controls.target).addScaledVector(new T.Vector3(.49,.145,.86).normalize(),dist);
      }
      controls.update();controls.enableDamping=true;
    }
    lighting(time);
  }
  function look(p,heading,pitch,eyeZ=p.z+eyeHeight){
    cut=p.d;
    doors.aim(heading);
    camera.position.set(p.x,eyeZ,-p.y);
    camera.rotation.order='YXZ';
    camera.rotation.set(pitch,heading-Math.PI/2,0,'YXZ');
    body.look();
    light.position.copy(camera.position);light.position.y+=.17;
    const local=[];
    for(const lamp of lamps){
      if(lamp.d!==p.d)continue;
      const r=lamp.r;
      if(p.x<r.a-.25||p.x>r.b+.25||p.y<r.lo-.25||p.y>r.hi+.25)continue;
      const gap=Math.hypot(lamp.x-p.x,lamp.y-p.y);
      if(gap<8)local.push({lamp,gap});
    }
    local.sort((a,b)=>a.gap-b.gap);
    for(let i=0;i<bulbs.length;i++){
      const q=local[i],l=bulbs[i];
      if(!q){l.intensity=0;l.userData.power=0;continue;}
      l.userData.room=q.lamp.r.id;
      l.position.set(q.lamp.x,q.lamp.z,-q.lamp.y);
      const fade=Math.max(0,1-(q.gap/3.2)**2);
      l.userData.power=q.lamp.watts*(p.d==='tankTop'?.76:time===2?.41:.32)*fade*fade;
    }
    // No headlight below decks. Leave a small navigation fill in
    // unlit spaces, fading it out completely on the tank top.
    light.intensity=p.d==='tankTop'?0:local.length?.12:.45;
  }
  function render(t,freeze=false,flood=null,remoteLens=false){
    if(mode!=='walk'&&!freeze)controls.update();
    // Every shared dial follows ship time, including seeks and the midnight rollover.
    if(mode==='walk'||mode==='slice')setClocks(flood?.collision?flood.pose?.time:null);
    const {changed,stamp}=body.afloat(flood?.pose,mode);
    if(changed)lastShadow=null;
    // Keep depth precision across a ship-length orbit. The conservative
    // exterior box excludes neither the mastheads nor the docking bridge.
    const {x,y,z}=camera.position;
    const separation=Math.hypot(Math.max(0,-14-x,x-279),Math.max(0,-3-y,y-68),Math.max(0,Math.abs(z)-23));
    const waterLimit=mode==='outside'||(remoteLens&&water.ocean.visible)?Math.abs(y-SHIP.draft)*.64:16;
    // Long lenses in the photo study can stand hundreds of metres off
    // the hull. Keep the walk near plane only for eyes aboard the ship.
    const near=mode==='outside'&&Math.abs(y-SHIP.draft)<1.4?.046:remoteLens?Math.max(.084,Math.min(9,waterLimit,separation*.33)):mode==='walk'?.084:Math.max(.17,Math.min(16,waterLimit,separation*.33));
    if(camera.near!==near){camera.near=near;camera.updateProjectionMatrix();}
    const room=mode==='walk'?roomAt(model,cut,x,-z):null;
    if(furniture.refresh(mode,cut,camera.position,room))lastShadow=null;
    if(period.refresh(mode,cut,camera.position))lastShadow=null;
    if(mode==='walk')flood?.approachDoors?.(camera,t);
    water.boundary(root,mode==='walk'||mode==='outside'?flood:null);
    doors.refresh(mode,camera.position,t,room);
    propulsion.render(mode,cut,camera);
    if(!installed&&propulsion.assembly){
      field.install(propulsion.assembly.root);installed=true;
    }
    const working=mode==='walk'&&y<14||mode==='slice'&&cut==='tankTop';
    firing.update(propulsion.clock,flood,working);
    // A visitor can see a fire through a throat or from a side alley.
    // Keep the nearest forward-facing bank for the single shimmer plane.
    const rows=working&&mode==='walk'&&cut==='tankTop'?firing.watch.aisles.filter(
      a=>a.s*(x-a.x)>-.1&&a.s*(x-a.limit)<7.5):[];
    const row=rows.sort((a,b)=>Math.abs(x-a.x)-Math.abs(x-b.x))[0];
    const pose=flood?.pose;
    const power=flood?.collision&&pose.time>=structuralFailure?0:1;
    field.power(power);
    const sea=palette.sideGlass.userData.seaLine;
    if(mode==='walk'&&pose)sea.set(pose.sx,-pose.sy,pose.d-mid*pose.sx);
    else sea.set(0,0,mode==='outside'||mode==='walk'?SHIP.draft:-100);
    const {dark}=firing.watch.state;
    field.fire(working?firing.watch.aisles:[],dark);
    if(dark)palette.sectionFiveLamp.color.setHex(0x352f29);
    else palette.sectionFiveLamp.color.copy(palette.light.color);
    for(const l of bulbs)l.intensity=!power||dark&&l.userData.room==='boiler-room-5'?0:l.userData.power;
    exhaust.update(propulsion.clock,mode,camera,water,flood,rows);
    shadow();water.update(t,camera,flood?.pose?null:propulsion.clock,flood?.pose?.time??propulsion.clock.elapsed);
    lightDecks(time,mode,el.height,power);
    // Refresh the cached reflection at a lower cadence for moving smoke.
    water.mirror(renderer,scene,camera,water.ocean,water.sky,mode==='outside',stamp??Math.floor(propulsion.clock.elapsed*3));
    field.exposure(mode==='outside'?flood?.seaHistory?.():null,flood?.contact?.texture);
    field.wetting(mode==='walk'?flood?.wetting:null);
    reflectCabin(camera,mode==='walk'&&detailed?cut:null,t);
    flood?.reflect(camera,renderer,scene);
    if(palette.bathWater)palette.bathWater.uniforms.time.value=t;
    const interior=mode==='walk'&&flood&&flood.immersion?.(camera);
    if(interior&&y<interior+camera.near*2){
      subsea??=submergedView(renderer,water);
      subsea(scene,camera,t,flood,interior,detailed?()=>lens.render(flood,row,propulsion.clock.elapsed):null);
    }else if(mode==='outside'&&water.ocean.visible&&y<SHIP.draft+1.25){
      subsea??=submergedView(renderer,water);
      subsea(scene,camera,t,null,0,pose?()=>water.afloat(renderer,camera,exhaust.mesh,flood,root):null);
    }else if(mode==='outside'&&pose&&water.ocean.visible)water.afloat(renderer,camera,exhaust.mesh,flood,root);
    else if(detailed&&mode!=='outside')lens.render(flood,row,propulsion.clock.elapsed);
    else{
      renderer.render(scene,camera);
      flood?.draw(renderer,camera);
    }
  }
  return {period,doors,firing,waterPlans:model.houses,scene,renderer,root,camera,water,palette,controls,levels3d,shell,lamps,lighting,look,render,setMode,propulsion,fittings:furniture,lifts,
    quality(){detailed=!detailed&&!!lens;return detailed;},
    get state(){return {mode,time,focus,cut,detailed,enhanced:!!lens};}};
}
