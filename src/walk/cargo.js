import {drawBitts} from './mooring.js';
import {height,pairs} from './structure.js';
import {along,raise} from './batch.js';
import {LayoutConflict} from '../ship/relativeLayout.js';

const signs=[-1,1],tau=Math.PI*2;

// Both hatch rims and equipment footprints come from the same compilation
// as the deck plan. The signed openings themselves stay intact.
export function registerCargo(m,nav){
  for(const q of m.cargo.hatches){
    const z=q.ring.map(([x,y])=>height(m,q.d,x,y,q.x));
    if(q.walkable){
      nav.surface(q.ring.map(([x,y],i)=>[x,y,z[i]+q.head]),q.d,'floor',q.path);
      nav.solid(q,Math.min(...z)-.169,Math.min(...z)-.072,q.path);
      continue;
    }
    for(const part of [q,...q.additions])
      nav.solid(part,Math.min(...z)-.04,Math.max(...z)+(q.upper?q.head:.936),q.path);
  }
  for(const q of m.cargo.gear){
    const {x,y,d,kind,path}=q;
    for(const [a,b] of q.ring){
      if(!nav.at(a,b,d))throw new LayoutConflict(path,'XY','Cantilevered equipment base');
    }
    const z=height(m,d,x,y);
    if(kind==='crane'){
      nav.barrier([x,y],[x,y],z-.126,z+q.base,path,2*q.r);
      for(const point of q.feet){
        if(!nav.at(...point,d))throw new LayoutConflict(path,'XY','Jib rest outside deck');
        nav.barrier(point,point,z-.19,z+q.pivot,path+' jib rest',.051);
      }
      nav.barrier([x,y],q.tip,z+q.pivot-.152,z+q.pivot+.238,path,.443);
    }else nav.solid(q,z-.143,z+(kind==='bitts'?.846:1.48),path);
  }
}

function crane(b,m,q){
  const {x,y,d,n,r,base,pivot,length,angle,s}=q;
  const z=height(m,d,x,y),c=Math.cos(angle),u=Math.sin(angle);
  const small=n===4,scale=small?.786:1;
  const pt=(i,j,h)=>[x+c*i-u*j,y+u*i+c*j,z+h];
  const vertical=k=>pt(0,0,k);
  // Preserve the plan radius. Share radial normals across the painted drum.
  const wall=Array.from({length:72},(_,i)=>{
    const a=i*Math.PI/36,n=[Math.cos(a),Math.sin(a),0];
    const u=x+r*n[0],v=y+r*n[1];
    return {n,lo:[u,v,height(m,d,u,v)-.027],hi:[u,v,z+base]};
  });
  wall.forEach((p,i)=>{
    const q=wall[(i+1)%wall.length];
    b.face('ivory',[p.lo,q.lo,q.hi,p.hi],1,null,null,null,[p.n,q.n,q.n,p.n]);
  });
  b.rod('steel',vertical(base-.055),vertical(base),r+.048,36,r+.048,1,true);
  b.rod('gunmetal',vertical(base),vertical(base+.072),.771*scale,24,.743*scale,1,true);
  b.rod('paint',vertical(base+.072),vertical(base+.169),.663*scale,24,.727*scale,1,true);
  if(n===3){
    for(const h of [.198,base-.613])b.rod('steel',vertical(h),vertical(h+.01),r+.007,72,r+.007,1,false,true);
    b.rod('steel',vertical(-.073),vertical(.635),r+.008,72,r+.008,1,false,true);
  }
  const radial=(a,d,h)=>[x+d*Math.cos(a),y+d*Math.sin(a),z+h];
  const a0=s*Math.PI/2;
  const shell=(t,h,d=.008)=>radial(a0+t/r,r+d,h);
  // The aft drums show their ladders on the forward, inboard
  // quadrant, not around behind the outboard door (st0402).
  const climb=(t,h)=>n===6?radial(-s*.813+t/r,r+.115,h):shell(t+r*1.14,h,.121);
  if(n===6){
    const at=(v,h)=>radial(.023*s,r+v,base-.326+h);
    b.rod('iron',at(.008,0),at(.071,0),.112,12,.108,1,true);
    b.rod('frosted',at(.071,0),at(.137,0),.071,12,.063,1,true);
    b.rod('steel',radial(.327*s,r,base-.363),radial(.327*s,r+.074,base-.363),.071,10,.063,1,true);
  }
  // Access to the drum, plated door, ladder and guard at the turntable.
  for(let j=0;j<8;j++){
    const p=j=>shell((j-4)*.097,.096,.014);
    b.face('steel',[p(j),p(j+1),raise(p(j+1),base-.209),raise(p(j),base-.209)]);
  }
  for(const sign of signs){
    b.rod('paint',shell(.391*sign,.078,.022),shell(.391*sign,base-.11,.022),.038,7);
    b.rod('iron',climb(.19*sign,.101),climb(.19*sign,base+.125),.021,7);
  }
  for(let t=.226;t<base+.12;t+=.245)b.rod('paint',climb(-.19,t),climb(.19,t),.014,6);
  for(const h of [.23,.289,base-.403,base-.342])b.beam('iron',shell(-.421,h,.042),shell(-.242,h,.047),.038,.033);
  b.beam('brass',shell(.245,base*.451,.039),shell(.289,base*.451,.076),.042,.059);
  if(n===6){
    // Small railed operator's platform behind the head in st0402.
    b.beam('iron',pt(-1.342,0,base+.209),pt(-.383,0,base+.209),1.377,.088);
    for(const i of signs){
      for(const j of [-1.31,-.446])b.rod('steel',pt(j,i*.638,base+.226),pt(j,i*.638,base+1.181),.026,8);
      b.beam('paint',pt(-1.31,i*.638,base+1.154),pt(-.446,i*.638,base+1.154),.051,.039);
    }
    for(const h of [.717,1.157])b.beam('iron',pt(-1.31,-.648,base+h),pt(-1.31,.648,base+h),.041,.046);
  }else for(let j=0;j<24;j++){
    const a=t=>angle+.599+(tau-1.198)*t/24;
    const V=(i,h)=>radial(a(i),r-.072,base+h);
    if(j%3===0)b.rod('paint',V(j,0),V(j,.694),.019,6);
    for(const h of [.341,.69])b.rod('steel',V(j,h),V(j+1,h),.012,6);
  }
  const at=(i,j,h)=>pt(i*scale,j*scale,pivot+h*scale);
  const box=(k,i,j,h,w,d,l)=>b.box(k,...at(i,j,h),w*scale,d*scale,l*scale,1,angle);
  // Tall narrow head with a side gearbox, riveted corner angles, inspection plates.
  box('paint',-.087,0,-.116,.754,.668,2.49);
  // st0372 resolves the rounded rear casing and the projection
  // carrying the forward pulley. Compare 1911 Fig. 129.
  const crown=(i,j)=>{
    const t=Math.PI*i/30;
    return at(-.087+.377*Math.cos(t),j,2.374+.377*Math.sin(t));
  };
  for(let i=0;i<30;i++){
    b.face('paint',[crown(i,-.334),crown(i,.334),crown(i+1,.334),crown(i+1,-.334)]);
    for(const sign of signs){
      b.face('white',[at(-.087,.334*sign,2.374),crown(i,.334*sign),crown(i+1,.334*sign)]);
      if(i%2===1)b.rod('steel',crown(i,.334*sign),crown(i,.349*sign),.014*scale,6,.014*scale,1,true);
    }
  }
  box('ivory',-.273,.461,.298,.641,.382,.713);
  for(const sign of signs){
    box('paint',-.612,sign*.28,.04,.477,.059,.786);
    b.beam('ivory',at(-.887,.298*sign,.083),at(-.431,.298*sign,1.35),.061,.061);
    for(const l of [-.438,.265]){
      b.beam('steel',at(l,.339*sign,.006),at(l,.339*sign,2.412),.048,.055);
      for(let i=0;i<17;i++){
        const h=.128+i*.131;
        b.rod('paint',at(l,.361*sign,h),at(l,.384*sign,h),.019,6,.014,1,true);
      }
    }
    for(const h of [1.065,1.628])box('steel',-.09,.344*sign,h,.491,.036,.274);
    box('paint',-.09,.367*sign,1.652,.437,.021,.223);
    box('gunmetal',-.09,.358*sign,1.092,.39,.027,.215);
    const v=.322*sign,arm=(x,h)=>at(x,v,h);
    b.face('ivory',[arm(.241,2.09),arm(.598,2.09),arm(.598,2.667),arm(.071,2.744)]);
    b.beam('paint',arm(.114,2.711),arm(.613,2.652),.062*scale,.039*scale);
    b.rod('ivory',at(.596,.286*sign,2.373),at(.596,.355*sign,2.373),.289*scale,24,.287*scale,1,true);
    b.rod('iron',at(.596,.355*sign,2.373),at(.596,.414*sign,2.373),.076*scale,12,.073*scale,1,true);
    for(let i=0;i<6;i++){
      const z=2.373+.15*Math.cos(i*tau/6),x=.596+.15*Math.sin(i*tau/6);
      b.rod('steel',at(x,.354*sign,z),at(x,.367*sign,z),.014*scale,6,.014*scale,1,true);
    }
  }
  b.rod('gunmetal',at(.596,-.29,2.37),at(.596,.29,2.37),.261*scale,24);
  b.rod('ivory',at(-.09,-.5,.027),at(-.09,.5,.027),.183*scale,14,.183*scale,1,true);
  const root=.241,end=length-.428,count=small?7:10;
  const truss=(j,k,h)=>pt(root+(end-root)*j/count,k*scale*(.356-.201*j/count),pivot+h*scale);
  for(let j=0;j<count;j++){
    for(const sign of signs){
      for(const h of [-.082,.082]){
        b.beam('paint',truss(j,sign,h),truss(j+1,sign,h),.068,.047);
        b.beam('ivory',truss(j,sign,h),truss(j+1,-sign,h),.033,.027);
      }
      b.beam('steel',truss(j,sign,-.086),truss(j,sign,.086),.056,.075);
      if(small||n===6)b.face('paint',[truss(j,sign,-.082),truss(j+1,sign,-.082),
        truss(j+1,sign,.082),truss(j,sign,.082)]);
    }
    b.beam('ivory',truss(j,-1,0),truss(j,1,0),.062,.177);
  }
  const sheave=(i,j,h)=>pt(length+i,j,pivot+h);
  b.rod('iron',sheave(0,-.157,0),sheave(0,.157,0),.241*scale,16,.241*scale,1,true);
  for(const sign of signs){
    b.beam('white',truss(count,sign,.011),sheave(.05,.161*sign,.014),.061,.215);
    b.rod('paint',sheave(.011,.166*sign,0),sheave(.011,.227*sign,0),.161*scale,14,.157*scale,1,true);
    const a=at(.767,sign*.211,2.543),v=sheave(-.085,sign*.127,.23);
    // st0402 shows a slack line with a middle tie down on the No. 5
    // jib and a small double purchase lying along each A-deck jib.
    const root=at(.369,.211*sign,.18);
    if(!small){
      const link=n===5?pt(length*.257,.187*sign,pivot+1.085):along(a,v,.686);
      b.rod('iron',a,link,.013,6);
      if(n===5)b.rod('iron',link,pt(length*.257,.187*sign,pivot+.079),.009,6);
      b.rod('iron',link,v,.014,6);
      b.rod('gunmetal',link,along(link,v,.164),.029,7);
    }else{
      const pulley=pt(length-.873,.148*sign,pivot+.189);
      b.rod('iron',pulley,raise(pulley,.077),.146,14,.139,1,true);
      b.rod('steel',raise(pulley,.07),v,.043,8);
      b.rod('iron',at(.31,.271*sign,.279),raise(pulley,.044),.014,6);
    }
    b.rod('iron',root,v,.009,5);
  }
  b.rod('steel',sheave(-.625,0,.119),sheave(-.625,0,.187),.189,14,.189,1,true);
  // Crutch carries the stowed jib. Stay on its own weather deck.
  const {support}=q;
  for(const sign of signs){
    const g=pt(support,sign*.39,0);
    g[2]=height(m,d,g[0],g[1]);
    b.rod('steel',g,pt(support,sign*.293,pivot-.136),.023,7);
  }
  b.beam('iron',pt(support,-.382,pivot-.138),pt(support,.382,pivot-.138),.096,.073);
}
export function drawCargo(b,m,d){
  if(!m.cargo)return;
  for(const q of m.cargo.hatches)if(q.d===d)hatch(b,m,q);
  for(const q of m.cargo.gear)if(q.d===d){
    if(q.kind==='crane')crane(b,m,q);
    if(q.kind==='winch')winch(b,m,q);
    if(q.kind==='bitts')drawBitts(b,{...q,z:height(m,d,q.x,q.y)});
  }
}

function hatch(b,m,q){
  const {x,y,w,h,head,upper,divisions:n}=q;
  const top=u=>height(m,q.d,x+u,y,x);
  const pt=(u,v,k)=>[x+u,y+v,top(u)+k];
  const hull=(k,t=0)=>[pt(-w/2+t,-h/2+t,k),pt(w/2-t,-h/2+t,k),
    pt(w/2-t,h/2-t,k),pt(-w/2+t,h/2-t,k)];
  const skirt=(k,l,z,u=0,v=u)=>b.loft(k,hull(l,u),hull(z,v));
  const lid=k=>b.face('paint',hull(k));
  const plates=q.material==='steel',body=upper?'ivory':'gunmetal';
  const shoulder=plates?head-.293:upper?head-.117:head-.065;
  skirt(body,-.074,shoulder);
  skirt('gunmetal',.018,.049,-.009);
  skirt('paint',shoulder-.043,shoulder+.012,-.025);
  lid(-.053);
  // Underside beams and removable hatch boards. On the lower decks show
  // a transport configuration with temporary rails at the cut.
  for(let j=0;j<n;j++){
    const v=-w/2+j*w/n,u=v+w/n;
    b.face(upper?'canvas':'pine',[pt(v,-h/2,head),pt(u,-h/2,head),pt(u,h/2,head),pt(v,h/2,head)],.937+(j%3)*.027);
    if(j%3===1)b.beam('steel',pt(v,-h/2,-.086),pt(v,h/2,-.086),.104,.083);
    if(!upper)b.beam('oak',pt(v,-h/2,head-.001),pt(v,h/2,head-.001),.008,.005);
  }
  if(!upper){
    skirt('walnut',shoulder,head);
    if(q.walkable)return;
    for(const [p,u] of pairs(hull(0,.057))){
      const count=Math.ceil(Math.hypot(p[0]-u[0],p[1]-u[1])/1.255);
      for(let i=0;i<count;i++){
        const a=along(p,u,i/count);
        b.rod('paint',raise(a,head),raise(a,.938),.023,7);
        b.rod('iron',raise(a,head),raise(a,head+.088),.037,7);
      }
      b.rod('steel',raise(p,.55),raise(u,.55),.011,6);
      b.beam('oak',raise(p,.934),raise(u,.934),.055,.048);
    }
    return;
  }
  // Canvas secured with iron battens and cleats on the wells. The steel
  // fore lid has an inclined forward screen and four circular lights.
  const edge=plates?'ivory':'canvas';
  skirt(edge,shoulder,head-.051,-.028,-.028);
  skirt(edge,head-.051,head,-.028,.001);
  for(const [p,u] of pairs(hull(shoulder,-.045))){
    // The forward coaming of No. 5 butts directly against the after entrance.
    if(q.n===5&&p[0]===u[0]&&p[0]>x)continue;
    const len=Math.hypot(p[0]-u[0],p[1]-u[1]);
    const count=Math.round(len/(plates?.26:.513));
    if(!plates)b.rod('gunmetal',raise(p,-.106),raise(u,-.106),.023,7);
    for(let i=0;i<count;i++){
      const a=along(p,u,(i+.5)/count);
      if(plates)b.rod('steel',raise(a,-.043),raise(a,.05),.027,6,.027,1,true);
      else b.box('steel',a[0],a[1],a[2]-.185,.071,.071,.154);
    }
  }
  if(!plates)return;
  b.face('ivory',hull(head+.002));
  const H=head+.003;
  for(const s of signs){
    const hatch=pt(.061,s*1.294,H);
    b.box('white',...hatch,.974,.997,.073);
    for(const u of [-.322,.318]){
      b.beam('steel',raise(pt(u,s*.669,H),.062),raise(pt(u,s*.949,H),.062),.073,.056);
    }
    for(const a of [.554,1.576]){
      const v=pt(-w/2+.691,s*a,H);
      b.rod('ivory',v,raise(v,.048),.218,56,.213,1,true,true);
      b.rod('brass',raise(v,.048),raise(v,.069),.181,56,.165,1,true,true);
      b.rod('pane',raise(v,.069),raise(v,.074),.139,56,.141,1,true,true);
    }
    const x1=w/2,end=q.additions[0].b-x;
    const p=(u,h)=>pt(u,s*(q.h/2-.096),h);
    b.face('paint',[p(x1,0),p(end,.017),p(x1+.103,H),p(x1,H)]);
    for(const a of [-.76,.76]){
      const v=(k,h)=>pt(a,s*(q.h/2+k),h);
      for(const d of [0,.042])b.face('ivory',[v(0,.013),v(.375,.023),pt(a+d,s*q.h/2,shoulder)]);
      b.beam('paint',v(.373,.023),v(0,shoulder),.044,.042);
    }
  }
  for(let i=0;i<5;i++){
    const at=(j,s)=>pt(q.additions[0].b-x-.755*j/5,s*(h/2-.094),.017+(H-.017)*j/5);
    b.face('ivory',[at(i,1),at(i,-1),at(i+1,-1),at(i+1,1)],1-.019*(i%2));
  }
}

function winch(b,m,q){
  const {x,y,d,w,h,steam}=q,z=height(m,d,x,y);
  const coat=steam?'iron':q.n===6?'gunmetal':'green',r=steam?.354:.31;
  const start=x-(steam?.51:.233);
  b.box('steel',x,y,z-.127,w,h,.184);
  b.box('iron',x,y,z+.057,w-.089,h-.064,.095);
  const t=i=>[start,y+i,z+.731];
  const drum=(mat,a,c,r,g=r)=>b.rod(mat,t(a),t(c),r,40,g,1,true,true);
  for(const s of signs){
    b.box(coat,start,y+s*h*.237,z+.123,.702,h*.108,.604);
    drum(coat,s*h*.169,s*h*.315,.462);
    drum('iron',s*h*.315,s*h*.376,r,.217);
    drum('gunmetal',s*h*.376,s*h*.432,.217,.213);
    drum('iron',s*h*.432,s*h*.485,.22,r);
    drum('steel',s*h*.485,s*h*.497,r);
    b.rod('iron',t(s*h*.497),t(s*h*.514),.069,8,.072,1,true);
    b.rod('brass',[start-.202,y+s*h*.25,z+1.072],[start-.289,y+s*h*.25,z+1.407],.025,7);
  }
  drum('black',-h*.172,h*.172,.29);
  for(let u=-.146*h;u<h*.158;u+=.029)drum('steel',u,u+.024,.308);
  const rear=x+w*.237;
  b.box(coat,rear,y,z+.145,w*.335,h*.675,.527);
  if(steam){
    for(const s of signs){
      const p=v=>[rear+v,y+s*h*.213,z+.705];
      b.rod('black',p(-.557),p(.557),.226,16,.226,1,true);
      for(const i of [-.544,.493])b.rod('steel',p(i),p(i+.043),.245,16,.245,1,true);
      b.rod('iron',p(-.62),[start,y+s*h*.126,z+.873],.042,8);
      b.rod('brass',p(.289),raise(p(.289),.422),.031,8);
      b.rod('iron',raise(p(.289),.406),raise(p(.289),.428),.135,14,.135,1,true);
    }
  }else{
    const at=v=>[rear,y+v,z+.878];
    b.rod(coat,at(-h*.312),at(h*.312),.315,36,.315,1,true,true);
    for(const s of signs){
      b.rod('iron',at(s*h*.31),at(s*h*.333),.237,32,.204,1,true,true);
      for(let j=-3;j<=3;j++)b.beam('steel',raise(at(s*h*.334),j*.043),raise(at(s*h*.354),j*.043),.233,.012);
    }
  }
}
