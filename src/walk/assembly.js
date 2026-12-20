import {bilgeKeels} from '../ship/bilgeKeels.js';
import {endScreens} from '../ship/bridgeSide.js';
import {engineAccess,registerEngineAccess} from './engineStair.js';
import {liftBanks} from './lifts.js';
import {encloseStairs} from './stairHouses.js';
import {weatherLighting} from './weatherLights.js';
import {runnerJoins} from './passageTrim.js';
import {passages} from './passages.js';
import {doorStudy} from './doorStudy.js';
import {fidleyAxes,compileFidleys} from '../ship/fidley.js';
import {compileSteam,connectStacks,bunkers} from '../ship/steamPlant.js';
import {registerSteam} from './steam.js';
import {registerLower,landings} from './lowerWorks.js';
import {drive} from '../ship/drive.js';
import {registerDrive} from './drive.js';
import {registerRig} from './rigging.js';
import {mastAxes,standingRig} from '../ship/rigging.js';
import {groundTackle} from '../ship/hawse.js';
import {moorings} from '../ship/mooring.js';
import {registerMoorings} from './mooring.js';
import {deckGear} from '../ship/cargo.js';
import {registerHolds} from './electric.js';
import {registerCargo} from './cargo.js';
import {acceptedAccess} from '../ship/acceptedAccess.js';
import {navigation} from './navigation.js';
import {poolPosts,poolRailLines,railRadius,railOverhang} from '../ship/bathFloors.js';
import {boundaries,registerStructure,height} from './structure.js';
import {sidelights} from '../ship/sidelights.js';
import {sideDoors} from '../ship/sideDoors.js';
import {currentFrame} from '../../alignment/published-electric.mjs';
import {funnelPlan} from '../ship/funnelGuys.js';
import {lifeboats,boatMarks} from '../ship/lifeboats.js';
import {boatObstacles} from './boats.js';
import {promenades} from '../ship/weatherFront.js';
import {promenadeOutfit} from '../ship/promDeck.js';
import {entranceWells} from '../ship/entranceWells.js';
import {boatPlan} from '../ship/boatPlan.js';
import {grandFeatures,registerGrand} from './grand.js';
import {registerWeather} from './upperWorks.js';
import {middlePlan} from '../ship/middlePlan.js';
import {tankPlan} from '../ship/tankPlan.js';
import {holdPlan} from '../ship/holds.js';
import {lowerPlan} from '../ship/lowerPlan.js';
import {middleLights} from '../ship/bathFloors.js';
import {mainPlan} from '../ship/mainPlan.js';
import {saloonPlan} from '../ship/saloonPlan.js';
import {upperPlan} from '../ship/upperPlan.js';
import {bridgePlan} from '../ship/bridgePlan.js';
import {promenadePlan} from '../ship/promenadePlan.js';
import {partitionBarriers,ceilingAt} from './joinery.js';
import {outfit} from '../ship/furniture.js';
import {inside} from '../ship/partitions.js';
import {LayoutConflict} from '../ship/relativeLayout.js';

export function roomAt(model,d,x,y){
  const rooms=model.houses?.[d]?.rooms;
  if(!rooms)return;
  let best;
  for(const r of rooms){
    if((r.noWalls&&!r.zone&&r.id!=='navigation-bridge')||x<r.a||x>r.b||y<r.lo||y>r.hi)continue;
    if(!inside([x,y],r.ring))continue;
    if(!best||r.parent===best.id||r.w*r.h<best.w*best.h)best=r;
  }
  return best;
}

export function fitOut(model,nav,plan){
  const base=(r,x,y)=>height(model,r.d,x,y)+(r.floorRise??0);
  const result=outfit(plan,r=>ceilingAt(model,r,r.x,r.y)-base(r,r.x,r.y));
  for(const q of result.conflicts){
    const parent=plan.ids.get(q.path.split('/')[1]);
    if(parent&&(parent.period||parent.gym||parent.parisien||parent.photoFit||parent.browne||
      parent.forwardPair||parent.single||parent.tandem||parent.taperBed||parent.upperTriple||parent.girders||
      parent.id==='f-turkish-cooling'))throw new LayoutConflict(q.path,q.axis,q.reason);
  }
  for(const q of result.items){
    const r=plan.ids.get(q.parent);
    q.z=base(r,q.x,q.y);
    for(const [x,y] of [...q.ring,[q.x,q.y]]){
      const p=nav.at(x,y,r.d);
      if(!p||Math.abs(q.z-p.z)>.1)throw new LayoutConflict(q.id,'Z','No support under fitting');
      if(ceilingAt(model,r,x,y)<q.z+q.height+.105)throw new LayoutConflict(q.id,'Z','Hits ceiling');
    }
    nav.solid(q,q.z,q.z+q.height,q.id);
  }
  plan.outfit=result;
}

export async function compileWalk(spec,progress=()=>{}){
  const signed=await acceptedAccess(spec);
  const axes=fidleyAxes(signed);
  const boat=boatPlan(signed,undefined,axes);
  const model=entranceWells(signed,boat);
  model.ports=sidelights();
  model.weather=promenades(model);
  model.poles=mastAxes(model);
  model.houses={boat};
  model.houses.A=promenadePlan(model);
  model.houses.B=bridgePlan(model);
  const strip=model.ship.floors.find(f=>f.d==='B').strips.find(q=>q.name==='Bridge deck');
  model.weather.ends=endScreens(model.houses.B,strip,model.weather.A);
  model.houses.C=upperPlan(model,model.ports);
  model.houses.D=saloonPlan(model,model.houses.C.lights.all);
  model.houses.E=mainPlan(model,model.houses.D.lights.all);
  const lights=model.houses.E.lights;
  model.gangways=sideDoors({...model,ports:lights.all},currentFrame);
  for(const s of ['port','starboard']){
    const entry=model.houses.D.ids.get('d-entry-'+s);
    entry.sideDoors=model.gangways.doors.filter(t=>t.id.startsWith('first-'+s+'-'));
  }
  lights.all=lights.all.filter(t=>!model.gangways.superseded.includes(t));
  lights.retired.push(...model.gangways.superseded);
  model.ports=middleLights(lights.all);
  model.houses.F=middlePlan(model);
  model.houses.G=lowerPlan(model);
  model.houses.orlop=holdPlan(model,'orlop');
  model.houses.lowerOrlop=holdPlan(model,'lowerOrlop');
  model.houses.tankTop=tankPlan(model);
  const {edge,depth}=model.houses.boat.quarters;
  const tank=model.houses.tankTop;
  const flat=id=>model.houses.orlop.reserved.find(t=>t.observation.id===id).observation;
  const cool=flat('orlop-co2-room'),pump=flat('orlop-brine-pump');
  const returns=model.houses.G.rooms.find(t=>t.id==='g-brine-tank');
  tank.coldSources={cool,pump,returns:{x:returns.x,y:returns.y},L:tank.div.L,K:tank.div.K,
    ceiling:height(model,'G',cool.x,cool.y)};
  tank.drive=drive(tank);
  tank.plant=compileSteam(model,tank);
  tank.bunkers=bunkers(model,tank);
  model.boats=lifeboats(boatMarks(model),{edge:model.weather.width,roofWidth:edge,roofRise:depth});
  model.funnels=funnelPlan(model.houses.boat,undefined,model.weather.boat.inner,model.boats);
  connectStacks(model,tank.plant);
  model.fidleys=compileFidleys(model,axes);
  await progress(42,'Indexing the walking surfaces…');
  model.engineStair=engineAccess(model);
  landings(model);
  const nav=navigation(model),panels=boundaries(model);
  registerStructure(model,nav,panels);
  encloseStairs(model,nav);
  for(const t of model.fidleys)for(const f of [t.floors[0],t.floors.at(-1)]){
    // The far side of each door must be a real, walkable grating.
    const {a,b,lo,hi,d,z}=f;
    nav.surface([[a,lo],[b,lo],[b,hi],[a,hi]],d,'floor',t.id,z);
  }
  registerLower(model,nav);
  registerSteam(model,nav);
  registerDrive(model,nav,panels);
  registerEngineAccess(model,nav);
  const {court}=model.houses.G;
  nav.surface(court.ring,'G','floor',court.id,court.z);
  const {pool}=model.baths;
  nav.solid(pool,pool.bottom-.09,Math.max(...pool.rim)+.95,pool.name);
  for(const casing of model.houses.F.ids.get('f-swimming').returns)
    nav.solid(casing,height(model,'F',casing.a),height(model,'E',casing.b),'F/swimming/return');
  for(const {x,y,radius} of poolPosts(pool))
    nav.barrier([x,y],[x,y],height(model,'F',x,y),height(model,'E',x,y),'F/swimming/post',2*radius);
  for(const y of Object.values(poolRailLines(pool)))
    nav.barrier([pool.a-railOverhang,y],[pool.b+railOverhang,y],Math.min(...pool.rim),Math.max(...pool.rim)+.98,'F/swimming/rail',railRadius*2);
  model.cargo=deckGear(model);
  registerCargo(model,nav);
  registerHolds(model,nav);
  model.moorings=moorings(model.ship,model.cargo);
  model.bilgeKeels=bilgeKeels();
  model.groundTackle=groundTackle(model.moorings,model.ports);
  registerMoorings(model,nav);
  for(const {x,z,side,axis,rim,path} of model.groundTackle.sides){
    const lip=rim(.76,-.224),ys=lip.map(t=>Math.abs(t[1]));
    const y=side*(Math.min(...ys)+Math.max(...ys))*.5;
    nav.barrier([x-.41,y+.142*side],[x+.41,y-.142*side],z-.72,z+.74,path,.472);
    nav.barrier([x,y],axis,z,axis[2]-.1,path,.691);
  }
  model.rig=standingRig(model);
  model.weatherLights=weatherLighting(model);
  registerRig(model,nav);
  boatObstacles(model,nav);
  registerWeather(model,nav);
  for(const t of model.weather.ends)for(const sign of [-1,1]){
    const samples=[...t.posts];
    if(t.front)samples.push(t.pipe);
    for(const x of samples){
      const pipe=x===t.pipe;
      const y=sign*(t.width(x)-(pipe?.132:.082)),z=height(model,'B',x,y);
      nav.barrier([x,y],[x,y],z,height(model,'A',x,y),t.id+(pipe?'/pipe':'/post'),.138);
    }
  }
  for(const plan of Object.values(model.houses))if(plan.d!=='boat')partitionBarriers(model,nav,plan);
  model.halls=grandFeatures(model);
  registerGrand(model,nav);
  for(const {id,foot,head} of model.funnels.stays){
    for(let i=0;i<5;i++){
      const point=j=>foot.map((v,k)=>v+(head[k]-v)*(j*.54)/(head[2]-foot[2]));
      const a=point(i),b=point(i+1);
      nav.barrier(a,b,a[2],b[2],id,.065);
    }
  }
  for(const plan of Object.values(model.houses))fitOut(model,nav,plan);
  const deck=mappedPromenade(model,nav);
  model.promDeck=deck;
  model.doors=doorStudy(model,nav);
  model.lifts=liftBanks(model,nav);
  for(const plan of Object.values(model.houses)){
    plan.alleyFinishes=passages(nav,plan);
    plan.runnerJoins=runnerJoins(plan,nav);
  }
  return {model,nav,panels};
}

function mappedPromenade(m,nav){
  const deck=promenadeOutfit(m);
  for(const d of ['A','B','boat'])m.houses[d].weatherFittings=deck.items.filter(t=>t.d===d);
  for(const q of deck.items){
    q.z=height(m,q.d,q.x,q.y)+(q.floorRise??0);
    for(const [x,y] of [...q.ring,[q.x,q.y]]){
      const floor=nav.at(x,y,q.d);
      if(!floor||Math.abs(floor.z-q.z)>.08)throw new LayoutConflict(q.id,'Z','Weather fitting lacks a floor');
      const hit=nav.blocked(x,y,q.z,.08,.018,q.height);
      if(hit)throw new LayoutConflict(q.id,'XY','Intersects '+hit);
    }
    nav.solid(q,q.z,q.z+q.height,q.id);
  }
  for(const {x,y,id} of deck.posts){
    const foot=nav.at(x,y,'A'),cap=nav.at(x,y,'boat');
    if(!foot||!cap)throw new LayoutConflict(id,'Z','Missing floor or roof');
    nav.barrier([x,y],[x,y],foot.z,cap.z,id,.089);
  }
  return deck;
}
