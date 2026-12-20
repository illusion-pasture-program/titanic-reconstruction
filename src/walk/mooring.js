import {tube} from './plantParts.js';
import {studCable} from './studCable.js';
import {cowl} from './deckFans.js';
import {along,raise} from './batch.js';
import {height,pairs} from './structure.js';
import {wheel,binnacle,telegraph} from './instruments.js';
import {length} from '../ship/partitions.js';
import {LayoutConflict} from '../ship/relativeLayout.js';

const sides=[-1,1],tau=Math.PI*2;
const deck=(m,[x,y],z=0)=>[x,y,height(m,'B',x,y)+z];
const move=([x,y,z],a,c,h=0)=>[x+a,y+c,z+h];
export function registerMoorings(m,nav){
  const {items,lines,bridge:q}=m.moorings;
  for(const t of items){
    for(const p of t.ring)if(!nav.at(...p,'B'))throw new LayoutConflict(t.id,'XY','Base leaves floor');
    const top=t.z+(t.head?t.head+(t.pipe??0):t.kind==='skylight'?.68:1.242);
    if(t.r)nav.barrier([t.x,t.y],[t.x,t.y],t.z-.1,top,t.id,2*t.r);
    else if(t.kind==='reserve anchor'){
      for(const [p,g] of pairs(t.ring))nav.barrier(p,g,t.z-.19,top,t.id);
      nav.barrier([t.a,0],[t.b,0],t.z-.126,top,t.id,.533);
    }else nav.solid(t,t.z-.131,top,t.id);
  }
  for(const {id,p,q,r,h} of lines){
    const edge=[p,q].map(v=>deck(m,v)[2]);
    nav.barrier(p,q,Math.min(...edge)-.05,Math.max(...edge)+h,id,2*r);
  }
  nav.surface(q.ring,'B','floor',q.id,q.z);
  for(const t of q.treads)nav.surface(t.ring,'B','step',q.id,t.z);
  for(const [a,c] of q.rails)nav.barrier(a,c,q.z,q.z+1.034,q.id,.052);
  for(const p of q.supports)nav.barrier(p,p,deck(m,p)[2]-.018,q.z,q.id,.128);
  for(const [kind,x,y] of q.fittings){
    if(kind==='wheel')nav.barrier([x-.175,-.561],[x-.175,.561],q.z,q.z+1.6,q.id,.194);
    else nav.barrier([x,y],[x,y],q.z,q.z+1.15,q.id,kind==='telephone'?.175:.429);
  }
  for(const y of [q.side,q.inner])nav.barrier([q.start,y],[q.end,y],q.treads[0].low,q.z+.86,q.id,.047);
  nav.barrier([q.end,q.side],[q.end,q.inner],q.treads[0].low,q.z-.214,q.id,.063);
}

function railing(b,a,c){
  const n=Math.ceil(length(a,c)/1.157);
  for(let i=0;i<=n;i++){
    const p=along(a,c,i/n);
    b.rod('paint',p,raise(p,1.016),.022,6);
    b.rod('steel',p,raise(p,.089),.042,6,.038,1,true);
  }
  for(let i=1;i<4;i++)b.rod('paint',raise(a,.247*i),raise(c,.247*i),.012,5);
  b.beam('oak',raise(a,1.018),raise(c,1.018),.069,.042);
}

function docking(b,m,q){
  const {z,front,side,inner,half,treads}=q,at=p=>[...p,z];
  const ring=q.ring.map(at);
  b.prism('teak',ring.map(p=>raise(p,-.128)),.128);
  for(const [p,v] of q.rails){
    b.beam('walnut',raise(at(p),-.067),raise(at(v),-.067),.044,.153);
    railing(b,at(p),at(v));
  }
  for(const p of q.supports){
    const a=deck(m,p),c=at(p);
    b.rod('paint',a,c,.061,8);
    b.rod('iron',a,raise(a,.108),.134,9,.117,1,true);
    for(const sign of sides){
      const v=move(c,0,sign*.699,-.16);
      if(Math.abs(v[1])<half-.21)b.beam('ivory',raise(c,-.91),v,.067,.088);
    }
  }
  for(let j=0;j<q.supports.length;j+=2){
    const [p,r]=q.supports.slice(j,j+2);
    b.beam('paint',raise(at(p),-.179),raise(at(r),-.179),.064,.117);
    if(Math.abs(p[1])>half-2){
      b.beam('ivory',deck(m,p,.096),raise(at(r),-.161),.052,.054);
      b.beam('ivory',deck(m,r,.096),raise(at(p),-.161),.052,.054);
    }
  }
  for(const t of treads){
    b.box('teak',t.x,t.y,t.z-.041,t.w+.005,t.h,.041);
    b.box('brass',t.a+.012,t.y,t.z,.022,t.h,.005);
  }
  for(const y of [side,inner]){
    const a=[q.start,y,treads[0].low],c=[q.end,y,z];
    b.beam('paint',a,c,.069,.218);
    b.rod('oak',raise(a,1.04),raise(c,1.04),.033,9);
    for(const p of [a,along(a,c,.5),c])b.rod('paint',p,raise(p,1.04),.024,7);
    b.rod('iron',raise(a,.637),raise(c,.637),.011,7);
  }
  for(const [k,x,y] of q.fittings){
    const v=[x,y,z];
    if(k==='wheel'){
      b.box('oak',x-.369,0,z,.933,1.12,.054);
      for(let j=-7;j<=7;j++)b.box('teak',x-.369,j*.069,z+.054,.913,.041,.017);
      wheel(b,raise(v,.073),8);
    }
    if(k==='telegraph')telegraph(b,v);
    if(k==='compass')binnacle(b,v,true);
    if(k==='telephone'){
      b.rod('iron',v,raise(v,1.077),.037,8);
      b.box('black',x,y,z+.85,.139,.215,.302);
      for(const h of [.934,1.132])b.rod('brass',[x+.06,y,z+h],[x+.159,y,z+h],.045,9,.067,1,true);
    }
  }
  for(const s of sides)for(const inset of [1.8,4.725]){
    const centre=[front,s*(half-inset),z+.58];
    const ring=t=>move(centre,.066,.34*Math.cos(t),.34*Math.sin(t));
    for(let i=0;i<32;i++)b.rod(i%8<2?'paint':'canvas',ring(i*tau/32),ring((i+1)*tau/32),.083,7);
  }
}

function chain(b,m,{p,q}){
  const start=deck(m,p,.388),end=deck(m,q,.302);
  const slide=along(start,end,.936);
  const rise=raise(slide,.133);
  const phase=studCable(b,start,rise);
  studCable(b,rise,end,phase);
  // Short return run from the other side of the sprocket to the pipe.
  const s=Math.sign(p[1]);
  const aft=move(start,0,1.074*s);
  studCable(b,aft,move(aft,1.323,-.414*s,-.04));
  for(const sign of sides){
    const w=sign*.218;
    const a=move(along(start,rise,.067),0,w,-.146),c=move(along(start,rise,.836),0,w,-.146);
    for(const dz of [0,.066])b.beam('paint',raise(a,dz),raise(c,dz),.051,.069);
    for(let j=1;j<13;j++){
      const t=along(a,c,j/13);
      b.beam('steel',deck(m,t),t,.061,.065);
    }
  }
}

function screen(b,m,{p,q,h}){
  const base=(t,k)=>deck(m,along(p,q,t),k);
  const n=12;
  for(let j=0;j<n;j++){
    const a=j/n,c=(j+1)/n;
    const bot=t=>base(t,j===n-1?.134:0);
    b.face('ivory',[bot(a),bot(c),base(c,h),base(a,h)]);
    b.rod('paint',base(a,h),base(c,h),.042,9);
    if(j%2===1){
      const r=base(a,h-.132),f=base(a,0);
      const d=move(f,-.502,.477*Math.sign(p[1]));
      const e=deck(m,d);
      b.rod('steel',e,r,.043,7);
      b.box('ivory',e[0],e[1],e[2],.286,.248,.034);
      b.beam('paint',base(a,h-.026),f,.062,.053);
    }
  }
}

function reserve(b,m,t){
  const {pivot,tail}=t;
  const at=(x,y,h)=>deck(m,[x,y],h);
  const edge=t.ring.map(p=>deck(m,p,.013));
  b.face('gunmetal',edge);
  for(const [p,q] of pairs(edge))b.beam('paint',p,q,.097,.154);
  // Centre stock, forward eye and the two swept, clamped arms.
  const start=pivot+.884,end=tail-.296;
  const P=(u,v,h=.284)=>at(start+(end-start)*u,v,h);
  b.rod('iron',P(0,0),P(1,0),.17,14,.129,1,true);
  b.beam('iron',P(.015,-.237,.228),P(.951,-.237,.228),.164,.164);
  b.rod('gunmetal',P(1,0,.113),P(1,0,.445),.187,16,.188,1,true);
  for(const s of sides){
    const arm=j=>P(.356*(1-Math.cos(j*Math.PI/24)),1.284*s*Math.sin(j*Math.PI/24));
    // Consecutive sections share the same four corners. Separate square
    // beam ends leave daylight on the outside of every bend.
    let last;
    for(let j=0;j<=48;j++){
      const t=j/4,p=arm(t),a=arm(t-.01),c=arm(t+.01);
      const w=(.267-Math.min(11,t)*.009)*.5/length(a,c);
      const section=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([v,z])=>
        move(p,v*w*(a[1]-c[1]),v*w*(c[0]-a[0]),z*.1195));
      if(last)b.loft('iron',last,section);
      else b.face('iron',section.slice().reverse());
      last=section;
    }
    b.face('iron',last);
    const tip=[[.188,1.233],[.249,1.483],[.485,1.265],[.266,1.122]];
    b.prism('iron',tip.map(([u,v])=>P(u,v*s,.156)),.207);
    b.beam('steel',P(.061,s*.551,.43),P(.169,s*.914,.43),.112,.069);
    for(const u of [.145,.876]){
      b.beam('steel',P(u,-.38,.467),P(u,.248,.467),.098,.074);
      const v=s>0?.227:-.355;
      b.rod('steel',P(u,v,.043),P(u,v,.507),.034,6,.037,1,true);
    }
  }
  const foot=at(pivot,0,0);
  const mast=raise(foot,3.963),tip=move(foot,-5.015,0,5.077);
  b.rod('paint',foot,mast,.284,18,.193,1,true);
  b.rod('ivory',raise(foot,.256),tip,.138,12,.095,1,true);
  b.rod('iron',tip,mast,.036,6);
  b.rod('iron',move(tip,0,-.108),move(tip,0,.108),.163,12,.162,1,true);
  for(const s of sides){
    const eye=deck(m,[tip[0]-2.74,5.489*s]);
    const node=move(tip,.003,s*.139);
    b.rod('iron',node,eye,.011,6);
    b.rod('steel',along(eye,node,.03),along(eye,node,.137),.042,7);
    b.rod('iron',node,raise(node,-2.391),.014,6);
  }
  b.rod('dark',move(tip,0,-.145,-2.388),move(tip,0,.145,-2.388),.168,12,.162,1,true);
  const hook=t=>move(tip,.156-.156*Math.cos(t),0,-2.673-.156*Math.sin(t));
  const turn=13*.29;
  tube(b,'black',[raise(tip,-2.393),...Array.from({length:57},(_,j)=>hook(j*turn/56))],.036,16);
  b.rod('black',hook(turn-.004),hook(turn),.036,16,.036,1,true,true);
}

export function drawMoorings(b,m){
  const {items,bridge,lines}=m.moorings;
  docking(b,m,bridge);
  // st0257, st0372 and st0402. The recesses underneath either
  // wing are open. Only the fascia and the short returns are solid.
  const poop=m.ship.floors.find(f=>f.d==='B').strips[0];
  const lobby=m.houses.C.ids.get('c-3lobby');
  for(const s of sides){
    const x=poop.b-.053,w=poop.width(x)-.111;
    const edge=(v,h)=>deck(m,[x,s*v],h);
    b.beam('white',edge(lobby.hi,-.221),edge(w,-.221),.108,.33);
  }
  for(const t of items){
    const {kind,x,y,z}=t;
    if(kind==='capstan')capstan(b,t);
    else if(kind==='skylight')skylight(b,t);
    else if(kind==='poop cowl')cowl(b,x,y,z,t.head,t.pipe);
    else if(kind==='covered fitting'){
      // Only the canvas is legible. No guess at the machinery inside.
      const ring=(h,w,d)=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,c])=>[x+w*a,y+d*c,z+h]);
      const up=ring(t.head,.494,.489);
      b.loft('canvas',ring(.085,t.w/2,t.h/2),ring(.924,.541,.613));
      b.loft('canvas',ring(.924,.541,.613),up);
      b.face('canvas',up);
      for(const v of [-.418,.418]){
        b.beam('ivory',[x-.5,y+v,z+.013],[x+.5,y+v,z+.013],.062,.257);
        b.rod('ivory',[x+.599,y+v,z+.072],[x+.489,y+v,z+t.head],.014,6);
      }
    }
    else if(kind==='bitts')drawBitts(b,t);
    else if(kind==='ensign staff'){
      b.rod('paint',[x,y,z],[x-2.04,y,z+6.813],.089,12,.043,1,true);
      b.rod('brass',[x-2.04,y,z+6.813],[x-2.041,y,z+6.89],.067,10,.051,1,true);
      b.rod('iron',[x+.815,y,z],[x-.317,y,z+1.05],.043);
    }else if(kind==='reserve anchor')reserve(b,m,t);
    else if(kind!=='derrick')windlass(b,t);
  }
  for(const t of lines){
    if(t.kind==='chain')chain(b,m,t);
    if(t.kind==='screen')screen(b,m,t);
    if(t.kind==='shaft'){
      const p=deck(m,t.p,t.h),q=deck(m,t.q,t.h);
      b.rod('iron',p,q,t.r,9);
      for(const i of [.12,.5,.841]){
        const a=along(p,q,i);
        b.box('steel',a[0],a[1],a[2]-.194,.101,.116,.289);
      }
    }
  }
}

// Cylindrical castings share their plan centre with the collision disc.
function capstan(b,q){
  const {x,y,z,r}=q,p=h=>[x,y,z+h];
  function section(h,k,a,c,key='iron'){
    b.rod(key,p(h),p(k),r*a,64,r*c,1,true,true);
  }
  section(-.052,.098,1,.967);
  section(.098,.155,.968,.812,'gunmetal');
  section(.155,.265,.811,.644);
  section(.265,.439,.644,.614);
  section(.439,.783,.614,.64,'gunmetal');
  section(.783,.884,.64,.776);
  section(.884,.948,.776,.851);
  section(.948,1.039,.851,.838);
  section(1.039,1.069,.836,.632,'gunmetal');
  section(1.069,1.083,.385,.36,'brass');
  section(1.083,1.087,.315,.304,'iron');
  for(let i=0;i<12;i++){
    const at=r0=>move(p(.089),Math.cos(i*tau/12)*r*r0,Math.sin(i*tau/12)*r*r0);
    b.rod('steel',at(.926),raise(at(.926),.045),.032,6,.029,1,true);
  }
}
function cogs(b,p,r,key='iron',n=8){
  const at=(i,a)=>move(p,a*Math.cos(i*tau/n),a*Math.sin(i*tau/n));
  b.rod('brass',raise(p,-.031),raise(p,.027),.052,10,.047,1,true);
  for(let j=0;j<n*3;j++){
    if(!(j%3))b.rod(key,p,at(j/3,r),.014,6);
    b.rod(key,at(j/3,r),at((j+1)/3,r),.021,6);
  }
}

function windlass(b,q){
  const {x,y,z,w,h,kind,drum}=q;
  const p=u=>[drum??x,y,z+u];
  b.box('steel',x,y,z-.049,w,h,.109);
  b.box('ivory',x,y,z+.06,w-.041,h-.036,.083);
  if(kind==='windlass'){
    b.rod('paint',p(.143),p(.249),.773,64,.646,1,true,true);
    b.rod('black',p(.249),p(.523),.511,64,.51,1,true,true);
    for(let j=0;j<10;j++){
      const a=j*tau/10;
      b.box('iron',drum+.531*Math.cos(a),y+.531*Math.sin(a),z+.252,.18,.113,.187,1,a);
    }
    for(const [a,c,r,v,k] of [[.508,.591,.633,.605,'steel'],[.591,.689,.592,.487,'iron'],
      [.689,.77,.487,.489,'iron'],[.77,.887,.489,.638,'gunmetal'],[.887,.966,.642,.615,'iron'],
      [.966,1.04,.619,.492,'steel']])b.rod(k,p(a),p(c),r,64,v,1,true,true);
    cogs(b,p(1.081),.408);
  }else if(kind==='valve'){
    b.rod('paint',p(.121),p(.475),.215,12,.128,1,true);
    b.rod('brass',p(.469),p(.744),.047,9);
    cogs(b,p(.757),.215);
  }else if(kind==='compressor'){
    for(const sign of sides){
      b.box('paint',x,y+sign*.253,z+.086,w*.95,.115,.488);
      b.box('steel',x-.124,y+sign*.253,z+.574,w*.64,.117,.084);
    }
    b.rod('iron',p(.682),p(.851),.037,8);
    b.box('ivory',x,y,z+.649,.254,h,.066);
    cogs(b,p(.864),.147);
  }else if(kind==='pipe'||kind==='hawse'){
    b.rod('paint',p(.138),p(.261),.37,18,.332,1,true);
    b.rod('void',p(.262),p(.267),.266,20,.25,1,true);
    b.rod('ivory',move(p(.254),-.049,0),move(p(.521),-.211,0),.171,10,.141,1,true);
  }
}

function skylight(b,q){
  const {a,b:end,z,lo,hi}=q;
  const ridge=q.x;
  const edge=h=>q.ring.map(([x,y])=>[x,y,z+h]);
  b.loft('paint',edge(-.069),edge(.422));
  b.rod('ivory',[ridge,lo,z+.721],[ridge,hi,z+.721],.037,9);
  for(const x of [a,end]){
    for(const v of [lo,hi])b.face('ivory',[[x,v,z+.421],[ridge,v,z+.421],[ridge,v,z+.72]]);
    const pt=(t,v)=>[x+(ridge-x)*t,lo+q.h*v,z+.421+.299*t];
    b.face('pane',[pt(0,0),pt(1,0),pt(1,1),pt(0,1)]);
    for(let j=0;j<=8;j++)b.beam('ivory',pt(0,j/8),pt(1,j/8),.057,.061);
    for(let j=0;j<5;j++){
      const a=raise(pt(j*.2,0),.04);
      b.rod('steel',a,raise(pt(j*.2,1),.04),.012,6);
    }
    b.beam('paint',pt(0,0),pt(0,1),.072,.081);
  }
}

// The same paired fittings are turned athwartships under the two
// raised deck edges. The cover disc projects beyond the barrel.
export function drawBitts(b,{x,y,z,w,h}){
  const p=(u,k)=>w>h?[x+u,y,z+k]:[x,y+u,z+k];
  b.box('iron',x,y,z-.068,w,h,.193);
  b.beam('black',p(-.536,.123),p(.536,.123),.062,.175);
  for(const s of sides){
    const at=k=>p(s*.549,k);
    b.rod('black',at(.117),at(.749),.239,40,.237,1,false,true);
    b.rod('iron',at(.735),at(.791),.257,40,.289,1,true,true);
    b.rod('steel',at(.791),at(.831),.289,40,.279,1,true,true);
    b.rod('iron',at(.831),at(.846),.206,40,.196,1,true,true);
  }
}
