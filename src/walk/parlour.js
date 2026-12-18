import {fittedSeat,turned,oval} from './cabinetry.js';
import {moulding,sweep} from './curves.js';

const signs=[-1,1],pi=Math.PI;
// St0283. The large framed picture belongs to a different interior.
// Local axes: the back is negative Y, the fore partition in this room.
export const overmantel={a:.518,c:.356,y:-.196,z:1.824};
function chimneypiece(b){
  const {a,c,y,z}=overmantel;
  b.box('cream',0,-.249,.025,1.83,.084,2.43);
  b.box('ink',0,-.089,.021,1.067,.098,.908);
  b.box('tile',0,.021,0,1.649,.519,.035);
  for(const s of signs){
    b.box('white',s*.615,-.096,.03,.252,.378,1.052);
    b.box('tile',s*.5,.118,.04,.119,.089,.872);
    b.box('gunmetal',s*.408,.165,.04,.048,.042,.871);
    for(let j=0;j<6;j++)b.box('cream',s*(.558+j*.025),.107,.131,.011,.045,.847);
    for(const h of [.088,.966])b.box('white',s*.614,.093,h,.258,.157,.064);
    turned(b,'brass',s*.333,.216,.033,[[0,.027],[.066,.021],[.267,.012],[.309,.027],[.336,.012]],12);
    for(let j=0;j<2;j++){
      const p=[s*1.022,-.208,1.637],q=[s*(.955+.135*j),-.074,1.913];
      b.rod('brass',p,q,.011);
      b.rod('brass',q,[q[0],q[1],1.995],.018,9,.025);
      b.rod('linen',[q[0],q[1],1.995],[q[0],q[1],2.103],.064,14,.037,1,true);
    }
  }
  for(const h of [.106,.151,.197,.245])b.rod('iron',[-.322,.152,h],[.324,.152,h],.014,9);
  for(let j=-5;j<=5;j++)b.rod('gunmetal',[j*.052,.145,.074],[j*.052,.145,.265],.008,8);
  b.box('tile',0,.102,.862,1.017,.062,.059);
  b.box('white',0,.048,.924,1.377,.188,.198);
  b.box('relief',0,.151,.932,.35,.026,.162);
  for(let j=-18;j<=18;j++)if(Math.abs(j)>5)b.box('cream',j*.035,.149,.949,.013,.028,.127);
  b.box('cream',0,-.011,1.103,1.574,.563,.057);
  b.box('white',0,-.006,1.159,1.616,.581,.034);
  // Mirror face, alternating gilt leaves and paired swags.
  const rim=(t,r,d)=>[r*Math.cos(t),y+d,z+c/a*r*Math.sin(t)];
  sweep(b,'brass',rim,a,moulding(.043,.051,.006),true);
  for(let j=0;j<56;j++){
    const t=j*pi/28;
    b.face('mirror',[[0,y,z],rim(t,a,0),rim(t+pi/28,a,0)]);
    if(j%2===0)oval(b,'gold',...rim(t,a+.024,.008),.031,.021,.033,8);
  }
  for(const s of signs){
    const p=t=>[s*(.176+.506*t),-.161,1.467+.319*t-.193*Math.sin(pi*t)];
    for(let j=0;j<18;j++)b.rod('brass',p(j/18),p((j+1)/18),.006,6);
    oval(b,'gold',s*.682,-.21,1.81,.023,.023,.052,10);
  }
  b.box('dark',0,-.032,1.194,.246,.118,.041);
  b.rod('walnut',[0,-.092,1.331],[0,.033,1.331],.128,24,.128,1,true);
  b.rod('brass',[0,.033,1.331],[0,.042,1.331],.109,24,.104,1,true);
  b.face('clock',[[.08,.043,1.251],[-.08,.043,1.251],[-.08,.043,1.411],[.08,.043,1.411]],1,[[0,0],[1,0],[1,1],[0,1]]);
}
function chair(b){
  for(const s of signs){
    for(const j of signs){
      turned(b,'walnut',s*.212,j*.192,0,[[0,.016],[.046,.019],[.317,.026],[.366,.026]],9);
    }
    const p=t=>[s*(.212+.039*Math.sin(pi*t)),-.192-.049*t,.354+.498*t];
    for(let j=0;j<9;j++)b.rod('mahogany',p(j/9),p((j+1)/9),.021,9);
    for(let j=0;j<7;j++){
      const v=t=>[s*(.012+.089*t*t),-.206-.038*t,.424+.387*t];
      b.rod('mahogany',v(j/7),v((j+1)/7),.015,8);
    }
    b.rod('walnut',p(1),[0,-.241,.902],.033,8);
  }
  b.box('walnut',0,0,.313,.491,.449,.065);
  // The lower splats meet the rail between the two swept stiles.
  fittedSeat(b,'floral',{half:.246,rear:-.19,front:.2255,z:.378,h:.067,
    corner:{inner:.19,forward:-.17}});
}
export function parlourPiece(b,k){
  if(k==='parlourHearth')chimneypiece(b);
  else if(k==='shieldChair')chair(b);
  else if(k==='parlourTable'){
    turned(b,'walnut',0,0,0,[[0,.25],[.074,.25],[.123,.112],[.537,.071],[.719,.241]]);
    b.rod('linen',[0,0,.711],[0,0,.769],.61,40,.631,1,true);
    const p=(j,t)=>{
      const a=j*pi/36,d=.625+.015*Math.sin(a*18)*t;
      return [d*Math.cos(a),d*Math.sin(a),.769-(.283+.048*Math.cos(a*4))*t];
    };
    for(let j=0;j<72;j++)b.face('linen',[p(j,0),p(j+1,0),p(j+1,1),p(j,1)]);
  }else return false;
  return true;
}
