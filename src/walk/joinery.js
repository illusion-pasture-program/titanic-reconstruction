import {courtWindow,easedHead,shoulder} from './verandahTrim.js';
import {gymWindow} from './gymGlazing.js';
import {returnCuts} from './roomTrim.js';
import {isBridgeSide} from '../ship/bridgeSide.js';
import {bridgePlate} from './bridgeSide.js';
import {doorPoint} from './doorStudy.js';
import {brightCabin} from './weatherLights.js';
import {inside,length} from '../ship/partitions.js';
import {banks} from '../ship/shellRooms.js';
import {ShapeUtils,Vector2} from 'three';
import {shellBreadth} from '../ship/sidelights.js';
import {boxHead} from '../ship/baths.js';
import {height,pairs} from './structure.js';
import {tube} from './plantParts.js';
import {along,raise} from './batch.js';
import {LayoutConflict} from '../ship/relativeLayout.js';
import {halfSteps,moulding,sweep} from './curves.js';
import {deckRails,frontWindow} from './promDeck.js';
import {officerLight,weatherLeaf,folded} from './officers.js';

const uv=ring=>ring.map(([x,y])=>new Vector2(x,y));
export function ceilingAt(model,r,x,y){
  if(r.rise!==null)return height(model,r.d,x,y,r.x)+r.rise;
  return height(model,r.top,x,y,r.x)-.089;
}
export function lid(b,model,r,holes=[],thickness=.11){
  const top=([x,y])=>[x,y,ceilingAt(model,r,x,y)];
  const rim=r.ring.map(top),cuts=holes.map(h=>h.map(top));
  const points=rim.concat(...cuts);
  const indices=ShapeUtils.triangulateShape(uv(rim),cuts.map(uv)).flat();
  if(!indices.length)throw new LayoutConflict(r.id,'Z','Invalid roof boundary');
  b.face(r.roof,points,1,null,indices);
  b.face('ceiling',points.map(q=>raise(q,-thickness)),.8,null,indices);
  for(const ring of [rim,...cuts]){
    b.loft('paint',ring.map(q=>raise(q,-thickness)),ring);
    for(const [a,c] of pairs(ring))b.beam('dark',a,c,.071,.066);
  }
}

export function partitionBarriers(model,nav,plan){
  if(plan.gymnasium){
    const r=plan.gymnasium,{showcase:t,bag}=r.gym;
    nav.solid(t,height(model,r.d,t.a,t.lo),height(model,r.d,t.b,t.lo)+2.72,r.id+'/chart-case');
    const h=ceilingAt(model,r,bag.x,bag.y)-.11;
    nav.barrier([bag.x,bag.y],[bag.x,bag.y],h-bag.drop,h,r.id+'/punching-bag',2*bag.radius);
  }
  for(const {owner,opening,p,q} of plan.walls){
    if(opening?.officerExit){
      const [a,c]=folded(opening),z=height(model,plan.d,...a);
      nav.barrier(a,c,z+.177,z+opening.height,'Secured weather door',.044);
    }
    if(opening?.verandah)for(const {a,c} of openPair(opening)){
      const z=height(model,plan.d,...a);
      nav.barrier(a,c,z,z+opening.height,owner.name+' open leaf',.052);
    }
    if(opening?.type==='door')continue;
    const base=[p,q].map(t=>height(model,plan.d,...t,owner.x)),top=[p,q].map(t=>ceilingAt(model,owner,...t));
    nav.barrier(p,q,Math.min(...base),Math.max(...top),owner.name,.06,[base,top]);
  }
}

// The front below the dark opening over the dressing-box doors
// in st0280 is a continuous rail, not fifteen separate architraves.
// Keep the partitions on the plan. Only the head of this run is open.
export function dressingScreen(w){
  return w.shared.includes('f-swimming')&&w.shared.some(k=>k.startsWith('f-bath-dressing-box-')||k.startsWith('f-bath-unlabelled-cubicle-swimming-'));
}
function boxFront(b,w,low){
  const top=w.opening?.height??boxHead;
  const across=(h,d=0)=>low.map(([x,y,z])=>[x,y+d,z+h+.012]);
  if(!w.opening){
    b.face('white',[...across(.001),...across(top).reverse()], [.54,.54,.89,.89]);
    b.beam('dark',...across(.063),.079,.125);
  }
  b.beam('paint',...across(top+.026),.099,.067);
}
function wall(b,model,w,coincident,exposed=false){
  const {owner:r,p,q,opening:o,skin}=w;
  const low=[p,q].map(([x,y])=>[x,y,height(model,r.d,x,y,r.x)+(r.floorRise??0)-.012]);
  if(dressingScreen(w))return boxFront(b,w,low);
  if(w.shared.length===2&&w.shared.every(id=>model.houses[r.d].ids.get(id)?.dressingScreen)){
    const raised=h=>low.map(p=>raise(p,h+.012));
    b.face('paint',[...raised(0),...raised(boxHead).reverse()],[.39,.39,.68,.68]);
    b.beam('white',...raised(boxHead),.051,.058);
    return;
  }
  const high=[p,q].map(([x,y])=>[x,y,ceilingAt(model,r,x,y)-(r.roof?.06:.003)]);
  // The steel subdivision already supplies a face on the structural
  // plane. Give each occupied side a thin lining, or coplanar triangles
  // would fight in the depth buffer whenever the camera moved.
  let returnAxis,returnDepth;
  if(r.id==='g-squash'){
    const axis=w.axis==='X'?1:0;
    const shift=Math.sign((axis?r.y:r.x)-p[axis])*.023;
    returnAxis=axis;returnDepth=shift;
    for(const v of [...low,...high])v[axis]+=shift;
  }else if(coincident){
    const sign=inside([p[0]+.001,(p[1]+q[1])/2],r.ring)?1:-1;
    returnAxis=0;returnDepth=sign*.016;
    for(const v of [...low,...high])v[0]+=returnDepth;
  }
  if(['D','E','F','G'].includes(r.d))for(const v of low){
    const edge=Math.max(0,shellBreadth(v[0],v[2])-.012);
    if(Math.abs(v[1])>edge)v[1]=Math.sign(v[1])*edge;
  }
  const bottom=(n=0)=>low.map(v=>raise(v,n));
  const top=(n=0)=>high.map(v=>raise(v,-n));
  const wood=skin==='oak'||skin==='walnut'||skin==='teak';
  // Fields between the horizontal rails are made of upright boards.
  const band=(k,L,H,s=1,t=1)=>{
    const points=[...L,H[1],H[0]],grain=H[0][2]-L[0][2]>.18?[0,0,1]:null;
    // Return offset linings to the structural stroke at junctions.
    // Otherwise the offset itself opens a sightline into the next room.
    if(returnDepth){
      const back=points.map(v=>{const a=v.slice();a[returnAxis]-=returnDepth;return a;});
      for(const j of [0,1])b.face(k,[points[j],back[j],back[3-j],points[3-j]],[s,s,t,t]);
      // The court continues past the F deck wall ends without a joint.
      if(r.id==='g-squash'&&!o&&!coincident)b.face(k,back,[s,s,t,t],null,null,grain);
    }
    if(!exposed)return b.face(k,points,[s,s,t,t],null,null,grain);
    // At a free end both faces and their return are visible. Use the
    // existing 60 mm collision envelope centred on the plan stroke.
    const scale=.03/length(p,q),dx=(q[1]-p[1])*scale,dy=(p[0]-q[0])*scale;
    const side=f=>points.map(([x,y,z])=>[x+f*dx,y+f*dy,z]);
    const a=side(-1),c=side(1);
    for(const face of [a,c])b.face(k,face,[s,s,t,t],null,null,grain);
    for(const j of [0,1])b.face(k,[a[j],c[j],c[3-j],a[3-j]],[s,s,t,t],null,null,grain);
  };
  // Continue the actual wall finish into the two corners of the
  // opening, including the outer paint layer where one is present.
  function corners(k,edge){
    if(!o?.arched)return;
    const r=o.width/2;
    const section=i=>{
      const a=i*Math.PI/halfSteps;
      const upper=along(...edge,(1+Math.cos(a))/2);
      return [raise(upper,.012-r*(1-Math.sin(a))),upper];
    };
    let [a,b0]=section(0);
    for(let i=1;i<=halfSteps;i++){
      const [c,d]=section(i);
      if(c[2]<d[2]&&a[2]<b0[2])b.face(k,[a,c,d,b0],.97,null,null,[0,0,1]);
      [a,b0]=[c,d];
    }
  }
  const bridgeSide=isBridgeSide(w);
  if(bridgeSide){
    const glass=bridgePlate(b,model,w,low,high);
    if(glass){
      const indices=[];
      for(let j=2;j<glass.length;j++)indices.push(0,j-1,j);
      if(o.k>0)indices.reverse();
      b.face(brightCabin(o)?'cabinGlass':o.glass==='glass'?'sideGlass':o.glass??'window',glass,1,null,indices);
    }
  }
  // Outside faces at both well decks. The band returns at the
  // door jambs, below the barred round lights on the after entrance.
  const afterLobby=/^c-3(?:lobby|smoke|general|bar)$/.test(r.id)&&p[0]===r.b;
  const foreBreak=/^c-(?:firemen|fore-vest-.*|fwd-lamp)$/.test(r.id)&&p[0]===r.a;
  if(w.axis==='Y'&&w.shared.length===1&&(afterLobby||foreBreak)){
    // A break bulkhead ends against the flaring shell. Extend only
    // that outermost jamb, keeping the measured floor and door cuts.
    const out=([x,y,h])=>{
      const u=x+(afterLobby?.023:-.023);
      const edge=shellBreadth(x,height(model,r.d,x,y,r.x));
      const end=Math.abs(Math.abs(y)-edge)<.19;
      return [u,end?Math.sign(y)*shellBreadth(u,h):y,h];
    };
    const front=z=>bottom(z).map(out);
    if(o?.type!=='door'){
      const line=Math.min(o?.sill??2.052,1.02);
      band('iron',front(0),front(line));
      if(!o||o.sill>line)band('paint',front(line),front(o?.sill??2.052));
    }
    band('paint',front(o?o.sill+o.height:2.052),high.map(out));
  }
  const afterHouse=/^(?:[bc]-second-|b-service-smoke)/.test(r.id);
  const promenade=r.d==='A'&&(Math.min(Math.abs(p[1]),Math.abs(q[1]))>8||
    r.id==='a-corridor-from-forward-first-class-entrance-toward-lounge'&&w.axis==='X'&&p[1]===r.lo||
    (r.id==='a-reading'&&p[0]===r.b&&q[0]===r.b)||
    (r.id==='a-entrance'&&p[0]===r.a&&q[0]===r.a&&Math.min(Math.abs(p[1]),Math.abs(q[1]))>3)||
    (r.id.startsWith('a-forward-first-class-')&&p[0]===r.a&&q[0]===r.a)||
    r.id==='a-aft-corridor'&&w.axis==='X'&&p[1]===r.hi);
  const well=r.d==='B'&&r.id.startsWith('b-fore-door')&&w.axis==='Y'&&Math.abs(p[0]-r.b)<.001;
  // The vestibule is part of the entrance hall. Both own this outer
  // face, unlike the partitions between them or the gym next door.
  const vestibule=w.shared.includes('grand-entrance')&&w.shared.length===2&&
    (w.axis==='X'||w.shared.includes('grand-port'));
  if(vestibule||wood&&w.shared.length===1&&(r.d==='boat'||afterHouse||promenade||well)){
    const l=length(p,q),[mx,my]=along(p,q,.5);
    const i=(p[1]-q[1])/l,j=(q[0]-p[0])/l;
    const inward=inside([mx+i*.008,my+j*.008],r.ring);
    const d=inward?-.03:.03;
    const exterior=([x,y,z])=>[x+i*d,y+j*d,z];
    const coat=(lo,hi)=>band('paint',lo.map(exterior),hi.map(exterior),.87,1);
    // A partition inside a public room can have one owner on both sides.
    const exposed=!promenade||!inward||!inside([mx-i*.008,my-j*.008],r.ring);
    if(!o){if(exposed)coat(low,high);}
    else{
      if(o.sill>0)coat(low,bottom(o.sill));
      coat(bottom(o.sill+o.height),high);
      corners('paint',bottom(o.sill+o.height).map(exterior));
      if(promenade&&(o.glass==='painted'||o.glass==='leaded')){
        // Preserve the art glass inside. A dark storm sash with upper
        // transom faces the weather on all exposed faces of each bay.
        const pt=(t,z,v=2.39)=>{
          const [x,y,h]=along(...bottom(z),t);
          return [x+i*d*v,y+j*d*v,h];
        };
        const {sill,height}=o;
        const rail=sill+.791*height;
        b.face('window',[pt(0,sill,1.84),pt(1,sill,1.84),pt(1,sill+height,1.84),pt(0,sill+height,1.84)]);
        for(const t of [0,.5,1])b.beam('dark',pt(t,sill),pt(t,sill+height),t===.5?.043:.09,.071);
        for(const h of [sill,rail,sill+height])b.beam('dark',pt(0,h),pt(1,h),.079,h===rail?.047:.096);
      }
    }
  }
  if(r.dressingScreen&&!o){
    band(skin,bottom(),top(),.57,.25);
    return;
  }
  if(r.id==='g-squash'){
    if(!o)band(skin,bottom(),top(),.85,.98);
    else{
      if(o.sill>0){
        band(skin,bottom(),bottom(o.sill),.85,.96);
        band(o.glass,bottom(o.sill),bottom(o.sill+o.height));
      }
      band(skin,bottom(o.sill+o.height),top(),.96,.97);
    }
    return;
  }
  const base=h=>{
    band(wood?'dark':'paint',bottom(),bottom(.13),.43,.77);
    band(wood?'walnut':skin,bottom(.13),bottom(Math.min(.91,h)),.76,.94);
    if(h>.91)band(wood?'oak':'paint',bottom(.91),bottom(Math.min(h,.96)),.68,.97);
    if(h>.96)band(skin,bottom(.96),bottom(h));
  };
  if(o){
    if(o.sill>0){
      base(o.sill);
      if(o.glass==='painted'||o.glass==='leaded'){
        const a=bottom(o.sill),c=bottom(o.sill+o.height);
        b.face(o.glass,[...a,c[1],c[0]],1,[[0,0],[1,0],[1,1],[0,1]]);
      }else if(!bridgeSide&&!o.arched&&!o.round&&o.type==='window'){
        band(o.glass??'window',bottom(o.sill),bottom(o.sill+o.height));
      }
    }
    const head=o.sill+o.height+(o.transom??0);
    if(o.transom)band('glass',bottom(o.height),bottom(head));
    corners(skin,bottom(head));
    const h=Math.max(0,Math.min(.16,...high.map((t,i)=>t[2]-low[i][2]-head)));
    band(skin,bottom(head),top(h),.97,.88);
    band(wood?'dark':'cream',top(h),top(),.82,.43);
    return;
  }
  if(w.rise!==null&&w.rise<1.85){band(skin,bottom(),top(),.7,1);return;}
  base(.96);
  band(skin,bottom(.96),top(.16),1,.88);
  band(wood?'dark':'cream',top(.16),top(),.82,.43);
}

// Fig. 121 shows three lower lights and a radiating fan.
function archedWindow(b,p,o){
  if(o.palm)return courtWindow(b,p,o);
  if(o.owner.gym)return gymWindow(b,p,o);
  const r=o.width/2,z=o.sill,origin=z+o.height-r;
  const point=(u,h)=>raise(along(...p,.5+u/o.width),h);
  const onArc=(a,rr=r)=>point(rr*Math.cos(a),origin+rr*Math.sin(a));
  const dx=(p[1][0]-p[0][0])/o.width,dy=(p[1][1]-p[0][1])/o.width;
  const at=(a,rr,depth)=>{
    const [x,y,h]=onArc(a,rr);
    return [x-dy*depth,y+dx*depth,h];
  };
  const timber='walnut';
  const centre=point(0,origin),bar=(a,c,t=.021)=>b.beam(timber,a,c,t,t+.028);
  const pane=[point(-r,z),point(r,z),point(r,origin),point(-r,origin)];
  const light=pts=>b.face(o.glass,pts);
  light(pane);
  b.beam(timber,pane[0],pane[1],.128,.069);
  // The jambs and arch use identical sections at the spring line.
  const frame=moulding(.066,.083,.005);
  for(const sign of [-1,1]){
    const edge=height=>frame.map(([u,v])=>{
      const [x,y,h]=point(sign*r+u,height);
      return [x-dy*v,y+dx*v,h];
    });
    b.loft(timber,edge(z),edge(origin),1,[0,0,1]);
  }
  sweep(b,timber,at,r,frame);
  if(o.fanLight){
    bar(point(-r,origin),point(r,origin),.034);
  }else{
  sweep(b,timber,at,r/3,moulding(.021,.049,.003));
  for(const s of [-1,1]){
    bar(point(s*r/3,z),point(s*r/3,origin));
    bar(onArc(s===1?Math.PI/3:Math.PI*2/3,r/3),onArc(s===1?Math.PI/3:Math.PI*2/3));
  }
  for(let j=1;j<=3;j++){
    const y=z+(origin-z)*j/3;
    bar(point(-r,y),point(r,y),j===3?.04:.022);
  }
  }
  for(let j=0;j<halfSteps;j++){
    light([centre,onArc(j*Math.PI/halfSteps),onArc((j+1)*Math.PI/halfSteps)]);
  }
}

// Both verandah openings face aft. The leaves are held back in the
// photographed open position. The upper hinge corners follow the lintel.
function openPair(o){
  return [o.p,o.q].map(([x,y],i)=>{
    const a=[x-.059,y+(i?-1:1)*.046],c=[a[0]-o.width*.5+.051,a[1]];
    return {a,c};
  });
}
function verandahDoors(b,p,o){
  const r=shoulder,h=o.height;
  for(const [i,{a,c}] of openPair(o).entries()){
    const v=p[i],s=i?-1:1;
    const at=(u,z,d=0)=>[v[0]+d,v[1]+s*u,v[2]+z];
    const leaf=(u,z,d=0)=>[a[0]-u,a[1]+s*d,v[2]+z-.024];
    const w=a[0]-c[0];
    easedHead(b,at,o.width/2,h,r,false);
    easedHead(b,leaf,w,h,r,true);
    b.beam('white',leaf(w,.077),leaf(w,h+.032),.067,.066);
    for(const z of [.11,.42,.98,h-r])b.beam('white',leaf(0,z),leaf(w,z),.064,.083);
    b.face('white',[leaf(0,.103),leaf(w,.103),leaf(w,.43),leaf(0,.43)]);
    b.face('window',[leaf(0,.43),leaf(w,.43),leaf(w,h-r),leaf(0,h-r)]);
    b.face('window',[leaf(r,h-r),leaf(w,h-r),leaf(w,h),leaf(r,h)]);
    for(const z of [.26,1,1.84])b.rod('brass',leaf(0,z),leaf(0,z+.117),.024,8);
    b.rod('brass',leaf(w,.98),raise(leaf(w,.98),.064),.043,9);
  }
}

// Animated leaves are fitted separately. Frame and threshold follow
// the actual parent surface, without a hidden collision plane in the gap.
export function trim(b,model,o,leaf){
  const r=o.owner,z=o.sill,head=z+o.height;
  const p=[o.p,o.q].map(([x,y])=>[x,y,height(model,r.d,x,y,r.x)+(r.floorRise??0)]);
  if(isBridgeSide(o)){
    const f=o.broadLight?'dark':'paint',s=Math.sign(o.k);
    for(const v of p){
      v[1]-=s*.008;
      b.beam(f,raise(v,z),raise(v,head),.063,.067);
    }
    for(const h of [z,head])b.beam(f,...p.map(v=>raise(v,h)),.068,.07);
    b.beam('oak',...p.map(v=>[v[0],v[1]-s*.044,v[2]+z+.046]),.115,.023);
    return;
  }
  if(o.officerExit)weatherLeaf(b,p,o);
  if(o.officerLight)return officerLight(b,p,o);
  if(o.returnLight||r.id==='navigation-bridge'){
    const key=o.returnLight?'dark':'white';
    for(const v of p)b.beam(key,raise(v,z),raise(v,head),o.returnLight?.052:.115,o.returnLight?.091:.074);
    for(const h of [z,head])b.beam(key,...p.map(v=>raise(v,h)),.103,.053);
    return;
  }
  if(o.verandah)return verandahDoors(b,p,o);
  if(o.frontLight||o.wellLight)return frontWindow(b,p,o);
  if(o.round){
    // Match the wall's dropped base and its actual four corners.
    const mid=raise(along(...p,.5),(z+head)/2-.012),r=o.width*.5;
    const n=80;
    const pt=(j,v=1,x=0)=>{
      const t=j*2*Math.PI/n,c=Math.cos(t),s=Math.sin(t);
      const a=v??1/Math.max(Math.abs(c),Math.abs(s));
      const q=along(...p,(1+a*c)/2);
      return [q[0]+x,q[1],v===null?q[2]+z-.012+o.height*(1+a*s)/2:mid[2]+r*a*s];
    };
    for(let j=0;j<n;j++){
      b.face('window',[mid,pt(j),pt(j+1)]);
      b.face('paint',[pt(j,.97),pt(j+1,.97),pt(j+1,null),pt(j,null)]);
    }
    for(const side of [-1,1])tube(b,'iron',Array.from({length:n+1},(_,j)=>pt(j,1,.019*side)),.022,16);
    if(o.barred){
      for(const t of [-.6,-.2,.2,.6]){
        const v=Math.sqrt(1-t*t)*r;
        const at=h=>[mid[0]+.04,mid[1]+r*t,mid[2]+h];
        b.rod('paint',at(-v),at(v),.011,7);
      }
    }
    return;
  }
  if(o.screen&&o.type==='window'){
    for(const v of p)b.beam('white',raise(v,z),raise(v,head),.034,.062);
    for(const h of [z,head])b.beam('white',...p.map(v=>raise(v,h)),.063,.035);
    for(let i=1;i<=12;i++){
      const h=z+i*o.height/13;
      const [a,c]=p.map(v=>raise(v,h));
      b.beam('iron',a,c,.041,.023);
    }
    return;
  }
  if(o.highLight){
    for(const v of p)b.beam('paint',raise(v,z),raise(v,head),.063,.117);
    for(const h of [z,head])b.beam('paint',...p.map(v=>raise(v,h)),.129,.071);
    for(let j=0;j<23;j++){
      const v=along(...p,(j+.5)/23);
      v[0]-=.021;
      b.beam('iron',raise(v,z),raise(v,head),.009,.016);
    }
    return;
  }
  if(o.entranceEnd){
    const at=(t,h)=>raise(along(...p,t),h);
    for(const v of p)b.beam('walnut',raise(v,z),raise(v,head),.063,.148);
    for(const h of [z,z+o.height*.64,head])b.beam('walnut',at(0,h),at(1,h),.146,.06);
    for(const t of [1/3,2/3])b.beam('walnut',at(t,z),at(t,z+o.height*.64),.029,.071);
    const s=Math.sign(o.k),lamp=at(1,head+.087);
    const dot=v=>[lamp[0]+.183,lamp[1]+s*v,lamp[2]];
    b.rod('iron',dot(.014),dot(.092),.115,14,.121,1,true);
    b.rod('frosted',dot(.09),dot(.183),.085,14,.064,1,true);
    return;
  }
  if(o.sash){
    const at=(t,h)=>raise(along(...p,t),h);
    for(const h of [z,head])b.beam('white',at(0,h),at(1,h),.149,.079);
    for(const t of [0,1])if(t?o.sash.right:o.sash.left)b.beam('white',at(t,z),at(t,head),.062,.13);
    for(const t of o.sash.bars)b.beam('white',at(t,z),at(t,head),.024,.043);
    for(const t of [1/3,2/3]){
      const h=z+o.height*t;
      b.beam('white',at(0,h),at(1,h),.047,.028);
    }
    return;
  }
  if(o.arched)return archedWindow(b,p,o);
  if(o.fidley){
    for(const [i,v] of p.entries()){
      b.beam('steel',raise(v,z),raise(v,head),.079,.059);
      const stop=[v[0]+(i?-.041:.041),v[1]-.068,v[2]];
      b.beam('paint',raise(stop,z),raise(stop,head),.049,.029);
    }
    for(const h of [z+.008,head+.012])b.beam('steel',...p.map(v=>raise(v,h)),.085,.031);
    return;
  }
  const door=o.type!=='window',wood=door||r.skin!=='paint';
  const bath=o.shared?.includes('f-swimming');
  if(o.dressingScreen&&leaf){
    for(const s of [-1,1]){
      // Preserve the outside edge of the jamb. Allow the far corner of
      // the leaf to pass the strike in the first few degrees of swing.
      const gap=s<0?.004:.006;
      const width=(s<0?leaf.offset:leaf.width-leaf.offset-leaf.span)-gap;
      const t=(s<0?0:leaf.span)+s*(gap+width/2);
      const x=leaf.x+t*Math.cos(leaf.bearing),y=leaf.y+t*Math.sin(leaf.bearing);
      const z=height(model,r.d,x,y);
      b.box('paint',x,y,z,width,.104,o.height,1,leaf.bearing);
      b.box('dark',x,y,z,width,.111,.122,1,leaf.bearing);
    }
    return;
  }
  // The reveal, stop and head belong to the same opening as the
  // leaf, including when the adjoining room owns the hinge.
  const finishes=o.shared?.map(id=>model.houses[r.d].ids.get(id)?.photoFit?.finish);
  const enamel=finishes?.includes('garlands')||finishes?.includes('canopy')&&!finishes.includes('figured');
  const moulding=enamel?'white':bath||o.flush?'paint':door?'walnut':o.outer?'paint':wood?'dark':'paint';
  const edge=h=>p.map(v=>raise(v,h));
  if(leaf){
    // Frame in the same hinge coordinates as the animated leaf. Stops
    // cover the working clearance from the side opposite the swing.
    const {x,y,bearing,sign,span,low,h}=leaf;
    const u=Math.cos(bearing),v=Math.sin(bearing);
    const box=(key,a,c,depth,w,t,base,high)=>{
      b.box(key,x+u*a-v*c,y+v*a+u*c,base,w,depth,high-base,1,bearing,t);
    };
    const upright=[0,0,1],base=Math.min(...p.map(t=>t[2])),high=low+h;
    const back=-sign*.06;
    for(const s of [-1,1]){
      const jamb=s<0?0:span;
      const margin=s<0?leaf.offset:leaf.width-span-leaf.offset;
      const width=margin+.036;
      if(s<0){
        // Rebate the swing side around the barrel. At a quarter turn
        // a raised field on a narrow leaf sweeps past this arris.
        box(moulding,-width/2-.004,-sign*.02575,.0755,width,upright,base,high+.046);
        box(moulding,-width/2-.0095,sign*.03775,.0515,width-.011,upright,base,high+.046);
      }else box(moulding,jamb+width/2+.004,0,.127,width,upright,base,high+.046);
      box(moulding,jamb+s*.002,back,.021,.038,upright,base,high);
    }
    for(const k of [.104,.485,.882]){
      box('brass',-.005,-sign*.021,.042,.003,upright,low+k*h,low+(k+.057)*h);
    }
    box(moulding,span/2,back,.021,span+.008,null,high-.015,high+.036+leaf.dz);
    box('brass',span/2,0,.093,span+.007,null,base+.003,low-.004);
  }else for(const v of p)b.beam(moulding,raise(v,z),raise(v,head+.037),door?.089:.068,.13);
  b.beam(moulding,...edge(head),.157,.082);
  if(door){
    if(!o.flush)b.beam(bath||enamel?'white':'oak',...edge(head+.066),.173,.054);
    if(!leaf)b.beam('brass',...edge(.009),.086,.012);
  }else{
    b.beam(moulding,...edge(z),.165,.074);
    b.beam(enamel?'white':'oak',...edge(z+.048),.185,.024);
    if(!o.plain)b.beam(moulding,...edge(z+o.height*.75),.064,.026);
    if(o.width>1.07){
      const c=along(...p,.5);
      b.beam(moulding,raise(c,z),raise(c,head),.049,.058);
    }
  }
}

export function drawPartitions(b,model,plan,skip=new Set(),panels=[]){
  deckRails(b,model,plan);
  for(const r of plan.roofs)if(!skip.has(r.id))lid(b,model,r);
  const ends=new Map();
  const key=([x,y])=>Math.round(x*1000)+'/'+Math.round(y*1000);
  for(const {p,q} of plan.walls)for(const v of [p,q])ends.set(key(v),(ends.get(key(v))??0)+1);
  const stairs=model.ship.floors.find(f=>f.d===plan.d)?.holes.filter(h=>h.kind==='stairs')??[];
  const openEnd=v=>ends.get(key(v))===1&&stairs.some(h=>
    v[0]>=h.a-.01&&v[0]<=h.b+.01&&v[1]>=h.lo-.01&&v[1]<=h.hi+.01);
  const faces=new Set(panels.filter(q=>q.d===plan.d&&q.kind==='bulkhead'&&q.a[0]===q.b[0]).map(q=>q.a[0].toFixed(5)));
  for(const w of plan.walls){
    if(model.lifts&&w.owner.id==='a-first-lifts')continue;
    const steel=w.axis==='Y'&&faces.has(w.p[0].toFixed(5));
    const exposed=!steel&&!w.opening&&w.shared.length===1&&length(w.p,w.q)>.06&&
      (openEnd(w.p)||openEnd(w.q));
    wall(b,model,w,steel,exposed);
    if(steel&&w.shared.length>1){
      const owner=plan.ids.get(w.shared.find(t=>t!==w.owner.id));
      if(owner)wall(b,model,{...w,owner,skin:owner.skin},true);
    }
  }
  // At the forward end, the shell flares more than a metre between
  // decks. Extend each transverse partition to the actual plating.
  const joints=new Set();
  for(const r of plan.rooms)for(const {shellSide,shellSpan} of banks(r)){
    for(const x of shellSpan){
      const key=x.toFixed(6)+'/'+shellSide;
      if(joints.has(key))continue;
      joints.add(key);
      const y=r.ring.find(([u,v])=>Math.abs(u-x)<.00001&&v*shellSide>0&&
        r.shellEdges.some(i=>[r.ring[i],r.ring[i+1]].some(([a,c])=>a===u&&v===c)))?.[1];
      if(y===undefined)throw new LayoutConflict(r.id,'Y','No hull return');
      const bottom=height(model,r.d,x,y,r.x),top=ceilingAt(model,r,x,y);
      const levels=returnCuts(x,bottom,top,8);
      for(let j=0;j<levels.length-1;j++){
        const edge=i=>{
          const z=bottom+(top-bottom)*levels[i];
          const reach=Math.max(Math.abs(y),shellBreadth(x,z)-.036);
          return [[x,y,z],[x,shellSide*reach,z]];
        };
        const [p,q]=edge(j),[a,c]=edge(j+1);
        if(Math.abs(y-c[1])+Math.abs(y-q[1])>.001)b.face(r.skin,[p,q,c,a]);
      }
    }
  }
  const leaves=new Map(plan.joinery?.leaves.map(t=>[t.o,t]));
  for(const o of plan.openings)trim(b,model,o,leaves.get(o));
}

export function drawPlanRooms(plan,path,img,to,ctx,scale){
  for(const {a,b,lo,hi} of plan.baths?.bathing?.returns??[])
    path([[a,lo],[b,lo],[b,hi],[a,hi]],img?null:'#725c45',img?'#085572':'#eed7af',1);
  if(!img)for(const q of [...plan.outfit?.items??[],...plan.weatherFittings??[]]){
    path(q.ring,'#725c45','#ad9769',.6);
  }
  for(const w of plan.walls){
    if(w.opening?.type==='door')continue;
    const glass=!!w.opening;
    path([w.p,w.q],null,img?'#085572':glass?'#67b4bb':'#eed7af',glass?1:1.65,false);
  }
  ctx.setLineDash([]);
  for(const door of plan.openings.filter(q=>q.type==='door')){
    if(door.officerExit)path(folded(door),null,'#95744f',1.5,false);
    if(door.verandah)for(const {a,c} of openPair(door))path([a,c],null,'#95744f',1.5,false);
    path([door.p,door.q],null,img?'#ab3b12':door.status==='symbol'?'#75f4c3':'#87b8c4',1,false);
  }
  if(img||scale<21)return;
  if(plan.joinery&&scale>=28){
    for(const t of plan.joinery.leaves){
      path([[t.x,t.y],doorPoint(t,1,0),doorPoint(t,1)],null,'#a2c6c3',1.2,false);
      path(Array.from({length:11},(_,i)=>doorPoint(t,i/10)),null,'#81a5a7',.7,false);
    }
    for(const t of plan.joinery.unresolved)path([t.o.p,t.o.q],null,'#f4a968',2.5,false);
  }
  ctx.save();ctx.font='bold 11px system-ui';ctx.fillStyle='#f6edcf';ctx.textAlign='center';
  for(const r of plan.rooms){
    if(r.noWalls&&!r.zone||!r.name||r.h*scale<18||r.w*scale<32)continue;
    const [x,y]=to([r.x,r.y]);
    const text=r.short??r.name.replace(/^Cabin /,'').replace('First-class ','');
    const width=scale*r.w-9;
    if(ctx.measureText(text).width<width*1.14)ctx.fillText(text,x,y+3,width);
    else if(r.h*scale>38){
      const parts=text.split(' '),k=Math.ceil(parts.length/2);
      if(parts.length>1&&parts.length<5){
        ctx.fillText(parts.slice(0,k).join(' '),x,y-3,width);
        ctx.fillText(parts.slice(k).join(' '),x,y+10,width);
      }
    }
  }
  ctx.restore();
}
