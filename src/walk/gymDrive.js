import {Vector3} from 'three';
import {turned,oval} from './cabinetry.js';
import {ring,line,curve,hub,drivePoint} from './gymRacers.js';

const signs=[-1,1],tau=2*Math.PI;

function base(b,x,w,d,h=.038){
  b.box('iron',x,0,0,w-.032,d-.032,.012);
  b.box('gunmetal',x,0,.012,w,d,.008);
  b.box('iron',x,0,.02,w-.016,d-.016,h-.02);
  for(const i of signs)for(const j of signs){
    const a=x+i*(w/2-.044),c=j*(d/2-.044);
    b.rod('gunmetal',[a,c,h],[a,c,h+.012],.012,6,.012,1,true);
  }
}

// Expanded-wire guards. Give each face its own plane for the wire
// repeat, including the angled top. Both sides of a guard are visible.
function cage(b,l,h,w,z0,z1,z2){
  const p=(u,j,k)=>[u,j*w,k];
  for(const s of signs){
    const m=p(l,s,z0),n=p(l,s,z1),q=p(h,s,z2),t=p(h,s,z0);
    line(b,'gunmetal',[m,n,q,t,m],.008);
    b.face('guardWire',[m,n,q,t]);
  }
  // The drive belt enters through the open end of the cage (st0295).
  const len=Math.hypot(h-l,z2-z1);
  const roof=[p(l,-1,z1),p(l,1,z1),p(h,1,z2),p(h,-1,z2)];
  b.face('guardWire',roof,1,[[0,0],[2*w,0],[2*w,len],[0,len]]);
  for(const j of [0,2])b.rod('gunmetal',roof[j],roof[j+1],.008);
}

function spokeWheel(b,x,y,z,r,n=6){
  ring(b,'iron',x,y,z,r,.028,.061,40);
  ring(b,'silver',x,y+.03,z,r,.006,.004,40);
  hub(b,'gunmetal',[x,y,z],.043,.093);
  for(let j=0;j<n;j++){
    const a=tau*j/n,u=x+(r-.023)*Math.cos(a),v=z+(r-.023)*Math.sin(a);
    b.rod('iron',[x,y,z],[u,y,v],.014,8,.008);
  }
}

const takeoff={y:-.216,z:.314,r:.121},fly={x:.29,z:.375,r:.255};

export function rideMotor(b){
  // H1730: two dark bands, a lighter barrel and a stepped end facing
  // the windows. Leave space outboard of the bearing for the belt.
  const {y,z,r}=takeoff;
  base(b,0,.56,.626);
  const barrel=(k,a,c,u,v=u)=>b.rod(k,[0,a,z],[0,c,z],u,40,v,1,true,true);
  barrel('gunmetal',-.11,.229,.223);
  for(const s of signs){
    const a=s<0?-.113:.231;
    barrel('iron',a-.013,a+.013,.233);
    barrel('gunmetal',a+s*.011,a+s*.053,.222,.158);
    barrel('iron',a+s*.054,a+s*.066,.156,.089);
    b.box('iron',s*.149,.049,.038,.084,.413,.114);
    b.box('gunmetal',s*.149,.049,.038,.129,.461,.019);
    for(const j of signs){
      const x=s*.178,v=.049+j*.205;
      b.rod('gunmetal',[x,v,.052],[x,v,.079],.014,6,.013,1,true);
    }
    for(let j=0;j<8;j++){
      const t=(j+.5)*tau/8,x=.194*Math.cos(t),h=z+.194*Math.sin(t);
      b.rod('iron',[x,a,h],[x,a+s*.051,h],.012,6,.012,1,true);
    }
  }
  barrel('iron',-.311,-.166,.044);
  hub(b,'iron',[0,y,z],r,.073,36);
  barrel('gunmetal',-.321,-.259,.098,.117);
  barrel('iron',-.327,-.321,.076);
  barrel('brass',-.335,-.327,.025);
  b.box('iron',0,.06,.519,.138,.123,.053);
  b.box('gunmetal',0,.06,.572,.159,.141,.014);
  for(const s of signs)b.rod('brass',[s*.053,.06,.586],[s*.053,.06,.602],.008,6,.008,1,true);
}

// External common tangents, in the plane of the sheaves. Recompute at
// the installed heights on the deck. Only the near run can be read in
// st0295. The belt return and the wheel it engages are interpretations.
export function rideBelt(b,m,r){
  const item=k=>r.furnishings.find(q=>q.kind===k);
  const a=drivePoint(m,item('gymMotor'),0,takeoff.y,takeoff.z);
  const c=drivePoint(m,item('horse'),fly.x,-takeoff.y,fly.z);
  const dx=c[0]-a[0],dz=c[2]-a[2],angle=Math.atan2(dz,dx);
  const phi=Math.acos((takeoff.r-fly.r)/Math.hypot(dx,dz));
  const edge=(p,r,t,d)=>[p[0]+(r+d)*Math.cos(t),p[1],p[2]+(r+d)*Math.sin(t)];
  const section=(p,r,t)=>[-1,1].flatMap(s=>[s<0?0:.006,s<0?.006:0].map(d=>{
    const q=edge(p,r,t,d);
    q[1]+=s*.023;
    return q;
  }));
  const wrap=(p,r,start,end)=>Array.from({length:25},(_,j)=>section(p,r,start+(end-start)*j/24));
  const belt=[...wrap(a,takeoff.r,angle+phi,angle+tau-phi),...wrap(c,fly.r,angle-phi,angle+phi)];
  for(let j=0;j<belt.length;j++)b.loft('rubber',belt[j],belt[(j+1)%belt.length]);
}

function motor(b,x,y,z){
  const cap=(k,a,c,r,s=r,n=24)=>b.rod(k,[x+a,y,z],[x+c,y,z],r,n,s,1,true,true);
  cap('gunmetal',-.138,.113,.152);cap('iron',.113,.159,.152,.103);
  cap('gunmetal',-.183,-.135,.112,.151);cap('iron',-.196,-.17,.068);
  cap('brass',-.205,-.196,.028);
  for(const a of [-.134,.102])cap('iron',a,a+.012,.161);
  for(let i=0;i<12;i++){
    const t=i*tau/12,dy=y+.15*Math.cos(t),dz=z+.15*Math.sin(t);
    b.rod('gunmetal',[x-.132,dy,dz],[x+.109,dy,dz],.008);
  }
  for(const j of signs){
    b.box('iron',x,y+j*.111,.038,.23,.039,z-.084);
    b.box('gunmetal',x,y+j*.111,.038,.262,.067,.018);
  }
}

// Broad curved flaps hang free beside a narrow pedestal. A second
// curve across the top forms the raised cantle and hollow of the seat.
// St0295 resolves the swept front handle. H1730 shows the open underside.
function saddle(b,horse){
  const sections=[[-.67,.091,1.151,.225],[-.635,.197,1.22,.414],[-.576,.254,1.229,.537],
    [-.503,.268,1.189,.591],[-.421,.26,1.159,.644],[-.26,.234,1.139,.666],
    [-.158,.216,1.154,.607],[-.056,.186,1.201,.474],[.018,.129,1.22,.318],[.054,.057,1.186,.122]];
  // Interpolate the saddle tree, using a shared tangent each side of
  // each station. Keep sharp normals where the leather turns under.
  const rows=[];
  for(let i=1;i<sections.length;i++){
    const p=sections[i-1],q=sections[i],a=sections[i-2]??p,d=sections[i+1]??q;
    for(const t of [0,.25,.5,.75])rows.push(p.map((v,j)=>v+(q[j]-v)*t*t*(3-2*t)+
      .5*t*(1-t)*((q[j]-a[j])*(1-t)-(d[j]-v)*t)));
  }
  rows.push(sections.at(-1));
  const hem=[],spine=[];
  for(const s of signs){
    const skin=[];
    for(const [i,[x,w,h,deep]] of rows.entries()){
      const z=h+(horse?0:.018*Math.sin(i/4)),d=horse?deep:deep*.94;
      const lip=horse?.004:.019;
      const point=(a,k=0)=>[x,s*(w*(Math.sin(a*1.69)+.238*Math.sin(3.1*a))+(lip-k)*a),
        z-d*Math.pow(a,2.67)-k*(1-a)];
      const row=Array.from({length:16},(_,j)=>point(j/15));
      const back=Array.from({length:16},(_,j)=>point(j/15,.023)).reverse();
      const now=row.concat(back);
      skin.push(now);
      if(!i||i===rows.length-1)for(let j=0;j<15;j++)b.face('leather',[row[j],row[j+1],back[14-j],back[15-j]],.6);
      if(!i||i===rows.length-1)line(b,'rubber',row,.007);
      hem.push(row[15]);spine.push(row[4]);
    }
    const at=(i,j)=>new Vector3(...skin[i][j]);
    const normals=skin.map((row,i)=>row.map((_,j)=>{
      const lo=j<16?0:16;
      const across=at(i,Math.min(lo+15,j+1)).sub(at(i,Math.max(lo,j-1)));
      const along=at(Math.min(i+1,skin.length-1),j).sub(at(Math.max(0,i-1),j));
      return across.cross(along).normalize().toArray();
    }));
    for(let i=1;i<skin.length;i++)for(let j=0;j<31;j++){
      const face=a=>[a[i-1][j],a[i-1][j+1],a[i][j+1],a[i][j]];
      b.face(horse?'leather':'dark',face(skin),.81,null,null,null,j===15?null:face(normals));
    }
    line(b,'rubber',hem.splice(0),.007);
    line(b,'leather',spine.splice(0),.004);
    // Stirrups, stirrup leathers and the low anti-fouling rail.
    const u=horse?-.117:-.168,y=s*.321;
    line(b,'leather',[[u,.152*s,1.134],[u,.301*s,.985],[u,.344*s,.571]],.013);
    const bow=Array.from({length:15},(_,j)=>[u+.082*Math.cos(j*Math.PI/14),.344*s,.469+.102*Math.sin(j*Math.PI/14)]);
    line(b,'silver',bow,.008);
    b.box('iron',u,.344*s,.459,.171,.065,.014);
    line(b,'iron',[[-.55,y,.389],[-.553,y,.464],[-.513,y,.49],[-.01,y,.49],[.017,y,.419],[.017,y,.381]],.008);
    b.rod('iron',[-.263,y,.421],[-.263,0,.421],.009);
    b.rod('iron',[-.263,y,.421],[-.263,y,.49],.013);
  }
}

export function ride(b,horse){
  base(b,horse?.091:0,horse?1.309:1.491,.74);
  const x=-.321;
  turned(b,'iron',x,0,.038,[[0,.134],[.013,.134],[.024,.107],[.068,.096],[.089,.069],[.241,.063],
    [.26,.072],[.274,.073],[.287,.06],[.367,.058],[.383,.079],[.411,.079],[.431,.059],[.612,.05]]);
  turned(b,'silver',x,0,.649,[[0,.033],[.333,.033]]);
  turned(b,'iron',x,0,.968,[[0,.062],[.052,.062],[.083,.134],[.119,.17]]);
  oval(b,'walnut',x,0,1.083,.317,.152,.079,24);
  saddle(b,horse);
  // The stem swells at the bend, with a short hooked return and
  // turned grips sweeping back on either side of the centre boss.
  const a=horse?.113:.043;
  curve(b,'iron',[x,0,.983],[a+.098,0,.884],[a+.037,0,1.186],.03,12);
  curve(b,'iron',[a+.037,0,1.186],[a-.012,0,1.35],[a+.01,0,1.353],.019,10);
  oval(b,'gunmetal',a+.015,0,1.353,.054,.024,.02);
  for(const s of signs){
    const p=t=>[a+.017-.108*t,s*.241*t,1.353+.038*t];
    b.rod('gunmetal',p(0),p(1),.013,14,.009,1,true,true);
    for(const [u,v,r,d] of [[.43,.51,.019,.016],[.51,.79,.016,.022],[.79,.97,.022,.02],[.97,1,.02,.01]])
      b.rod('rubber',p(u),p(v),r,14,d,1,true,true);
    b.rod('silver',p(.41),p(.446),.019,14,.019,1,true);
  }
  const {x:u,z}=fly;
  hub(b,'gunmetal',[u,0,z],.037,.557);
  for(const s of signs){
    const v=.123*s;
    for(const t of signs)b.rod('iron',[u+t*.155,v,.038],[u,v,z],.026,8,.019);
    spokeWheel(b,u,-takeoff.y*s,z,horse?fly.r:.28,horse?6:5);
    b.rod('iron',[u,.278*s,z],[u-.073,.278*s,z+.107],.013);
    const pin=[u-.073,.278*s,z+.107];
    hub(b,'brass',pin,.019,.034);
    b.rod('gunmetal',pin,[x,.057*s,.573],.014);
  }
  if(horse){
    hub(b,'iron',[.603,0,.279],.056,.381);
    b.rod('gunmetal',[.603,0,.04],[.603,0,.279],.024);
    cage(b,.005,.723,.322,.041,.738,.579);
  }else{
    cage(b,-.005,.594,.327,.039,.742,.631);
    hub(b,'iron',[.645,0,.294],.047,.424);
    b.rod('iron',[.645,0,.039],[.645,0,.294],.033);
  }
}

// The aft foreground wheel presents its face towards the entrance,
// at right angles to the drive wheels. The five S-shaped arms are
// open castings in H1730. Do not fill this area with an opaque disc.
function handwheel(b,x,y,z,r,side=false){
  const point=(a,rad,d=0)=>side?[x-rad*Math.cos(a),y+d,z+rad*Math.sin(a)]:[x+d,y+rad*Math.cos(a),z+rad*Math.sin(a)];
  const loop=(rad,d)=>Array.from({length:48},(_,i)=>point(i*tau/48,rad,d));
  const section=[[r-.023,-.007],[r-.02,-.015],[r-.006,-.015],[r,-.01],[r,.011],
    [r-.006,.015],[r-.021,.015],[r-.023,.008],[r-.023,-.007]];
  for(let i=1;i<section.length;i++)b.loft('iron',loop(...section[i-1]),loop(...section[i]));
  b.rod('gunmetal',point(0,0,-.044),point(0,0,.044),.034,20,.027,1,true);
  for(let j=0;j<5;j++){
    const a=j*tau/5+.27;
    const p=(t,d)=>point(a+t,d*r);
    curve(b,'iron',p(-.47,.09),p(.44,.36),p(.34,.649),.009);
    curve(b,'iron',p(.34,.649),p(.298,1.106),p(-.193,.884),.009);
    curve(b,'iron',p(-.193,.884),p(-.476,.708),p(-.201,.572),.007);
    b.rod('iron',p(-.201,.572),point(a-.201,r*.572,.011),.016,10,.013,1,true);
  }
  if(!side){
    const q=a=>point(2.48,r*.76,a);
    b.rod('silver',q(0),q(.112),.009,10,.009,1,true);
    b.rod('rubber',q(.021),q(.121),.016,12,.019,1,true);
  }
}
function upright(b,x,y,z){
  b.box('iron',x,y,0,.242,.411,.019);
  b.box('gunmetal',x,y,.019,.167,.299,.014);
  for(const i of signs)for(const j of signs)turned(b,'iron',x+i*.097,y+j*.189,.017,[[0,.013],[.012,.013],[.012,0]],6);
  turned(b,'iron',x,y,.033,[[0,.096],[.023,.096],[.037,.071],[.093,.063],[.112,.057],
    [.121,.072],[.136,.071],[.144,.056],[z-.063,.042],[z-.043,.052],[z-.033,.052],[z-.033,0]],18);
  turned(b,'gunmetal',x,y,.145,[[0,.074],[.008,.074]]);
}
export function crank(b){
  upright(b,-.064,0,.845);
  handwheel(b,.099,.048,.541,.241);
  b.rod('gunmetal',[-.184,.048,.541],[.104,.048,.541],.026,14);
  b.rod('silver',[-.064,0,.831],[-.064,0,.989],.018);
  hub(b,'iron',[-.064,0,.986],.045,.213);
  for(const s of signs){
    const p=[-.064,s*.099,.986],q=[-.064+s*.136,s*.099,.986+s*.095];
    b.rod('gunmetal',p,q,.013,10);
    hub(b,'rubber',[q[0],s*.179,q[2]],.019,.161,14);
  }
}
export function drive(b){
  base(b,-.353,1.1,.685);
  motor(b,-.551,.012,.244);
  cage(b,-.85,.075,.306,.038,.576,.819);
  hub(b,'gunmetal',[-.216,0,.451],.044,.523);
  b.rod('iron',[-.216,0,.038],[-.216,0,.451],.063);
  for(const j of signs)spokeWheel(b,-.216,.19*j,.451,.251);
  upright(b,.584,.099,1.041);
  b.rod('gunmetal',[.584,.099,.986],[.584,.099,1.186],.027);
  hub(b,'iron',[.584,.099,1.181],.076,.196,22);
  spokeWheel(b,.584,.231,1.181,.155);
  hub(b,'brass',[.584,.256,1.181],.024,.052);
  b.rod('silver',[.584,.266,1.181],[.614,.266,1.075],.014);
  hub(b,'iron',[.614,.315,1.075],.019,.121);
  b.rod('iron',[.584,.099,.571],[.584,-.217,.571],.018,10);
  spokeWheel(b,.584,-.218,.571,.191,5);
  hub(b,'brass',[.584,-.248,.571],.026,.082);
  // The second wheel is edge-on, directly behind the first crank
  // in H1730. A visible shaft passes in front of the two pale cases.
  hub(b,'gunmetal',[.584,.289,.65],.019,.435);
  handwheel(b,.584,.47,.65,.244,true);
  // Slimmer split casting behind the hand crank, with inspection
  // cover and draw bolts. Leave the neck of the column exposed.
  b.box('iron',.584,.107,.774,.121,.143,.156);
  for(const z of [.778,.91]){
    b.box('gunmetal',.584,.107,z,.144,.161,.013);
    for(const s of signs)for(const j of signs){
      const x=.584+s*.057,y=.107+j*.064;
      b.rod('silver',[x,y,z],[x,y,z+.022],.007,6,.007,1,true);
    }
  }
  b.rod('gunmetal',[.642,.107,.846],[.663,.107,.846],.05,22,.043,1,true);
  b.rod('brass',[.661,.107,.846],[.67,.107,.846],.012,6,.012,1,true);
}

// The two light-toned vertical housings beside the aft arch are visible
// in the print. No inference about heat or power enters the ship model.
export function housings(b){
  // Flat backs against the dado, short straight sides and a shallow
  // bowed face. The low dark feet sit forward of the register.
  for(const j of signs){
    const y=.211*j;
    const rim=(z,d=0)=>[[-.14,y-.198-d,z],...Array.from({length:29},(_,i)=>{
      const t=Math.PI*(i/28-.5);
      return [-.068+(.169+d)*Math.cos(t),y+(.198+d)*Math.sin(t),z];
    }),[-.14,y+.198+d,z]];
    for(const s of signs){
      turned(b,'iron',.047,y+s*.113,0,[[0,.019],[.011,.023],[.024,.016],[.19,.014]],10);
    }
    b.prism('gunmetal',rim(.185,.006),.024);
    b.prism('silver',rim(.209),.555);
    b.prism('gunmetal',rim(.764,.005),.012);
    b.loft('silver',rim(.776,.005),rim(.789,-.012));
    b.face('silver',rim(.789,-.012));
    for(const z of [.264,.694]){
      b.box('gunmetal',.101,y,z-.031,.011,.02,.064);
      b.rod('brass',[.103,y,z],[.115,y,z],.009,8,.009,1,true);
    }
  }
}
