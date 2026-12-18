import {deckZ} from '../ship/hull.js';
import {SHIP} from '../ship/shipDef.js';

// st0406 starboard / st0304 from the quay / st0391 below the bridge.
// The Shipbuilder, 1911 p. 24 (scan 215), Fig. 16 and text on riveting.
// Representative pattern in metres. The photograph constrains groups
// of courses, not a yard schedule for every frame or port.
const pitch=3*.3048;
const width=14*pitch,height=18.288,head=3.658;
const G=SHIP.bulkheads.find(q=>q.id==='G').x;
export function plateUV(u,x,z){
  // Anchor the doubled band on C, so the shear of the plate courses
  // follows the decks, even where the lower deck spacing changes.
  return [u-G+pitch,height-head+z-deckZ('C',x)];
}
function draw(g,n,random){
  g.fillStyle='#f2f1ef';
  g.fillRect(0,0,n,n);
  g.save();
  g.scale(n/width,-n/height);
  g.translate(0,-head);
  const dot=(x,z,r,ink)=>{
    g.fillStyle=ink;g.beginPath();g.arc(x,z,r,0,Math.PI*2);g.fill();
  };
  function headAt(x,z,r=.0226,flush=false){
    const a=flush?.224:1;
    g.globalAlpha=a;
    dot(x+.004,z-.008,r+.006,'#2d2828aa');
    dot(x,z,r,'#a2a1a0');
    dot(x-.004,z+.005,r*.8,'#ededed');
    dot(x-.006,z+.009,r*.531,'#fff');
    g.globalAlpha=1;
  }
  function joint(x,z,w,h,vertical=false,flush=false){
    const r=vertical?.012:0,v=vertical?0:.012;
    g.fillStyle=flush?'#1f1b185f':'#1f1b18a3';g.fillRect(x,z,w,h);
    g.fillStyle='#ffffff';g.fillRect(x+r,z+v,w,h);
  }
  function lap(z,n,flush=false){
    joint(0,z-.05,width,.014,false,flush);
    for(let j=0;j<n;j++){
      const h=z+j*.093;
      for(let i=0;i<140;i++)headAt((i+(j%2?.74:.24))*pitch/10,h,.0226,flush);
    }
  }
  // Narrow, flush side below the heavy doubling. The butts step
  // between neighbouring strakes. Four vertical rows at each butt.
  function strap(x,a,b,flush=false){
    const dx=flush?.12:.262;
    const pos=flush?[-.151,-.056,.056,.151]:[-.228,-.144,-.056,.056,.144,.228];
    for(const t of (flush?[0]:[-dx,dx]))joint(x+t,a,.014,b-a,true,flush);
    for(const f of pos){
      const count=Math.floor((b-a)/.103);
      for(let i=0;i<count;i++)headAt(x+f,a+(i+.5)*(b-a)/count,.0224,flush);
    }
  }
  function plates(a,b,phase,flush=false){
    for(let i=0;i<2;i++){
      const x=pitch*(phase+7*i);
      g.fillStyle='rgba(54,52,48,'+(.014+random()*.037)+')';
      g.fillRect(x,a,width/2,b-a);
      if(i===1)g.fillRect(0,a,pitch*phase,b-a);
      strap(x,a,b,flush);
    }
  }
  // Triple and quadruple seams and the narrow strip under the
  // white plating. Leave the two rows of D lights between the laps.
  const breaks=[-2.374,-.495,.642,2.449];
  for(const [i,z] of breaks.entries())lap(z,i===1?4:3);
  for(const [i,k] of [3,6,1].entries()){
    const a=breaks[i]+(i===1?.343:.243),b=breaks[i+1]-.057;
    plates(a,b,k);
    for(let j=0;j<14;j++){
      if(j%7===k)continue;
      const x=j*pitch;
      for(let z=a+.065;z<b;z+=.181){
        headAt(x,z,.02);
        if(i===1)headAt(x+.176,z+.008,.0197);
      }
    }
  }
  for(let j=0;j<8;j++){
    const z=breaks[0]-.039-j*1.572;
    lap(z-1.534,2,true);
    plates(z-1.42,z-.021,[.55,4.55,2.55,6.55][j%4],true);
  }
  g.restore();
}

export function shellFinish(palette,tile){
  const map=tile(2048,width,height,draw);
  map.anisotropy=8;
  const material=key=>{
    const t=palette[key].clone();
    t.map=map;t.bumpMap=map;t.bumpScale=.014;
    return t;
  };
  return {black:material('black'),ivory:material('ivory'),gold:material('gold')};
}
