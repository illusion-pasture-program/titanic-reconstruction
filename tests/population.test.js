import * as T from 'three';
import {pedestrianFlow} from '../src/walk/crowd.js';
import {stairFeet,treadStep,levelFoot,landingFeet} from '../src/walk/footsteps.js';
import {sampleCircuit} from '../src/walk/morningStairs.js';
import {conversation} from '../src/walk/morningTables.js';
import {morningViews} from '../src/walk/morningViews.js';
import {boatCompany,boardingKnee} from '../src/walk/people.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import spec from '../data/evidence/reconcile-spec.json' with {type:'json'};
import records from '../data/evidence/complement.json' with {type:'json'};
import {compileWalk} from '../src/walk/assembly.js';
import {signature} from '../src/walk/routeGrid.js';
import {population} from '../src/walk/population.js';
import {sundayMorning,watchRound} from '../src/walk/sunday.js';
import {visitorSteps,yieldFeet} from '../src/walk/giveWay.js';
import {shieldDeckLamps} from '../src/walk/lampField.js';
import {warning} from '../src/ship/manoeuvre.js';
import {turnPlanner,steerTurn} from '../src/walk/routeTurns.js';
import {launchMinutes} from '../src/ship/evacuation.js';
import {doorTimeline,floodLayout} from '../src/ship/floodDoors.js';
import {levels} from '../src/ship/envelope.js';
import {boatPoint,boatStand,gunwaleDepth,gunwaleWidth,spareOars,davitFeet} from '../src/walk/boats.js';
import {dispatchPlan,passengerAt,guideAt,direction} from '../src/walk/dispatch.js';
import {boardPath} from '../src/walk/boarding.js';
import {alongside} from '../src/walk/launches.js';
import {height} from '../src/walk/structure.js';
import {embarkation} from '../src/walk/muster.js';
import {LayoutConflict} from '../src/ship/relativeLayout.js';
import {garment} from '../src/walk/figures.js';
import {longDress} from '../src/walk/drapery.js';
import {stockingSpan} from '../src/walk/stockings.js';

const cache=JSON.parse(gunzipSync(readFileSync('data/population.gz')));
const {model,panels,nav}=await compileWalk(spec);
const run={gates:doorTimeline(floodLayout(model,panels),'ship')};
const company=population(model,cache,{locate(){}},run,nav);

test('Sunday uses the ship’s roster, fitted seats and unobstructed walks without changing the evacuation',()=>{
  const before=company.people.map(p=>[p.startPoint.x,p.startPoint.y,p.depart,p.board,p.arrive]);
  const {assignments,seated,onFoot,sample,circuits}=sundayMorning(model,company,nav);
  assert.equal(circuits.length,7);
  for(const r of circuits){
    assert.equal(r.error,undefined,r.name);
    assert.ok(onFoot.filter(s=>s.journey===r).length>=3);
    assert.deepEqual(r.path.slice(0,4),r.path.slice(-4));
  }
  assert.equal(assignments.size,seated.length+onFoot.length);
  for(const shot of morningViews){
    const floor=nav.at(shot.x,shot.y,shot.d);
    assert.ok(floor&&!nav.reason(floor),shot.title);
  }
  const players=seated.filter(s=>s.game);
  const games=Object.values(Object.groupBy(players,s=>s.game.start));
  assert.ok(games.length>=4);
  for(const group of games){
    assert.deepEqual(group.map(s=>s.game.i).sort(),[0,1,2,3]);
    for(const {game,person} of group){
      assert.ok(!person.traits.child);
      assert.ok([game.x,game.y,game.z,...game.players].every(Number.isFinite));
    }
  }
  const talking=seated.filter(s=>s.partner);
  assert.ok(talking.length>=350);
  const byId=new Map(talking.map(s=>[s.person.id,s]));
  for(const a of talking){
    const b=byId.get(a.partner.id);
    assert.equal(b?.partner.id,a.person.id);
    assert.equal(b.partner.phase,a.partner.phase);
    assert.notEqual(a.partner.first,b.partner.first);
    for(let t=0;t<26;t+=.25)assert.equal(conversation(a,t).talk*conversation(b,t).talk,0);
  }
  assert.ok(onFoot.filter(s=>s.prop==='tray').length>=10);
  assert.ok(onFoot.filter(s=>s.mate&&s.person.traits.child&&s.mate.ticket===s.person.ticket).length>=8);
  for(const a of onFoot.filter(s=>s.mate?.traits.child&&!s.person.traits.child)){
    const b=assignments.get(a.mate);
    const half=(a.hi-a.lo)/a.speed+.68+a.pause;
    for(const leg of [2,3]){
      const t=leg*half-a.start+2;
      const adult=sample(a,t),child=sample(b,t);
      const lead=(adult.x-child.x)*Math.cos(adult.yaw);
      assert.ok(lead>.25&&lead<.36,'adult lead '+lead);
    }
  }
  const escorts=onFoot.filter(s=>s.escort);
  assert.ok(escorts.length>=10);
  for(const s of escorts){
    assert.equal(s.escort,assignments.get(s.mate).escort);
    assert.equal(s.person.ticket,s.mate.ticket);
    assert.ok(!s.person.traits.child);
  }
  assert.equal(new Set(seated.map(({place:q})=>[q.d,q.x,q.y].join())).size,seated.length);
  for(const p of assignments.keys())assert.equal(company.people[p.index],p);
  for(const role of ['1st','2nd','3rd']){
    const diners=seated.filter(s=>s.activity==='breakfast'&&s.person.role===role);
    assert.ok(diners.length>50);
    for(const {place,seat} of diners){
      assert.ok(model.houses[place.d].outfit.items.includes(seat));
      assert.equal(place.yaw,seat.angle+Math.PI/2);
    }
    for(const side of [1,-1])assert.ok(onFoot.some(s=>s.activity==='promenade'&&
      s.person.role===role&&s.track.y*side>0));
  }
  for(const t of [0,5.25,30,60,110,172.5]){
    const seen=[];
    for(const s of onFoot){
      const q=sample(s,t);
      assert.ok([q.x,q.y,q.z,q.yaw,q.metres,q.walk].every(Number.isFinite));
      // Flight movement interpolates height between real tread centres.
      const floor=s.journey?nav.next(q,q.x,q.y):nav.at(q.x,q.y,q.d);
      assert.ok(floor&&!nav.reason(floor)&&Math.abs(floor.z-q.z)<(q.onStair?.205:.04),s.person.id+' at '+t);
      for(const other of seen)if(other.pose.d===q.d&&Math.abs(other.pose.x-q.x)<.65){
        const separation=Math.hypot(q.x-other.pose.x,q.y-other.pose.y);
        assert.ok(separation>.22*(s.scale+other.scale),'shoulder clearance at '+t);
      }
      seen.push(s);
    }
  }
  let rounds=0;
  for(const p of company.people.filter(p=>p.role==='deck'&&!p.room)){
    assert.equal(assignments.get(p)?.activity,'rounds');
    const watch=watchRound(p,nav);
    if(!watch)continue;
    rounds++;
    const q=company.sample(p,warning);
    assert.equal(watch(q,warning),q);
    const earlier=watch(q,warning-.001);
    assert.ok(Math.hypot(earlier.x-q.x,earlier.y-q.y)<.01);
  }
  assert.ok(rounds>0);
  assert.deepEqual(company.people.map(p=>[p.startPoint.x,p.startPoint.y,p.depart,p.board,p.arrive]),before);
});

test('a full lap of every morning stair eases onto the landings, including the loop seam',()=>{
  const {circuits}=sundayMorning(model,company,nav);
  for(const journey of circuits){
    const climber={id:1,scale:1,path:journey.path};
    const slot={journey,climber,start:0};
    let last,ascending=0,descending=0;
    for(let t=0;t<journey.period+.05;t+=1/60){
      const q=sampleCircuit(slot,t,{});
      const hip=.939-.039*(q.walk*Math.sin(q.metres*Math.PI/.54))**2;
      const feet=landingFeet(q,0,hip,.04)??{hip,left:levelFoot(q.metres,1,1,q.walk),
        right:levelFoot(q.metres,1,-1,q.walk)};
      if(last){
        const {q:a,feet:b}=last;
        const yaw=q.yaw-a.yaw;
        assert.ok(Math.abs(Math.atan2(Math.sin(yaw),Math.cos(yaw)))<=1.88/60);
        assert.ok(q.metres>=a.metres&&q.metres-a.metres<.017);
        if(q.onStair){
          if(q.z>a.z)ascending++;else descending++;
        }else assert.ok(Math.abs(feet.hip-b.hip)<.012);
        for(const side of ['left','right']){
          const [x,y,z]=feet[side],prev=b[side];
          assert.ok(Math.hypot(x-prev[0],y-prev[1],z-prev[2])<.05,journey.name+' at '+t);
        }
      }
      last={q,feet};
    }
    assert.ok(ascending>100&&descending>100);
  }
});

test('slow overtaking on a promenade keeps both walkers apart throughout the pass',()=>{
  const pair=[.97,1.04].map((vx,index)=>({index,vx,track:{},scale:1}));
  const sample=pedestrianFlow(pair,(p,t)=>({x:p.vx*t,y:0,z:0,d:'A',walk:1,
    vx:p.vx,vy:0,status:'walking',yaw:0}));
  for(let i=-100;i<=100;i++){
    const [a,b]=pair.map(p=>sample(p,i/10));
    assert.ok(Math.hypot(a.x-b.x,a.y-b.y)>.5);
  }
});

test('a passer-by plants the trailing foot, lifts the leader and returns after the visitor passes',()=>{
  for(const side of [-1,1]){
    const before=levelFoot(-.32,1,side,1),after=levelFoot(1.08-.32,1,side,1);
    assert.ok(before.every((value,k)=>Math.abs(value-after[k])<1e-6));
  }
  const step=visitorSteps({next:(q,x,y)=>y>0?null:{...q,x,y}});
  const p={scale:1},q={x:1,y:0,z:0,d:'A',yaw:0};
  let result;
  for(let i=0;i<75;i++){
    result=step(p,q,{x:i>26?-1:0,y:0,z:1.6},0,i/30);
    if(i===5){
      const a=[0,.1,0],b=[0,-.1,0];
      yieldFeet(result.yielding,a,b);
      assert.ok(result.y<0&&b[2]>.05);
      assert.ok(Math.abs(result.y+a[1]-.1)<1e-6);
    }
    if(i===25)assert.ok(result.y<=-.45);
  }
  assert.equal(result,q);
});

test('lamp filtering stops below the planking and inside the raised saloon roofs',()=>{
  const lamps=model.weatherLights.walk.filter(t=>t.d==='A'&&t.x>125&&t.x<145);
  assert.ok(lamps.some(t=>t.y>0)&&lamps.some(t=>t.y<0));
  for(const t of shieldDeckLamps(model,lamps))
    assert.ok((t.mount??t.z+.38)<=height(model,'boat',t.x,t.y)-.375);
  for(const id of ['a-lounge','a-smoke','a-reading']){
    const r=model.houses.A.ids.get(id);
    const [lamp]=shieldDeckLamps(model,[{r,d:'A'}]);
    assert.ok(lamp.r.hi<r.hi||lamp.r.lo>r.lo);
  }
  const open={d:'boat',r:{}};
  assert.equal(shieldDeckLamps(model,[open])[0],open);
});

test('walking arcs ease through a corner and tighten against a wall without cutting stairs or gates',()=>{
  const p={path:[0,0,0,10,1000,0,0,10,1000,1000,0,10],at:[0,1,2],travel:[0,1,2]};
  const plan=(wall,gates={})=>turnPlanner({next:(q,x,y)=>x<1-wall&&y>wall?null:{...q,x,y}},gates)(p);
  const open=plan(1),tight=plan(.055);
  const at=(bends,t)=>{
    const q=t<1?{x:t,y:0,vx:1,vy:0}:{x:1,y:t-1,vx:0,vy:1};
    steerTurn(q,bends[t<1?0:1],t,1);
    return q;
  };
  assert.ok(at(open,1).x<.85&&at(open,1).y>.15);
  assert.ok(at(tight,1).x>.945&&at(tight,1).y<.055);
  assert.ok(Math.abs(at(open,1).yaw-Math.PI/4)<1e-6);
  assert.ok(Math.abs(at(open,.99).yaw-at(open,1.01).yaw)<.04);
  assert.deepEqual(plan(1,{boat:[{x:1,y:0,width:.8}]}),[]);
  p.path[6]=180;
  assert.deepEqual(plan(1),[]);
});

test('actual turns keep the visitor clearance, velocity and step-free floor on replay',()=>{
  let checked=0;
  for(const p of company.people.filter(p=>!p.carrier&&p.id%67===0)){
    company.planned(p,p.depart+.1);
    for(const [i,bends] of (p.bends??[]).entries()){
      if(!bends?.some(b=>b.index===i&&b.r>.36))continue;
      const t=p.at[i],q={...company.planned(p,t)};
      if(q.status!=='walking')continue;
      const floor=nav.next(q,q.x,q.y);
      assert.ok(floor&&floor.d===q.d&&!q.onStair&&Number.isFinite(q.vx+q.vy+q.yaw));
      company.planned(p,t+.12);
      assert.deepEqual(company.planned(p,t),q);
      checked++;
    }
  }
  assert.ok(checked>50);
});

test('muster spacing adds a supported last step without rewriting the route archive',()=>{
  let changed=0;
  for(const p of company.people){
    const path=cache.routes[p.id-1].path;
    if(p.carrier||p.path===path)continue;
    assert.ok(!p.station);
    assert.deepEqual(p.path.slice(0,-4),path);
    const [x,y,z,d]=p.path.slice(-4);
    assert.equal(d,path.at(-1));
    assert.ok(Math.hypot(x-path.at(-4),y-path.at(-3))<1462);
    assert.ok(nav.supports(x/1000,y/1000,levels[d]).some(q=>Math.abs(q.z-z/1000)<.002));
    changed++;
  }
  assert.ok(changed>500);
});

test('anonymous manifest has one supported starting position per person on the current walk grid',()=>{
  assert.equal(cache.key,signature(nav));
  assert.equal(records.length,2207);
  const sites=new Set();
  for(const [i,p] of company.people.entries()){
    assert.equal(p.id,i+1);assert.equal(p.id,records[i][0]);
    assert.equal(p.path.length%4,0);
    assert.ok(p.path.length>=8);
    const [x,y,z,d]=cache.routes[i].path;
    sites.add([x,y,z].join('/'));
    if(d<0){assert.equal(p.room,'lookout');continue;}
    const floor=nav.supports(x/1000,y/1000,levels[d]).find(q=>Math.abs(q.z-z/1000)<.002);
    assert.ok(floor&&!nav.reason(floor),'support for '+p.id);
    if(p.origin==='cabin')assert.ok(records[i][5].replaceAll(' ','').includes(p.room.slice(6).toUpperCase().replace('-','')));
  }
  assert.equal(sites.size,2207);
  for(let i=1;i<=6;i++)assert.ok(company.people.some(p=>p.room==='boiler-room-'+i));
  const {quarters,carried,crew}=company.census(0).counts;
  assert.equal(quarters+carried,1317);assert.equal(carried,21);assert.equal(crew,890);
});

test('seeking conserves the complete roster through a launch and a rewind',()=>{
  const before=company.census(3792);
  assert.equal(before.counts.handling,2);
  assert.ok(before.counts.embarked>0&&before.counts.walking>0);
  for(const t of [-300,0,1200,3792,4500,7240,9480,22]){
    const {counts,decks}=company.census(t);
    const sum=q=>Object.values(q).reduce((a,b)=>a+b,0);
    assert.equal(sum(counts),2207);
    assert.equal(sum(decks)+(counts.embarked??0),2207);
  }
  assert.deepEqual(company.census(3792),before);
  assert.equal(company.stations.size,32);
  assert.ok(company.people.some(p=>p.blocked==='door'));
  const aboard=new Set();
  for(const [id,seats] of company.boats){
    assert.equal(seats.filter(s=>s.lock).length,2);
    for(const seat of seats){
      const p=seat.person;
      assert.ok(!aboard.has(p.id)&&!p.blocked&&p.arrive<=p.board);
      assert.ok(p.board<launchMinutes[id]*60-96);
      assert.equal(company.planned(p,p.board-.01).status,p.carrier?'carried':'waiting');
      assert.equal(company.planned(p,p.board).status,'embarked');
      aboard.add(p.id);
    }
  }
  assert.equal(aboard.size,company.census(9480).counts.embarked);
});

test('the entire loading roster clears the rim without stretching legs or delaying a launch',()=>{
  for(const [id,seats] of company.boats){
    const p=model.boats.find(b=>b.id===id);
    const pack=spareOars(p);
    const loading=alongside(p,height(model,'boat',p.x,p.side*p.edge));
    for(const seat of seats){
      const path=boardPath(model,{p,loading},seat,[-1,1].filter(e=>company.stations.has(id+'/'+e)));
      const {board,scale,carrier}=seat.person;
      if(carrier){assert.equal(path,undefined);continue;}
      assert.ok(path&&path.end<launchMinutes[id]*60);
      if(p.placement==='inboard'&&p.kind!=='collapsible'){
        for(let t=path.enter;t<board;t+=.1){
          const q=passengerAt(path,t),stand=boatStand(p,q.x<p.x?-1:1);
          const dx=Math.max(0,Math.abs(q.x-stand.x)-stand.width/2);
          const dy=Math.max(0,Math.abs(q.y-p.y)-stand.span/2);
          assert.ok(Math.hypot(dx,dy)>.24,'clear both boat stands at '+id);
          if(path.landingStep&&t>board-1.95&&t<board-.81){
            const {left,right}=q.stride;
            assert.ok(left[1]-right[1]>.19,'keep feet uncrossed during the sidestep at '+id);
          }
        }
      }
      // Allow for the seated calf, the hem of the coat, and the toe.
      if(Math.abs(seat.x-p.x)<pack.end+.53*scale)
        assert.ok(Math.abs(seat.y-p.y)+.20*scale<pack.inside);
      for(let i=-24;i<=96;i++){
        const q=path.pose(board+i/24);
        for(const side of [-1,1]){
          const {left,right,hip,shift}=q.stride;
          const [x,y,z]=side>0?left:right;
          const reach=Math.hypot(x,y-shift-side*.095,z+.075-hip);
          assert.ok(reach<=.865&&reach>.15,'leg reach in boat '+id+' for '+seat.person.id);
          const sx=q.x+scale*(x*Math.cos(q.yaw)-y*Math.sin(q.yaw));
          const sy=q.y+scale*(x*Math.sin(q.yaw)+y*Math.cos(q.yaw));
          const sole=q.z+z*scale-loading.z+p.z;
          if(sole<pack.top&&sole+.106*scale>pack.z){
            const yaw=q.yaw+(side>0?q.stride.leftYaw:q.stride.rightYaw);
            for(const toe of [-.02,.023,.067,.11]){
              const dx=sx+toe*scale*Math.cos(yaw)-p.x;
              const dy=Math.abs(sy+toe*scale*Math.sin(yaw)-loading.y);
              assert.ok(Math.abs(dx)>pack.end+.07*scale||dy+.07*scale<pack.inside||dy-.07*scale>pack.outside,
                'shoe crosses stowed oar in '+id+' for '+seat.person.id+' at '+i);
            }
          }
          // Check the toe of the ascending shoe before it crosses the rim.
          if(i>=0)continue;
          const rim=boatPoint(p,-p.side,2*(sx-p.x)/p.length,1);
          if(p.side*(rim[1]+loading.y-p.y-sy)<.18*scale+.023)
            assert.ok(q.z+z*scale>=rim[2]+loading.z-p.z+gunwaleDepth/2-.012);
        }
      }
    }
  }
});

test('raised hems expose stockings clear of both banks of boats, even at child scale',()=>{
  const vertices=garment('stocking').attributes.position,up=new T.Vector3(0,0,1);
  assert.equal(stockingSpan({},1),null);
  const banks=new Set();
  let shortest=1;
  for(const [id,seats] of company.boats){
    const p=model.boats.find(b=>b.id===id);
    const loading=alongside(p,height(model,'boat',p.x,p.side*p.edge));
    for(const seat of seats){
      const {board,style,scale,carrier,arrive,endPoint}=seat.person;
      // Only independent walkers make this transfer. A carried child shares the adult's path.
      if(!longDress(style)||carrier||!endPoint||!Number.isFinite(board)||board-arrive<3)continue;
      const path=boardPath(model,{p,loading},seat,[-1,1]);
      let shown=false;
      for(let frame=-6;frame<=33;frame++){
        const q=path.pose(board+frame/10),{left,right,shift,hip}=q.stride;
        const origin=new T.Vector3(q.x,q.y,q.z);
        for(const s of [-1,1]){
          const ankle=new T.Vector3(...(s>0?left:right)),thigh=new T.Vector3(0,.095*s+shift,hip);
          ankle.z+=.075;
          const span=stockingSpan(q,scale,ankle,boardingKnee(thigh,ankle,s));
          if(!span)continue;
          shown=true;
          const axis=span.knee.clone().sub(span.ankle),stretch=axis.length()/.414;
          const rotation=new T.Quaternion().setFromUnitVectors(up,axis.normalize());
          // Sample the rendered calf, rotating the sample around the leg as it crosses.
          for(let i=(6+frame)%7;i<vertices.count;i+=7){
            const v=new T.Vector3().fromBufferAttribute(vertices,i);
            v.z*=stretch;
            v.applyQuaternion(rotation).add(span.ankle).multiplyScalar(scale).applyAxisAngle(up,q.yaw).add(origin);
            const t=2*(v.x-p.x)/p.length,rim=boatPoint(p,1,t,1);
            const z=v.z-loading.z+p.z-rim[2],y=Math.abs(v.y-loading.y);
            if(Math.abs(z)<=gunwaleDepth/2)
              assert.ok(Math.abs(y-(rim[1]-p.y))>gunwaleWidth/2,'rail of boat '+id);
            if(z>=0)continue;
            const h=Math.max(0,1+z/(rim[2]-boatPoint(p,1,t,0)[2]));
            assert.ok(Math.abs(y-(boatPoint(p,1,t,h)[1]-p.y))>.003,'side of boat '+id);
          }
        }
      }
      assert.ok(shown);
      banks.add(p.side);
      shortest=Math.min(shortest,scale);
    }
  }
  assert.equal(banks.size,2);
  assert.ok(shortest<.8);
});

test('a flooded approach stops the walker before boarding and preserves the record',()=>{
  const p=company.boats.get('7')[0].person;
  const wet={...run,index:[0],birth:[0],end:0,dt:1,frames:[{loads:[4]}]};
  const sim=population(model,{routes:[cache.routes[p.id-1]]},{locate:()=>({cell:{i:0,area:1}})},wet);
  assert.equal(sim.people[0].blocked,'water');
  assert.equal(sim.people[0].board,Infinity);
  assert.deepEqual(sim.census(4000).counts,{unresolved:1});
});

test('extra boat positions follow their parent and reject impossible loads',()=>{
  const p=model.boats.find(b=>b.id==='13'),people=company.boats.get('13').map(s=>s.person);
  const seats=embarkation(p,people),other=embarkation({...p,y:p.y+2},people);
  assert.ok(seats.some(s=>s.row%1!==0));
  for(const [i,s] of seats.entries()){
    assert.ok(Math.abs(other[i].y-s.y-2)<1e-6);
    for(const q of seats.slice(i+1))assert.ok(Math.hypot(s.x-q.x,s.y-q.y,s.z-q.z)>.46);
  }
  assert.throws(()=>embarkation({...p,seats:2},people),LayoutConflict);
});


test('assigned deckhands clear every approach and direct real, reversible crossings on both sides',()=>{
  const seen=new Set(),before=company.census(9480).counts;
  let signals=0;
  for(const [id,seats] of company.boats){
    const p=model.boats.find(b=>b.id===id);
    const loading=alongside(p,height(model,'boat',p.x,p.side*p.edge));
    const ends=[-1,1].filter(end=>company.stations.has(id+'/'+end));
    const crossings=new Map(seats.map(s=>[s.person,boardPath(model,{p,loading},s,ends)]));
    for(const end of [-1,1]){
      const plan=dispatchPlan(p,end,seats,crossings);
      if(!ends.includes(end)){assert.equal(plan,undefined);continue;}
      const [wx,inner]=davitFeet(p,end)[0],wy=inner-.49*p.side;
      const at=t=>guideAt(plan,t,wx,wy);
      const handler=company.stations.get(id+'/'+end);
      seen.add(handler.id);
      assert.ok(plan.returnAt+4.5<launchMinutes[id]*60-96);
      let last=plan.depart;
      for(const c of plan.cues){
        signals++;
        assert.ok(c.start>=last);
        last=c.finish;
        const t=c.board;
        assert.equal(company.planned(handler,t).status,'handling');
        const g=at(t);
        assert.equal(g.cue,c);
        assert.ok(g.point>.99);
        assert.equal(g.mirror,end*p.side);
        g.z=height(model,'boat',g.x,g.y);
        const pose=direction(g,t);
        assert.ok(pose.ledge.toArray().every(Number.isFinite));
        const contact=c.path.pose(t+.36);
        const hit=[contact.stride.left,contact.stride.right].some(sole=>
          new T.Vector3(...sole).multiplyScalar(c.person.scale)
            .applyAxisAngle(new T.Vector3(0,0,1),contact.yaw)
            .add(new T.Vector3(contact.x,contact.y,contact.z))
            .distanceTo(c.path.landingStep)<.001);
        assert.ok(hit,'point at the planted sole in '+id);
        const early=passengerAt(c.path,t-3);
        assert.deepEqual(passengerAt(c.path,t-1),c.path.pose(t-1));
        assert.deepEqual(passengerAt(c.path,t-3),early);
      }
      for(const [person,path] of crossings){
        if(!path)continue;
        for(let t=path.enter;t<=person.board;t+=.1){
          const g=at(t);
          if(!g)continue;
          const q=passengerAt(path,t);
          assert.ok(Math.hypot(q.x-g.x,q.y-g.y)>.52,'crew clearance '+id+' / '+person.id);
        }
      }
    }
  }
  assert.equal(seen.size,32);
  assert.ok(signals>160);
  assert.deepEqual(company.census(9480).counts,before);
});

test('the live batch mirrors the articulated hand, rewinds and falls back at distance',()=>{
  for(const id of ['7','6']){
    const root=new T.Group(),camera=new T.PerspectiveCamera(55,1.6,.02,300);
    const p=model.boats.find(b=>b.id===id),z=height(model,'boat',p.x,p.side*p.edge);
    const loading=alongside(p,z),open=new T.Group();
    open.matrix.makeTranslation(0,loading.y-p.y,loading.z-p.z);
    const ends=[-1,1].map(e=>({winch:davitFeet(p,e)[0]}));
    const rig={p,loading,open,ends,state:{open:true,swing:1,lower:0,away:0}};
    const view=boatCompany(model,{group:root,rigs:[rig]},nav);
    function render(t,dist=4){
      camera.up.set(0,0,1);
      camera.position.set(p.x-2,p.side*(p.edge+dist),z+2.1);
      camera.lookAt(p.x-3,p.side*p.edge,z+1);
      view.update({collision:true,pose:{time:t},company},camera,root,'outside',0);
      const mesh=view.group.children.find(m=>m.name.endsWith('digit0'));
      const matrices=[];
      for(let i=0;i<(mesh?.count??0);i++){
        const matrix=new T.Matrix4();
        mesh.getMatrixAt(i,matrix);
        assert.ok(matrix.determinant()>0,'right-handed joint transforms');
        matrices.push(matrix.toArray());
      }
      return matrices;
    }
    const time=launchMinutes[id]*60-175;
    const pointing=render(time);
    assert.ok(pointing.length>=15&&pointing.length%15===0);
    assert.notDeepEqual(render(time-2),pointing);
    assert.deepEqual(render(time,22),[]);
    assert.deepEqual(render(time),pointing);
    assert.deepEqual(render(launchMinutes[id]*60-98),[]);
  }
});

test('the full company renders at the boiler watch and promenade and hides cleanly',()=>{
  const root=new T.Group(),camera=new T.PerspectiveCamera(74,1.6,.02,350);
  const view=boatCompany(model,{group:root,rigs:[]});
  camera.up.set(0,0,1);
  for(const [x,y,z,time,d] of [[196.65,-3.94,3.9,-60,'tankTop'],[178,10.23,27.35,7200,'A']]){
    camera.position.set(x,y,z);camera.lookAt(x-6,y,z-.6);
    view.update({collision:true,pose:{time},company},camera,root,'walk',2,d);
    const visible=view.group.children.filter(m=>m.visible);
    assert.ok(visible.some(m=>m.name.includes('head')));
    for(const m of visible){
      assert.ok(m.count>0&&m.count<=m.instanceMatrix.count);
      assert.ok(m.instanceMatrix.array.subarray(0,16*m.count).every(Number.isFinite));
      assert.ok(m.geometry.attributes.color.array.every(Number.isFinite));
    }
  }
  view.enabled=false;
  view.update({collision:true,pose:{time:7200},company},camera,root,'walk',2,'A');
  assert.equal(view.group.visible,false);
});


test('upper deck parties wait at assembly, then take a continuous second path aft',()=>{
  const walkers=company.people.filter(p=>p.pause&&!p.carrier&&!p.blocked);
  assert.ok(walkers.length>500);
  for(const p of walkers){
    const {path,pause,at}=p,k=pause*4;
    assert.deepEqual(path.slice(k-4,k),path.slice(k,k+4));
    assert.ok(path.at(-4)<path[k]);
    const t=(at[pause-1]+at[pause])/2;
    const q={...company.planned(p,t)};
    assert.equal(q.status,'waiting');assert.equal(q.walk,0);
    assert.ok(company.planned(p,p.arrive).x<q.x);
    assert.deepEqual(company.planned(p,t),q);
  }
  assert.ok(company.census(8400).counts.walking>0);
});

test('the roster accounts for every outcome without putting pickups or roof rafts in departing boats',()=>{
  const links=readFileSync('data/evidence/rescue-links.csv','utf8').trim().split(/\r?\n/).slice(1).map(r=>r.split(','));
  const survivors=new Set(links.map(r=>+r[0]));
  assert.equal(survivors.size,711);
  assert.equal(new Set(links.map(r=>r[1])).size,711);
  assert.deepEqual(company.outcomes,{launch:660,pickup:13,raft:38,lost:1496,estimated:85,missed:0});
  for(const p of company.people){
    assert.equal(survivors.has(p.id),p.rescue!=='lost');
    assert.deepEqual([p.rescue,p.target,p.evidence],records[p.id-1].slice(9));
    assert.equal(Number.isFinite(p.board),p.rescue==='launch');
    if(p.boat)assert.equal(p.target,p.boat);
  }
  for(const [id,seats] of company.boats){
    assert.ok(seats.length<=model.boats.find(p=>p.id===id).seats);
    assert.ok(launchMinutes[id]);
  }
});

test('walkers pass oncoming, crossing and stationary neighbours, yield to the visitor and respect bulkheads',()=>{
  for(const velocity of [[-1,0],[0,1],[0,0]]){
    const people=[[1,0],velocity].map(([vx,vy],index)=>({vx,vy,index,scale:1}));
    const pose=({vx,vy},t)=>({x:t*vx,y:t*vy,z:0,d:'A',vx,vy,walk:Math.hypot(vx,vy),yaw:Math.atan2(vy,vx)});
    const get=pedestrianFlow(people,pose);
    const then=get(people[0],-.21);
    for(let i=-40;i<=40;i++){
      const [a,b]=people.map(p=>get(p,i/30));
      assert.ok(Math.hypot(a.x-b.x,a.y-b.y)>.49);
    }
    assert.deepEqual(get(people[0],-.21),then);
    const alone=pedestrianFlow(people.slice(0,1),pose);
    assert.ok(Math.abs(alone(people[0],0,{x:0,y:0,z:1.60},0).y)>.5);
    const wall=pedestrianFlow(people,pose,{next:(p,x,y)=>y<-.09?null:{...p,x,y}});
    assert.ok(wall(people[0],0).y>=-.09);
  }
});

test('walkers leave shoulder room along either wall, including across a doorway',()=>{
  for(const side of [-1,1]){
    const p={scale:1,index:0};
    const nav={next:(a,x,y)=>({...a,x,y}),blocked:(x,y,z,foot,r)=>Math.abs(x)>.12&&side*y+r>.215};
    const sample=pedestrianFlow([p],(_,t)=>({x:t,y:0,z:0,d:'D',walk:1,vx:1,vy:0,yaw:0}),nav);
    const before=sample(p,-.5);
    for(let i=-20;i<=20;i++){
      const a=sample(p,i/20);
      assert.ok(.215-a.y*side>.34);
      assert.ok(Math.abs(a.y-before.y)<.035);
    }
    assert.deepEqual(sample(p,-.5),before);
  }
});

test('feet plant on straight and winding steps in both directions and stay fixed in level stance',()=>{
  for(const id of [1,1396]){
    const path=company.people[id-1].path;
    let i=1;
    while(i<path.length/4-3&&!(treadStep(path,i-1)&&treadStep(path,i)&&treadStep(path,i+1)))i++;
    assert.ok(i<path.length/4-3);
    const points=[-1,0,1,2].map(k=>path.slice((i+k)*4,(i+k+1)*4));
    for(const order of [points,points.slice().reverse()]){
      const p={path:order.flat(),scale:1,id:1};
      let planted;
      for(const f of [-.45,-.2,0,.2,.45]){
        const segment=f<0?0:1,u=f<0?1+f:f;
        const [x,y,z]=order[segment].slice(0,3).map((v,k)=>(v+(order[segment+1][k]-v)*u)/1000);
        const yaw=1.1+.35*f;
        const feet=stairFeet(p,{x,y,z,segment,u,yaw});
        const [dx,dy,dz]=feet.right;
        const world=[x+dx*Math.cos(yaw)-dy*Math.sin(yaw),y+dx*Math.sin(yaw)+dy*Math.cos(yaw),z+dz];
        planted??=world;
        assert.ok(world.every((v,i)=>Math.abs(v-planted[i])<1e-6));
        assert.ok(Math.abs(world[2]-order[1][2]/1000)<1e-6);
        assert.ok(feet.hip>.54&&feet.hip<.95);
      }
    }
  }
  assert.ok(Math.abs(levelFoot(.21,1,1,1)[0]+.21-levelFoot(0,1,1,1)[0])<1e-6);
});
