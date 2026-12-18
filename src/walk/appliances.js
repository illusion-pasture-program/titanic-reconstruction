import {sirocco} from './deckFans.js';
import {along,raise} from './batch.js';
import {local} from './cabinetry.js';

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

function apparatus(b,w){
  const y=0;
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
  for(const x of [-.447,-.267,-.087,.093,.273,.453])coil(b,x,.008,.792);
  b.rod('copper',[-.521,0,1.083],[.534,0,1.083],.013,8);
  for(const x of [-.564,.564])b.rod('china',[x,0,.794],[x,0,1.143],.027,10,.037,1,true);
}

export function appliances(b,k,w,d){
  switch(k){
    case 'apparatus':apparatus(b,w);break;
    case 'tank':
      b.box('steel',0,0,.173,w-.093,d-.089,1.667);
      for(const x of [-.765,-.35,.35,.765]){
        b.box('iron',x,0,.02,.123,d-.01,.174);
        b.box('gunmetal',x,0,.177,.069,d-.033,1.687);
      }
      b.rod('brass',[.27,0,1.84],[.27,0,1.95],.19,16,.204,1,true);
      break;
    case 'ventilator':
      sirocco(b);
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
