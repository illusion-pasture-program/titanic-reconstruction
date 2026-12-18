import {triangles} from './navigation.js';
import {along} from './batch.js';
import {turned,oval} from './cabinetry.js';
import {line,curve,hub} from './gymRacers.js';

const signs=[-1,1],tau=2*Math.PI;

// H1730, st0231 and st0379. Each oar has its own three-footed,
// floor-bolted pedestal. A silver bearing rocks in the open black cup.
function pivot(b,x,y,handle){
  // Three hollow-sided feet, a flared stem, and an open hemispherical
  // socket. The pin passes across the lip, below the off-centre nut.
  const sign=Math.sign(y);
  const toe=i=>sign*(tau*i/3+.29);
  const flange=(z,r,tip)=>Array.from({length:60},(_,i)=>{
    const a=toe(i/20),u=Math.abs(i%20-10)/10;
    const d=r+tip*u*u*(1.35-.35*u);
    return [x+d*Math.cos(a),y+d*Math.sin(a),z];
  });
  const foot=flange(0,.071,.056),cap=flange(.014,.068,.054);
  b.loft('iron',foot,cap);b.face('iron',cap);
  for(let j=0;j<3;j++){
    const a=toe(j),p=(d,h)=>[x+d*Math.cos(a),y+d*Math.sin(a),h];
    b.rod('gunmetal',p(.105,.012),p(.105,.019),.015,12,.015,1,true);
    b.rod('iron',p(.105,.019),p(.105,.036),.011,6,.011,1,true);
    curve(b,'iron',p(.094,.014),p(.029,.033),p(.029,.115),.007);
  }
  const arc=Array.from({length:10},(_,i)=>{
    const a=(i+3)*Math.PI/24;
    return [.328-.093*Math.cos(a),.093*Math.sin(a)];
  });
  turned(b,'iron',x,y,0,[[.013,.07],[.026,.054],[.04,.047],[.07,.036],[.134,.029],
    [.208,.029],[.221,.035],[.227,.041],[.236,.042],...arc,[.342,.097],[.349,.097],
    [.35,.088],[.337,.084],[.301,.08],[.28,.069],[.257,.052],[.249,0]],36);
  for(const j of signs){
    const u=x+j*.089;
    b.rod('iron',[u,y-.032,.338],[u,y+.035,.338],.023,12,.021,1,true);
    b.rod('gunmetal',[u,y-.031,.337],[u,y-.043,.337],.012,6,.012,1,true);
  }
  // Tilt the segmented head into the handle, keeping the retaining
  // screw behind the ferrule. The two bright bosses are distinct.
  const p=[x,y-sign*.018,.351],axis=[.038,.319*sign,.947];
  const head=(d,u=0)=>p.map((v,i)=>v+d*axis[i]+u*[0,sign*.947,-.319][i]);
  const collar=(k,a,c,d,e=d,n=20)=>b.rod(k,head(a),head(c),d,n,e,1,true,true);
  collar('gunmetal',-.058,-.018,.051,.07);collar('silver',-.018,.001,.07,.058);
  collar('silver',.001,.013,.06,.058);collar('gunmetal',.013,.037,.028,.024);
  collar('silver',.037,.044,.03);collar('gunmetal',.044,.059,.016,.016,6);
  b.rod('silver',head(.059),head(.08),.006,8,.004,1,true);
  const start=head(.023,-.026);
  for(const [k,m,n,d,e] of [['silver',0,.048,.019,.019],['gunmetal',.048,.059,.026,.024],
    ['iron',.059,.126,.021,.02],['silver',.126,.134,.024,.024],
    ['gunmetal',.134,.192,.023,.019],['silver',.192,.201,.021,.022],
    ['oak',.201,.849,.021,.025],['walnut',.849,.854,.024,.023],
    ['oak',.854,1,.023,.018]])b.rod(k,along(start,handle,m),along(start,handle,n),d,16,e,1,true,true);
  const lock=along(start,handle,.077);
  hub(b,'iron',lock,.032,.048,20);
  hub(b,'gunmetal',lock,.011,.054,8);
  oval(b,'oak',...handle,.019,.018,.019,12);
}

// Two dished sliding seats. Each roller actually lands on its own track.
function slider(b,x){
  for(const j of signs)for(const s of signs){
    const u=x+j*.091,v=.135*s;
    hub(b,'china',[u,v,.132],.031,.022,16);
    hub(b,'gunmetal',[u,v,.132],.009,.048,10);
    b.box('iron',u,v+.017*s,.121,.032,.009,.071);
    b.box('iron',u,v-.017*s,.121,.032,.009,.071);
  }
  let last;
  for(let i=0;i<=20;i++){
    const a=(i-10)*.094;
    const v=.174*a,w=.131-.029*Math.pow(a,8);
    const z=.205-.014*Math.cos(a*1.66*Math.PI)+.012*a*a;
    const loop=[[-w,.183],[-w-.003,z-.006],[-w+.006,z],[0,z-.003],
      [w-.006,z],[w+.003,z-.006],[w,.183],[w-.009,.167],[-w+.009,.167]].map(([d,h])=>[x+d,v,h]);
    if(last)b.loft('walnut',last,loop,.71,[0,1,0]);
    if(!i||i===20)for(let j=2;j<loop.length;j++)b.face('walnut',[loop[0],loop[j-1],loop[j]],.55);
    last=loop;
  }
}

// H1730 and the high-resolution st0218 show two self-contained
// frames. Each has a low foot end, relieved underside and rolled toe.
export const rowingGap=.087;
function rail(b,s,y){
  const section=[[rowingGap/2,0],[rowingGap/2,.046],[.064,.049],[.084,.063],[.092,.073],
    [.338,.073],[.356,.075],[.368,.092],[.371,.099],[1.496,.099],[1.496,.085],
    [1.498,.071],[1.503,.062],[1.518,.045],[1.538,.037],[1.579,.037],[1.588,.03],
    [1.588,0],[1.451,0],[1.447,.013],[1.436,.022],[1.421,.027],[.411,.027],
    [.397,.024],[.387,.018],[.38,.01],[.376,0]];
  const edge=v=>section.map(([d,h])=>[s*d,y+v,h]);
  const a=edge(-.017),c=edge(.017);
  b.loft('walnut',a,c,.87,[1,0,0]);
  // Triangulate in the face plane, not the horizontal deck plane.
  const indices=triangles(section).flat();
  for(const q of [a,c])b.face('walnut',q,.9,null,indices,[1,0,0]);
  b.box('silver',s*.932,y,.096,1.115,.016,.005);
  for(const j of signs)b.box('oak',s*.932,y+j*.013,.096,1.128,.008,.009,.77);
  turned(b,'gunmetal',s*1.559,y,.036,[[0,.009],[.006,.009],[.011,0]],8);
  hub(b,'china',[s*.686,y,.062],.014,.036,14);
}
function stretcher(b,s){
  // One broad sloping plank with a continuous strap across both feet.
  const a=[s*.333,0,.067],t=[s*.083,0,.21];
  b.beam('walnut',a,t,.234,.028,.83);
  hub(b,'gunmetal',a,.017,.297);
  hub(b,'walnut',[s*.129,0,.152],.024,.234,18);
  for(const j of signs){
    b.beam('iron',[.079*s,.111*j,.061],[.092*s,.111*j,.205],.014,.021);
    hub(b,'silver',[.081*s,.119*j,.193],.011,.018,10);
  }
  const strap=along(a,t,.789),p=(v,h)=>[strap[0]+s*h*.52,v,strap[2]+h*.856];
  const path=[[-.117,.012],[-.119,.038],[-.109,.052],[-.088,.064],[-.049,.068],
    [-.018,.066],[.015,.064],[.055,.064],[.091,.061],[.111,.048],[.119,.032],[.117,.013]];
  for(let j=1;j<path.length;j++)
    b.beam('leather',p(...path[j-1]),p(...path[j]),.032,.007,.74);
  for(const v of [-.014,.014])b.beam('brass',p(v,.058),p(v,.074),.039,.004);
  b.box('brass',strap[0]+s*.035,0,strap[2]+.056,.031,.033,.006);
}
export function rower(b){
  for(const s of signs){
    for(const j of signs)rail(b,s,.135*j);
    const profile=[[-.119,.014],[-.094,.021],[-.072,.021],[-.042,.014],[-.023,.014],[-.018,.019],
      [-.009,.019],[-.006,.015],[.006,.015],[.009,.019],[.018,.019],[.023,.014],
      [.042,.014],[.072,.021],[.094,.021],[.119,.014]];
    for(let j=1;j<profile.length;j++){
      const p=v=>[s*1.477,v,.049];
      const [u,r]=profile[j-1],[v,d]=profile[j];
      b.rod('walnut',p(u),p(v),r,16,d,1,false,true);
    }
    hub(b,'walnut',[.36*s,0,.068],.018,.259);
    slider(b,s*1.127);stretcher(b,s);
    pivot(b,-.361,.949*s,[-.17,.028*s,.81]);
    pivot(b,.638,.949*s,[.597,.028*s,.817]);
  }
}

// Double overhead pulley. Cast openwork arms, two guide rods per stack,
// independent returns. The rear guard is solid in st0231. The number
// and arrangement of weights behind it are an interpretation.
export function pulley(b){
  b.box('iron',0,0,0,.38,.518,.021);
  b.box('gunmetal',0,0,.021,.367,.504,.014);
  for(const s of signs){
    const y=s*.178;
    b.box('iron',.144,y,.047,.03,.137,1.578);
    b.box('iron',0,y,.035,.038,.031,1.827);
    for(const j of signs){
      const v=s*.117+j*.061;
      b.rod('silver',[-.092,v,.035],[-.092,v,1.643],.007);
      for(const h of [.035,1.593])turned(b,'iron',-.092,v,h,[[0,.018],[.045,.013],[.045,.007]]);
    }
    for(let i=0;i<11;i++)b.box('iron',-.089,s*.117,.039+.041*i,.138,.183,.038);
    b.rod('silver',[-.089,s*.117,.49],[-.089,s*.117,.567],.011,10);
    b.rod('iron',[-.089,s*.117,.567],[0,s*.359,2.476],.003,5);
    const t=[0,s*.346,2.476];
    b.rod('iron',[-.059,t[1],t[2]],[.059,t[1],t[2]],.039,18,.039,1,true);
    b.rod('brass',[-.061,t[1],t[2]],[.061,t[1],t[2]],.011,10,.011,1,true);
    for(const j of signs){
      const tip=[j*.042,t[1],t[2]],root=[j*.042,-s*.154,1.867];
      const side=[j*.042,s*.154,1.867];
      b.rod('iron',root,tip,.014);
      curve(b,'iron',side,[j*.042,s*.161,2.14],tip,.012);
      const a=along(root,tip,.57),c=along(side,tip,.44);
      curve(b,'iron',a,[j*.042,.212*s,2.229],c,.01);
      b.rod('iron',along(root,tip,.425),along(side,tip,.314),.009);
    }
    b.rod('iron',[0,.382*s,2.477],[0,.382*s,1.599],.0035);
    line(b,'leather',[[0,.382*s,1.607],[0,.341*s,1.594],[-.064,.341*s,1.477],[.064,.341*s,1.477],[0,.341*s,1.594]],.005);
    b.rod('walnut',[-.07,.341*s,1.477],[.07,.341*s,1.477],.013,12,.014,1,true);
  }
  for(const z of [.049,1.571,1.64,1.856])b.box('iron',0,0,z,.122,.403,.049);
  b.box('iron',.143,0,.035,.036,.322,1.6);
  b.box('gunmetal',.163,0,.097,.009,.307,1.479);
  for(const y of signs)b.box('iron',.173,y*.155,.056,.015,.021,1.562);
  for(const h of [1.645,1.878])hub(b,'iron',[.014,0,h],.044,.488,16);
  oval(b,'iron',.126,0,1.638,.041,.111,.069);
}
