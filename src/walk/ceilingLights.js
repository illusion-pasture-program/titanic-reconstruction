import {InstancedMesh,Matrix4,Vector3} from 'three';
import {Batch,polygon} from './batch.js';
import {height} from './structure.js';
import {ceilingAt} from './joinery.js';
import {inside} from '../ship/partitions.js';
import {LayoutConflict} from '../ship/relativeLayout.js';

// See docs/ceiling-lights.md for the distinction between the Olympic
// inventory, surviving examples and the inferred everyday fittings.
export function roomLights(model,r){
  const schedule=r.lightSchedule;
  const nx=schedule?schedule.bowls+schedule.painted:Math.max(1,Math.round(r.w/3.4));
  const ny=schedule?1:Math.max(1,Math.round(r.h/3.4));
  const holes=model.ship.floors.find(f=>f.d===r.top)?.holes??[];
  const service=/crew|stowage|cargo|store|machinery|workshop|luggage|engine room|baggage|bunker|\bhold\b|laundry|mail sorting|refrigerat/.test(r.purpose);
  const lamps=[];
  if(schedule&&r.w/nx<.26)throw new LayoutConflict(r.id+'/lights','X','Insufficient pitch for fixed-size bowls');
  if(schedule&&r.h<.26)throw new LayoutConflict(r.id+'/lights','Y','Narrower than lamp and trim');
  for(let i=0;i<nx;i++)for(let j=0;j<ny;j++){
    const x=r.id==='boat-marconi'?r.b-.653:r.a+(i+.5)*r.w/nx,y=r.lo+(j+.5)*r.h/ny;
    const fixture=schedule?(i<schedule.bowls?'crystal':'paintedGlobe'):service?'utility':'globe';
    const soffit=ceilingAt(model,r,x,y)-(r.d==='boat'?.11:0);
    const path=r.id+'/light-'+(lamps.length+1);
    const blocked=!inside([x,y],r.ring)||holes.some(t=>
      x>=t.a-.18&&x<=t.b+.18&&y>=t.lo-.18&&y<=t.hi+.18)||
      (r.id==='grand-entrance'&&Math.abs(y)<4.2)||
      r.furnishings?.some(q=>q.height>1.84&&x>q.a-.21&&x<q.b+.21&&y>q.lo-.21&&y<q.hi+.21);
    if(blocked){
      if(schedule)throw new LayoutConflict(path,'XY','Scheduled light outside room or obstructed');
      continue;
    }
    if(soffit-height(model,r.d,x,y)<2.08){
      if(schedule)throw new LayoutConflict(path,'Z','Insufficient headroom');
      continue;
    }
    lamps.push({x,y,z:soffit-.32,mount:soffit+.006,fixture,d:r.d,r,watts:r.id==='gymnasium'?3.1:2.4});
  }
  return lamps;
}

const tau=Math.PI*2;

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

export function ceilingPrototype(kind){
  const b=new Batch();
  if(kind==='crystal')crystal(b);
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
  const radius={gallery:.114,crystal:.11,utility:.054,globe:.089,paintedGlobe:.089}[fixture];
  const z0=mount+(fixture==='gallery'?.05:0);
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
  if(!r.lightSchedule&&!r.segments){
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
  for(const [fixture,items] of Map.groupBy(lamps.filter(t=>t.fixture),t=>t.fixture)){
    for(const item of items)seatLight(item,soffits,trim);
    const name=top.name+' / '+fixture;
    for(const part of ceilingPrototype(fixture).finish(palette).children){
      const mesh=new InstancedMesh(part.geometry,part.material,items.length);
      if(part.name==='bulbGlass'||part.name==='opal'){
        smoothShade(mesh.geometry);
        mesh.userData.preserveNormals=true;
      }
      mesh.name=name+' · '+part.name;
      mesh.receiveShadow=true;
      for(const [i,t] of items.entries())mesh.setMatrixAt(i,matrix.makeTranslation(t.x,t.y,t.mount));
      top.add(mesh);
    }
  }
}
