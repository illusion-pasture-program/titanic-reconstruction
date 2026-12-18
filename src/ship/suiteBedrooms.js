import {chairEnvelope,chairSize,tableEnvelope,bedRails,silkTop} from './photoSuite.js';
import {arrangement} from './arrangement.js';
import {LayoutConflict} from './relativeLayout.js';

// These are offsets computed from room dimensions. Retain the cited
// source but never report the calculated metres as traced pixels.
function roomArrangement(r,...args){
  const mark=arrangement(r,...args);
  return (...piece)=>{
    mark(...piece);
    const q=r.arrangement.at(-1);
    q.point=null;q.inferred=true;
  };
}

// December 1911 White Star passenger plan, B-deck legend (SSHS images
// 2 & 5), checked against April 1912 Shipbuilder Fig. 2. Numerals 1
// and 3 at opposite sides of a two-person bedroom designate bed types.
// The width of the No. 1 is specified. Lengths, slip and the width
// of the No. 3 remain the same estimates used for first-class beds.
export const bunkSize=[1.94,.73,1.97];
export const browneGlassTilt=.037;
// Both views put the folded rail near 1.5 m. Raise the hinge and
// envelope together, retaining the full folded width of the upper.
export const highHinge=.244;
const highBunk=[bunkSize[0],bunkSize[1],bunkSize[2]+highHinge];
export const suiteTypes={
  salonStand:[.512,.638,1.189],toiletTable:[.873,.461,1.859],
  salonChair:[.523,.531,.943],suiteSideChair:chairSize('side'),suiteSofa:[1.633,.596,.973],suiteBench:[1.633,.486,.92]
};
const fourFeet=4*.3048;
const innerBedEdge=.066;
const clearance=.071;
export function wardrobeSpan(w,id){
  // A return jamb, the bed foot, and clearance for the approach on
  // the bedroom side. Do not shorten the bed or move a partition.
  const left=innerBedEdge+1.97+clearance;
  const span=[.669,.6096,.559,.515].find(width=>width+left+.023<=w);
  if(!span)throw new LayoutConflict(id+'/wardrobe','X','No opening clear of the footboard');
  return {span,offset:Math.max(-.566,left+span/2-w)};
}

// H1724 and the probable B-63 exposure, st0228. Heights from a
// photographic fit to the bed and wall corners, not shipyard dimensions.
export const oakSuite={opening:2.25,dado:1.545,bedTop:.755,foot:.968};
export const oakRoom=k=>k==='oak'||k==='oakPanel';
const treatment={57:'oak',58:'garlands',59:'dutch',60:'figured',63:'oakPanel',64:'canopy'};
export function suiteOutfit(r,num,s,inner,outer,privateWing=false){
  const place=roomArrangement(r,'White Star B legend · Shipbuilder 1912 Fig. 2',[0,r.w,0,1],s*inner);
  const put=(k,x,d,turn=0)=>place(k,x,-s*d,turn,0);
  const hand=num+(num%2),outerWide=[54,70,82].includes(hand);
  const gap=outer-inner;
  const width=outerWide?.84:fourFeet;
  r.photoFit={num,s,inner,outer,finish:treatment[num],outerWide,privateWing};
  if(num===58)r.fittingSizes={
    bedstead:[1.97,fourFeet,bedRails.head+.071],
    salonChair:chairSize('arm'),salonStand:[.44,.565,1.09]
  };
  if(num===60)r.fittingSizes={suiteSideChair:chairSize('far'),salonChair:[.53,.55,.878]};
  const measured=(envelope,...args)=>{
    put(...args);
    Object.assign(r.arrangement.at(-1),{envelope,source:'H&W H1728 · projected landmarks'});
  };
  if(num===59||num===64)r.fittingSizes={bedstead:[1.97,fourFeet,2.25]};
  if(num===64)Object.assign(r.fittingSizes,{
    bed:[1.97,.84,1.48],salonStand:[2*silkTop.a,2*silkTop.d,1.102],salonChair:[.53,.55,.878],
    suiteSideChair:[.442,.493,.979],suiteSofa:[1.633,.596,.998]
  });
  r.contents=[];
  r.note='White Star specifies one four-foot No. 1 bed. No. 3 is the narrower bed. '+(treatment[num]?
    'Finish informed by the photographed suite. Dimensions and colour are provisional.':
    'Furniture follows the repeated plan. Panel construction, lights and bedding inferred from the other B suites. No individual design or colour is confirmed.');
  // Fix the head position rather than scaling a span or translating the
  // whole layout on the basis of one uncertain wardrobe threshold.
  put(outerWide?'bed':'bedstead',innerBedEdge+.985,(num===64?.111:.078)+width/2);
  const reverse=hand===54||hand===82;
  put(outerWide?'bedstead':'bed',reverse?r.w-1.078:1.078,gap-.093-(outerWide?fourFeet:.84)/2,reverse?2:0);
  const wash=(x,d)=>put('wash',x,d,x<r.w/2?3:1);
  if(privateWing){
    wash(r.w-.356,2.519);
    put('toiletTable',.331,1.954,3);
    if(hand===56)put('suiteSofa',.394,3.449,3);
    return;
  }

  // The paired doors form an uninterrupted transverse passage at
  // 10.54 m off centre. Leave space on both sides for the swings.
  const aftStand=[82,84,90].includes(hand);
  const low=hand===90||hand===84;
  const far=r.w-.349;
  wash(aftStand?.349:far,low?1.922:2.722);
  if(hand===70||hand===82){
    put('toiletTable',aftStand?far:.349,2.861,aftStand?1:3);
    put('salonChair',aftStand?r.w-1.021:1.021,2.849,aftStand?1:3);
    return;
  }
  const fore=[84,90].includes(hand);
  const x=u=>fore?r.w-u:u;
  const bench=r.photoFit.finish==='garlands';
  put(bench?'suiteBench':'suiteSofa',x(bench?.337:.401),3.276,fore?1:3);
  if(r.photoFit.finish==='garlands'){
    measured(tableEnvelope(),'salonStand',1.028,2.775,.571);
    measured(chairEnvelope('arm'),'salonChair',1.069,2.276,-.222);
    measured(chairEnvelope('side'),'suiteSideChair',innerBedEdge+1.97+.385,.817,-.461);
    measured(chairEnvelope('side'),'suiteSideChair',1.002,3.232,2.617);
  }else if(num===64){
    // H1729, port hand. Oval table, bowed armchair and the X-back
    // at the bed foot. Keep the wardrobe and both approaches usable.
    put('salonStand',1.144,2.982);
    put('salonChair',1.189,2.26,-.285);
    put('suiteSideChair',innerBedEdge+1.97+.36,1.037,3.535);
    // Only the front corner and a leg are legible on the far right.
    // A second matching loose chair here is a provisional reading.
    put('suiteSideChair',1.161,3.606,2);
  }else if(oakRoom(r.photoFit.finish)){
    // The loose armchair sits between the table and the bed. In
    // H1724 a separate side chair faces out from beside the vestibule.
    put('salonStand',x(1.194),3.067);
    put('salonChair',x(1.394),2.362,2.14);
    if(num===57)put('salonChair',r.w-.36,.59,1);
  }else{
    // The chair is on the aisle side of the lamp table in H1724–26
    // and H1728–29. Reverse its facing on the opposite side of the ship.
    // Preserve the local bed, corridor and loose chair clearances.
    const angle=(s<0?2:0)-s*(fore?-1:1)*.224;
    put('salonStand',x(1.112),2.989);
    put('salonChair',x(1.226),2.291,angle);
  }
  put('toiletTable',fore?.339:far,3.682,fore?3:1);
  if(r.photoFit.finish==='figured'){
    // H1728. The vase splat seen past the open connecting leaf is
    // inside the next room, near its bed foot. Keep both doors clear.
    measured(chairEnvelope('far'),'suiteSideChair',innerBedEdge+1.97+.319,1.033,-.26);
  }
}

// White Star first-class foldout, sheet 2. The printed note immediately
// below A calls out A-3 and A-4. Both show 1 along the side and 2 / 3
// on the passage wall. Both NARA occupancy numerals read three.
export function forwardBedroom(r,s,inner,wall){
  const place=roomArrangement(r,'White Star A legend and st0339',[0,r.w,0,1],s*inner);
  const put=(kind,x,d,t=0)=>place(kind,x,-s*d,t,0);
  const gap=wall-inner;
  r.forwardPair={s,inner,wall};
  r.fittingSizes={...r.fittingSizes,bunk:highBunk};
  r.note='The 1911 legend specifies four feet for bedstead No. 1. The pair opposite follows the passage wall. Finish and loose fittings inferred.';
  put('bedstead',1.079,gap-fourFeet/2-.082);
  put('bunk',r.w-1.041,.445);
  put('wardrobe',.343,1.431,3);
  put('wash',r.w-.345,2.274,1);
  put('salonStand',r.w-1.057,2.27);
  put('salonChair',r.w-1.702,2.275,3);
  put('toiletTable',.336,gap-1.913,3);
}

// St0375 and 0376 show the foot of the dresser between an armchair
// and a made-up berth with another folded against the wall. The NARA
// outlines and door swings locate the openings, not the loose furniture.
export function afterBedroom(r,s,end){
  const inner=s>0?r.lo:-r.hi,outer=s>0?r.hi:-r.lo;
  const put=roomArrangement(r,'A-37 st0375–0376, A-36 comparison',[0,r.w,0,1],s*inner);
  const gap=outer-inner;
  const edge=end-r.a;
  const at=(kind,x,d,t=0)=>put(kind,x,-s*d,t,0);
  r.browne={s,inner,end};
  r.fittingSizes={...r.fittingSizes,bunk:highBunk};
  const berthCentre=.457;
  at('bunk',1.079,berthCentre);
  at('bed',1.079,gap-.528);
  // St0375–6. Keep the gap to the lower berth on either hand.
  // Both dresser edges and the brass headpost constrain this offset.
  const dresserToBerth=berthCentre+bunkSize[1]/2+.165+suiteTypes.toiletTable[0]/2;
  // Small turn toward the outer bed. The reflection of the vestibule
  // is sensitive to the turn of the whole cabinet and the pivoted plate.
  at('toiletTable',.339,dresserToBerth,3+s*.028);
  r.arrangement.at(-1).glassTilt=browneGlassTilt;
  at('wickerArm',1.078,gap-.538-.809,1);
  at('wardrobe',edge-.363,gap-.536,1);
  at('wash',edge-.347,gap-1.388,1);
  r.note+=' The inner door follows the NARA arc. Dressing table and folded berth after the A-37 photographs. The relative positions are estimates.';
}

// A-5 to A-33. A single bed runs along the entrance side of the
// cubicle, with the sofa opposite and a dressing glass on the closed
// end (White Star sheet 3 and The Shipbuilder 1911, Fig. 107).
// Coordinates below run from the branch passage and across from
// the bed. Switch hands at each alternate door and both inner rows.
export function singleRow(r,stop,s,outer){
  const fore=stop==='fore',toward=outer?s:-s;
  const from=fore?r.b:r.a,along=fore?-1:1;
  if(r.w<3.094||r.h<2.394)
    throw new LayoutConflict(r.id+'/single cabin',r.w<3.094?'X':'Y','Bed, dresser and sofa no longer clear');
  const place=roomArrangement(r,'White Star A and 1911 Fig. 107',[r.a,r.b,0,1],toward>0?r.lo:r.hi);
  const at=(key,x,y,t)=>place(key,from+along*x,-toward*y,t,0);
  const chairSide=toward>0?2:0;
  const long=r.w>=3.392;
  r.single={fore,s,outer,toward};
  r.contents=[];
  r.note='Single occupancy. The passenger plan allows an extra passenger on request. Day arrangement and case sizes inferred from Fig. 107.';
  at('bed',r.w-1.06,.494,fore?0:2);
  at('toiletTable',r.w-.307,1.373,fore?3:1);
  at('wardrobe',.465,r.h-(outer?.471:.334),chairSide);
  // In the outside row, turn the washstand against the end wall.
  // Its back and mirror have to miss the near edge of the window.
  if(outer)at('wash',r.w-.31,r.h-.391,fore?3:1);
  else at('wash',r.w-.397,r.h-.31,chairSide);
  at(long?'settee':'sofa',r.w/2+.066,r.h-(long?.434:.369),chairSide);
}


// The starboard B run at pixels 1785 to 2408 on the 1912 forward leaf
// and its port counterpart. Orient each triplet from the branch alley.
// The middle room has a long narrow extension to the outside window.
export function tandem(r,stop,s,kind,depth){
  const fore=stop==='fore',x0=fore?r.b:r.a;
  const v=kind==='inner'?-s:s;
  const put=roomArrangement(r,'Shipbuilder April 1912 Fig. 2 · B tandem',[r.a,r.b,0,1],v>0?r.lo:r.hi);
  const dir=v>0?0:2,back=2-dir,closed=fore?3:1,entry=4-closed;
  const add=(key,u,j,turn)=>put(key,x0+(fore?-u:u),-v*j,turn,0);
  const L=r.w;
  r.tandem={kind,fore,s,v,depth};
  r.contents=[];
  if(kind==='outer'){
    // Two basins on the entrance side, the dressing table opposite.
    // A single wardrobe fits at the foot of the third bed. The small
    // second W by No. 2 is not resolved in this reconstruction.
    if(L<2.745||depth<3.74)throw new LayoutConflict(r.id+'/beds','XY','No clear berth by doorway');
    add('bunk',L-1.044,.441,dir);
    add('bed',1.058,depth-.504,dir);
    add('toiletTable',L-.312,1.899,closed);
    for(const j of [1.849,2.538])add('wash',.317,j,entry);
    add('wardrobe',L-.34,depth-.494,closed);
    r.note='Nos. 1 and 2 inboard, No. 3 by the window. The second small W beside the pair remains unresolved.';
    return;
  }
  if(L<3.586||depth<2.505)
    throw new LayoutConflict(r.id+'/single','XY','Dresser and cabinet no longer clear');
  add('wardrobe',.461,.342,dir);
  add('wash',1.204,.326,dir);
  add('bed',L-1.053,.501,fore?0:2);
  add('toiletTable',L-.312,1.414,closed);
  const near=kind==='inner'?.735:.086;
  add('settee',near+.865,depth-.437,back);
  r.note='Single with a dressing table opposite the door. The settee faces the bed. Extra place only on request.';
}

// White Star, C forward, sheet 4. The inboard 1/2 pair runs along the
// division with the bath. Keep the inner room's narrow light return
// completely clear (including at its mouth). In the outer pair, the
// single berth is beneath the glass with a W at its foot.
export function upperTriple(r,s,position,tier){
  const inner=position==='return',fore=position==='fore';
  const edge=inner?Math.abs(r.layout.lo+r.layout.hi)-tier:tier;
  const wall=s*edge,depth=inner?tier-edge:Math.min(...r.ring.filter(([,y])=>Math.abs(y)>tier+.1).map(([,y])=>Math.abs(y)))-tier;
  const L=r.w,d=s>0?0:2;
  const mark=roomArrangement(r,'White Star C · sheet 4 and 1911 Figs. 109, 111',[r.a,r.b,0,1],wall);
  const add=(kind,x,y,turn)=>mark(kind,fore?r.b-x:r.a+x,-s*y,turn,0);
  r.upperTriple={position,depth,s};
  r.contents=[];
  if(inner){
    const neck=r.shellSpan[1]-r.shellSpan[0];
    if(L-neck<2.768||depth<2.33||L<3.465)
      throw new LayoutConflict(r.id+'/light return','XY','Insufficient room beside light passage');
    add('bunk',1.044,.453,d);
    add('bed',L-1.076,depth-.496,d);
    add('wardrobe',neck+.39,depth-.483,3);
    add('wash',2.391,.324,d);
    r.note='The No. 2 folds away. Basin moved toward the entrance to keep the bath door and daylight clear. Small dressing table unresolved.';
    return;
  }
  if(L<2.757||depth<3.44)throw new LayoutConflict(r.id+'/outer triple','XY','Cannot fit bed and W beside light');
  add('bunk',L-1.046,.447,d);
  add('bed',1.075,depth-.568,d);
  add('wardrobe',L-.345,depth-.524,fore?3:1);
  add('wash',.316,1.847,fore?1:3);
  add('toiletTable',L-.303,1.469,fore?3:1);
  r.note='No. 3 below the sidelight. Basin and dressing table face each other. Small second locker unresolved.';
}

// White Star E detail (sheet 4). The oblique wall in the two end
// returns takes the basin. Keep the paired bed on the inboard wall.
export function taperBedroom(r,door){
  const right=door==='fore',x0=right?r.b:r.a;
  const edges=r.ring.filter(([,y])=>y<r.lo+.55);
  const width=r.hi-Math.max(...edges.map(([,y])=>y));
  if(edges.length<2||width<2.801)throw new LayoutConflict(r.id+'/berths','Y','Short return at shell');
  const put=roomArrangement(r,'White Star E · 4 and 6',[r.a,r.b,0,1],r.hi);
  const add=(k,u,v,t)=>put(k,x0+(right?-u:u),v,t,0);
  r.taperBed={door};
  r.contents=[];
  add('bunk',1.273,.454,2);
  add('berth',1.368,width-.474,0);
  add('wash',r.w-.612,1.56,right?3:1);
}


// No. 2 in first class. The December White Star folder identifies
// these as folding uppers. A-37 and the C-9 example show them closed.
// Support the hinges from an actual wall and retain the full two-berth
// clearance envelope. No assumption about convertible or crew rooms.
export function upperBerth(r,q,openings){
  if(r.purpose!=='first-class stateroom'||q.kind!=='bunk')return null;
  const sign=(r.browne??r.forwardPair)?.s<0?-1:1;
  const c=Math.cos(q.angle),s=Math.sin(q.angle);
  const local=([u,v])=>[(u-q.x)*c+(v-q.y)*s,((v-q.y)*c-(u-q.x)*s)*sign];
  const end=q.length/2-.097;
  const ring=r.ring.map(local);
  const wall=ring.find(([x,y],i)=>{
    const [u,v]=ring[(i+1)%ring.length];
    return Math.abs(y-v)<.001&&y<=-q.breadth/2&&y>-.615&&Math.min(x,u)<-end&&Math.max(x,u)>end;
  });
  if(!wall)throw new LayoutConflict(q.id+'/hinge','XY','No straight wall for folded berth');
  for(const t of openings)if(t.shared.includes(r.id)){
    const [x,y]=local(t.p),[u,v]=local(t.q);
    if(Math.abs(wall[1]-y)<.018&&Math.abs(wall[1]-v)<.018&&Math.min(x,u)<end&&Math.max(x,u)>-end)
      throw new LayoutConflict(q.id+'/hinge','XY','Folded berth would cover '+t.type);
  }
  const lift=r.browne||r.forwardPair?highHinge:0;
  if(q.height<1.96+lift)throw new LayoutConflict(q.id+'/hinge','Z','Insufficient height for folded upper');
  return {sign,reach:-wall[1],lift,style:r.browne||r.forwardPair?sign<0?'a37':'a36':'folded'};
}
