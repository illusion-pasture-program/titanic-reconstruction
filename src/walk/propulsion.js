import {turnScrews} from './screws.js';
import * as T from 'three';
import {engineClock,replayPropulsion} from '../ship/engineMotion.js';
import {steamCircuit} from '../ship/steamCircuit.js';
import {batch,plantPalette,turn,up,add} from './plantParts.js';
import {crankWorks} from './crankWorks.js';
import {galleries,drivingStand,treadMaterial} from './startingPlatform.js';
import {regulators,pipework,processGear,auxiliaries} from './engineServices.js';
import {returnPlant} from './returnPlant.js';
import {engineStatics} from './drive.js';
import {refrigeration} from './refrigeration.js';
import {thrustWorks} from './thrust.js';
import {parsonsWorks} from './parsons.js';

export function enginePendants(tank){
  const {room}=tank.drive,r=tank.ids.get('reciprocating-engine-room'),list=[];
  for(const s of [-1,1])for(const [x,v,h,z] of [
    [room.aft-2.77,1.417,room.mid-.274,room.mid],[room.aft-7.085,1.456,room.mid-.338,room.mid],
    [room.fwd-1.632,1.282,room.upper-2.91,room.upper],[room.fwd-5.789,1.22,room.upper-1.267,room.upper],
    [room.fwd-10.274,1.235,room.upper-.674,room.upper],[room.L+2.367,1.059,room.upper-.914,room.upper],
    [room.L+4.198,8.343,room.mid-.71,room.mid+1.818],[room.aft,9.408,room.mid-.496,room.mid+1.818],
    [room.fwd,8.915,room.mid-.78,room.mid+1.818]]){
    list.push({x,y:s*v,z:h-.17,mount:z,watts:7.9,r,d:'tankTop'});
  }
  return list;
}

export function engineAssembly(parent,tank,base,clock,study=false){
  const root=new T.Group();root.name='Main propulsion';parent.add(root);
  const palette=plantPalette(base);palette.tread=treadMaterial();
  const d=tank.drive,{room}=d;
  const circuit=steamCircuit(d,tank.plant);
  const engines=room.banks.map((bank,i)=>crankWorks(root,palette,bank,clock.wings[i],study));
  const platforms=batch(root,palette,'Inspection galleries',b=>galleries(b,room));
  const controls=drivingStand(root,palette,room,clock);
  const pumps=auxiliaries(root,palette,d,clock);
  const recovery=returnPlant(root,palette,d,circuit,clock);
  const turbine=parsonsWorks(root,palette,d,clock,study);
  const thrust=thrustWorks(root,palette,d,clock);
  const cold=refrigeration(root,palette,d,clock);
  const housings=batch(root,palette,'Feed tanks and evaporators',b=>engineStatics(b,d));
  const throttles=regulators(root,palette,circuit,clock);
  const valves=batch(root,palette,'Stop valves and feed heaters',b=>processGear(b,circuit,room));
  const aft=batch(root,palette,'Turbine room connections',b=>pipework(b,circuit.paths.filter(p=>
    Math.max(...p.points.map(q=>q[0]))<=room.L)));
  const pipes=batch(root,palette,'Steam and water connections',b=>pipework(b,circuit.paths.filter(p=>!p.line&&!p.label.startsWith('tank-boiler-')&&Math.min(...p.points.map(q=>q[0]))<room.K+1)));
  const forward=batch(root,palette,'Boiler branches',b=>pipework(b,circuit.paths.filter(p=>!p.line)));
  const lights=[];
  const lamps=batch(root,palette,'Lighting pendants',b=>{
    for(const lamp of enginePendants(tank)){
      const {x,y,mount:z}=lamp,h=lamp.z+.17;
      const p=[x,y,h];
      turn(b,'blued',p,up,0,z-h,.014,.014,6);
      turn(b,'brass',p,up,0,.103,.067,.058,12);
      turn(b,'casting',p,up,-.084,.105,.187,.061,16);
      turn(b,'light',p,up,-.218,.134,.066,.089,16);
      turn(b,'light',p,up,-.254,.036,.039,.066,16);
      lights.push(add(p,up,-.329));
    }
  });
  function update(){
    for(const e of engines)if(e.root.visible)e.refresh();
    throttles.refresh();controls.refresh();pumps.refresh();recovery.refresh();turbine.refresh();thrust.refresh();cold.refresh();
  }
  return {root,engines,platforms,controls,throttles,pumps,recovery,turbine,thrust,cold,aft,housings,lights,lamps,pipes,forward,valves,circuit,palette,update};
}
export function runningPlant(root,model,palette,rotors){
  const tank=model.houses.tankTop,clock=engineClock();
  const {room}=tank.drive;
  let gear;
  function render(mode,cut,camera,flood){
    const systems=flood?.pose?.systems;
    if(flood?.collision)replayPropulsion(clock,flood.idleSeconds?flood.pose.time+flood.idleSeconds%60:flood.pose.time);
    if(systems){
      const before=(Math.min(0,flood.pose.time)+(flood.idleSeconds||0))*.64;
      clock.aux=(systems.phase+before)*Math.PI*2;
      clock.coldPhase=(systems.coldPhase+before)*Math.PI*2;
      clock.feed.forEach((pair,i)=>{
        if(pair.running)pair.phase=clock.aux+i*Math.PI/2;
      });
    }else clock.coldPhase=undefined;
    turnScrews(rotors,clock);
    const {x,y}=camera.position;
    const visible=mode==='slice'?cut==='tankTop':mode==='walk'&&y<24&&x>room.L-51&&x<room.K+122;
    if(!visible){if(gear)gear.root.visible=false;return;}
    gear??=engineAssembly(root,tank,palette,clock);
    gear.root.visible=true;gear.update();
  }
  return {clock,render,get assembly(){return gear;}};
}
