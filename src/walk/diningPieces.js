import {tables,covers} from '../ship/tableService.js';
import {turned,crockery,oval} from './cabinetry.js';
import {polygon} from './batch.js';

const signs=[-1,1],tau=Math.PI*2;

function centrepiece(b,z){
  turned(b,'silver',0,0,z,[[0,.071],[.013,.073],[.021,.046],[.056,.018],[.088,.019]],12);
  turned(b,'frosted',0,0,z,[[.074,.025],[.096,.032],[.148,.013],[.213,.017],[.242,.031],[.263,.017],[.327,.012]],9);
  turned(b,'brass',0,0,z,[[.27,.018],[.278,.027],[.307,.024],[.316,.044]],12);
  turned(b,'roseSilk',0,0,z,[[.283,.114],[.316,.099],[.416,.066],[.422,.064]],18);
  for(const [h,r] of [[.279,.115],[.42,.067]])
    b.rod('gold',[0,0,z+h],[0,0,z+h+.008],r,18,r-.002);
  b.rod('frosted',[0,0,z+.309],[0,0,z+.377],.041,10,.032,1,true);
}

function service(b,x,y,z,a){
  const c=Math.cos(a),s=Math.sin(a);
  const point=(l,t,h)=>[x+c*l-s*t,y+s*l+c*t,z+h];
  turned(b,'china',x,y,z,[[0,.069],[.011,.082],[.023,.106],[.026,.105],[.013,.081],[.013,0]],14);
  b.rod('gold',point(0,0,.021),point(0,0,.024),.105,16,.106);
  for(const i of signs){
    b.beam('silver',point(-.071,.13*i,.009),point(.094,.13*i,.009),.013,.009);
    const p=point(-.086,.126*i,.008);
    b.rod('silver',p,point(-.086,.126*i,.021),.019,6);
  }
  // Fold a standing napkin on the plate.
  for(const i of signs)b.face('linen',[point(-.024,i*.063,.019),point(.052,0,.019),
    point(.029,0,.146),point(-.026,i*.026,.079)],i>0?1:.91);
  const v=point(-.111,-.107,0);
  turned(b,'glass',...v,[[.004,.031],[.008,.031],[.014,.007],[.081,.007],[.099,.031],[.151,.036],[.16,.029]],9);
  turned(b,'silver',...v,[[.155,.031],[.16,.03]],9);
}

function laid(b,k,w,d){
  const z=.761,rect=k==='cover2'||k==='square4';
  const seats=rect?(k==='cover2'?2:4):Number(k.slice(-1));
  if(rect){
    for(const i of signs)for(const j of signs){
      const x=i*(w/2-.088),y=j*(d/2-.088);
      b.rod('walnut',[x,y,0],[x,y,z],.024,7,.053);
    }
    b.box('linen',0,0,.712,w,d,.049);
    for(const s of signs){
      b.box('linen',0,s*(d/2-.012),.394,w,.022,.321,.913);
      b.box('linen',s*(w/2-.012),0,.375,.022,d-.016,.344,.955);
    }
    if(seats===2){
      for(const s of signs)service(b,s*.227,0,z,s>0?0:Math.PI);
    }else{
      for(const s of signs)for(const i of signs)service(b,s*.312,i*.298,z,Math.PI*i/2);
    }
  }else{
    const r=d/2;
    turned(b,'walnut',0,0,0,[[0,.187],[.074,.174],[.143,.069],[.613,.054],[.721,.144]],9);
    const lip=polygon(0,0,z-.025,r-.01,r-.01,40);
    const hem=lip.map(([x,y],i)=>{
      const q=1-.087*(i%2);
      return [x*q,y*q,.367+.064*Math.sin(i*.94248)];
    });
    b.loft('linen',hem,lip,.92);
    b.rod('linen',[0,0,z-.026],[0,0,z],r-.011,40,r-.02,1,true);
    for(let j=0;j<seats;j++){
      const a=j*tau/seats+Math.PI/2;
      service(b,(r-.167)*Math.cos(a),(r-.167)*Math.sin(a),z,a);
    }
  }
  centrepiece(b,z);
}

function flowers(b){
  b.box('mahogany',0,0,.024,.279,.279,.701);
  b.box('oak',0,0,.069,.316,.316,.066);
  b.box('fawn',0,0,.708,.326,.326,.056);
  turned(b,'china',0,0,.764,[[0,.089],[.05,.123],[.154,.158],[.172,.149],[.179,0]],12);
  for(let j=0;j<14;j++){
    const a=j*2.4,x=Math.cos(a)*.131,y=Math.sin(a)*.131,z=1.026+(j%4)*.081;
    b.rod('leaf',[0,0,.918],[x,y,z],.006,5);
    oval(b,j%3===0?'cream':'velvet',x,y,z,.031,.031,.033,5);
  }
}
function buffet(b,w,d){
  b.box('walnut',0,0,.024,w-.034,d-.022,.868);
  b.box('cream',0,0,.886,w,d,.065);
  b.box('dark',0,-.248,.945,w-.046,.081,1.26);
  b.box('fawn',0,-.142,2.191,w,.311,.099);
  for(const x of [-.691,0,.691]){
    b.box('oak',x,-.12,.947,.064,.311,1.298);
    b.box('brass',x,.038,.956,.02,.01,1.231);
  }
  for(const z of [1.18,1.52,1.855]){
    b.box('fawn',0,-.107,z,w-.025,.257,.032);
    for(const i of signs)for(let j=1;j<=4;j++){
      const x=i*j*.142;
      if(z===1.18)turned(b,'silver',x,-.042,z+.032,
        [[0,.05],[.041,.063],[.081,.057],[.11,.044],[.179,.031],[.183,.036]],7);
      else b.rod(j%2?'china':'glass',[x,-.071,z+.032],[x,-.071,z+.165],.038,8,.053);
    }
  }
  for(const s of signs){
    b.box('oak',.364*s,.29,.12,.653,.013,.67);
    b.box('walnut',.364*s,.298,.189,.578,.009,.55);
    b.box('brass',.11*s,.298,.647,.023,.009,.045);
  }
}
function settle(b,w,d){
  for(const s of signs){
    for(const t of signs){
      const x=s*(w/2-.083),y=t*(d/2-.086);
      b.box('dark',x,y,.003,.058,.058,t===1?.644:.975);
    }
    b.box('mahogany',s*(w/2-.083),0,.628,.081,d-.037,.049);
  }
  for(let j=0;j<=6;j++)b.box('mahogany',0,(j-3)*.081,.401,w-.039,.076,.042);
  for(const h of [.53,.888])b.box('dark',0,-.222,h,w-.064,.064,.087);
  for(let j=-5;j<=5;j++)b.box('walnut',.154*j,-.222,.563,.039,.023,.361);
}
// In Plate II there are standing napkins and an unbroken white fall of
// cloth over the table legs. The serving pieces are illustrative.
function saloonTable(b,k,w,d){
  const z=.751,round=!!tables[k].total;
  const corners=[[-1,-1],[1,-1],[1,1],[-1,1]];
  const top=round?polygon(0,0,z,w*.49,d*.49,48):
    corners.flatMap(([i,j],ix)=>Array.from({length:8},(_,l)=>{
      const [a,c]=corners[(ix+1)%4];
      return [(i+(a-i)*l/8)*(w/2-.005),(j+(c-j)*l/8)*(d/2-.005),z];
    }));
  b.face('linen',top);
  const hem=top.map(([x,y],j)=>[x*(1-(j%2)*.042),y*(1-(j%2)*.073),
    .26+.038*Math.sin(j*1.77)-(!round&&j%8===0?.127:0)]);
  b.loft('linen',hem,top,.96);
  b.loft('cream',hem,hem.map(([x,y,z])=>[x,y,z+.013]),.92);
  for(const i of signs)for(const j of signs){
    const x=i*w*.294,y=j*d*.284;
    b.rod('walnut',[x,y,.003],[x,y,.688],.026,8,.047);
  }
  for(const {dx,dy,nx,ny} of covers(k)){
    let x=dx-nx*.174,y=dy-ny*.174;
    if(k==='oval12'&&ny)y*=Math.sqrt(1-(x*2/w)**2);
    service(b,x,y,z,Math.atan2(ny,nx));
  }
  if(w<1.02&&d<1.06)return;
  turned(b,'silver',0,0,z,[[0,.051],[.021,.044],[.063,.018],[.174,.04],[.179,.037]],8);
  for(let i=0;i<5;i++){
    const a=i*2.4,x=.055*Math.sin(a),y=.055*Math.cos(a);
    const p=[x,y,z+.227+(i%2)*.063];
    b.rod('leaf',[0,0,z+.12],p,.006,5);
    b.rod(i%2?'velvet':'cream',p,[x,y,p[2]+.046],.024,6,.039,1,true);
  }
}
function piano(b){
  // Closed instrument with curved rim, angled music rack and pedals.
  const rim=[[-.704,-.546],[-.704,.42],[-.675,.604],[-.559,.752],[-.296,.812],
    [-.068,.785],[.083,.686],[.166,.397],[.261,.191],[.425,.077],[.605,.016],[.692,-.128],[.692,-.546]];
  const coat=(k,z,h,s)=>b.prism(k,rim.map(([x,y])=>[x*s,y*s,z]),h);
  coat('dark',.634,.243,.99);coat('brass',.866,.008,.996);coat('walnut',.876,.036,1);
  b.box('walnut',0,-.675,.64,1.402,.288,.061);
  for(const i of signs)b.box('dark',i*.657,-.677,.688,.09,.283,.103);
  b.box('brass',0,-.821,.661,1.39,.005,.009);
  for(let j=0;j<52;j++){
    const x=(j-25.5)*.0233;
    b.box('china',x,-.69,.703,.0223,.218,.022);
    if(j<51&&![1,4].includes(j%7))b.box('ink',x+.0116,-.645,.721,.012,.121,.019);
  }
  for(const [x,y] of [[-.591,-.52],[.593,-.52],[-.318,.624]]){
    turned(b,'walnut',x,y,0,[[.036,.044],[.088,.047],[.472,.068],[.508,.082],[.644,.082]],10);
    b.rod('brass',[x,y,.004],[x,y,.062],.045,9);
  }
  for(const i of signs)b.rod('dark',[i*.073,-.383,.114],[i*.081,-.39,.659],.021);
  b.box('dark',0,-.378,.091,.238,.089,.055);
  for(const x of [-.071,0,.071])b.box('brass',x,-.437,.107,.037,.187,.018);
  b.box('walnut',0,-.342,.91,.72,.092,.067);
}
// Long tables, pedestal sockets and the open, curved chair backs are
// suggested by Fig. 113. The actual service is illustrative.
function longTable(b,k,w,d){
  const head=k==='serviceHead',n=head?6:Number(k.slice(7)),z=.768;
  for(const i of signs){
    for(const x of [-.379*w,0,.379*w]){
      b.rod('dark',[x,i*.291,0],[x,i*.291,z-.03],.026,8,.044);
    }
    b.box('linen',0,i*(d/2-.013),.369,w-.006,.022,z-.389,.91);
    b.box('linen',i*(w/2-.015),0,.374,.025,d-.017,z-.397,.949);
    for(let j=0;j<n;j++)service(b,w*((j+.5)/n-.5),i*.245,z,i*Math.PI/2);
  }
  b.box('linen',0,0,z-.037,w,d,.037);
  if(head)service(b,w/2-.145,0,z,0);
  for(let i=0;i<n-1;i+=3){
    const x=(i+1-n/2)*w/n;
    turned(b,'silver',x,0,z,[[.001,.066],[.012,.065],[.066,.026],[.142,.044],[.161,.039]],8);
    for(let j=0;j<5;j++){
      const u=x+.062*Math.sin(j*2.39),v=.055*Math.cos(j*2.39);
      b.rod('leaf',[x,0,z+.142],[u,v,z+.253],.009,5,.016);
      b.rod(j%2?'cream':'velvet',[u,v,z+.246],[u,v,z+.292+.012*j],.021,7,.039,1,true);
    }
  }
}
function swivel(b){
  turned(b,'dark',0,0,0,[[0,.115],[.027,.102],[.049,.077],[.126,.048],[.291,.038],[.372,.109]],9);
  b.rod('brass',[0,0,.073],[0,0,.097],.074,9);
  b.rod('walnut',[0,0,.362],[0,0,.426],.209,14,.217,1,true);
  oval(b,'green',0,0,.448,.205,.204,.049,10);
  const back=(x,h)=>[x,.089*x*x/.047-.195,h];
  for(const s of signs){
    b.beam('dark',back(.184*s,.405),back(.198*s,.824),.038,.042);
    b.beam('walnut',back(.056*s,.404),back(.121*s,.85),.05,.025);
    b.beam('walnut',back(.19*s,.68),[s*.188,.131,.577],.039,.032);
    b.beam('dark',[s*.188,.131,.577],[s*.149,.116,.401],.031,.025);
  }
  for(let j=-4;j<4;j++){
    const top=(u,t)=>back(u*.053,.813+.101*Math.exp(-u*u*.177)-t);
    b.face('walnut',[top(j,0),top(j+1,0),top(j+1,.116),top(j,.116)]);
    b.beam('dark',top(j,.015),top(j+1,.015),.023,.029);
  }
}
// White-enamel saloon, long bare-topped tables and the narrow spindled
// chairs in the 1911 photograph. Profile and joinery are interpretive.
function spindle(b){
  for(const s of signs)for(const j of signs){
    b.rod('dark',[s*.199,j*.204,.004],[s*.157,j*.147,.428],.018,7,.026);
    b.beam('mahogany',[s*.174,j*.178,.179],[-s*.174,j*.178,.179],.02,.026);
  }
  b.rod('dark',[0,0,.408],[0,0,.451],.212,16,.224,1,true);
  b.rod('oak',[0,0,.449],[0,0,.458],.188,16,.183,1,true);
  const pt=(x,z)=>[x,-.209+.101*(x/.211)**2+.113*(.825-z),z];
  for(let j=-3;j<=3;j++){
    const x=j*.058;
    b.rod(j%3?'mahogany':'dark',pt(.83*x,.431),pt(x,.795),j%3?.011:.017,7,j%3?.012:.022);
  }
  const lip=x=>pt(x,.863-.128*(x/.212)**2);
  for(let j=-5;j<5;j++){
    const x=j*.042,y=x+.042;
    b.face('mahogany',[lip(x),lip(y),pt(y,.697),pt(x,.697)]);
    b.beam('dark',lip(x),lip(y),.026,.027);
    b.beam('walnut',pt(x,.699),pt(y,.699),.032,.019);
  }
}
function thirdTable(b,w,d){
  for(const x of [-w/2+.485,0,w/2-.485]){
    for(const s of signs){
      turned(b,'dark',x,.241*s,0,[[0,.046],[.036,.052],[.067,.033],[.641,.049],[.706,.051]],7);
      b.beam('dark',[x,.241*s,.342],[x,.088*s,.651],.03,.036);
    }
    b.box('walnut',x,0,.204,.069,.533,.051);
  }
  b.box('dark',0,0,.678,w-.169,d-.09,.057);
  b.box('mahogany',0,0,.731,w,d,.043);
  for(let j=-1;j<=1;j++)b.box('walnut',0,j*.191,.773,w,.004,.004);
  for(const i of signs)b.box('dark',0,i*(d/2-.009),.753,w,.018,.038);
}
export function diningPiece(b,k,w,d){
  if(k==='spindle'){spindle(b);return true;}
  if(k.startsWith('refectory')){thirdTable(b,w,d);return true;}
  if(k==='ironPost'){
    turned(b,'white',0,0,0,[[0,.092],[.087,.092],[.096,.073],[.216,.073],[.229,.054],[2.094,.054],[2.12,.085],[2.195,.085]],12);
    return true;
  }
  if(k==='swivel'){swivel(b);return true;}
  if(k.startsWith('service')){longTable(b,k,w,d);return true;}
  if(tables[k]){saloonTable(b,k,w,d);return true;}
  if(k==='fluted'){
    b.box('cream',0,0,.005,.319,.319,.121);
    b.box('white',0,0,.126,.266,.266,.65);
    b.box('cream',0,0,.776,.309,.309,.067);
    turned(b,'cream',0,0,.84,[[0,.148],[.034,.143],[.073,.109],[1.259,.093]],16);
    for(let j=0;j<12;j++){
      const x=Math.sin(Math.PI*j/6),y=Math.cos(Math.PI*j/6);
      b.rod('white',[x*.107,y*.107,.911],[x*.093,y*.093,2.098],.013,5,.009);
    }
    return true;
  }
  if(k==='piano'){piano(b);return true;}
  if(k.startsWith('cover')||k==='square4')laid(b,k,w,d);
  else if(k==='posy')flowers(b);
  else if(k==='buffet')buffet(b,w,d);
  else if(k==='pier'){
    b.box('dark',0,0,0,.364,.364,.14);
    b.box('walnut',0,0,.14,.298,.298,.519);
    b.box('oak',0,0,.65,.348,.348,.076);
    turned(b,'dark',0,0,.726,[[0,.164],[.067,.158],[.086,.125],[.154,.111],[1.32,.098]],16);
    turned(b,'gold',0,0,.726,[[.076,.152],[.091,.147]],16);
  }
  else if(k==='settle')settle(b,w,d);
  else if(k==='round'){
    turned(b,'walnut',0,0,0,[[0,.228],[.081,.21],[.134,.064],[.188,.112],[.269,.063],[.578,.051],[.661,.226]],16);
    b.rod('mahogany',[0,0,.645],[0,0,.756],.631,28,.631,1,true);
    b.rod('brass',[0,0,.721],[0,0,.735],.635,28);
    b.rod('green',[0,0,.755],[0,0,.759],.574,28,.574,1,true);
  }else if(k==='cafe'){
    for(const s of signs)for(const t of signs){
      const x=s*.327,y=t*.302;
      b.rod('walnut',[x,y,.002],[x,y,.717],.019,7,.028);
      b.rod('gold',[x,y,.075],[x,y,.096],.023,7);
    }
    b.box('dark',0,0,.674,w-.032,d-.034,.066);
    b.box('walnut',0,0,.737,w,d,.03);
    crockery(b,0,-.03,.768);
  }else return false;
  return true;
}
