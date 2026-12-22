import {flights} from './flights.js';
import {watchPoints} from './rigging.js';
import {levels} from '../ship/envelope.js';
import {roomAt} from './assembly.js';
import {axisPoint} from '../ship/partitions.js';

export const floorTitle=d=>({lookout:'Foremast',boat:'Boat deck',orlop:'Orlop deck',lowerOrlop:'Lower orlop',tankTop:'Tank top'})[d]??d+' deck';
const titles={grand:'Grand Staircase',aftGrand:'Aft Grand Staircase',second:'Second class, forward',aftSecond:'Second class, aft','aft-third':'Third class, aft','forward-third':'Third class, forward'};
export function climbTitle(c,model){
  if(c.name==='engine-gallery')return 'Engineers’ casing stair · trial';
  if(c.name==='port-g')return model.port.title;
  return titles[c.name]??model.runs.find(q=>q.id===c.name)?.title??c.name;
}
export function destinations(model,nav){
  const list=[];
  function add(id,name,d,x,y,heading=0,pitch=-.08,group='On deck',featured=false){
    const p=nav.nearest(d,x,y,4);
    if(!p)return;
    list.push({id,name,d,heading,pitch,p,group,featured});
  }
  const floor=d=>model.ship.floors.find(f=>f.d===d);
  const forward=floor('B').strips.at(-1),aft=floor('B').strips[0];
  add('bow','Forecastle','B',forward.b-19.19,-3.11,.369,-.087,'On deck',true);
  add('ice-deck','Forward well deck','C',209.95,-8,-.44,-.24,'On deck',true);
  add('stern','Poop deck','B',aft.a+3.478,-2.31,.18,.071,'On deck',true);
  if(model.moorings){
    const {bridge:q,anchor}=model.moorings;
    add('docking','Docking bridge','B',q.a+.342,-.791,.579,-.159);
    add('anchor','Reserve anchor','B',anchor.pivot+.372,-2.729,.856,-.39);
    add('foremast','Foremast','B',forward.a+8.933,4.331,-2.69,.082);
  }
  if(model.poles){
    const {top,base}=watchPoints(model);
    add('ladder','Foremast ladder','C',...base,Math.PI,.165,'On watch');
    list.push({id:'lookout',name:'Crow’s nest',d:'lookout',p:top,heading:.083,pitch:-.461,group:'On watch'});
  }
  for(const q of model.cargo?.hatches??[]){
    if(!q.upper||q.y<0)continue;
    const d=q.n===4?'A':q.n===6?'B':q.d;
    const views={
      1:[5.473,-3.403,2.764],2:[-4.445,5.636,-.659],3:[5.167,-7.545,2.391],
      4:[12.53,2.308,3.119],5:[-5.823,-6.78,.51],6:[-10.35,3.42,-.154]
    };
    const [a,b,h]=views[q.n];
    add('cargo-'+q.n,['','No. 1 · Forecastle hatch','No. 2 · Forward well','No. 3 · Electric cranes',
      'No. 4 · Promenade cranes','No. 5 · After well','No. 6 · Poop cranes'][q.n],d,q.x+a,q.y+b,h,q.n===1?-.13:.025,'Cargo handling');
  }
  const boat=floor('boat').strips[1],centre=(boat.a+boat.b)/2;
  add('boat','Boat deck','boat',boat.b-8,9.08,Math.PI-.18,-.055,'On deck',true);
  for(const v of model.boats??[]){
    if(v.placement==='roof')continue;
    const label=v.kind==='lifeboat'?'Lifeboat':v.kind==='cutter'?'Emergency cutter':'Collapsible';
    add('boat-'+v.id,label+' '+v.id,'boat',v.x-4.3,9.4*v.side,.58*v.side,.022,'Boats');
  }
  add('stacks','Funnels','boat',centre,-8,.19,.12);
  const houses=model.houses?.boat;
  if(houses){
    const wheel=houses.quarters.wheel,lounge=houses.loungeRoof;
    add('bridge','Bridge','boat',wheel.b+.32,-2.95,.89,-.096);
    add('wheelhouse','Wheelhouse','boat',wheel.a+.74,0,0,0);
    if(houses.compassTop){
      const top=houses.compassTop;
      add('compass',top.name,'boat',top.a+.29,top.y-.27,.46,-.26);
    }
    add('lounge-roof','Lounge roof','boat',lounge.a+3.1,4.86,-.29,.084);
    add('smoking-roof','Smoking room roof','boat',houses.smokeRoof.a+1.3,-4.03,-.12,.065);
    add('dome','Grand Staircase dome','boat',houses.grand.a+1.78,-3.58,.59,.19);
  }
  add('promenade','Promenade','A',centre,11.35,0,-.025,'On deck',true);
  if(model.houses?.E?.road){
    const {start,lane}=model.houses.E.road;
    add('scotland-road','Scotland Road','E',start-1,lane-1.265,.012,-.016,'Working passage',true);
    const engine=floor('E').holes.find(t=>t.name==='engine casing');
    add('machinery-passage','Along the engine casing','E',engine.a-2,engine.hi+1.103,.026,-.051,'Working passage');
  }
  const lower=model.houses?.G;
  if(lower?.court)add('gallery','Squash gallery','F',lower.back+.244,lower.court.lo+.782,.291,-.274,'Sport',true);
  const interiors={
    'a-corridor-from-forward-first-class-entrance-toward-lounge':[.934,.5,Math.PI,.28],
    'a-lounge':[.33,.42,.31,0],'a-smoke':[.49,.386,2.25,.01],
    'a-reading':[.561,.114,1.965,-.012],'a-palm-port':[.123,.24,.496,-.061],
    'a-palm-starboard':[.869,.78,-2.48,-.052]
  };
  for(const plan of Object.values(model.houses??{})){
    const doors=plan.openings.filter(q=>q.type==='door');
    for(const r of plan.rooms){
      if(r.noWalls&&!r.zone||r.parent||r.id==='boat-wheelhouse')continue;
      const portals=doors.filter(q=>q.shared?.includes(r.id));
      if(!portals.length&&!r.view)continue;
      let best;
      const offer=(x,y)=>{
        const p=nav.at(x,y,r.d);
        if(!p||nav.reason(p)||roomAt(model,r.d,x,y)!==r)return;
        const score=Math.hypot(r.x-x,r.y-y);
        if(best&&best.score>=score)return;
        const focus=r.furnishings?.[0];
        const u=focus&&score<3?r.x*.57+focus.x*.43:r.x;
        const v=focus&&score<3?r.y*.57+focus.y*.43:r.y;
        const heading=Math.atan2(v-y,u-x);
        best={score,p,heading,pitch:-Math.min(.39,Math.atan2(.62,score+.31))};
      };
      for(const o of portals){
        const [x,y]=axisPoint(o.axis,o.centre,o.k);
        for(const sign of [-1,1])offer(x+(o.axis==='Y'?sign*.31:0),y+(o.axis==='X'?sign*.31:0));
      }
      const view=interiors[r.id]??r.view;
      if(view){
        const [u,v,heading,pitch]=view;
        const p=nav.nearest(r.d,r.a+r.w*u,r.lo+r.h*v,.56);
        if(p&&roomAt(model,r.d,p.x,p.y)===r)best={p,heading,pitch};
      }
      if(!best)continue;
      list.push({...best,id:r.id,name:r.displayName??r.name,d:r.d,group:floorTitle(r.d)+' · Rooms',room:r});
    }
  }
  for(const fidley of model.fidleys??[])for(const down of [false,true]){
    const [x,y,z]=down?fidley.head:fidley.foot,d=down?'boat':'E',to=down?'E':'boat';
    const p=nav.at(x,y,d);
    if(!p||Math.abs(p.z-z)>.035||nav.reason(p))throw Error(fidley.id+' lost '+d+' approach');
    list.push({id:fidley.id+(down?'-boat':''),name:'Fidley '+fidley.room+' · '+(down?'down':'up'),d,to,p,
      heading:-Math.PI/2,pitch:down?-.58:.03,group:'Boiler escape ladders · upper trial',fidley,down});
  }
  for(const spiral of model.houses?.tankTop?.runs??[]){
    for(const down of [false,true]){
      const [x,y]=down?spiral.head:spiral.foot,d=down?'D':'tankTop';
      const name='Firemen’s spiral '+(down?'down':'up')+' · '+(spiral.s>0?'port':'starboard');
      list.push({id:spiral.id+(down?'-D':''),name,d,to:down?'tankTop':'D',p:nav.at(x,y,d),
        heading:spiral.s*(down?-2.622:1.84),pitch:down?-.986:.266,group:'Firemen’s stairways',spiral,winder:spiral,down});
    }
    for(const gate of spiral.gates??[]){
      const {id,d,foot:[x,y]}=gate,p=nav.at(x,y,d);
      if(!p||nav.reason(p))throw Error('Winder exit blocked at '+id);
      list.push({id,d,p,heading:Math.PI+gate.theta*gate.s,pitch:-.315,winder:spiral,
        name:'Firemen’s spiral '+d+' · '+(gate.s>0?'port':'starboard')+' trial',group:'Firemen’s stairways'});
    }
  }
  for(const c of flights(model)){
    const t=c.flights[0],[x,y]=t.start,[u,v]=t.finish;
    const angle=Math.atan2(v-y,u-x);
    const id=c.name+'-'+c.from;
    const key=c.name==='forward-third'?id+(y>0?'-p':'-s'):id;
    const main=!!titles[c.name],featured=['grand-A','aftGrand-B','second-g-G','stewards-D-E'].includes(id);
    const name=climbTitle(c,model);
    const group=main?'Passenger stairs':'Working stair trial';
    const anchor=nav.nearest(c.from,x-.46*Math.cos(angle),y-.46*Math.sin(angle),.25);
    if(!anchor)continue;
    let p=anchor;
    for(let i=0;i<(main?14:5);i++){
      const next=nav.move(p,-.19*Math.cos(angle),-.19*Math.sin(angle),false);
      if(next.kind!=='floor'||Math.hypot(next.x-p.x,next.y-p.y)<.185)break;
      p=next;
    }
    list.push({id:key,name,d:c.from,to:c.to,heading:angle,pitch:main?.062:.19,p,group,featured,climb:c});
  }
  for(const d of levels){
    if(d==='boat'&&houses){
      add('level-boat',floorTitle(d),d,houses.grand.x,-9.04,Math.PI,-.04,'By deck');
      continue;
    }
    const cell=model.net.cells.filter(c=>c.d===d).sort((a,b)=>b.area-a.area)[0];
    const x=(cell.x[0]+cell.x[1])/2;
    const best=cell.faces.filter(f=>f[0][0]<=x&&f[1][0]>=x).sort((a,b)=>(b[2][1]-b[0][1])-(a[2][1]-a[0][1]))[0]??cell.faces[0];
    add('level-'+d,floorTitle(d),d,x,(best[0][1]+best[2][1])/2,0,-.12,'By deck');
  }
  return list;
}
