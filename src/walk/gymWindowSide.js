import {triangles} from './navigation.js';
import {cushion,turned,oval} from './cabinetry.js';
import {line,curve,hub} from './gymRacers.js';

const signs=[-1,1];

// Blind raised panels. The joints are mitred where the four moulded
// edges meet. Face the panel towards either end of the room.
function panel(b,at,w,h,off,z){
  const loop=(pad,d)=>[at(-w/2+pad,off+d,z+pad),at(w/2-pad,off+d,z+pad),
    at(w/2-pad,off+d,z+h-pad),at(-w/2+pad,off+d,z+h-pad)];
  const nodes=[[0,.003],[.009,.017],[.014,.013],[.021,.019],[.026,.017],[.057,.006],[.069,.006],[.086,.01]];
  let prior;
  for(const [a,d] of nodes){
    const rim=loop(a,d);
    if(prior)b.loft('gymWood',prior,rim,.88);
    prior=rim;
  }
  b.face('gymWood',prior,.91,null,null,[0,0,1]);
}

export function chest(b){
  b.box('gymWood',0,0,.049,.559,.741,1.084);
  for(const j of signs){
    const x=.28*j;
    panel(b,(u,v,h)=>[v*j,u,h],.61,.884,.28,.153);
    panel(b,(u,v,h)=>[u,v*j,h],.461,.884,.371,.153);
    for(const s of signs){
      b.box('gymWood',x,s*.341,.052,.041,.063,1.068);
      for(const h of [.894,.945])
        b.rod('brass',[x,.161*s,h],[.302*j,.161*s,h],.009,10,.008,1,true);
    }
  }
  for(const [z,u,v,h] of [[0,.626,.807,.059],[.059,.604,.784,.024],[1.111,.602,.812,.017],
    [1.128,.634,.841,.027],[1.155,.621,.832,.011]])
    b.box('gymWood',0,0,z,u,v,h);
  b.box('brass',.287,0,1.05,.011,.111,.04);
  b.box('iron',.294,0,1.059,.004,.094,.023);
  // The apparent arm crossing this top in H1730 is much nearer to
  // the camera. Only a small upright remains at the cabinet in st0218.
  turned(b,'silver',-.09,-.172,1.166,[[0,.019],[.011,.019],[.02,.009],[.055,.008],[.061,0]],12);
}

export function roller(b){
  // There is daylight through the A-shaped castings on both sides.
  b.box('gunmetal',0,0,.061,1.182,.716,.018);
  b.box('iron',0,0,.079,1.196,.728,.009);
  for(const i of signs){
    b.box('iron',i*.536,0,0,.056,.724,.061);
    const x=i*.391,p=(u,h)=>[x,u,h];
    // A pair of radiused webs, with an arched tie between the feet.
    // Each half follows the outer and inner arrises of the casting.
    for(const s of signs){
      const section=[[0,.544],[.019,.536],[.034,.51],[.138,.231],[.149,.212],
        [.171,.194],[.286,.106],[.31,.104],[.31,.088],[.269,.088],
        [.234,.105],[.192,.115],[.142,.122],[.079,.127],[0,.13],
        [0,.149],[.087,.147],[.151,.141],[.207,.133],[.155,.168],
        [.13,.177],[0,.177],[0,.199],[.104,.199],[.114,.204],[.115,.213],
        [.013,.465],[.008,.474],[0,.477]];
      const edge=d=>section.map(([y,z])=>[x+d,s*y,z]);
      const a=edge(-.019),c=edge(.019),idx=triangles(section).flat();
      b.loft('iron',a,c);
      for(const q of [a,c])b.face('iron',q,1,null,idx);
      for(const [j,k] of [[0,8],[9,15],[15,22],[22,29]]){
        const path=section.slice(j,k).map(([y,z])=>[x+.019*i,s*y,z]);
        line(b,'gunmetal',path,.0045);
        line(b,'silver',path.map(([u,v,h])=>[u+.004*i,v,h]),.0016);
      }
      b.rod('gunmetal',p(.292*s,.088),p(.292*s,.116),.012,6,.012,1,true);
    }
    turned(b,'iron',x,0,.485,[[0,.026],[.051,.048],[.103,.05],[.115,.069],[.147,.069]],14);
  }
  b.rod('iron',[-.441,0,.608],[.441,0,.608],.044,18,.038,1,true);
  // Half-round upholstery with a returned lip, and individual tacks
  // around both ends. The radius changes along the length of the pad.
  let last;
  for(let j=0;j<=64;j++){
    const a=(-.043+j/64*1.086)*Math.PI;
    const p=(x,r)=>[x,r*Math.cos(a),.523+r*Math.sin(a)];
    const rim=[p(-.446,.272),p(-.476,.298),p(-.476,.327),p(-.447,.343),p(-.363,.351),
      p(.363,.351),p(.447,.343),p(.476,.327),p(.476,.298),p(.446,.272)];
    if(last)b.loft('leather',last,rim,.78);
    if(!j||j===64)for(let i=0;i<4;i++)b.face('rubber',[rim[i],rim[i+1],rim[8-i],rim[9-i]]);
    if(j%3===0)for(const s of signs)b.rod('brass',p(s*.472,.308),p(s*.482,.308),.0075,9,.006,1,true);
    last=rim;
  }
  b.box('iron',0,0,.529,.824,.128,.105);
  // A small barrel behind the near edge of the pad.
  b.rod('gunmetal',[-.327,-.217,.219],[.293,-.217,.219],.134,22,.134,1,true,true);
}

// A narrow tacked skirt and a fuller roll above the studs. Avoid a
// single bevel across the light-catching edge of the loose pad.
function pad(b,z,w,d,h,x=0){
  let last;
  for(const [f,inset,tone] of [[0,.011,.66],[.08,.004,.77],[.25,0,.91],
    [.44,.002,.83],[.49,.001,.7],[.51,-.003,.86],[.55,-.004,.91],
    [.59,.001,.93],[.72,.002,.98],[.84,.008,1],[.925,.021,1],[.981,.051,1],[1,.097,1]]){
    const ring=Array.from({length:32},(_,i)=>{
      const j=Math.floor(i/8),a=(j+i%8/7)*Math.PI/2,r=.032+f*.013;
      return [x+(w/2-r-inset)*([1,-1,-1,1][j])+r*Math.cos(a),
        (d/2-r-inset)*(j<2?1:-1)+r*Math.sin(a),z+f*h];
    });
    if(last)b.loft('leather',last,ring,tone);
    else b.face('leather',ring,.62);
    last=ring;
  }
  b.face('leather',last);
}
function studs(b,w,d,z,n,u=0){
  for(const s of signs){
    for(let i=1;i<n;i++){
      const x=u+w*(i/n-.5);
      b.rod('brass',[x,s*(d/2-.008),z],[x,s*(d/2+.004),z],.0063,8,.0055,1,true);
    }
    const m=Math.round(n*d/w);
    for(let i=1;i<m;i++){
      const y=d*(i/m-.5);
      b.rod('brass',[u+s*(w/2-.008),y,z],[u+s*(w/2+.004),y,z],.0063,8,.0055,1,true);
    }
  }
}
export function chair(b){
  for(const s of signs){
    b.box('iron',s*.447,0,0,.072,.558,.032);
    b.box('iron',s*.447,0,.032,.047,.101,.313);
    b.box('iron',s*.447,0,.319,.061,.468,.046);
    b.box('iron',0,s*.207,.343,1.087,.034,.033);
  }
  // Two separate upholstered pieces. In st0218 the stem continues
  // down to the centre of the small one, in front of the loose weights.
  for(const [x,w,h] of [[-.148,.875,.115],[.447,.266,.084]]){
    b.box('gymWood',x,0,.368,w-.019,.555,.044);
    pad(b,.412,w,.571,h,x);
    studs(b,w,.571,.443,Math.round(w/.039),x);
  }
  cushion(b,'rubber',-.446,0,.523,.18,.523,.136);
  for(const j of signs){
    const y=.265*j;
    line(b,'silver',[[-.494,y,.332],[-.494,y,.716]],.009);
    curve(b,'silver',[-.494,y,.716],[-.494,y,.8],[-.494,.174*j,.8],.009);
    oval(b,'china',-.131,j*.194,.59,.056,.057,.057);
    b.rod('silver',[-.164,j*.15,.59],[-.212,j*.095,.548],.011,10);
    curve(b,'leather',[-.21,j*.095,.548],[-.24,j*.068,.601],[-.211,0,.559],.013);
  }
  hub(b,'silver',[-.494,0,.8],.009,.349,12);
  const x=.447;
  turned(b,'silver',x,0,.489,[[0,.024],[.016,.024],[.018,.012],[.942,.012],
    [.948,.018],[.974,.018],[.978,.01],[.981,0]],16);
  curve(b,'silver',[x,0,1.358],[x,-.019,1.445],[x,-.181,1.449],.008);
  hub(b,'silver',[x,-.107,1.45],.01,.224,16);
  hub(b,'rubber',[x,-.277,1.45],.018,.196,14);
  hub(b,'gunmetal',[x,-.37,1.45],.02,.012,12);
  line(b,'silver',[[x,0,1.366],[x,.196,1.403],[x,.236,1.383],
    [x,.245,1.319],[x,.265,1.302]],.009);
  hub(b,'rubber',[x,.154,1.396],.013,.114,14);
  turned(b,'gunmetal',x,.263,1.279,[[0,.015],[.034,.019],[.044,.012]],12);
}

export function bench(b,padded){
  const x=padded?.527:.884,y=padded?.263:.155;
  const h=padded?.409:.402;
  for(const s of signs){
    if(padded)b.box('gymWood',0,y*s,h-.063,1.187,.041,.062);
    else b.box('gymWood',0,.154*s,h-.062,1.807,.033,.062);
    for(const j of signs){
      if(padded)b.box('gymWood',s*x,j*y,0,.047,.047,h);
      else turned(b,'gymWood',x*s,y*j,0,[[0,.023],[.016,.027],[.025,.019],[.039,.017],[.042,.022],
        [.051,.023],[.063,.018],[.072,.023],[.09,.024],[.113,.021],[.119,.025],
        [.187,.017],[.23,.025],[.261,.03],[.272,.032],[.284,.025],[.309,.024],[.321,.031],[h,.031]]);
    }
    b.box('gymWood',x*s,0,h-.078,.053,2*y+.044,.078);
    hub(b,'gymWood',[x*s,0,.089],.016,y*2,12);
    if(!padded)hub(b,'gymWood',[x*s,0,.089],.024,.135,12);
  }
  if(padded){
    pad(b,h,1.286,.668,.122);
    studs(b,1.286,.668,h+.046,33);
  }else for(let i=-3;i<=3;i++)b.box('oak',0,i*.057,h,1.919,.049,.032,.82);
}
export function locker(b){
  b.box('gymWood',0,0,.152,.721,.498,1.814);
  for(const j of signs){
    const at=(u,v,h)=>[u,v*j,h];
    panel(b,at,.574,1.091,.251,.783);
    panel(b,at,.574,.479,.251,.221);
    for(const s of signs){
      b.box('gymWood',s*.294,j*.19,0,.049,.059,.155);
      b.box('gymWood',s*.328,j*.25,.144,.051,.029,1.805);
    }
  }
  for(const z of [.111,.732])b.box('gymWood',0,0,z,.768,.545,.037);
  // The small face looking aft has a raised field, narrow reveal
  // and hook in the rider portrait.
  panel(b,(u,v,h)=>[-v,u,h],.419,1.516,.361,.292);
  for(const [z,w,d,h] of [[1.902,.736,.518,.027],[1.929,.752,.54,.014],[1.943,.746,.532,.025],
    [1.968,.766,.549,.009],[1.977,.776,.557,.018],[1.995,.758,.538,.009]])
    b.box('gymWood',0,0,z,w,d,h);
  b.rod('brass',[-.361,0,1.692],[-.39,0,1.692],.023,12,.023,1,true);
  line(b,'brass',[[-.381,0,1.692],[-.434,0,1.676],[-.449,0,1.682],[-.462,0,1.711]],.005);
  oval(b,'brass',-.462,0,1.711,.008,.008,.01);
  line(b,'brass',[[-.385,0,1.697],[-.405,0,1.789],[-.435,0,1.812]],.006);
  b.rod('brass',[-.235,-.251,.852],[-.235,-.278,.852],.016,12,.021,1,true);
}

// St0292 and its wider crop st0293. The hook is fixed to the narrow
// end of the cupboard. The dark garment belongs to this exposure only.
export function hangingCoat(b,cabinet){
  const {x,y,z}=cabinet;
  const at=(u,v,h)=>[x+u,y+v,z+h+.007];
  const p=(v,h)=>at(-.435,v,h);
  line(b,'wool',[p(-.024,1.639),p(-.019,1.691),p(0,1.696),p(.017,1.691),p(.027,1.639)],.006);
  let last;
  for(const [h,w,d,fold] of [[1.659,.027,.02,.009],[1.617,.069,.043,.011],[1.533,.13,.056,.014],
    [1.425,.18,.072,.018],[1.3,.197,.077,.021],[1.128,.217,.073,.019],
    [.926,.227,.067,.023],[.691,.238,.09,.022],[.523,.246,.087,.023]]){
    const edge=Array.from({length:64},(_,j)=>{
      const a=j*Math.PI/32,bend=.35*h+8*a;
      const roll=fold*(Math.sin(bend)+.26*Math.cos(17*a));
      return at(-.434-d+(d+roll)*Math.cos(a),(w+.63*roll)*Math.sin(a),
        h+.031*(1.66-h)*Math.cos(a*3));
    });
    if(last)b.loft('wool',last,edge,.28);
    else b.face('wool',edge,.31);
    last=edge;
  }
}
