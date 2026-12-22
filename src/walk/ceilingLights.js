import {fieldDrop} from './enamelCornice.js';
import {suiteCeiling,pendantScale} from './suiteCeiling.js';
import {oakRoom} from '../ship/suiteBedrooms.js';
import {silkCentre} from '../ship/photoSuite.js';
import {gardenFrame} from './garden.js';
import {promenadeStations,parisBays} from './promenadeBeams.js';
import {InstancedMesh,Matrix4,Vector3} from 'three';
import {Batch,polygon} from './batch.js';
import {height} from './structure.js';
import {ceilingAt} from './joinery.js';
import {inside} from '../ship/partitions.js';
import {LayoutConflict} from '../ship/relativeLayout.js';

// See docs/ceiling-lights.md for the distinction between the Olympic
// inventory, surviving examples and the inferred everyday fittings.
export function roomLights(model,r){
  // The inboard entrance leg is not part of the sleeping bay.
  // Inferred suites retain independent mounting checks for both lights.
  const schedule=r.lightSchedule,bedroom=r.photoFit?.finish??(r.photoFit?'suite':null);
  const centre=bedroom==='canopy'?silkCentre(r):oakRoom(bedroom)||bedroom==='garlands'?suiteCeiling(r).centre:null;
  const porch=r.purpose==='private enclosed promenade',cafe=r.parisien;
  const promenade=porch?promenadeStations(r):null;
  const garden=r.palm?gardenFrame(r):null;
  const lit=cafe?parisBays(r).filter(q=>q.lit):null;
  const nx=bedroom?1:garden?garden.runners.length:cafe?lit.length:porch?promenade.length:r.gym?r.gym.frame.lights.length:schedule?schedule.bowls+schedule.painted:Math.max(1,Math.round(r.w/3.4));
  const ny=bedroom?1:garden?garden.ribs.length+1:cafe?2:porch||r.gym?1:schedule?1:Math.max(1,Math.round(r.h/3.4));
  const holes=model.ship.floors.find(f=>f.d===r.top)?.holes??[];
  const service=/crew|stowage|cargo|store|machinery|workshop|luggage|engine room|baggage|bunker|\bhold\b|laundry|mail sorting|refrigerat/.test(r.purpose);
  const lamps=[];
  if(schedule&&r.w/nx<.26)throw new LayoutConflict(r.id+'/lights','X','Insufficient pitch for fixed-size bowls');
  if(schedule&&r.h<.26)throw new LayoutConflict(r.id+'/lights','Y','Narrower than lamp and trim');
  for(let i=0;i<nx;i++)for(let j=0;j<ny;j++){
    const bay=r.gym?.frame.lights[i];
    const x=garden?garden.runners[i]:bay?r.a+bay[0]:porch?r.a+promenade[i]:lit?lit[i].centre:r.id==='boat-marconi'?r.b-.653:centre?centre[0]:r.a+(i+.5)*r.w/nx;
    const y=bay?r.lo+bay[1]:porch?r.lo+(i%2?.25:.75)*r.h:centre?centre[1]:bedroom?r.photoFit.s*(r.photoFit.inner+r.photoFit.outer)*.5:cafe?(j===0?(r.lo+.039+cafe.beam)/2:r.hi-1.11):r.lo+(j+.5)*r.h/ny;
    const fixture=bedroom?(oakRoom(bedroom)?'suiteBowl':['garlands','canopy'].includes(bedroom)?'pendantBowl':'gallery'):r.gym||porch||cafe||r.palm?'bareBulb':schedule?(i<schedule.bowls?'crystal':'paintedGlobe'):service?'utility':'globe';
    const soffit=ceilingAt(model,r,x,y)-(bedroom==='garlands'?fieldDrop:r.d==='boat'?.11:0);
    // The beam or rosette owns the socket. Report a layout conflict
    // instead of quietly removing the bulb or moving it off its seat.
    const fixed=schedule||fixture==='bareBulb'||centre;
    const path=r.id+'/light-'+(lamps.length+1);
    // The verandah grid extends beyond the clipped outboard corners.
    // Only a bay inside the room has a beam that can own a socket.
    const inRoom=inside([x,y],r.ring);
    if(garden&&!inRoom)continue;
    const blocked=!inRoom||holes.some(t=>
      x>=t.a-.18&&x<=t.b+.18&&y>=t.lo-.18&&y<=t.hi+.18)||
      (r.id==='grand-entrance'&&Math.abs(y)<4.2)||
      r.furnishings?.some(q=>q.height>1.84&&q.kind!=='gymCabinet'&&x>q.a-.21&&x<q.b+.21&&y>q.lo-.21&&y<q.hi+.21);
    if(blocked){
      if(fixed)throw new LayoutConflict(path,'XY','Scheduled light outside room or obstructed');
      continue;
    }
    if(soffit-height(model,r.d,x,y)<2.08){
      if(fixed)throw new LayoutConflict(path,'Z','Insufficient headroom');
      continue;
    }
    lamps.push({x,y,z:soffit-.32,mount:soffit+.006,fixture,d:r.d,r,watts:r.gym||porch||r.palm?1.64:2.4});
  }
  if(bedroom==='garlands'||bedroom==='suite'&&!r.photoFit.privateWing){
    // H1728, the smaller lamp beside the slotted ventilator.
    const {inner,s}=r.photoFit;
    const jamb=r.ring.find(([x,y])=>x>r.a+.01&&Math.abs(y-s*inner)<.001);
    if(!jamb)throw new LayoutConflict(r.id+'/entrance','XY','No vestibule return');
    const x=(jamb[0]+r.b)/2+.059,y=s*(Math.min(...r.ring.map(p=>s*p[1]))+inner)/2;
    const mount=ceilingAt(model,r,x,y);
    if(!inside([x,y],r.ring)||mount-height(model,r.d,x,y)<2.08)
      throw new LayoutConflict(r.id+'/entrance/light','XYZ','No lamp clearance');
    lamps.push({x,y,mount:mount+.006,z:mount-.29,fixture:'vestibuleGlass',d:r.d,r,watts:.59});
  }
  return lamps;
}

const tau=Math.PI*2;
const bowlRadius=196; // mm, estimated from H1724 relative to the doorway

// All profiles are specified in millimetres of drop and radius from
// the seat. Rings share their boundary, without coincident disc caps.
function turn(b,k,rows,n=32){
  let prior;
  for(const [drop,radius,tone=1] of rows){
    const ring=polygon(0,0,-drop/1000,radius/1000,radius/1000,n);
    if(prior){
      if(radius)b.loft(k,ring,prior,tone);
      else for(let j=0;j<n;j++)b.face(k,[prior[j],ring[0],prior[(j+1)%n]],tone);
    }
    prior=ring;
  }
}

function globe(b,kind){
  const ornate=kind==='gallery',painted=kind==='paintedGlobe';
  const seat=painted?'paint':'china',metal=painted?'paint':'brass';
  if(ornate)turn(b,'mahogany',[[0,114],[10,114],[14,109],[16,109],[19,99],[19,89]]);
  const down=ornate?19:0;
  const profile=(key,rows)=>turn(b,key,rows.map(([z,r,t])=>[z+down,r,t]));
  profile(seat,[[0,89],[5,89],[9,86],[10,78],[13,78],[16,74],[17,71],[25,59],[28,57],[28,49]]);
  profile(metal,[[28,49],[31,52],[34,52],[35,48],[42,48],[43,51],[47,51],[47,42]]);
  if(ornate){
    for(let i=0;i<4;i++){
      const a=i*tau/4;
      const at=k=>[k*Math.cos(a),k*Math.sin(a),-.058];
      b.rod('brass',at(.047),at(.055),.002,8,.003);
      b.rod('brass',at(.055),at(.059),.005,8,.004,1,true);
    }
  }
  profile('opal',[[47,42],[52,42,.52],[59,56,.62],[70,70,.75],[83,77,.87],
    [97,79,1],[112,76,1.04],[127,67,1.09],[141,53,1.13],[150,35,1.08],[155,16,.99],[156,0,.91]]);
}

function utility(b){
  // The 125 x 55 mm tantalum lamp includes its bayonet cap. The
  // first 20 mm slide into the holder. Its filament is exaggerated
  // in thickness so that the vertical runs survive screen sampling.
  turn(b,'china',[[0,54],[6,54],[10,50],[12,36],[19,28],[24,26],[24,21]],16);
  turn(b,'gunmetal',[[24,21],[27,22],[31,22],[33,17],[50,17],[51,19],[55,19],[55,11]],16);
  turn(b,'brass',[[55,11],[60,11],[60,10]],16);
  turn(b,'bulbGlass',[[60,10],[66,12],[80,13],[103,24],[115,27.5],[129,26],[141,19],
    [147,10],[149,3],[153,2],[155,0]]);
  b.rod('china',[0,0,-.06],[0,0,-.129],.003,8,.0014);
  const pin=(i,z)=>[.012*Math.cos(i*tau/16),.012*Math.sin(i*tau/16),-z];
  for(let i=0;i<16;i++){
    const low=i%2?.092:.127;
    b.rod('gunmetal',[0,0,-low],pin(i,low),.00048,4);
    b.rod('filament',pin(i,low),pin(i+1,.219-low),.00066,5);
  }
}

// H1728. Flush seat, pierced gallery, deep diamond-cut glass and
// pendant nut. Neither the passage fitting nor the H1724 opal shade.
function pendantBowl(b){
  turn(b,'white',[[0,138],[10,138],[14,131],[14,124],[19,120],[19,106]],96);
  turn(b,'nickel',[[17,110],[23,111],[26,106],[26,98]],96);
  turn(b,'nickel',[[41,101],[44,104],[46,102],[48,104],[51,99],[53,97],[53,91]],96);
  const p=(t,r,h)=>[r*Math.cos(t),r*Math.sin(t),-h];
  for(let i=0;i<48;i++){
    const at=(u,r,z)=>p(tau*(i+u)/48,r,z);
    for(const s of [-1,1]){
      const pts=Array.from({length:9},(_,j)=>at(.5+s*.39*Math.sin(j*Math.PI/16),.101,.043-.019*j/8));
      for(let j=1;j<pts.length;j++)b.rod('nickel',pts[j-1],pts[j],.0023,5);
    }
    b.rod('nickel',at(0,.103,.046),at(0,.107,.046),.0031,7,.002,1,true);
  }
  // A staggered lattice closes around the neck and converges toward
  // the pole. Opaque frosted cuts keep the back facets out of view.
  const n=44,rows=22;
  const point=(i,j,rise=0)=>{
    const a=(j/rows)*Math.PI*.525-.145;
    return p(i*tau/n,.094*Math.cos(a)+rise*Math.cos(a),.066+(.107+rise)*Math.sin(a));
  };
  for(let j=0;j<=rows;j++)for(let i=0;i<n;i++){
    const u=i+(j%2)*.5;
    const q=[point(u-.5,j),point(u,Math.max(0,j-1)),point(u+.5,j),point(u,Math.min(rows,j+1))];
    const tip=point(u,j,.0023);
    for(let k=0;k<4;k++){
      if((!j&&k<2)||(j===rows&&k>=2))continue;
      b.face('etchedGlass',[q[k],q[(k+1)%4],tip],[.56,1,.89,.69][k]);
    }
  }
  turn(b,'nickel',[[169,20],[174,21],[178,18],[180,12],[185,9],[190,12],[195,10],[198,6],[202,6],[205,8],[213,4],[221,0]],32);
}

function crystal(b){
  // Lot 710, 220 mm overall by 150 mm. Four radial retaining
  // knobs, a relief band, diamond fields and a star-cut underside.
  turn(b,'mahogany',[[0,110],[13,110],[18,107],[21,102],[22,97],[22,0]],64);
  turn(b,'brass',[[22,96],[24,96],[26,91],[27,0]],64);
  for(let i=0;i<8;i++){
    const p=h=>[.081*Math.cos(tau*i/8),.081*Math.sin(tau*i/8),-h];
    b.rod('brass',p(.026),p(.041),.009,12,.009);
  }
  turn(b,'brass',[[40,98],[43,99],[45,97],[46,98],[48,96],[62,96],[63,98],[64,97],[66,98],[69,92],[69,86]],96);
  // Model the visible relief as repeated leaves on the metal gallery.
  const radial=(a,r,h)=>[r*Math.cos(a),r*Math.sin(a),-h];
  for(let i=0;i<48;i++){
    const a=tau*i/48;
    // A raised centre rib with curled lobes spreading from the foot.
    const leaf=(u,v)=>{
      const w=.009+.044*Math.sin(Math.PI*v)**.65;
      const r=.0958+(.0008+.0019*Math.cos(u*3.5)**2+.0014*(1-Math.abs(u)))*Math.sin(Math.PI*v);
      return radial(a+u*w,r,.063-.016*v);
    };
    for(let j=0;j<7;j++)for(let k=-3;k<3;k++){
      const p=(s,t)=>leaf((k+s)/3,(j+t)/7);
      b.face('brass',[p(0,0),p(1,0),p(1,1),p(0,1)],.85+.12*Math.abs(k+.5)/2.5);
    }
    const centre=a+tau/96;
    b.rod('brass',radial(centre,.095,.054),radial(centre,.098,.054),.0026,8,.0016,.91,true);
  }
  for(let i=0;i<4;i++){
    const pt=r=>radial(i*tau/4,r,.061);
    b.rod('brass',pt(.095),pt(.102),.002,10,.0025);
    b.rod('brass',pt(.102),pt(.107),.0025,12,.005);
    b.rod('brass',pt(.107),pt(.10975),.005,12,.002,1,true);
  }
  // A single internal source, enclosed by the faceted bowl.
  turn(b,'brass',[[27,20],[44,20],[46,15],[52,15],[52,11]],24);
  turn(b,'opal',[[52,11],[65,12],[82,20],[98,27],[112,27],[125,20],[132,10],[135,0]]);
  turn(b,'cutBowl',[[69,86],[73,86,.47],[75,89,.81],[78,89,.6],[80,87,.35],[82,87,.8]],64);
  const row=[[.087,.082],[.087,.092],[.084,.102],[.079,.112],[.072,.122],[.062,.131],[.049,.138]];
  for(let i=0;i<64;i++){
    const edge=j=>row.map(([r,h])=>radial(tau*j/64,r,h));
    const left=edge(i),right=edge(i+1);
    for(let j=0;j<row.length-1;j++){
      const corners=[left[j+1],right[j+1],right[j],left[j]];
      const rib=i%16<2;
      const [r,h]=row[j],[s,z]=row[j+1];
      const centre=radial(tau*(i+.5)/64,(r+s)/2+.002,(h+z)/2+.002);
      for(let k=0;k<4;k++)b.face('cutBowl',[corners[k],corners[(k+1)%4],centre],
        rib?[.78,.64,.34,.67][k]:[.94,.32,.73,.46][(k+(i+j)%2*2)%4]);
    }
  }
  turn(b,'cutBowl',[[138,49],[140,48,.46],[141,46,.92],[140,44,.53]],64);
  const outer=polygon(0,0,-.14,.044,.044,64);
  const star=outer.map(([x,y],i)=>[x*.68,y*.68,i%2?-.145:-.149]);
  b.loft('cutBowl',star,outer,.76);
  for(let i=0;i<64;i++)b.face('cutBowl',[star[i],[0,0,-.15],star[(i+1)%64]],i%2?.37:1);
}

// H1730 has a short light socket. H1733, H1731 and st0284 show
// a narrow stem and a fluted or open metal surround. The glass and
// holder are separate pieces so a new identification affects one family.
export function socketStyle(r){
  if(r?.gym)return 'porcelain';
  if(r?.parisien)return 'rosette';
  return 'pendant';
}

function tippedGlass(b,neck,round){
  const rows=round?[[0,14],[8,16],[14,21],[21,30],[30,36],[43,40],[53,39],
    [64,35],[74,26],[81,15],[84,5],[91,2],[93,0]]:
    [[0,14],[10,16],[15,21],[22,29],[32,35],[43,38],[56,38],
    [68,35],[79,28],[87,18],[92,9],[94,4],[100,2],[103,0]];
  turn(b,'opal',rows.map(([h,r])=>[neck+h,r]),32);
}

function pendant(b,rosette){
  const k=rosette?'brass':'gunmetal',h=rosette?33:51;
  turn(b,k,[[0,46],[5,46],[9,42],[11,34],[16,29],[18,24],[20,24],
    [24,15],[h-6,12],[h-4,17],[h,17],[h+3,14],[h+9,17],[h+42,16],[h+46,19],
    [h+50,19],[h+54,15],[h+55,12]],24);
  // Curved leaves surrounding a narrower socket, with open gaps.
  for(let j=0;j<8;j++){
    const a=tau*j/8;
    const p=(r,d,t)=>[r*Math.cos(a+t)*.001,r*Math.sin(a+t)*.001,-(h+d)*.001];
    let last;
    for(const [r,d,w] of [[15,1,.17],[22,7,.23],[27,15,.29],[28,24,.28],
      [26,35,.19],[23,42,.16],[25,47,.17],[21,51,.05]]){
      const edge=[p(r,d,-w),p(r+3,d,0),p(r,d,w)];
      if(last)for(let i=0;i<2;i++)b.face(k,[last[i],last[i+1],edge[i+1],edge[i]],i?.77:1);
      last=edge;
    }
  }
  tippedGlass(b,h+54,rosette);
}
export function ceilingPrototype(kind,style='pendant'){
  const b=new Batch();
  if(kind==='bareBulb'&&style==='porcelain'){
    // H1730, st0218. Scalloped porcelain socket, short neck and the
    // tiny sealed tip at the bottom of the rounded glass envelope.
    turn(b,'china',[[0,59],[10,59],[14,56],[18,52],[19,47],[22,39],
      [25,35],[29,39],[35,39],[38,35],[61,32],[65,36],[71,36],[76,31],[77,15]],32);
    for(let j=0;j<18;j++){
      const a=j*tau/18,p=(r,z)=>[r*Math.cos(a),r*Math.sin(a),z];
      b.rod('china',p(.034,-.037),p(.032,-.064),.0046,7,.004,.9);
    }
    turn(b,'gunmetal',[[76,17],[81,17],[82,14]],24);
    tippedGlass(b,81,false);
  }else if(kind==='bareBulb')pendant(b,style==='rosette');
  else if(kind==='suiteBowl'){
    // H1724, beaded gallery, straight-sided opal bowl and pendant button.
    turn(b,'brass',[[0,bowlRadius],[8,bowlRadius],[12,192],[12,172],[17,169],[19,167],[23,163],
      [32,158,.72],[37,158],[41,162],[46,162],[50,157],[64,157,.66],[68,160],[73,160],[77,153],[77,139]],72);
    for(let i=0;i<72;i++){
      const a=tau*i/72,x=Math.cos(a),y=Math.sin(a);
      b.rod('brass',[x*.182,y*.182,-.011],[x*.182,y*.182,-.018],.007,8,.003,1,true);
      b.rod('brass',[x*.157,y*.157,-.05],[x*.157,y*.157,-.064],.004,7,.004,1.15);
    }
    turn(b,'opal',[[75,141],[119,139],[147,134],[164,126],[178,114],[188,98],
      [196,73],[201,46],[203,18],[204,0]],72);
    turn(b,'brass',[[200,34],[205,34],[211,26],[214,11],[223,9],[225,15],[231,14],[238,6],[239,0]]);
  }
  else if(kind==='vestibuleGlass'){
    // Short mounting collar under the recessed passage panel.
    turn(b,'nickel',[[0,71],[9,71],[16,46],[62,46],[69,62],[78,62]],48);
    const under=profile=>profile.map(([z,r])=>[z+78,r]);
    turn(b,'nickel',under([[0,82],[12,82],[15,74],[21,69],[29,71],[34,66],[36,55]]),48);
    turn(b,'etchedGlass',under([[36,56],[48,61],[86,61],[115,54],[131,41],[139,22],[141,0]]),32);
    for(let i=0;i<16;i++)for(const sign of [-1,1]){
      const pt=j=>{
        const a=tau*i/16+sign*j*.091,r=.062-.022*(j/10)**4;
        return [r*Math.cos(a),r*Math.sin(a),-.124-j*.0085];
      };
      for(let j=1;j<=10;j++)b.beam('etchedGlass',pt(j-1),pt(j),.003,.004,.62);
    }
  }
  else if(kind==='pendantBowl'){
    pendantBowl(b);
    // Size estimated against the diameter of the scalloped surround.
    for(const g of b.groups.values()){
      const pos=g.pos;
      for(let i=0;i<pos.length;i+=3){
        pos[i]*=pendantScale;pos[i+1]*=pendantScale;pos[i+2]*=pendantScale;
      }
    }
  }
  else if(kind==='crystal')crystal(b);
  else if(kind==='utility')utility(b);
  else if(['gallery','globe','paintedGlobe'].includes(kind))globe(b,kind);
  else throw Error('Unknown ceiling fitting '+kind);
  return b;
}

// Index the actual triangles in ship coordinates. A long roof panel
// interpolates between its corners and can sit above the local sheer.
// The lookup returns the first underside, including mouldings and beams.
export function overhead(group,only){
  const bins=new Map();
  group.traverse(o=>{
    if(!o.isMesh||o.isInstancedMesh||only&&o.name!==only)return;
    const p=o.geometry.attributes.position.array;
    for(let j=0;j<p.length;j+=9){
      const x=p[j],y=p[j+1],z=p[j+2],a=p[j+3]-x,b=p[j+4]-y,c=p[j+6]-x,d=p[j+7]-y;
      const det=a*d-b*c;
      if(Math.abs(det)<1e-10)continue;
      const face={x,y,z,a:a/det,b:b/det,c:c/det,d:d/det,h:p[j+5]-z,k:p[j+8]-z};
      for(let i=Math.floor(x+Math.min(0,a,c));i<=x+Math.max(0,a,c);i++){
        if(!bins.has(i))bins.set(i,[]);
        bins.get(i).push(face);
      }
    }
  });
  return (x,y,lo,hi)=>{
    let bottom=Infinity;
    for(const f of bins.get(Math.floor(x))??[]){
      const u=(x-f.x)*f.d-(y-f.y)*f.c,v=(y-f.y)*f.a-(x-f.x)*f.b;
      if(u<-.000001||v<-.000001||u+v>1.000001)continue;
      const z=f.z+u*f.h+v*f.k;
      if(z>=lo&&z<=hi)bottom=Math.min(bottom,z);
    }
    return bottom;
  };
}

export function seatLight(t,soffit,trim){
  const {r,x,y,mount,fixture}=t;
  const radius={vestibuleGlass:.082,pendantBowl:.138*pendantScale,suiteBowl:bowlRadius/1000,bareBulb:socketStyle(r)==='porcelain'?.059:.046,gallery:.114,crystal:.11,utility:.054,globe:.089,paintedGlobe:.089}[fixture];
  const z0=mount+(fixture==='gallery'&&!r.photoFit ? .05:0);
  const perimeter=polygon(0,0,0,radius,radius,12);
  function trySeat(a,b){
    if(a!==x||b!==y){
      if(!inside([a,b],r.ring)||perimeter.some(([u,v])=>!inside([a+u,b+v],r.ring)))return false;
      if(r.furnishings?.some(q=>q.height>1.84&&a>q.a-radius&&a<q.b+radius&&b>q.lo-radius&&b<q.hi+radius))return false;
    }
    const base=soffit(a,b,z0-.04,z0+.04);
    if(!Number.isFinite(base))return false;
    const obstruction=(u,v)=>trim(u,v,base-.232,base+.002);
    const support=Math.min(base,obstruction(a,b));
    // A brine pipe is never a ceiling support. Check the footprint,
    // not just its centre, before moving into a gap between two pipes.
    if(r.cold&&support<base-.006)return false;
    if(perimeter.some(([u,v])=>obstruction(a+u,b+v)<support-.006))return false;
    t.x=a;t.y=b;
    t.z+=support+.003-mount;
    t.mount=support+.003;
    return true;
  }
  if(trySeat(x,y))return;
  if(fixture!=='bareBulb'&&fixture!=='suiteBowl'&&fixture!=='pendantBowl'&&!r.lightSchedule&&!r.segments){
    for(let i=1;i<=8;i++)for(const [u,v] of [[0,1],[0,-1],[1,0],[-1,0]]){
      if(trySeat(x+u*i*.04,y+v*i*.04))return;
    }
  }
  throw new LayoutConflict((r.id??t.d+'/passage')+'/light','Z','No clear ceiling seat near '+x+', '+y);
}

// Average only vertices coincident on a single turned glass surface.
// The cuts in the crystal and the steps of the holder stay sharp.
function smoothShade(geometry){
  const {position:p,normal:n}=geometry.attributes;
  const groups=new Map(),ids=[],v=new Vector3();
  for(let i=0;i<p.count;i++){
    const key=v.fromBufferAttribute(p,i).toArray().join('/');
    if(!groups.has(key))groups.set(key,new Vector3());
    ids.push(groups.get(key).add(v.fromBufferAttribute(n,i)));
  }
  for(const normal of groups.values())normal.normalize();
  for(const [i,{x,y,z}] of ids.entries())n.setXYZ(i,x,y,z);
}

// Keep the detailed geometry shared. Each deck still hides its own
// overheads independently in section and exports every mount to Cycles.
export function fitCeilingLights(top,lamps,palette,soffits){
  const trim=overhead(top);
  const matrix=new Matrix4();
  for(const [group,items] of Map.groupBy(lamps.filter(t=>t.fixture),t=>t.fixture==='bareBulb'?socketStyle(t.r):t.fixture)){
    const fixture=items[0].fixture;
    for(const item of items)seatLight(item,soffits,trim);
    const name=top.name+' / '+fixture;
    for(const part of ceilingPrototype(fixture,group).finish(palette).children){
      const mesh=new InstancedMesh(part.geometry,part.material,items.length);
      if(part.name==='bulbGlass'||part.name==='opal'){
        smoothShade(mesh.geometry);
        mesh.userData.preserveNormals=true;
      }
      mesh.name=name+' · '+part.name;
      mesh.userData.mounts=items.map(t=>[t.x,t.y,t.mount]);
      mesh.receiveShadow=true;
      for(const [i,t] of items.entries())mesh.setMatrixAt(i,matrix.makeTranslation(t.x,t.y,t.mount));
      top.add(mesh);
    }
  }
}
