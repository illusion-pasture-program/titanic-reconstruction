// Bake routes once. This shares the player's collision grid, stair connections
// and ladder samples. No searches or steering graph in the render loop.
import {readFileSync,writeFileSync} from 'node:fs';
import {gunzipSync,gzipSync} from 'node:zlib';
import spec from '../data/evidence/reconcile-spec.json' with {type:'json'};
import records from '../data/evidence/complement.json' with {type:'json'};
import {compileWalk,roomAt} from '../src/walk/assembly.js';
import {levels} from '../src/ship/envelope.js';
import {network} from '../src/walk/routes.js';
import {unpackGrid,base,coords,deck,cell,spacing,width} from '../src/walk/routeGrid.js';
import {destinations} from '../src/walk/places.js';
import {itinerary} from '../src/walk/journey.js';
import {davitFeet} from '../src/walk/boats.js';
import {floodLayout} from '../src/ship/floodDoors.js';
import {launchMinutes} from '../src/ship/evacuation.js';

const {model,nav,panels}=await compileWalk(spec);
const raw=JSON.parse(gunzipSync(readFileSync('data/walk-grid.gz')));
const grid=unpackGrid(nav,raw);
if(!grid)throw Error('Rebuild walk-grid.gz before baking the population');
const list=destinations(model,nav),net=network(model,nav,grid,list);
const reach=net.search(list.find(s=>s.id==='boat-7').p);
const sites=[],occupied=new Set();
function site(n,id){
  if(reach.cost[n]===65535||occupied.has(id))return;
  const d=deck(id),[i,j]=coords(id),x=i*spacing,y=j*spacing;
  const room=roomAt(model,d,x,y);
  sites.push({n,d,x,y,r:room?.id??'',name:room?.name??''});
  occupied.add(id);
}
for(const d of levels)for(let i=0;i<2144;i+=5)for(let j=-108;j<110;j+=5){
  const n=cell(d,i,j);
  if(grid.mask[n])site(n,n);
}
grid.extra.forEach(([id],k)=>{
  const [i,j]=coords(id);
  if(i%5===0&&(j+108)%5===0)site(base+k,id);
});
const first=s=>s.r.startsWith('cabin-'),second=s=>/^Second class /i.test(s.name)&&!/bath|linen|stairs|entrance|lavatory|wc/i.test(s.name),
  third=s=>/^Third class /i.test(s.name)&&!/lobby|stairs|lavatory|bath|linen|wc/i.test(s.r);
const pools={
  '1st':sites.filter(first),'2nd':sites.filter(second),'3rd':sites.filter(third),
  deck:sites.filter(s=>s.r==='e-seamen-quarters'),
  bridge:sites.filter(s=>/^(navigation-bridge|boat-wheelhouse)$/.test(s.r)),
  rounds:sites.filter(s=>s.d==='boat'&&!s.r&&Math.abs(s.y)>9&&Math.abs(s.y)<10.5),
  watch:sites.filter(s=>/^boiler-room-/.test(s.r)),
  engines:sites.filter(s=>/engine-room$/.test(s.r)),
  engineering:sites.filter(s=>/trimmers-quarters|leading-firemen|greasers|f-watch-three|^d-watch-|c-firemen/.test(s.r)),
  restaurant:sites.filter(s=>/^b-restaurant($|-galley|-pantry|-scullery)/.test(s.r)),
  victualling:sites.filter(s=>/steward|waiter|cook/.test(s.r)&&
    !/wc|bath|closet|lavatory|wash|dressing|locker|way|barber|pantry/.test(s.r)),
  service:sites.filter(s=>/pantry|galley/.test(s.r)&&!/door|restaurant/.test(s.r))
};
console.log(Object.fromEntries(Object.entries(pools).map(([k,v])=>[k,v.length])));
console.log(Object.keys(Object.groupBy(pools.watch,s=>s.r)));

function random(i){
  let a=Math.imul(i^0x1fd5b,0x45d9f3b);
  a=Math.imul(a^(a>>>16),0x45d9f3b);
  return ((a^(a>>>16))>>>0)/4294967296;
}
function reserve(pool,seed,near){
  let best=Infinity,choice;
  for(const s of pool){
    if(s.used)continue;
    const score=random(s.n+seed)+(near?(s.d===near.d?0:90)+Math.hypot(s.x-near.x,s.y-near.y):0);
    if(score<best){best=score;choice=s;}
  }
  if(choice)choice.used=true;
  return choice;
}
const hints={
  b_deck_cabins_first:s=>first(s)&&s.d==='B',
  officers_quarters:s=>/^boat-\w+-officer$/.test(s.r),bridge:s=>s.r==='navigation-bridge',
  f_deck_third_fwd:s=>third(s)&&s.d==='F'&&s.x>150,
  g_deck_third_aft:s=>third(s)&&s.d==='G'&&s.x<100,
  boiler_room_6:s=>s.r==='boiler-room-6',a_deck_smoking_room:s=>s.r==='a-smoke',
  d_deck_dining_second:s=>s.r==='d-second',engine_room_recip:s=>s.r==='reciprocating-engine-room',
  g_deck_postal:s=>s.r==='g-post-office'
};
const people=records.map(([id,role,gender,age,ticket,cabin,,,hint,rescue,boat])=>({
  id,role,gender,age,ticket,cabin,hint,rescue,boat:rescue==='launch'?boat:null
}));
const parties=new Map(),lookout=list.find(s=>s.id==='lookout').p;
let nest=0;
for(const p of people.slice().sort((a,b)=>Number(!!b.cabin)-Number(!!a.cabin))){
  const {id,role,hint,cabin,ticket}=p;
  if(hint==='crow_nest'){
    p.start={n:net.near(lookout)[0].n,...lookout,d:'lookout',y:lookout.y+(nest++?-.27:.27),r:'lookout'};
    p.origin='hint';
  }
  for(const label of cabin.match(/[A-G]\d+/g)??[]){
    const target='cabin-'+label[0].toLowerCase()+'-'+Number(label.slice(1));
    const s=reserve(pools['1st'].filter(s=>s.r===target),id);
    if(s){p.start=s;p.origin='cabin';break;}
  }
  if(!p.start&&hints[hint]){
    p.start=reserve(sites.filter(hints[hint]),id);
    if(p.start)p.origin='hint';
  }
  if(!p.start){
    const roll=random(id);
    // Prefer quarters over daytime service stations on the night watch.
    // An engineering crew member reported in a boat needs a possible
    // way up. Lower escapes through the casings are not yet connected.
    let pool=role;
    if(role==='engineering'&&p.rescue==='lost'&&roll<.43)pool=roll<.3?'watch':'engines';
    if(role==='deck'&&roll<.32)pool=roll<.09?'bridge':'rounds';
    if(role==='victualling'&&roll<.19)pool='service';
    p.start=reserve(pools[pool],id,parties.get(ticket));
    p.origin='inferred';
  }
  if(!p.start)throw Error('No berth for '+id);
  parties.set(ticket,p.start);
}
const boats=model.boats.filter(b=>launchMinutes[b.id]);
const duties=['deck','victualling'].flatMap(role=>people.filter(p=>p.role===role&&p.rescue==='lost'&&!p.hint&&p.gender==='m'&&p.age>=18));
for(const b of boats){
  if(b.kind!=='collapsible')for(const end of [-1,1]){
    const p=duties.shift();
    p.station=b.id;p.end=end;
  }
  // Rowers must already have a launch route. Assigning a new passenger
  // here used to put lost crew aboard solely to animate the oars.
  const members=people.filter(p=>p.boat===b.id);
  const crew=members.filter(p=>!['1st','2nd','3rd'].includes(p.role)&&p.age>=16);
  if(crew.length<2)throw Error('Missing rowers on '+b.id);
  for(const p of crew.slice(0,2))p.oar=true;
}
const lanes=sites.filter(s=>!s.r&&Math.abs(s.y)>8.5&&Math.abs(s.y)<(s.d==='boat'?10.95:13.45));
const byDeck=Object.groupBy(lanes,s=>s.d),groups=new Map(),gather=new Map();
for(const p of people.slice().sort((a,b)=>priority(b)-priority(a))){
  const b=boats.find(b=>b.id===(p.boat??p.station));
  let dest;
  if(b){
    const [x,y]=p.station?davitFeet(b,p.end)[0]:[b.x,b.side*9.7];
    dest=reserve(byDeck.boat.filter(s=>Math.sign(s.y)===b.side),p.id,{d:'boat',x,y});
  }else if(p.rescue==='raft'||p.rescue==='pickup'){
    const ref=records[p.id-1][10],side=ref==='A'?-1:1;
    const x=p.rescue==='raft'?185:ref==='4'?177:80;
    dest=reserve(byDeck.boat.filter(s=>s.y*side>0),p.id,{d:'boat',x,y:side*9.5});
  }else{
    const aft=p.start.x<80,r=random(p.ticket+5137);
    const d=aft&&r<.27?'B':r<.75?'A':'boat';
    const area=byDeck[d].filter(s=>d!=='B'||s.x<42);
    dest=reserve(area,p.id,gather.get(p.ticket))??reserve(byDeck.A,p.id);
    gather.set(p.ticket,dest);
  }
  if(!dest)throw Error('No assembly space for '+p.id);
  p.dest=dest;
  const id=dest.d+'/'+Math.sign(dest.y)+'/'+Math.floor(dest.x/18);
  if(!groups.has(id))groups.set(id,[]);
  groups.get(id).push(p);
}
function priority(p){return p.station?3:p.boat?2:p.rescue!=='lost'?1:0;}

// Two branches in one shortest-path tree meet at their common ancestor.
// If they reach different roots use the actual, walk-tested hub between them.
const links=new Map();
function path(p,tree,hub){
  const a=tree.trace(p.start.n),b=tree.trace(p.dest.n);
  if(!a||!b)throw Error('Missing route for '+p.id);
  let shared=hub;
  while(a.length&&b.length&&a.at(-1)===b.at(-1)){shared=a.pop();b.pop();}
  const ids=[...a,shared,...b.reverse()],out=[];
  function add(q){
    const x=Math.round(q.x*1000),y=Math.round(q.y*1000),z=Math.round(q.z*1000);
    if(out.at(-4)!==x||out.at(-3)!==y||out.at(-2)!==z)out.push(x,y,z,levels.indexOf(q.d));
  }
  add(p.start.r==='lookout'?p.start:net.point(ids[0]));
  let last=0;
  for(let i=1;i<ids.length;i++){
    const n=ids[i],prev=ids[i-1],via=net.traversal(prev,n);
    if(via){
      const k=prev+'/'+n;
      if(!links.has(k)){
        const route=[{p:net.point(prev)},{p:net.point(n),via}];
        const {samples}=itinerary(model,nav,route);
        // The general path decimator can jump an entire riser or
        // chord across a winding stair. Keep one foot target per tread.
        const points=[];
        for(let j=0;j<samples.length;j++){
          const q=samples[j].p;
          if(via.kind==='stairs'&&q.kind==='step'){
            let end=j;
            while(end+1<samples.length&&samples[end+1].p.kind==='step'&&
                  Math.abs(samples[end+1].p.z-q.z)<.001)end++;
            points.push(samples[Math.round((j+end)/2)].p);
            j=end;
          }else if(via.kind==='spiral'||j%4===0)points.push(q);
        }
        points.push(samples.at(-1).p);
        links.set(k,points);
      }
      for(const q of links.get(k))add(q);
    }else{
      const delta=n-prev;
      if(n<base&&n+delta<base&&(Math.abs(delta)===width||Math.abs(delta)===1)&&
         ids[i+1]===n+delta&&i-last<12)continue;
      add(net.point(n));
    }
    last=i;
  }
  return out;
}
// Prefer a way up inside the same subdivision. Remove the approaches
// to shut doors from a private grid, including the stacked floor links.
// Retain the original path if the only escape depends on an open gate.
const blocked=new Set();
for(const gate of floodLayout(model,panels).gates){
  const x=Math.round(gate.x/spacing),y=Math.round(gate.y/spacing);
  const span=Math.ceil((gate.width/2+.23)/spacing);
  for(let i=x-2;i<=x+2;i++)for(let j=y-span;j<=y+span;j++)blocked.add(cell(gate.d,i,j));
}
const mask=grid.mask.slice();
for(const id of blocked){
  mask[id]=0;
  mask[id-width]&=~1;mask[id+width]&=~4;
  mask[id-1]&=~2;mask[id+1]&=~8;
}
const away=n=>!blocked.has(n<base?n:grid.extra[n-base][0]);
const cross=grid.cross.filter(([a,b])=>away(a)&&away(b));
const closed=network(model,nav,{...grid,mask,cross},list);
for(const g of groups.values()){
  g.sort((a,b)=>a.dest.x-b.dest.x);
  const hub=g[Math.floor(g.length/2)].dest.n;
  const safe=closed.search(net.point(hub));
  let fallback;
  for(const p of g){
    const tree=safe.cost[p.start.n]===65535?(fallback??=net.search(net.point(hub))):safe;
    p.path=path(p,tree,hub);
  }
}
// Once the forward boats are away, leave room for a further movement
// aft. Keep the same side and deck, without a shortcut through a cabin
// or down into the ship. The duplicate endpoint represents time spent
// waiting at the first assembly position.
const aft=new Map();
for(const p of people){
  const s=p.dest;
  if(p.rescue!=='lost'||p.station||s.d==='B'||s.x<122)continue;
  const sign=Math.sign(s.y),k=s.d+'/'+sign;
  if(!aft.has(k))aft.set(k,[]);
  const dest=reserve(byDeck[s.d].filter(q=>q.x<110&&Math.sign(q.y)===sign),p.id+718);
  if(dest)aft.get(k).push({id:p.id,start:s,dest,person:p});
}
for(const g of aft.values()){
  if(!g.length)continue;
  const hub=g[0].dest.n,tree=net.search(net.point(hub));
  for(const leg of g){
    const points=path(leg,tree,hub);
    if(points.some((q,i)=>i%4===3&&q!==levels.indexOf(leg.start.d)))continue;
    const p=leg.person;
    p.pause=p.path.length/4;
    p.path.push(...points);
  }
}
// Ship appearance, outcome and path together. A stale independently
// cached manifest must not shift the roster under a newer route bake.
const routes=people.map(({id,origin,start,boat,station,end,oar,path,pause,role,gender,age,ticket,rescue})=>
  ({id,origin,room:start.r,boat,station,end,oar,path,pause,role,gender,age,ticket,rescue,
    target:records[id-1][10],evidence:records[id-1][11]}));
const data=gzipSync(JSON.stringify({key:raw.key,routes}));
writeFileSync(process.argv[2]??'data/population.gz',data);
console.log(data.byteLength,groups.size,'zones',links.size,'connections',
  Object.fromEntries(Object.entries(Object.groupBy(routes,p=>p.origin)).map(([k,v])=>[k,v.length])));
