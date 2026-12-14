import {Batch,along,polygon,raise} from './batch.js';
import {height,pairs} from './structure.js';
import {rectangle} from '../ship/paperRegions.js';
import {roofHeight} from '../ship/weatherFront.js';
import {triangles} from './navigation.js';
import {drawPartitions,lid,partitionBarriers} from './joinery.js';
import {renderBoats} from './boats.js';
import {glassDome} from './grand.js';
import {bridgeEquipment,registerBridge} from './instruments.js';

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
  const {compassTop:r,afterLight:g}=plan;
  nav.solid(g,deck(m,[g.a,0])[2],deck(m,[g.b,0])[2]+1.38,'After Grand skylight');
  const z=deck(m,[r.x,r.y],r.rise)[2];
  nav.barrier([r.x+.27,r.y],[r.x+.27,r.y],z,z+1.46,r.name,.43);
  for(const [p,q] of pairs(r.ring)){
    if(p[0]===q[0]&&p[0]===r.a)continue;
    nav.barrier(p,q,z,z+1,r.name,.09);
  }
  const c=plan.compass;
  for(const i of [-1,1])for(const j of [-1,1]){
    const foot=[c.x+i*c.w*.46,c.y+j*c.h*.46],top=[c.x+i*.64,c.y+j*.65];
    nav.barrier(foot,top,z-2.49,z-.15,'Compass platform leg',.109);
  }
}

function horizontal(b,key,ring,shade=1){
  b.face(key,ring,shade,null,triangles(ring).flat());
}
function platform(b,m,r){
  const top=elevated(m,r.ring,r.rise),low=elevated(m,r.ring,r.start??0);
  horizontal(b,'teak',top);
  b.loft('paint',low,top);
  b.loft('gunmetal',low,low.map(p=>raise(p,.065)));
  for(const [p,q] of pairs(top))b.beam('white',p,q,.071,.083);
}

function stairs(b,m,q){
  const {treads}=q;
  const ends=[[],[]];
  for(let i=0;i<treads.length;i++){
    const t=treads[i],top=elevated(m,t.ring,t.lift);
    const bottom=elevated(m,t.ring,q.open?t.lift-.053:i?treads[i-1].lift-.01:0);
    horizontal(b,'teak',top);
    b.loft('dark',bottom,top);
    for(let k=0;k<2;k++){
      ends[k].push(top[k?3:0]);
      if(i===treads.length-1)ends[k].push(top[k?2:1]);
    }
  }
  for(const edge of ends){
    const a=edge[0],h=edge.at(-1);
    b.beam('walnut',raise(a,-.11),raise(h,-.1),.08,.22);
    for(const base of [a,h])b.rod('paint',base,raise(base,.82),.026,6);
    for(const level of [.41,.82])b.rod('white',raise(a,level),raise(h,level),.021,6);
  }
}

function compass(b,m,plan){
  const {x,y,w,h}=plan.compass;
  const z=deck(m,[x,y],plan.compassTop.rise-.15)[2];
  for(const i of [-1,1])for(const j of [-1,1]){
    const base=deck(m,[x+i*w*.46,y+j*h*.46],roofHeight(plan.loungeRoof.id));
    const up=[x+i*.64,y+j*.65,z];
    b.rod('paint',base,up,.066,8);
    b.rod('paint',base,raise(base,.08),.14,10,.11,1,true);
    b.rod('white',along(base,up,.08),[x-i*.64,y+j*.65,z],.022,5);
  }
  b.box('ivory',x,y,z,1.79,1.8,.15);
  for(const s of [-1,1]){
    b.box('paint',x,y+s*.86,z+.15,1.8,.09,.89);
    b.box('dark',x,y+s*.86,z+1.03,1.86,.14,.09);
  }
  b.box('paint',x+.86,y,z+.15,.09,1.79,.89);
  b.box('dark',x+.86,y,z+1.03,.14,1.86,.09);
  b.rod('teak',[x+.27,y,z+.15],[x+.27,y,z+1.11],.19,12,.15,1,true);
  b.rod('brass',[x+.27,y,z+1.11],[x+.27,y,z+1.38],.2,14,.11,1,true);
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
  for(const f of plan.stairs)stairs(interior,m,f);
  bridgeEquipment(interior,m,plan);
  const cut=interior.finish(palette,'Boat deck · sections');
  root.add(top,cut);
  return {top,cut};
}
