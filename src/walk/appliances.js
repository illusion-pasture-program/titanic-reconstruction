import {along,raise} from './batch.js';
import {cushion,oval,turned,papers,lamp,local} from './cabinetry.js';

function coil(b,x,y,z){
  b.rod('dark',[x,y,z],[x,y,z+.199],.062,12,.062,1,true);
  for(let i=0;i<11;i++)b.rod('copper',[x,y,z+.028+i*.013],[x,y,z+.036+i*.013],.067,12);
  b.rod('brass',[x,y,z+.194],[x,y,z+.225],.026,10,.026,1,true);
}

function controls(b,x,y,z){
  b.box('walnut',x,y,z,.483,.238,.29);
  b.box('ink',x,y+.119,z+.027,.425,.021,.239);
  for(const s of [-1,1]){
    const p=[x+s*.124,y+.126,z+.154];
    const at=d=>local(p,0,d,0);
    b.rod('brass',p,at(.025),.079,20,.079,1,true);
    b.rod('linen',at(.026),at(.029),.065,20,.065,1,true);
    b.rod('ink',at(.03),local(p,.023*s,.031,.046),.0035,5);
    b.rod('brass',at(.031),at(.058),.022,12,.018,1,true);
  }
}

// Express the function and scale of a wireless station. The key, dials,
// inductors and acoustic gear are interpretive, not a wiring diagram.
function wireless(b,k,w,d){
  const desk=k==='wireless',y=desk?-.213:0;
  for(const sign of [-1,1]){
    const x=sign*(w/2-.185);
    b.box('mahogany',x,y,0,.29,.55,.753);
    b.box('walnut',x,y+.275,.091,.249,.035,.553);
    for(let j=0;j<4;j++)b.box('brass',x,y+.294,.129+.14*j,.114,.02,.019);
  }
  b.box('walnut',0,y,.74,w-.019,.692,.053);
  b.box('mahogany',0,y-.307,.792,w-.064,.067,.924);
  b.box('oak',0,y-.31,1.702,w-.01,.071,.058);
  b.box('dark',0,y-.21,1.207,w-.032,.269,.04);
  for(const x of [-.306,.259])controls(b,x,y-.141,1.252);
  for(let j=0;j<8;j++){
    const p=[w*(j-3.5)/9,y-.252,1.622];
    b.rod('brass',p,local(p,0,.088,0),.013,8,.022,1,true);
    if(j%2===0)b.rod('copper',local(p,0,.076,0),local(p,w/9,.076,0),.005);
  }
  if(desk){
    for(const x of [-.692,.677])coil(b,x,y-.106,1.251);
    controls(b,.42,y-.1,.794);
    papers(b,-.231,y+.169,.795);
    lamp(b,-.776,y+.12,.795);
    b.box('dark',.163,y+.179,.796,.187,.096,.023);
    b.rod('brass',[.103,y+.17,.822],[.235,y+.17,.854],.009,8);
    b.rod('ink',[.229,y+.169,.849],[.229,y+.169,.87],.027,14,.027,1,true);
    for(const x of [-.575,-.248])coil(b,x,y-.146,.795);
    const c=[.04,y-.112,1.053];
    b.rod('brass',local(c,0,-.037,.135),local(c,0,.043,.135),.012,8,.012,1,true);
    b.rod('brass',local(c,0,-.032,.135),local(c,0,-.032,.169),.01,8);
    for(let i=0;i<18;i++){
      const point=t=>local(c,.136*Math.cos(t),.024*Math.sin(t),.136*Math.sin(t));
      b.rod('ink',point(i*.175),point((i+1)*.175),.007,6);
    }
    for(const s of [-1,1])b.rod('iron',local(c,s*.137,0,0),local(c,s*.114,0,0),.047,12,.042,1,true);
    turned(b,'iron',0,.35,0,[[0,.196],[.024,.191],[.072,.042],[.434,.027],[.458,.133]],12);
    b.rod('leather',[0,.35,.436],[0,.35,.496],.175,18,.17,1,true);
  }else{
    for(const x of [-.447,-.267,-.087,.093,.273,.453])coil(b,x,.008,.792);
    b.rod('copper',[-.521,0,1.083],[.534,0,1.083],.013,8);
    for(const x of [-.564,.564])b.rod('china',[x,0,.794],[x,0,1.143],.027,10,.037,1,true);
  }
}

function cycle(b){
  for(const j of [-1,1]){
    b.box('oak',j*.51,0,.023,.178,.59,.081);
    b.box('iron',j*.51,0,.105,.088,.49,.024);
  }
  const hub=[.37,0,.434],saddle=[-.366,0,.938],crank=[-.18,0,.334],back=[-.611,0,.126];
  const head=[.223,0,.871];
  const tire=t=>[.37+.321*Math.cos(t),0,.434+.321*Math.sin(t)];
  for(let j=0;j<32;j++){
    const p=tire(j*Math.PI/16),q=tire((j+1)*Math.PI/16);
    b.rod('iron',p,q,.026,7);
    b.rod('silver',p,hub,.003,4);
  }
  for(const [a,c] of [[hub,head],[saddle,head],[head,crank],[back,crank],[back,saddle],[saddle,crank],[crank,hub]])
    b.rod('iron',a,c,.023,9);
  b.rod('brass',head,[.274,0,1.216],.018);
  b.rod('brass',[.274,-.261,1.214],[.274,.261,1.214],.019);
  for(const s of [-1,1]){
    b.rod('leather',[.274,.226*s,1.214],[.151,.247*s,1.214],.026,9,.026,1,true);
    const pedal=local(crank,.14*s,.108*s,0);
    b.rod('brass',crank,pedal,.013);
    b.box('rubber',pedal[0],pedal[1],.32,.062,.131,.029);
    b.rod('iron',hub,[.505,.159*s,.105],.024,7);
  }
  oval(b,'leather',-.368,0,.96,.133,.102,.041,16);
  b.rod('iron',local(crank,0,-.062,0),local(crank,0,.062,0),.099,16,.099,1,true);
}
function horse(b,small){
  b.box('oak',0,0,0,1.456,.692,.068);
  b.box('walnut',0,0,.067,1.412,.65,.044);
  const lift=small?.724:1.017;
  for(const s of [-1,1])for(const i of [-1,1]){
    const foot=[i*.551,s*.248,.103],shoulder=[i*.246,s*.071,lift-.14];
    b.rod('iron',foot,shoulder,.038,10,.027);
    b.rod('brass',along(foot,shoulder,.55),shoulder,.043,10,.041);
  }
  b.box('iron',0,0,lift-.259,.819,.259,.117);
  oval(b,'leather',0,0,lift,.624,.235,.236,24);
  oval(b,'walnut',0,0,lift+.162,.304,.218,.145);
  for(const s of [-1,1]){
    const p=[.313,s*.13,lift+.174];
    b.rod('brass',p,local(p,.05,0,.174),.015,8);
    b.rod('dark',local(p,.05,-s*.113,.174),local(p,.05,s*.073,.174),.022,10,.023,1,true);
    b.rod('dark',[0,s*.193,lift+.172],[0,s*.254,lift-.383],.016,7);
    b.box('brass',0,s*.255,lift-.408,.149,.081,.025);
  }
}
function rower(b){
  b.box('walnut',0,0,.02,1.912,.446,.121);
  b.box('oak',0,0,.131,1.927,.388,.112);
  cushion(b,'leather',-.39,0,.245,.361,.43,.081);
  for(const s of [-1,1]){
    b.box('iron',.609,.171*s,.218,.114,.207,.191);
    b.rod('brass',[.567,.154*s,.235],[.556,.632*s,.348],.023,9);
    b.rod('walnut',[.7,.727*s,.34],[-.291,.263*s,.646],.031,10);
    b.rod('dark',[-.214,.298*s,.622],[-.352,.234*s,.665],.039,10,.034,1,true);
  }
}
export function appliances(b,k,w,d){
  switch(k){
    case 'apparatus':case 'wireless':wireless(b,k,w,d);break;
    case 'cycle':cycle(b);break;
    case 'horse':case 'exerciser':horse(b,k==='exerciser');break;
    case 'rower':rower(b);break;
    case 'tank':
      b.box('steel',0,0,.173,w-.093,d-.089,1.667);
      for(const x of [-.765,-.35,.35,.765]){
        b.box('iron',x,0,.02,.123,d-.01,.174);
        b.box('gunmetal',x,0,.177,.069,d-.033,1.687);
      }
      b.rod('brass',[.27,0,1.84],[.27,0,1.95],.19,16,.204,1,true);
      break;
    case 'ventilator':
      b.box('iron',0,0,.035,1.417,1.329,.167);
      b.rod('steel',[0,-.609,.894],[0,.204,.894],.69,32,.69,1,true);
      b.rod('ink',[0,.2,.894],[0,.216,.894],.561,32,.561,1,true);
      for(let i=0;i<12;i++){
        const p=[.532*Math.cos(i*Math.PI/6),.296,.894+.532*Math.sin(i*Math.PI/6)];
        b.beam('gunmetal',[0,.236,.894],p,.115,.057);
      }
      b.rod('iron',[0,.214,.894],[0,.443,.894],.114,14,.091,1,true);
      break;
    case 'deckchairs':
      for(let i=0;i<10;i++){
        const z=.024+i*.138;
        for(const s of [-1,1])b.box('oak',0,.284*s,z,1.824,.041,.089);
        for(let j=0;j<15;j++)b.box('teak',-.803+j*.115,0,z+.083,.089,.55,.022);
      }
      break;
    default:throw Error('No mesh for '+k);
  }
}
