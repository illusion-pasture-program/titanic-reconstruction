import {tube} from './plantParts.js';
import {along,raise,polygon} from './batch.js';
import {LayoutConflict} from '../ship/relativeLayout.js';
import {pairs} from './structure.js';

const tau=2*Math.PI,signs=[-1,1];
const offset=([x,y,z],dx,dy,dz=0)=>[x+dx,y+dy,z+dz];
const on=(t,z,y=0)=>[t.station(z),y,z];
const cageRing=c=>polygon(c.x,c.y,c.floor,c.r,c.r,32);
const hatchAngle=.808;

// Clip the B planks and deckhead inside the hollow pole. Keep the
// underlying floor sample for inspection. It is inside a solid barrier.
export function mastOpening(m){
  const q=m.poles.fore,centre=q.B,r=q.radius(q.z);
  return Array.from({length:18},(_,i)=>{
    const left=(i/9-1)*r,right=((i+1)/9-1)*r;
    const half=Math.sqrt(r*r-Math.min(left**2,right**2));
    return {a:centre+left,b:centre+right,lo:-half,hi:half};
  });
}

export function registerRig(m,nav){
  for(const t of Object.values(m.poles)){
    const a=on(t,t.z0),q=on(t,t.z),r=t.cage;
    for(const [floor,[x,y,z]] of [['B',q],['C',a]]){
      const p=nav.at(x,y,floor);
      if(!p||Math.abs(p.z-z)>.05)throw new LayoutConflict(t.id+'mast/'+floor,'Z','Unsupported mast');
    }
    for(let j=0;j<15;j++){
      const p=on(t,t.z0+.464*j);
      nav.barrier(p,on(t,p[2]+.464),p[2]-.014,p[2]+.465,t.id+'mast',2*t.radius(p[2]));
    }
    if(r){
      const outline=cageRing(r);
      nav.surface(outline,'boat','landing','lookout');
      for(const [p,c] of pairs(outline))nav.barrier(p,c,r.floor,r.high,'Lookout wall',.036);
      nav.barrier(on(t,r.floor),on(t,r.floor),r.floor,r.high,'Foremast',.641);
    }
  }
  for(const {id,foot,head,d} of m.rig.stays){
    const p=nav.at(foot[0],foot[1],d);
    if(!p||Math.abs(p.z-foot[2])>.02)throw new LayoutConflict(id,'Z','Loose stay');
    for(let i=0;i<7;i++){
      const at=j=>along(foot,head,j*.359/(head[2]-foot[2]));
      const a=at(i),q=at(i+1);
      nav.barrier(a,q,a[2],q[2],id,.079);
    }
  }
}

// The ladder is a constrained passage rather than an ordinary stair.
// Motion and both doors use the same raked line as the steel plates.
export function watchPoints(m){
  const t=m.poles.fore,c=t.cage;
  const top={x:c.x+.483,y:0,z:c.floor,kind:'landing',d:'boat',id:'lookout',from:'boat',to:'boat'};
  return {top,base:[t.base+.916,0]};
}
export function ladderView(m,fraction){
  const {top,base}=watchPoints(m),t=m.poles.fore;
  const curve=t=>t*t*(3-2*t);
  const z0=t.z0+1.433,z1=top.z+1.26;
  const j=Math.min(1,Math.max(0,(fraction-.09)/.82));
  const z=z0+(z1-z0)*j;
  const path=[t.station(z)+.062,0,z];
  if(fraction<.09)return along([...base,t.z0+1.6],path,curve(fraction/.09));
  if(fraction>.91)return along(path,[top.x,0,top.z+1.6],curve((fraction-.91)/.09));
  return path;
}

function pole(b,t){
  const front=!!t.cage,at=(a,z,d=0)=>[t.station(z)+Math.cos(a)*(t.radius(z)+d),Math.sin(a)*(t.radius(z)+d),z];
  const n=24;
  const ladder=t.cage;
  const levels=[t.z0,t.z,t.upper,t.top];
  if(ladder)levels.push(t.z0+1.827,ladder.floor,ladder.floor+1.756);
  for(let i=1;i<14;i++)levels.push(t.z0+(t.upper-t.z0)*i/14);
  levels.sort((a,b)=>a-b);
  for(let j=1;j<levels.length;j++){
    const a=levels[j-1],c=levels[j];
    const cut=front&&(a<t.z0+1.826||a>=ladder.floor&&a<ladder.floor+1.751);
    const k=a>=t.upper?'oak':'mast';
    for(let i=0;i<n;i++){
      const u=i*tau/n,v=(i+1)*tau/n;
      const skip=cut&&(v<=hatchAngle||u>=tau-hatchAngle);
      if(skip)continue;
      const band=d=>[at(u,a,d),at(v,a,d),at(v,c,d),at(u,c,d)];
      b.face(k,band(0),i%8===0?.91:1);
      if(front&&a<ladder.floor+1.8)b.face('gunmetal',band(-.014).reverse(),.61);
      if(i%8===0&&a<t.upper)b.rod('mast',at(u,a),at(u,c),.008,5);
      if(a<t.upper&&!cut)b.beam('mast',at(u,a,.003),at(v,a,.003),.021,.036,.78);
      if(cut&&(i===3||i===20)){
        const theta=i===3?u:v;
        b.rod('iron',at(theta,a),at(theta,c),.019,7);
      }
    }
  }
  b.rod('brass',on(t,t.top),on(t,t.top+.095),.17,16,.163,1,true);
  for(const h of [t.hounds,t.top-13.56,t.upper]){
    b.rod('iron',on(t,h-.124),on(t,h+.103),t.radius(h)+.025,20,t.radius(h)+.024);
  }
  if(!front)return;
  for(const s of signs){
    const x=(h,v)=>offset(on(t,h),-t.radius(h)+.106,v);
    b.rod('steel',x(t.z0,.173*s),x(ladder.floor+1.731,.173*s),.015,7);
    for(const h of [t.z0,ladder.floor]){
      const a=s*(hatchAngle+.186);
      const handle=[at(a,h+.416),at(a,h+.48,.124),at(a,h+1.4,.124),at(a,h+1.461)];
      for(let i=1;i<handle.length;i++)b.rod('iron',handle[i-1],handle[i],.021,7);
    }
  }
  for(let h=t.z0+.23;h<ladder.floor+1.71;h+=.293)
    b.rod('steel',offset(on(t,h),-t.radius(h)+.106,-.186),offset(on(t,h),-t.radius(h)+.106,.186),.019,7);
  for(let h=t.hounds;h<t.top-13.55;h+=.273){
    for(const s of signs)b.rod('iron',offset(on(t,h),-.247,s*.172),offset(on(t,h+.273),-.247,s*.172),.014,6);
    b.rod('steel',offset(on(t,h),-.247,-.172),offset(on(t,h),-.247,.172),.012,6);
  }
}

function lookout(b,t){
  const c=t.cage,ring=cageRing(c),h=c.high-c.floor;
  b.prism('teak',ring.map(p=>raise(p,-.09)),.09);
  for(const [i,[p,q]] of pairs(ring).entries()){
    if(i>=13&&i<19)continue;
    b.face('white',[p,q,raise(q,h),raise(p,h)]);
    for(const a of [.072,.675,1.217])b.rod('ivory',raise(p,a),raise(q,a),.021,6);
    if(i%4===0)b.rod('paint',p,raise(p,h),.026,7);
    b.rod('walnut',raise(p,h),raise(q,h),.046,7);
  }
  for(const s of signs){
    const p=[c.x-.476,s*.437,c.floor];
    b.box('brass',p[0],p[1],p[2]+.809,.168,.181,.347);
    b.box('iron',p[0]+.1,p[1],p[2]+.853,.051,.125,.243);
    b.rod('steel',offset(on(t,c.floor-.883),.274,s*.127),
      [c.x+.354,s*.242,c.floor-.08],.047,8);
  }
  for(let j=-8;j<=8;j++){
    const y=j*.074,w=Math.sqrt(c.r**2-y*y);
    b.box('oak',c.x+.086,y,c.floor,.001+2*(w-.116),.046,.017);
  }
}

function stays(b,rig){
  for(const {foot,head,lower} of rig.stays){
    const p=t=>along(foot,head,t/(head[2]-foot[2]));
    if(lower){
      // Broad heel and short bottle screw seen beside the family.
      const z=foot[2];
      b.box('iron',foot[0],foot[1],z,.273,.326,.031);
      b.rod('gunmetal',p(.029),p(.074),.108,12,.074,1,true);
      b.rod('iron',p(.042),head,.026,9);
      for(const d of [.133,.588])b.rod('iron',p(d),p(d+.097),.053,16,.042,1,true,true);
      for(const s of [-1,1]){
        b.rod('iron',offset(p(.196),s*.032,0),offset(p(.611),s*.032,0),.014);
        for(const i of [-1,1])b.rod('steel',offset(foot,.087*s,.114*i,.029),offset(foot,.087*s,.114*i,.044),.016,6,.016,1,true);
      }
      continue;
    }
    b.rod('iron',foot,head,.019,10,.019,1,false,true);
    b.rod('steel',foot,raise(foot,.087),.121,10,.108,1,true);
    b.rod('iron',p(.034),p(.362),.047,16,.047,1,true,true);
    for(const sign of signs)b.rod('iron',offset(p(.302),sign*.061,0),offset(p(.911),sign*.061,0),.018,7);
    for(const h of [.296,.868,1.137])b.rod('iron',p(h),p(h+.065),.076,20,.071,1,true,true);
  }
  for(const {threads,count} of rig.sets){
    const at=(t,h)=>along(t.foot,t.head,h);
    for(let j=0;j<count;j++){
      const h=.05+.937*j/count;
      b.rod('rope',...threads.map(t=>at(t,h)),.012,5);
    }
    const [a,c]=threads.map(t=>at(t,.039));
    b.beam('walnut',a,c,.091,.057);
    for(let j=1;j<6;j++){
      const v=along(a,c,j/6);
      b.rod('brass',raise(v,-.145),raise(v,.091),.019,7,.026,1,true);
    }
  }
}

function wireless(b,m){
  const {main,fore}=m.poles,{trunk,endsOfAerial}=m.rig;
  const h=raise(trunk,1.566);
  b.rod('paint',trunk,h,.182,12,.105,1,true);
  b.rod('iron',h,raise(h,.116),.144,12,.135,1,true);
  for(const [i,p] of endsOfAerial.entries()){
    const t=[main,fore][i];
    for(const s of signs)b.rod('iron',offset(p,0,s*1.471),on(t,t.upper),.014,6);
    b.rod('oak',offset(p,0,-1.5),offset(p,0,1.5),.042,9);
  }
  const feed=(trunk[0]-endsOfAerial[0][0])/(endsOfAerial[1][0]-endsOfAerial[0][0]);
  for(const y of [-1.417,-.472,.472,1.417]){
    const at=t=>offset(along(...endsOfAerial,t),0,y,-12*t*(1-t));
    tube(b,'iron',Array.from({length:41},(_,j)=>at(j/40)),.011,5);
    b.rod('iron',at(feed),raise(h,.053),.008,5);
  }
}

function derrick(b,{tip,base,head}){
  b.rod('mast',base,tip,.176,16,.136,1,true);
  b.rod('iron',tip,head,.023,6);
  for(const h of [0,.038,.187,.468,.862,.975])b.rod('iron',along(base,tip,h),along(base,tip,h+.008),.19-.034*h,10);
  for(const s of signs)b.rod('iron',offset(tip,0,s*.131),offset(tip,0,s*.131,-3.067),.016,6);
  const block=raise(tip,-3.068);
  b.rod('walnut',offset(block,0,-.16),offset(block,0,.16),.219,14,.216,1,true);
  const at=t=>offset(block,.139*Math.sin(t),0,-.401+.157*Math.cos(t));
  b.rod('iron',block,at(0),.043,7);
  for(let i=0;i<14;i++)b.rod('iron',at(i*.365),at((i+1)*.365),.026,7);
}

export function rigging(b,m){
  for(const t of Object.values(m.poles))pole(b,t);
  lookout(b,m.poles.fore);
  stays(b,m.rig);
  derrick(b,m.rig.derrick);
  wireless(b,m);
}
