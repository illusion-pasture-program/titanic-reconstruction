import {weatherHeads,coamingScreens} from './roofFittings.js';
import {roundRail} from './curves.js';
import {Batch,along,polygon,raise} from './batch.js';
import {height,pairs} from './structure.js';
import {rectangle} from '../ship/paperRegions.js';
import {roofHeight} from '../ship/weatherFront.js';
import {triangles} from './navigation.js';
import {drawPartitions,lid,partitionBarriers} from './joinery.js';
import {renderBoats} from './boats.js';
import {glassDome} from './grand.js';
import {bridgeEquipment,registerBridge} from './instruments.js';
import {officerFronts} from './officers.js';
import {grandFronts} from './gymnasium.js';

const deck=(m,[x,y],h=0)=>[x,y,height(m,'boat',x,y)+h];
const elevated=(m,ring,h)=>ring.map(p=>deck(m,p,h));

export function registerWeather(m,nav){
  const plan=m.houses.boat;
  partitionBarriers(m,nav,plan);
  registerBridge(nav,m,plan);
  for(const r of plan.platforms){
    nav.surface(elevated(m,r.ring,r.rise),'boat','floor',r.name);
  }
  for(const flight of plan.stairs)for(const t of flight.treads)
    nav.surface(elevated(m,t.ring,t.lift),'boat','step',flight.name);
  for(const {a,b,rise,id} of plan.rails){
    const z=[a,b].map(p=>deck(m,p,rise)[2]);
    nav.barrier(a,b,Math.min(...z),Math.max(...z)+1.014,id,.027);
  }
  const {compassTop:r,afterLight:g}=plan;
  nav.solid(g,deck(m,[g.a,0])[2],deck(m,[g.b,0])[2]+1.38,'After Grand skylight');
  const z=deck(m,[r.x,r.y],r.rise)[2];
  nav.barrier([r.x+.27,r.y],[r.x+.27,r.y],z,z+1.46,r.name,.43);
  for(const [p,q] of pairs(r.ring)){
    if(p[0]===q[0]&&p[0]===r.a)continue;
    nav.barrier(p,q,z,z+1,r.name,.09);
  }
  for(const {foot,top} of plan.compassLegs){
    nav.barrier(foot,top,deck(m,foot,plan.dome.start)[2],z-.15,'Compass platform leg',.109);
  }
}

function horizontal(b,key,ring,shade=1){
  b.face(key,ring,shade,null,triangles(ring).flat());
}
function platform(b,m,r){
  const top=elevated(m,r.ring,r.rise),low=elevated(m,r.ring,r.start??0);
  horizontal(b,'teak',top);
  const toe=low.map(p=>raise(p,.065));
  b.loft('paint',toe,top);
  b.loft('gunmetal',low,toe);
  for(const [p,q] of pairs(top))b.beam('white',p,q,.071,.083);
}

function guards(b,m,runs){
  const posts=new Set();
  for(const {a,b:q,n,rise} of runs){
    const base=t=>deck(m,along(a,q,t),rise);
    for(let j=0;j<=n;j++){
      const p=base(j/n),k=p.map(v=>Math.round(1000*v)).join('/');
      if(posts.has(k))continue;
      posts.add(k);
      b.rod('paint',p,raise(p,1.023),.019,9);
      b.rod('white',p,raise(p,.095),.046,9,.032,1,true);
      for(const h of [.36,.69,1.015])b.rod('paint',raise(p,h-.031),raise(p,h+.031),.029,8,.029,1,true);
    }
    for(const h of [.36,.69,1.015])b.rod('white',raise(base(0),h),raise(base(1),h),h===1.015?.022:.012,8);
  }
}

// st0369 shows open risers, dark cheeks fixed to shoes and a
// continuous tubular handhold turning back to the second tread.
function roofStair(b,m,q){
  const {dx,dy,run,rise,width,treads}=q;
  const pt=(u,v,h)=>deck(m,[q.start[0]+dx*u-dy*v,q.start[1]+dy*u+dx*v],h);
  const len=run/treads.length;
  for(let j=0;j<treads.length;j++){
    const mid=(j+.5)*len;
    for(const i of [-1,0,1]){
      const z=treads[j].lift-.022;
      b.beam('solidTeak',pt(mid+i*len/3,-width/2,z),pt(mid+i*len/3,width/2,z),len/3-.006,.044);
    }
  }
  for(const s of [-1,1]){
    const at=(u,z,v=0)=>pt(u,s*(width/2+v),z);
    b.beam('iron',at(-.026,.049),at(run,rise+.027),.067,.154);
    b.beam('paint',at(-.105,.015),at(.189,.015),.104,.029);
    b.beam('white',at(.32,.338,.041),at(.49,.36,.041),.017,.064);
    for(const u of [.343,.455])b.rod('steel',at(u,.335,.031),at(u,.335,.056),.017,8,.016,1,true);
    const path=[at(.351,.337,.047)];
    const curve=(t,r,u)=>{
      const p=path.at(-1);
      for(let j=1;j<=18;j++){
        const k=j/18;
        const next=along(along(along(p,t,k),along(t,r,k),k),along(along(t,r,k),along(r,u,k),k),k);
        path.push(next);
      }
    };
    curve(at(-.024,.333,.047),at(-.058,.588,.047),at(.103,.844,.047));
    curve(at(.324,1.122,.047),at(run-.182,rise+1.015),at(run,rise+1.015));
    roundRail(b,'paint',path,.024);
  }
}

function stairs(b,m,q){
  if(!q.open)return roofStair(b,m,q);
  const {treads}=q;
  const ends=[[],[]];
  for(let i=0;i<treads.length;i++){
    const t=treads[i],top=elevated(m,t.ring,t.lift);
    const bottom=elevated(m,t.ring,t.lift-.053);
    b.face('solidTeak',top,1,null,null,[-q.dy,q.dx,0]);
    b.loft('dark',bottom,top);
    for(let k=0;k<2;k++){
      ends[k].push(top[k?3:0]);
      if(i===treads.length-1)ends[k].push(top[k?2:1]);
    }
  }
  for(const edge of ends){
    const a=edge[0],h=edge.at(-1);
    b.beam('walnut',raise(a,-.11),raise(h,-.1),.08,.22);
    for(const base of [a,h])b.rod('paint',base,raise(base,.82),.026,12,.026,1,true,true);
    for(const level of [.41,.82])roundRail(b,'white',[raise(a,level),raise(h,level)],.021);
  }
}

function compass(b,m,plan){
  const {x,y}=plan.compass;
  const z=deck(m,[x,y],plan.compassTop.rise-.15)[2];
  for(const {foot,top,brace,radius} of plan.compassLegs){
    const base=deck(m,foot,plan.dome.start),up=[...top,z];
    b.rod('paint',raise(base,.05),up,.066,20,.066,1,false,true);
    b.rod('paint',base,raise(base,.08),radius,32,.11,1,true,true);
    b.rod('white',along(base,up,.08),[...brace,z],.022,12,.022,1,false,true);
  }
  b.box('ivory',x,y,z,1.79,1.8,.15);
  for(const s of [-1,1]){
    b.box('paint',x,y+s*.86,z+.15,1.8,.09,.89);
    b.box('dark',x,y+s*.86,z+1.03,1.86,.14,.09);
  }
  b.box('paint',x+.86,y,z+.15,.09,1.79,.89);
  b.box('dark',x+.86,y,z+1.03,.14,1.86,.09);
  // The fabric screen above the solid platform in st0369 sags
  // between standards. Leave the opening on the ladder side.
  const standard=(i,j,h)=>[x+.853*i,y+.864*j,z+h];
  for(const i of [-1,1])for(const j of [-1,1])
    b.rod('iron',standard(i,j,1.067),standard(i,j,1.685),.017,6,.022,1,true);
  for(const [a,c] of [[[-1,-1],[1,-1]],[[1,-1],[1,1]],[[1,1],[-1,1]]]){
    const end=(j,h)=>{
      const [u,v]=along(a,c,j/12);
      return standard(u,v,h-.116*Math.sin(j*Math.PI/12));
    };
    roundRail(b,'iron',Array.from({length:13},(_,j)=>end(j,1.617)),.009,8);
    for(let j=0;j<12;j++){
      b.face('ivory',[end(j,1.155),end(j+1,1.155),end(j+1,1.617),end(j,1.617)]);
    }
  }
  b.rod('solidTeak',[x+.27,y,z+.15],[x+.27,y,z+1.11],.19,40,.15,1,true,true);
  b.rod('brass',[x+.27,y,z+1.11],[x+.27,y,z+1.38],.2,40,.11,1,true,true);
}

function skylight(b,m,box,h,ridge,cols){
  const {a,b:end,lo,hi}=box,y=(lo+hi)/2;
  const at=(x,v,k)=>deck(m,[x,v],h+k);
  const base=rectangle(box);
  b.loft('white',elevated(m,base,h),elevated(m,base,h+.42));
  for(const s of [lo,hi]){
    const foot=x=>at(x,s,.42),peak=x=>at(x,y,ridge);
    for(let i=0;i<cols;i++){
      const x=a+(end-a)*i/cols,u=a+(end-a)*(i+1)/cols;
      b.face('pane',[foot(x),foot(u),peak(u),peak(x)]);
      b.beam('white',foot(x),foot(u),.089,.101);
      b.beam('paint',peak(x),peak(u),.096,.083);
      for(const t of [x,u])b.beam('paint',foot(t),peak(t),.052,.087);
      for(const t of [.34,.68])b.beam('paint',along(foot(x),peak(x),t),along(foot(u),peak(u),t),.03,.04);
    }
  }
  for(const x of [a,end])b.face('paint',[at(x,lo,.42),at(x,hi,.42),at(x,y,ridge)]);
}

function grandRoof(b,m,plan){
  const r=plan.grand,g=plan.grandCut;
  const x=(m.wells.forward.a+g.b)/2,y=0,rx=g.b-x-.28,ry=3.7;
  const hole=polygon(x,y,0,rx,ry,48).map(t=>t.slice(0,2));
  lid(b,m,r,[hole]);
  const outer=roofHeight('boat-forward-first-class-entrance-house');
  const extent={a:x-rx-.2,b:x+rx+.2,lo:-ry-.24,hi:ry+.24};
  const rim=rectangle(extent);
  b.loft('paint',elevated(m,rim,r.rise),elevated(m,rim,outer));
  b.loft('white',elevated(m,rim,outer-.072),elevated(m,rim,outer));
  // Broad diffusing skylight and the curved decorative light below it.
  horizontal(b,'diffuser',elevated(m,rim,outer));
  for(let i=0;i<13;i++){
    const x=extent.a+(extent.b-extent.a)*i/12;
    b.beam('paint',deck(m,[x,extent.lo],outer),deck(m,[x,extent.hi],outer),.05,.081);
  }
  const h=height(m,'boat',x,y);
  glassDome(b,m,{x,y,rx,ry},h+r.rise-.081,outer-r.rise-.102);
}

function afterRoof(b,m,plan){
  const box=plan.afterLight,h=m.wells.after,x=(h.a+h.b)/2;
  const ring=rectangle(box);
  const base=height(m,'boat',x);
  b.loft('paint',elevated(m,ring,0),elevated(m,ring,.987));
  b.loft('white',elevated(m,ring,.916),elevated(m,ring,1));
  const at=(x,t)=>deck(m,[x,box.hi*t],.986+.254*(1-t*t));
  for(let i=-5;i<5;i++){
    const p=at(box.a,i/5),q=at(box.b,i/5),r=at(box.b,(i+1)/5),s=at(box.a,(i+1)/5);
    b.face('diffuser',[p,q,r,s]);b.beam('paint',p,q,.037,.051);
    for(let j=0;j<=10;j++)b.beam('paint',along(p,q,j/10),along(s,r,j/10),.061,.069);
    for(const x of [box.a,box.b])b.face('paint',[at(x,i/5),at(x,(i+1)/5),deck(m,[x,0],.986)]);
  }
  b.loft('walnut',h.outline.map(([x,y])=>deck(m,[x,y],-.117)),h.outline.map(([x,y])=>[x,y,base+.137]));
  glassDome(b,m,{x,rx:h.r,ry:h.r},base+.128,.958);
}

export function upperWorks(m,palette,root){
  const plan=m.houses.boat,b=new Batch();
  // Raised roof platforms are kept separate from full-height rooms.
  for(const r of plan.roofs)if(r.id!=='grand-entrance'){
    const flue=m.houses.tankTop?.plant?.ducts.find(t=>t.pipe.stack.support===r);
    const cuts=flue?[flue.pipe.ring]:[];
    if(r===plan.quarters.roof){
      // The overhead opening was observed in the wreck above the desk.
      // Bar pattern and clear sizes are estimates. Keep clear of the lead-in.
      const radio=plan.ids.get('boat-marconi'),h=r.rise;
      const light={a:radio.a+.352,b:radio.a+1.053,lo:radio.y-.594,hi:radio.y+.594};
      const ring=rectangle(light);
      cuts.push(ring);
      b.loft('white',elevated(m,ring,h),elevated(m,ring,h+.14));
      for(const [p,q] of pairs(ring))b.beam('paint',deck(m,p,h+.14),deck(m,q,h+.14),.054,.046);
      b.face('glass',elevated(m,ring,h+.14));
      for(let i=1;i<4;i++){
        const y=light.lo+i*(light.hi-light.lo)/4;
        b.beam('paint',deck(m,[light.a,y],h+.145),deck(m,[light.b,y],h+.145),.027,.038);
      }
    }
    lid(b,m,r,cuts);
  }
  weatherHeads(b,m,plan);
  renderBoats(b,m,true);
  grandRoof(b,m,plan);
  const eng=plan.cylinder;
  skylight(b,m,{a:eng.a+.29,b:eng.b-.28,lo:-2.64,hi:2.64},eng.rise,roofHeight('reciprocating-engine-skylight')-eng.rise,10);
  afterRoof(b,m,plan);
  const top=b.finish(palette,'Boat deck · deckhouses and raised roofs');
  const interior=new Batch();
  drawPartitions(interior,m,{...plan,roofs:[]});
  for(const r of plan.platforms)if(!r.openBelow)platform(interior,m,r);
  compass(interior,m,plan);
  guards(interior,m,plan.rails);
  coamingScreens(interior,m,plan.platforms.find(r=>r.id===plan.loungeRoof.id));
  for(const f of plan.stairs)stairs(interior,m,f);
  const moving=[];
  bridgeEquipment(interior,m,plan,(kind,hub)=>{
    const batch=new Batch();moving.push({kind,hub,batch});return batch;
  });
  officerFronts(interior,m,plan);
  grandFronts(interior,m,plan);
  const cut=interior.finish(palette,'Boat deck · sections');
  root.add(top,cut);
  for(const item of moving){
    const pivot=item.pivot=item.batch.finish(palette,item.kind);
    pivot.position.fromArray(item.hub);
    for(const part of pivot.children)part.position.copy(pivot.position).negate();
    cut.add(pivot);
  }
  function steer(angle,lever){
    for(const {kind,pivot} of moving){
      if(kind==='wheel')pivot.rotation.x=angle*Math.PI*6;
      else pivot.rotation.y=-lever;
      pivot.updateMatrix();
    }
  }
  return {top,cut,steer};
}
