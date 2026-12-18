import {furnitureBox,overlaps,sizes} from './furniture.js';
import {LayoutConflict} from './relativeLayout.js';

// The smoked-glass bays and rails in Fig. 84 are on the same faces
// as the folded chairs in st0285/0312/0399. Derive runs from the bay
// edges, never a world-space sequence of seats crossing entrances.
export function chairRuns(plan){
  const out=[];
  for(const id of ['a-smoke','a-lounge']){
    const {ring}=plan.ids.get(id);
    for(const s of [-1,1]){
      const edge=Math.max(...ring.map(p=>p[1]*s));
      let count=0;
      for(const [i,[x,y]] of ring.entries()){
        const [u,v]=ring[(i+1)%ring.length];
        if(y!==v||s*y<edge-1.23)continue;
        const a=Math.min(x,u),b=Math.max(x,u),pitch=sizes.stowedChair[0]+.027;
        if(y*s<edge-.01&&b-a<2.82)continue;
        const n=Math.min(6,Math.floor((b-a-.04)/pitch));
        const path=id+'/'+(s<0?'starboard':'port')+'/'+i;
        if(n<3)throw new LayoutConflict(path,'X','No room for folded chairs under the sash');
        if(plan.openings.some(o=>o.type==='door'&&o.axis==='X'&&o.k===y&&o.start<b+.3&&o.end>a-.3))
          throw new LayoutConflict(path,'X','Door interrupts deck chair row');
        if(y*s===edge)count++;
        out.push({path,a,b,y,s,n,pitch});
      }
      if(count!==2)throw new LayoutConflict(id,'Y','Expected both outer bay faces');
    }
  }
  return out;
}

export function promenadeOutfit(m){
  const plan=m.houses.A;
  const strip=(d,id)=>m.ship.floors.find(q=>q.d===d).strips.find(q=>q.name===id);
  const tail=strip('A','Promenade 1'),top=strip('boat','After terrace');
  const machine=plan.rooms.find(q=>q.id.startsWith('a-aft-fan-'));
  if(!tail||!top||!machine||top.a>=machine.a-.82||top.b<=machine.a)
    throw new LayoutConflict('A/after terrace','X','No roof over fan-room approach');
  const items=[],posts=[],runs=chairRuns(plan);
  // Looking aft from the screen in st0399, thin posts cross the
  // open recess between the lounge stairs and the A-36 / 37 returns.
  // The opposite row is a trial repeat. Keep the side entrances open.
  const recess=[];
  for(const s of [-1,1]){
    const r=plan.ids.get(s>0?'cabin-a-36':'cabin-a-37');
    const cloak=plan.ids.get('a-'+(s>0?'port':'starboard')+'-cloakroom-adjoining-lounge');
    const a=r.b,b=cloak.a,y=s>0?r.hi:r.lo;
    const pitch=sizes.stowedChair[0]+.027;
    if(b-a<7.2||cloak.w<5*pitch+.42)throw new LayoutConflict(cloak.id,'X','No open promenade recess');
    const n=Math.round((b-a)/(9*.3048));
    recess.push({a,b,y,s,n});
    for(let j=0;j<n;j++){
      const x=a+(b-a)*(j+.5)/n;
      posts.push({id:'A/'+cloak.id+'/pillar-'+j,x,y,recess:true});
      if(j===1||j===2||j===n-1)runs.push({path:cloak.id+'/recess-'+j,a:x-(b-a)*.5/n,b:x+(b-a)*.5/n,y,s,pitch,n:4});
    }
    runs.push({path:cloak.id,a:cloak.a,b:cloak.b,y:s>0?cloak.hi:cloak.lo,s,n:5,pitch});
  }
  function place(kind,parent,d,x,y,turn,i){
    const q=furnitureBox({id:parent,d,a:x,lo:y,w:0,h:0},kind,{turn});
    q.id=d+'/'+parent+'/'+kind+'-'+i;
    q.exposed=true;
    if(items.some(t=>t.d===d&&overlaps(t,q,.005)))throw new LayoutConflict(q.id,'XY','Conflicting stowage');
    items.push(q);
  }
  for(const {a,b,y,s,n,pitch,path} of runs)for(let i=0;i<n;i++){
    const x=(a+b)/2+(i-(n-1)/2)*pitch;
    const out=y+s*(.118+sizes.stowedChair[1]/2);
    if(Math.abs(out)+sizes.stowedChair[1]/2>m.weather.A.inner-1.22)
      throw new LayoutConflict(path,'Y','No passage outside chair backs');
    place('stowedChair',path,'A',x,out,s===1?0:2,i);
  }
  for(const s of [-1,1]){
    const l=sizes.deckSettee[0],w=sizes.deckSettee[1];
    if(tail.b-tail.a<l+.4||tail.width(tail.b)<w+1.28)
      throw new LayoutConflict(tail.name,'XY','No room for rail seats');
    const x=tail.b-l/2-.216;
    place('deckSettee',tail.name,'A',x,s*(tail.width(x)-w/2-.137),s>0?2:0,s);
    place('deckSettee',top.name,'boat',top.a+w/2+.163,s*(machine.hi+.88),3,s);
    posts.push({id:'A/'+top.name+'/pillar-'+s,x:top.a+.082,y:s*(machine.hi-.076),after:true});
  }
  place('deckSettee',machine.id,'A',machine.a-sizes.deckSettee[1]/2-.152,machine.lo+.092,1,0);
  for(const {id,x,y,s} of boatWinches(m.houses.boat))place('boatWinch',id,'boat',x,y,s===1?0:2,s);
  for(const {kind,id,x,y,turn,i} of afterSeats(m.houses.boat))place(kind,id,'boat',x,y,turn,i);
  const games=m.houses.boat.ids.get('games-store');
  const pitch=sizes.stowedChair[0]+.032;
  if(games.h<5.798)throw new LayoutConflict(games.id,'Y','Chair backs cross entrance');
  for(const [i,offset] of [1.05+2*pitch,1.05+pitch,1.05,-2.37].entries()){
    place('stowedChair',games.id,'boat',games.a-.497,-offset,1,i);
    items.at(-1).floorRise=games.floorRise;
  }
  for(const {id,x,y,rise,i} of deckFans(m.houses.boat)){
    place('deckFan',id,'boat',x,y,3,i);
    items.at(-1).floorRise=rise;
  }
  // The lower bench in st0402 stands on the splayed B ledge,
  // directly beneath the seat on A. The reverse shows its port mate.
  const entrance=m.houses.B.ids.get('b-second-aft');
  const ledge=strip('B','Second-class entrance');
  const [len,w]=sizes.deckSettee;
  const x=ledge.b-.177-len/2,y=entrance.hi+.131+w/2;
  if(ledge.width(x-len/2)<y+w/2+.72||x-len/2<entrance.a+.33)
    throw new LayoutConflict(entrance.id,'XY','No passage round the B seat');
  for(const s of [-1,1])place('deckSettee',entrance.id,'B',x,s*y,s>0?0:2,s);
  for(const {x,y,turn,i} of poopSeats(m.moorings,m.cargo))place('deckSettee','poop','B',x,y,turn,i);
  const front=m.weather.A.b,bridge=m.houses.boat.bridge,head=plan.cabins.head;
  if(front-head<2.22||bridge.b<front-.06)
    throw new LayoutConflict('A/under bridge','X','No support for bridge front');
  for(const k of [-1,0,1])posts.push({id:'A/bridge/pillar-'+k,x:front-.103,y:k*(bridge.hi-.258)});
  return {items,posts,top,tail,machine,runs,front,bridge,head,recess};
}

// Four 15 cwt electric boat winches. NARA around (8342,4582) and
// (5346,4747), Plate III, and the warping ends visible in the photos.
export function boatWinches({grand,quarters,afterLight,engineRooms}){
  const row=[];
  for(const s of [-1,1]){
    const tank=engineRooms[s<0?1:2];
    const v=s>0?tank.hi:-tank.lo;
    const id='winch-'+(s<0?'starboard':'port');
    if(grand.hi<quarters.edge+1.28||v<afterLight.hi+2.4)
      throw new LayoutConflict('boat/'+id,'Y','No room for boat winch outside house');
    row.push({id:grand.id,x:grand.b+1.166,y:s*(quarters.edge+1.077),s});
    row.push({id:tank.id,x:tank.a-1.164,y:s*(afterLight.hi+1.298),s});
  }
  return row;
}

// Two independent exposures (st0393/0394) show a bench to starboard
// and five chair backs to port. No inference about chairs behind them.
export function afterSeats({platforms,second,stairs}){
  const roof=platforms.find(r=>r.id==='boat-smoking-room-raised-roof');
  const seats=[];
  for(const s of [-1,1]){
    const stair=stairs.find(q=>q.finish[0]===roof.a&&q.finish[1]*s>0);
    const kind=s<0?'deckSettee':'stowedChair',n=s<0?1:5;
    const [w,h]=sizes[kind],pitch=w+.034;
    const a=stair.finish[1]*s+stair.width/2+.136,b=roof.hi-.237;
    const id=roof.id+'-'+(s<0?'starboard':'port');
    if(b-a<w+(n-1)*pitch)throw new LayoutConflict(id,'Y','Seats obstruct smoking roof steps');
    for(let i=0;i<n;i++)seats.push({kind,id,x:roof.a-.122-h/2,
      y:s*((a+b)/2+(i-(n-1)*.5)*pitch),turn:1,i});
  }
  const [w,h]=sizes.deckSettee;
  if(second.hi+h+.28>stairs[0].finish[1]-stairs[0].width/2||second.w<w+.5)
    throw new LayoutConflict(second.id,'XY','Side seat obstructs stair approach');
  seats.push({kind:'deckSettee',id:second.id,x:second.b-.213-w/2,y:second.hi+h/2+.142,turn:0,i:0});
  return seats;
}

// The forward fan is beside the port stair. A second motor on the
// roof can be seen from both directions in st0367 and st0369.
export function deckFans({platforms,stairs,uptake,compass}){
  const roof=platforms.find(r=>r.id==='boat-lounge-raised-roof');
  const step=stairs.find(q=>q.finish[0]===roof.b);
  const b=uptake[1].a,a=compass.b;
  const y=(step.finish[1]+step.width/2+roof.ring[13][1])*.5;
  if(b-a<4.3||y<step.finish[1]+step.width/2+1.06||y>roof.ring[13][1]-.9)
    throw new LayoutConflict(roof.id+'/fan','XY','Insufficient passage at compass or step');
  return [{id:roof.id,x:roof.b+1.071,y,i:0,rise:0},
    {id:roof.id,x:a+.49*(b-a),y:uptake[1].hi+.569,i:1,rise:roof.rise}];
}

// Three longitudinal banks in the gap behind the poop cranes (st0402).
// The centre gives both seat faces. The two outer backs are less clear.
export function poopSeats({bridge},cargo){
  const crane=cargo.gear.find(q=>q.kind==='crane'&&q.n===6);
  const [l,w]=sizes.deckSettee,bank=[],end=crane.x-1.372;
  if(end-2*l<bridge.front+7.204||crane.y===0||Math.abs(crane.y)-crane.r<4.6)
    throw new LayoutConflict('B/poop/seats','XY','No clear seat run between vents and crane');
  for(const y of [-3.064,0,3.064])for(const s of [-1,1])for(const j of [0,1])
    bank.push({x:end-l/2-j*(l+.068),y:y+s*(w/2+.021),turn:s===1?0:2,i:bank.length});
  return bank;
}
