import {inside} from '../ship/partitions.js';
import {LayoutConflict} from '../ship/relativeLayout.js';
import {height} from './structure.js';

export const postal=['g-post-office','g-registered-letter-room','g-post-office-stair-vestibule','g-baggage'];
const midpoint=(a,b)=>(a+b)/2;
const close=(a,b)=>Math.abs(a-b)<.0001;
function stations(knots,pitch){
  const out=[];
  for(const b of knots.sort((a,b)=>a-b)){
    const a=out.at(-1);
    if(a!==undefined){
      if(close(a,b))continue;
      const n=Math.max(1,Math.round((b-a)/pitch));
      for(let i=1;i<n;i++)out.push(a+(b-a)*i/n);
    }
    out.push(b);
  }
  return out;
}

export function entryDoor(model,r){
  if(!r||r.noWalls||r.parent||r.w*r.h>105||r.w*r.h<2.5)return;
  const doors=model.doors.leaves.filter(t=>t.room===r&&!t.reverse&&t.span>.42);
  return doors.find(t=>t.o.shared.length===1)??doors[0];
}

// Follow the passage outside a cabin to the next partitions. A closed
// neighbouring cabin, deck opening or the shell stops the supply pool.
function upstream(plan,deck,t){
  const opposite=t.o.shared.map(id=>plan.ids.get(id)).find(r=>r&&r!==t.room);
  const {cx,cy}=t,reach=32;
  const walls=plan.walls.filter(w=>Math.min(w.p[0],w.q[0])<cx+reach&&Math.max(w.p[0],w.q[0])>cx-reach);
  const axes=[0,1].map(k=>{
    const mid=k?cy:cx;
    const knots=[mid-reach,mid+reach];
    for(let i=-6;i<=6;i++)knots.push(mid+i*.085);
    for(const h of deck.holes)for(const v of k?[h.lo,h.hi]:[h.a,h.b])if(Math.abs(v-mid)<reach)knots.push(v);
    for(const w of walls)for(const v of [w.p[k],w.q[k]])if(Math.abs(v-mid)<reach)knots.push(v);
    return stations(knots,.46);
  });
  const [xs,ys]=axes;
  const at=[cx-.1*t.nx,cy-.1*t.ny];
  const start=axes.map((a,i)=>a.findIndex(x=>x>at[i])-1);
  const todo=[start],seen=new Set(),rects=[],tiles=new Map();
  const rooms=plan.rooms.filter(r=>!r.noWalls&&!r.parent&&r.a<cx+reach&&r.b>cx-reach);
  while(todo.length){
    const [i,j]=todo.pop();
    if(i<0||j<0||i>=xs.length-1||j>=ys.length-1)continue;
    const k=i+j*xs.length;
    if(seen.has(k))continue;
    seen.add(k);
    const x=midpoint(xs[i],xs[i+1]),y=midpoint(ys[j],ys[j+1]);
    const contains=r=>x>=r.a&&x<=r.b&&y>=r.lo&&y<=r.hi;
    if(opposite?!inside([x,y],opposite.ring):rooms.some(r=>contains(r)&&inside([x,y],r.ring)))continue;
    if(deck.holes.some(contains)||!deck.strips.some(s=>x>=s.a&&x<=s.b&&Math.abs(y)<s.width(x)))continue;
    tiles.set(k,{x,y,i,j,distance:Infinity});
    rects.push([xs[i],ys[j],xs[i+1],ys[j+1]]);
    todo.push([i-1,j],[i+1,j],[i,j-1],[i,j+1]);
  }
  // Propagate the prescribed head along the passage rather than
  // materialising the entire supply pool at once. Travel slows towards
  // the front. Even at 120 seconds it stays inside the sampled area.
  const root=tiles.get(start[0]+start[1]*xs.length);
  const pending=[];
  if(root){root.distance=0;pending.push(root);}
  for(let k=0;k<pending.length;k++){
    const a=pending[k],id=a.i+xs.length*a.j;
    for(const delta of [-1,1,-xs.length,xs.length]){
      const b=tiles.get(id+delta);
      if(!b)continue;
      const d=a.distance+Math.hypot(b.x-a.x,b.y-a.y);
      if(d>=b.distance-1e-7)continue;
      b.distance=d;pending.push(b);
    }
  }
  const point=(x,y)=>{
    const i=xs.findIndex(v=>v>x)-1,j=ys.findIndex(v=>v>y)-1;
    return i<0||j<0?null:tiles.get(i+j*xs.length);
  };
  const corners=new Map(),key=(x,y)=>x+'/'+y;
  for(const {i,j,x,y,distance} of tiles.values()){
    for(const u of [xs[i],xs[i+1]])for(const v of [ys[j],ys[j+1]]){
      const k=key(u,v);
      corners.set(k,Math.min(corners.get(k)??Infinity,distance+Math.hypot(x-u,y-v)));
    }
  }
  function sample(x,y){
    const distance=corners.get(key(x,y))??point(x,y)?.distance??Infinity;
    const d=Math.max(0,distance-1);
    const bed=deck.strips.find(s=>s.a<=x&&x<=s.b)?.z(x,y)??t.z;
    return {bed:bed+.006,delay:d>=reach-2?Infinity:d/(1-d/(reach-2))};
  }
  // Near the moving front the imposed head feathers into a shallow
  // runout instead of climbing to full depth in a single mesh cell.
  const range=t=>(reach-2)*t/(reach-2+t);
  function level(head,time,delay,bed){
    if(time<delay)return -60;
    if(!delay)return head(time);
    const room=Math.max(0,range(time)-range(delay));
    return Math.min(head(time-delay),bed+.085*room);
  }
  return {level,rects:rects.filter(([x,y,u,v])=>point(midpoint(x,u),midpoint(y,v)).distance<reach),sample,point};
}

export function floodGrid(model,id,branch=false){
  const mail=id==='mail',plan=mail?model.houses.G:Object.values(model.houses).find(p=>p.ids.has(id));
  const rooms=(mail?postal:[id]).map(k=>plan?.ids.get(k));
  const fail=(axis,msg)=>{throw new LayoutConflict('flood/'+id,axis,msg);};
  if(rooms.some(r=>!r))fail('XY','Missing room');
  const d=plan.d,doors=mail?model.doors.leaves.filter(t=>t.d===d&&
    t.o.shared.length===2&&t.o.shared.every(k=>postal.includes(k))):[entryDoor(model,rooms[0])];
  const control=mail?doors.find(t=>t.id===postal[1]):doors[0];
  if(!control||mail&&doors.length!==3)fail('XY','Missing usable doorway');
  const deck=model.ship.floors.find(f=>f.d===d);
  const hole=mail&&deck.holes.find(q=>q.name==='mail-o');
  if(mail&&!hole)fail('XY','No Orlop stair');
  // The paired flight up to F has treads above G, not a second hole in G.
  // Its floor is excluded from room rings for navigation. Include that
  // floor in the hydraulic footprint of the landing at the foot of the run.
  const landing=mail&&plan.ids.get('g-post-office-stair-vestibule');
  const up=mail&&model.report.climbs.find(c=>c.name==='mail-f'&&c.from===d)?.flights[0];
  if(mail&&(!up||!close(up.start[0],hole.b)||!close(up.finish[0],hole.a)
    ||!close(landing.a,hole.b)||up.start[1]<=hole.hi||up.start[1]>=landing.hi))
    fail('XY','Mail return no longer meets the stair landing');
  const underReturn=(x,y)=>mail&&x>hole.a&&x<hole.b&&y>hole.hi&&y<landing.hi;
  const focus=mail?rooms[1]:rooms[0];
  const pitch=mail?.145:branch?.32:.085;
  const xy=rooms.flatMap(r=>r.ring);
  if(hole)xy.push([hole.a,hole.lo],[hole.b,hole.hi]);
  const xs=stations(xy.map(p=>p[0]),pitch),ys=stations(xy.map(p=>p[1]),pitch);
  if(xs.length*ys.length>45000)fail('XY','Area too large for local flooding');
  const nx=xs.length-1,ny=ys.length-1;
  const cells=[{}],index=new Int32Array(nx*ny),edges=[];
  const contains=(r,x,y)=>x>=r.a&&x<=r.b&&y>=r.lo&&y<=r.hi&&inside([x,y],r.ring);
  const floor=(x,y,r)=>height(model,d,x,y,r.x)+(r.floorRise??0)+.006;
  const children=plan.rooms.filter(r=>rooms.some(p=>p.id===r.parent));
  for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
    const x=midpoint(xs[i],xs[i+1]),y=midpoint(ys[j],ys[j+1]);
    const room=rooms.find(r=>contains(r,x,y))||(underReturn(x,y)?landing:null);
    if(!room||children.some(r=>contains(r,x,y))||deck.holes.some(q=>x>q.a&&x<q.b&&y>q.lo&&y<q.hi))continue;
    const object=room.furnishings?.find(q=>contains(q,x,y));
    // Approximate displacement by a porous footprint. Water can run
    // beneath open bedsteads, but has to go around tall solid joinery.
    const block=object&&/wardrobe|cabinet|sorting|luggage|mailbags|chest/.test(object.kind);
    const porosity=block?.32:object?.86:1;
    const w=xs[i+1]-xs[i],h=ys[j+1]-ys[j];
    const bed=floor(x,y,room);
    index[i+nx*j]=cells.length;
    cells.push({x,y,i,j,w,h,bed,area:w*h*porosity,room,drag:block?1.6:object?.13:.018,porosity});
  }
  const at=(i,j)=>i>=0&&i<nx&&j>=0&&j<ny?index[i+nx*j]:0;
  const links=new Map(doors.map(t=>[t,0]));
  function join(a,b,axis,k,lo,hi){
    if(!a&&!b)return;
    const l=cells[a],r=cells[b];
    const distance=axis?midpoint(l.h||0,r.h||0):midpoint(l.w||0,r.w||0);
    if(a&&b&&l.room===r.room){
      edges.push({a,b,width:(hi-lo)*Math.min(l.porosity,r.porosity),distance,drag:Math.max(l.drag,r.drag)});
      return;
    }
    // Egress from the mail stair is through the open end only. The
    // partition along the long side is intact, even above the sill.
    if(mail&&!a&&b&&!axis&&close(k,hole.b)&&lo>=hole.lo-.0001&&hi<=hole.hi+.0001){
      edges.push({a:0,b,width:hi-lo,distance,drag:0,gate:{sill:r.bed,top:r.bed+2}});
      return;
    }
    if(mail?(!a||!b):a&&b)return;
    for(const t of doors){
      if(!close(axis?t.cy:t.cx,k)||Math.abs(axis?t.dx:t.dy)<.999)continue;
      const c=axis?t.cx:t.cy;
      const width=Math.min(hi,c+t.span/2)-Math.max(lo,c-t.span/2);
      if(width<1e-6)continue;
      const sill=Math.max(l.bed??-Infinity,r.bed??-Infinity,t.z+.015);
      const gate={sill,top:t.z+t.h,gap:Math.max(sill+.002,t.low),control:t===control,door:t};
      edges.push({a:a&&b?a:0,b:b||a,width,distance,drag:0,gate});
      links.set(t,links.get(t)+width);
    }
  }
  for(let j=0;j<ny;j++)for(let i=0;i<=nx;i++)join(at(i-1,j),at(i,j),0,xs[i],ys[j],ys[j+1]);
  for(let j=0;j<=ny;j++)for(let i=0;i<nx;i++)join(at(i,j-1),at(i,j),1,ys[j],xs[i],xs[i+1]);
  for(const [t,w] of links)if(Math.abs(w-t.span)>.002)fail('XY','Obstructed threshold at '+t.id);
  const sources=edges.filter(e=>!e.a);
  if(!sources.length)fail('XY','Inlet misses floor');
  const sill=Math.min(...sources.map(e=>e.gate.sill));
  const level=mail?1.14:1.05;
  // Prescribed upstream head, local to this stair or door. The stair
  // is already partly flooded when this short observation starts.
  const head=t=>sill+(mail?Math.min(level,t<4?.15*(t-4):.38*(1-Math.exp(-(t-4)/2))+.022*(t-4)):
    Math.min(level,t<2?.018*(t-2):.235*(1-Math.exp(-(t-2)/2))+.018*(t-2)));
  function locate(x,y){
    const i=xs.findIndex(u=>u>x)-1,j=ys.findIndex(v=>v>y)-1;
    return at(i,j);
  }
  const floorArea=cells.slice(1).reduce((sum,c)=>sum+c.area,0);
  const supply=hole||branch?null:upstream(plan,deck,control);
  const reservoir=hole?[[hole.a,hole.lo,hole.b,hole.hi]]:supply?.rects??[];
  const below=hole?model.houses.orlop.rooms.find(r=>inside([midpoint(hole.a,hole.b),midpoint(hole.lo,hole.hi)],r.ring)):null;
  return {id,mail,d,rooms,focus,doors,control,hole,below,supply,cells,edges,at,locate,underReturn,xs,ys,head,sill,floorArea,reservoir,dt:mail?1/75:1/90};
}

// Room trials alone have a prescribed supply. Add the other cabins on
// that passage at a coarser pitch, retaining their real thresholds and
// individual cell loads. The ship-wide replay already has its own map.
export function passageGrid(model,id){
  const g=floodGrid(model,id);
  if(!g.supply)return g;
  const rooms=new Map(),locate=g.locate;
  const plan=model.houses[g.d];
  for(const r of plan.rooms){
    if(r===g.focus||r.a>g.control.cx+32||r.b<g.control.cx-32)continue;
    const t=entryDoor(model,r);
    if(!t||t.o.shared.length!==1)continue;
    const x=t.cx-.08*t.nx,y=t.cy-.08*t.ny;
    if(!g.supply.point(x,y))continue;
    const {delay,bed}=g.supply.sample(x,y);
    if(delay>120)continue;
    let sub;
    try{sub=floodGrid(model,r.id,true);}
    catch(error){
      // A room without a usable threshold cannot receive this inlet.
      if(error instanceof LayoutConflict)continue;
      throw error;
    }
    const offset=g.cells.length-1;
    for(let i=1;i<sub.cells.length;i++)g.cells.push(sub.cells[i]);
    for(const e of sub.edges){
      if(e.a)e.a+=offset;
      e.b+=offset;
      if(e.gate){e.gate.control=false;e.gate.delay=delay;e.gate.bed=bed;}
      g.edges.push(e);
    }
    const shift=i=>i?i+offset:0;
    rooms.set(r,{xs:sub.xs,ys:sub.ys,at:(i,j)=>shift(sub.at(i,j)),locate:(x,y)=>shift(sub.locate(x,y))});
    g.doors.push(t);g.rooms.push(r);
  }
  g.branches=rooms;
  g.locate=(x,y)=>{
    const i=locate(x,y);
    if(i)return i;
    for(const [r,branch] of rooms){
      if(x>=r.a&&x<=r.b&&y>=r.lo&&y<=r.hi){
        const k=branch.locate(x,y);
        if(k)return k;
      }
    }
    return 0;
  };
  return g;
}
