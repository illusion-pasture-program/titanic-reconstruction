import {arrangement} from './arrangement.js';
import {box} from './accommodation.js';
const signs=[1,-1];
const fig='The Shipbuilder VI, April 1912 · Fig. 2';
const around=(put,x,y,count,radius,seat,start=0,limit=.23)=>{
  for(let i=0;i<count;i++){
    const turn=start+i*4/count,a=turn*Math.PI/2;
    put(seat,x+radius*Math.sin(a),y+radius*Math.cos(a),turn,limit);
  }
};

// Centres in the unscaled page 222 crop. Keep differences between
// groups. Coordinate pairs are pencil positions, not world dimensions.
function restaurant(r){
  const field=arrangement(r,fig,[22,549,55,38.3],r.hi);
  // The inset behind the second-class stair has its own wall.
  // On the plan it is the vertical stroke at column 79, between
  // rows 460 and 699. Seat positions are relative to that wall.
  const inner=r.ring.at(-1)[0];
  const notch=arrangement(r,fig,[549-r.w*470/(r.b-inner),549,55,38.3],r.hi);
  const put=(k,x,y,...args)=>(y>=475&&y<700?notch:field)(k,x,y,...args);
  for(const [x,y] of [[193,441],[377,441],[192,758],[365,758]])put('pier',x,y,0,0);
  const pair=(x,y,t=0)=>{
    put('cover2',x,y,t,.239);
    const dx=t?0:30,dy=t?30:0;
    for(const s of signs)put('rose',x+s*dx,y+s*dy,t?s===1?0:2:s,.226);
  };
  const circle=(x,y,count,t=0)=>{
    put('cover'+count,x,y,0,.229);
    around(y===460?field:put,x,y,count,count===3?27:35,'rose',t,.274);
  };
  for(const x of [80,287,499])pair(x,86);
  for(const x of [47,522])pair(x,157,1);
  circle(115,156,6,1);circle(228,156,4);circle(344,156,4);circle(456,156,6,1);
  for(const x of [80,494])for(const y of [232,281])pair(x,y);
  for(const x of [178,385])pair(x,253,1);
  circle(287,253,6,1);
  circle(138,358,5,0);circle(286,357,4,.5);circle(441,358,5,0);
  for(const x of [216,354])pair(x,357,1);
  pair(522,378,1);
  pair(83,439);circle(284,460,6);
  pair(141,488);circle(373,512,3,2);
  put('square4',122,584);
  for(const s of signs)for(const t of signs)put('rose',122+16*s,584+34*t,t===1?0:2);
  pair(200,584,1);circle(282,582,4,.5);pair(389,585);
  circle(370,655,3);pair(137,673);circle(280,702,6,1);
  pair(83,725);circle(121,779,4,.5);circle(437,759,3,1);
  pair(78,882);pair(164,857,1);pair(201,868,1);
  pair(276,910);pair(351,868,1);pair(389,858,1);
  circle(279,821,6,1);circle(454,870,4,.5);
  // Twin end seats at the blind wall tables.
  for(const [x,y,s] of [[175,90,1],[207,90,-1],[361,90,1],[397,90,-1],
    [57,315,-1],[57,400,1],[48,764,-1],[48,847,1]]){
    put('tea',x,y,0,.182);
    if(x<100)put('rose',x,y-s*27,s<0?0:2,.225);
    else put('rose',x-s*26,y,-s,.225);
  }
  for(const y of [527,584,641])put('buffet',522,y,1,.29);
}

function reception(p,r){
  const x=p.hole('aftGrand');
  r.avoid=[box(x.a-.25,x.b+.12,-3.98,3.98),box(x.a-1.79,x.a,-.982,.982)];
  const k=405/(r.b-p.trace('b-restaurant-larder').a);
  const put=arrangement(r,fig,[1313-r.w*k,1313,255,38.18],r.hi);
  for(const [x,y] of [[1052,453],[1052,709]])put('pier',x,y,0,0);
  for(const [x,y,t] of [[951,290,-1.5],[1059,279,2],[1168,279,2],[1282,288,1.5],
    [944,407,-1],[973,582,-1],[936,771,-1],[1180,889,0],[1279,875,.5]])
    put('silk',x,y,t,.278);
  for(const [x,y,s] of [[1071,356,2],[1182,356,2],[1089,811,0],[1201,811,0]]){
    put('table',x,y);around(put,x,y,3,30,'carmine',s);
  }
  for(const [x,y,t] of [[1005,279,2],[1114,279,2],[1222,279,2],[1285,395,1.45],
    [944,346,-1],[978,383,-1],[983,441,-1],[972,525,-1],[974,643,-1],
    [975,739,-1],[982,797,-1],[941,834,-1],[1081,888,0],[1128,888,0],
    [1227,888,0],[1290,790,1]])put('carmine',x,y,t,.261);
  for(const [x,y] of [[1054,304],[1158,304],[1178,862]])put('low',x,y,0,.27);
  for(const [x,y] of [[934,269],[1295,268],[966,502],[965,678],[1299,897]])put('posy',x,y,0,.28);
}

// The diagram labels the whole café but omits its loose tables. Layout
// follows the two rows and the centre aisle in the accompanying Fig. 3.
// The record keeps a different status from placed Fig. 2 symbols.
function design(r,source){
  const location=arrangement(r,source,[0,r.w,0,1],r.hi);
  return (kind,x,y,t=0,limit=.18)=>{
    location(kind,x,y,t,limit);
    const mark=r.arrangement.at(-1);
    mark.inferred=true;
    mark.point=null;
  };
}
function cafe(r){
  const put=design(r,'Fig. 3 · seating pattern, spacing inferred');
  // H1733 looks FORWARD with the outside windows on the right. Shelves
  // and a low stand end the aisle. Climbers run up the trellis, not through
  // the outer sash line. Loose chair count varies between photographs.
  put('cafeStand',r.w-.475,r.h/2,1);
  const n=9,dx=(r.w-1.62)/n;
  for(let j=0;j<n;j++){
    const x=.449+(j+.5)*dx;
    for(const s of signs){
      if(s===1&&j===n-1)continue;
      const y=s===1?(j===1||j===2||j===3?1.953:1.214):r.h-1.143;
      const circle=(j+(s>0?1:0))%3===1;
      put(circle?'cafeRound':'cafe',x,y);
      for(const t of signs)put(j%2&&s<0?'wickerArm':'wickerSide',x+t*.786,y,t);
      put(s<0?'wickerArm':'wickerSide',x,y-.758*s,s>0?2:0);
    }
  }
}

function parlour(s,r,walk){
  // Relative positions measured on the enlarged port crop.
  // The sitting room has the reverse hand across the centreline.
  const origin=s===1?217:974;
  const put=arrangement(r,fig,[689,885,origin,39.04],s===1?r.hi:r.lo);
  const at=(kind,x,y,t=0,limit=.23)=>put(kind,689+(x-441)*196/207,
    origin+s*(y-183),s===1?t:2-t,limit);
  // St0283. The fireplace on the fore partition has the window on
  // the viewer's right. This is the starboard parlour, not both suites.
  if(s<0)at('parlourHearth',441+207*(1-.389/r.w),284,1,0);
  else at('hearth',628,284,1);
  at('silk',598,209,2);
  at(s<0?'parlourTable':'round',545,294);
  around(at,545,294,4,44,s<0?'shieldChair':'carmine');
  at('writing',566,380,0);
  at('carmine',606,352,.42);
  at('posy',474,382,0,.32);
  at('cabinet',463,293,3);
  r.view=[.178,s>0?.68:.32,s>0?-.45:.45,-.175];
  // A closed end and windows on the right in H1731 suggest a view aft
  // on the port side. Keep the two documented dressing states distinct.
  const add=design(walk,'H1731, st0281/282/380, 1912 Fig. 1 · position inferred');
  const v=d=>s>0?walk.h-d:d;
  walk.view=[.925,.51,Math.PI,-.048];
  if(s>0){
    for(const u of [.317,.508,.694])add('recliner',walk.w*u,v(.969),-.28);
    for(const [u,y] of [[.091,.721],[.091,2.82],[.76,.544]])add('wickerArm',walk.w*u,v(y),u<.2?-1:0);
    add('promTable',walk.w*.082,v(1.776),1);
    add('wickerArm',walk.w*.161,v(1.763),1);
    add('plant',.56,v(.521));add('plant',.56,v(walk.h-.56));
  }else{
    for(const u of [.268,.631]){
      add('promTable',walk.w*u,v(1.377));
      for(const i of signs)add('wickerSide',walk.w*u+i*.94,v(1.377),i);
      add('wickerArm',walk.w*u,v(.551),2);
    }
    for(const u of [.083,.463,.915])add('recliner',walk.w*u,v(1.046),1.78);
    add('plant',.5,v(.55));add('plant',.5,v(walk.h-.55));
    add('plant',walk.w*.483,v(walk.h-.552));
  }
}
function second(r){
  const put=design(r,'June 1911 · Fig. 117, furnishings inferred');
  for(const s of signs)for(const x of [4.804,7.52])
    put('pier',x,r.h/2+3.29*s,0,0);
  for(const s of signs){
    for(let j=0;j<3;j++)for(let i=0;i<3;i++){
      if(j===1&&i===2)continue;
      const x=3.456+i*2.704,y=r.h/2-s*(1.633+2.958*j);
      put('cards',x,y);
      around(put,x,y,4,.853,'morocco',(i+j)%2?.5:0);
    }
    const y=r.h/2-2.356*s;
    put('tea',.805,y);
    for(const t of signs)put('morocco',.832,y+.91*t,t>0?0:2);
    for(const i of [0,1])put('settle',4.93+i*3.052,r.h/2-s*(r.h/2-.51),s>0?2:0);
  }
}
export function bridgeFurniture(p,mid,aft){
  restaurant(aft.dining);
  reception(p,aft.hall);
  for(const {s,fore} of mid.edges)parlour(s,fore.saloon,fore.prom);
  cafe(aft.cafe);
  second(aft.smoking);
}
