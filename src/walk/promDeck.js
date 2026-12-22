import {height} from './structure.js';
import {along,raise} from './batch.js';

// st0373/374 look across the two stanchions. The after edge, fan-room
// face and outer lockers each supply a different end to an underside beam.
export function terrace(b,m){
  if(!m.promDeck)return;
  const {top,posts,machine}=m.promDeck;
  const {a,b:end}=top,w=top.width(a);
  const at=(x,y,h)=>[x,y,height(m,'boat',x,y)+h];
  for(const {x,y} of posts.filter(t=>t.after)){
    const foot=[x,y,height(m,'A',x,y)];
    b.rod('white',foot,at(x,y,-.153),.043,12);
    b.rod('paint',foot,raise(foot,.061),.076,12,.05,1,true);
    b.rod('paint',at(x,y,-.312),at(x,y,-.219),.052,12,.087,1,true);
  }
  for(const s of [-1,1]){
    const locker=m.houses.A.ids.get('a-locker-'+s);
    const y=Math.abs(locker.y)+locker.h/2;
    b.beam('paint',at(a,0,-.177),at(a,s*w,-.177),.102,.237);
    b.beam('white',at(a,0,-.271),at(a,s*w,-.271),.152,.038);
    b.beam('paint',at(a,s*w,-.164),at(end,s*w,-.164),.087,.217);
    for(const h of [1.48,Math.abs(posts[0].y),6.25,8.27]){
      const stop=h<y?machine.a:end;
      b.beam('paint',at(a,s*h,-.174),at(stop,s*h,-.174),.051,.153);
      b.beam('white',at(a,s*h,-.247),at(stop,s*h,-.247),.088,.023);
      if(h<y)for(let j=0;j<12;j++){
        const x=a+(stop-a)*(j+.5)/12;
        b.rod('paint',at(x,s*h,-.259),at(x,s*h,-.267),.012,6,.009,1,true);
      }
    }
    const beam=(x,v,u)=>{
      b.beam('paint',at(x,s*v,-.147),at(x,s*u,-.147),.057,.119);
      b.beam('white',at(x,s*v,-.2),at(x,s*u,-.2),.084,.02);
    };
    beam((a+machine.a)/2,0,w);
    for(let j=0;j<4;j++)beam(machine.a+(end-machine.a)*j/4,y,w);
    for(const k of [1.09,4.29,7.38]){
      const p=at(a+(machine.a-a)*.7,s*k,-.133);
      b.rod('iron',p,raise(p,.05),.134,14,.151,1,true);
      b.rod('seaLamp',raise(p,-.052),p,.077,14,.114,1,true);
      b.rod('brass',raise(p,-.061),raise(p,-.048),.041,12,.072,1,true);
    }
  }
}

// One horizontal rail per exposed face. Keep the cant ends separate,
// with a socket rather than a continuous curve around the corner.
export function deckRails(b,m,plan){
  if(plan.d!=='A')return;
  for(const id of ['a-smoke','a-lounge',...plan.rooms.filter(r=>r.berths).map(r=>r.id)]){
    const r=plan.ids.get(id);
    if(!r)continue;
    const bay=id==='a-smoke'||id==='a-lounge';
    for(let i=0;i<r.ring.length;i++){
      const [x,y]=r.ring[i],[u,v]=r.ring[(i+1)%r.ring.length];
      if(Math.min(Math.abs(y),Math.abs(v))<8||Math.abs(u-x)<.28)continue;
      if(!bay&&(y!==v||Math.abs(y)<9||!plan.walls.some(w=>w.axis==='X'&&w.owner===r&&w.shared.length===1&&w.p[1]===y)))continue;
      const l=Math.hypot(u-x,v-y),s=Math.sign(y*(u-x));
      const p=[x,y,height(m,'A',x,y)+.887],q=[u,v,height(m,'A',u,v)+.887];
      const point=(t,d=.098)=>{
        const [a,c,z]=along(p,q,t);
        return [a-s*(v-y)/l*d,c+s*(u-x)/l*d,z];
      };
      const n=Math.max(1,Math.round(l/.934));
      b.rod('brass',point(.069/l),point(1-.069/l),.017,8,.017,1,true);
      for(let j=0;j<=n;j++){
        const t=.078/l+(1-.156/l)*j/n;
        b.rod('brass',point(t,.002),point(t),.019,7,.016);
        b.rod('brass',point(t,.024),point(t,.056),.049,9,.034,1,true);
      }
    }
  }
}

export function overhead(b,m,s){
  // The pipe bundle under the open length in st0399 stops before the
  // glazed shelter. Keep both outboard lines inboard of the lamp row.
  const {boat,a:end,width}=m.weather;
  const a=boat.a+.056,n=Math.ceil((end-a)/2.44);
  const y=width-2.739;
  const pos=(x,k,d)=>[x,s*k,height(m,'boat',x,s*k)-d];
  if(m.promDeck){
    const t=m.promDeck.recess.find(q=>q.s===s);
    const k=Math.abs(t.y);
    b.beam('paint',pos(t.a,k,.317),pos(t.b,k,.317),.128,.185);
    b.beam('white',pos(t.a,k,.403),pos(t.b,k,.403),.157,.022);
    for(const p of m.promDeck.posts.filter(p=>p.recess&&p.y===t.y)){
      const foot=[p.x,p.y,height(m,'A',p.x,p.y)];
      b.rod('white',foot,pos(p.x,k,.393),.046,12);
      b.rod('paint',foot,raise(foot,.085),.079,10,.057,1,true);
      b.rod('paint',pos(p.x,k,.49),pos(p.x,k,.411),.053,10,.074,1,true);
    }
  }
  for(let i=0;i<n;i++){
    const x=a+(end-a)*i/n,u=a+(end-a)*(i+1)/n;
    b.beam('white',pos(x,y,.319),pos(u,y,.319),.132,.166);
    b.beam('paint',pos(x,y,.402),pos(u,y,.402),.207,.031);
    for(const [k,r] of [[y-.246,.071],[y-.524,.052],[y+.727,.063]]){
      const p=pos(x,k,.348),q=pos(u,k,.348);
      b.rod('paint',p,q,r,9,r,1,i===0||i===n-1);
      b.rod('white',p,along(p,q,.032),r+.013,10,r+.013,1,true);
      b.box('paint',x+.038,k,p[2]+r,.039,.038,.253-r);
    }
  }
}

export function frontWindow(b,p,o){
  const at=(t,z,d=0)=>{
    const [x,y,h]=along(...p,t);
    return [x+d,y,h+z];
  };
  const {sill:z,height:h}=o;
  const key=o.wellLight?'paint':'dark';
  for(const u of [0,1])b.beam(key,at(u,z),at(u,z+h),.061,.109);
  for(const u of [z,z+h])b.beam(key,at(0,u),at(1,u),.124,.057);
  if(o.wellLight){
    for(const u of [0,1])b.beam('iron',at(u,z,.058),at(u,z+h,.058),.032,.022);
    for(const u of [z,z+h])b.beam('iron',at(0,u,.058),at(1,u,.058),.022,.032);
    return;
  }
  // The short top vent projects beyond the larger glazed panel
  // (st0339). The dark centre bar is visible head-on in st0261.
  const rail=z+h*.784;
  b.beam('dark',at(0,rail),at(1,rail),.142,.052);
  b.beam('dark',at(.5,z),at(.5,z+h),.033,.069);
  for(const u of [.02,.98]){
    b.beam('walnut',at(u,z,.082),at(u,rail,.082),.042,.047);
    for(const k of [z+.146,rail-.179])b.rod('brass',at(u,k,.106),at(u,k+.084,.106),.011,8);
    b.beam('dark',at(u,rail+.02,.101),at(u,z+h,.071),.052,.066);
  }
  b.beam('dark',at(.02,rail+.02,.101),at(.98,rail+.02,.101),.054,.045);
  b.face('screenGlass',[at(.02,rail,.101),at(.98,rail,.101),at(.98,z+h,.071),at(.02,z+h,.071)]);
  for(const t of [.42,.58])b.rod('brass',at(t,z+.28,.054),at(t,z+.28,.132),.011,7);
  b.rod('brass',at(.42,z+.28,.13),at(.58,z+.28,.13),.013,8);
}

// The full-width breastwork is on A, below the curved Boat-deck
// wings. Keep the supports on the actual projection of the bridge.
export function underBridge(b,m){
  if(!m.promDeck)return;
  const {front:x,head:a,bridge,posts}=m.promDeck;
  const w=m.weather.width,h=m.weather.windows[0].sill;
  const W=m.houses.A.cabins.wall;
  const wing=m.ship.floors.find(q=>q.d==='boat').strips.find(q=>q.name==='Bridge wings');
  const at=(u,v,z)=>[u,v,height(m,'A',u,v)+z];
  const lid=(u,v,z)=>[u,v,height(m,'boat',u,v)-z];
  const span=(v,z)=>[at(x,v,z),at(x,-v,z)];
  b.face('ivory',[...span(w,0),...span(w,h).reverse()]);
  b.beam('walnut',...span(w,h),.126,.061);
  b.beam('paint',...span(w,.071),.082,.116);
  for(let i=-16;i<=16;i++){
    const y=i*(w-.34)/16;
    b.rod('paint',at(x-.466,y,.033),at(x-.034,y,.842),.022,8);
    b.rod('steel',at(x-.469,y,.005),at(x-.469,y,.027),.061,9,.044,1,true);
    b.beam('white',at(x-.035,y,.071),at(x-.035,y,h),.037,.081);
  }
  // Long brass handrail with separate wire-backed brackets at intervals.
  const r=y=>at(a+.122,y,.913);
  b.rod('brass',r(-W+.178),r(W-.178),.018,9,.018,1,true);
  for(let i=-8;i<=8;i++){
    const y=i*(W-.219)/8;
    b.rod('brass',at(a,y,.913),r(y),.018,8);
    b.rod('brass',at(a,y,.913),at(a+.053,y,.913),.053,10,.028,1,true);
  }
  for(const p of posts.filter(t=>!t.after&&!t.recess)){
    const {x:u,y}=p,roof=lid(u,y,.273);
    b.rod('white',at(u,y,h),roof,.072,28,.072,1,true,true);
    b.rod('paint',at(u,y,h),at(u,y,h+.093),.112,28,.076,1,true,true);
    b.beam('white',lid(a,y,.182),lid(u,y,.182),.127,.219);
    b.beam('paint',lid(a,y,.297),lid(u,y,.297),.171,.035);
    for(const s of [-1,1]){
      const reach=s===1?u:a;
      for(let i=0;i<16;i++){
        const arc=k=>lid(reach-s*.493*(1-Math.cos(k*Math.PI/32)),y,.657-.389*Math.sin(k*Math.PI/32));
        b.face('paint',[lid(reach,y,.276),arc(i),arc(i+1)]);
      }
    }
  }
  for(const s of [-1,1]){
    const start=wing.stops.find(u=>u>=x-.335);
    for(const [k,d] of [[a+.397,.146],[a+1.427,.147],[a+2.078,.265],[x-.157,.218]]){
      const v=k<wing.a?W:k>=start?bridge.hi:Math.min(W,wing.width(k)-.07);
      b.beam('paint',lid(k,0,d),lid(k,s*v,d),d>.22?.304:.067,d>.22?.346:.091);
      if(d>.22)b.beam('white',lid(k,0,.436),lid(k,s*v,.436),.336,.031);
    }
    for(const y of [2.01,5.37]){
      const p=lid(a+1.061,s*y,.18);
      b.rod('iron',p,raise(p,.09),.143,14,.106,1,true);
      b.rod('seaLamp',raise(p,-.071),p,.072,12,.109,1,true);
    }
  }
}
