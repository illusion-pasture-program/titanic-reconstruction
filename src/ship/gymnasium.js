import {arrangement} from './arrangement.js';
import {macroReceipt} from '../../alignment/profile-datum.mjs';
import {LayoutConflict} from './relativeLayout.js';

// The old common height came from the casing abaft No. 3. Read directly
// over the gym. Median of seven vertical differences on NARA 5722336.
// Plate III gives 116 px at 39.05 px/m. The Shipbuilder p.90 gives 9'6".
export const gymRoofReadings=[
  [7350,2661,2784],[7430,2661,2784],[7510,2662,2785],[7590,2664,2787],
  [7650,2664,2787],[7720,2664,2786],[7780,2665,2788]
];
export function gymRoofHeight(){
  const d=gymRoofReadings.map(([,soffit,deck])=>deck-soffit).sort((a,b)=>a-b);
  return d[Math.floor(d.length/2)]/macroReceipt.calibrated.profile.scale;
}

// See tools/audit-gymnasium.mjs. Estimates from H1730 and the in-use
// photographs. All sizes are in metres. Plan envelopes include travel to
// the rest position, but exclude overhead brackets and wall connections.
const ft=.3048;
export const gymFloorPitch=ft;
export function gymFloorOrigin(r){
  return [r.a+r.gym.frame.posts[2]-.091-gymFloorPitch/2,r.lo+r.gym.frame.inner-1.018-gymFloorPitch/2];
}
export const columnPitch=12*ft;

// NARA 5722336 at (7300,5286). The double stroke runs through
// a quarter turn over about 20 px. Plate III is much squarer here.
// Keep the wall extents and the accepted location of each opening.
export const gymRadius=1.5*ft;
export function gymReturn(a,lo,d=0){
  const r=gymRadius;
  return Array.from({length:15},(_,i)=>{
    const t=i*Math.PI/28;
    return [a+r-(r-d)*Math.cos(t),lo+r-(r-d)*Math.sin(t)];
  });
}
export function gymFootprint({a,b,lo,hi}){
  return [...gymReturn(a,lo),[b,lo],[b,hi],[a,hi]];
}
export const gymSizes={
  horse:[1.524,.812,1.43],camel:[1.524,.812,1.43],
  cycle:[1.042,.548,1.19],rower:[3.215,2.16,.861],
  gymColumn:[.221,.221,2.18],gymPulley:[.414,.786,2.553],gymBench:[1.952,.432,.478],
  gymRoller:[1.248,.804,1.065],gymCouch:[1.31,.69,.57],gymCrank:[.552,.592,1.34],
  gymLocker:[.954,.566,2.126],gymChair:[1.332,.782,1.552],gymChest:[.656,.877,1.371],
  gymDrive:[1.94,1.034,1.348],gymDrums:[.292,.852,.874],gymMotor:[.59,.694,.67]
};

// Point of attachment, not the room's absolute ship coordinate. A change
// of floor shape keeps the three posts at fixed pitch around the middle.
// Transverse casings and lamps share the same bays. Opposite lamp rows
// align while the central row is staggered by one bay, as in H1730.
export function gymFrame(r){
  const centre=.468*r.w,outer=.318*r.h,inner=.623*r.h;
  const posts=[-1,0,1].map(j=>centre+j*columnPitch);
  // The eleven visible rib returns and the three rows of lampholders
  // give a separate *finish* repeat. Forcing four equal divisions per
  // pillar bay walks the returns out of register towards the aft wall.
  const crossPitch=.961,origin=posts[2]+.804;
  const cross=[];
  for(let j=Math.ceil((gymRadius-.019-origin)/crossPitch);origin+j*crossPitch<r.w-.31;j++)
    cross.push(origin+j*crossPitch);
  const lights=[];
  for(let j=1;j<cross.length;j++){
    const x=(cross[j]+cross[j-1])*.5,s=Math.round((cross[j]-origin)/crossPitch);
    const ys=s%2?[.155*r.h,.829*r.h]:[.49*r.h];
    for(const y of ys)lights.push([x,y]);
  }
  return {centre,outer,inner,posts,cross,crossPitch,lights};
}

export function gymPlan(r){
  const put=arrangement(r,'gymnasium/H1730-st0231-st0379',[0,1,0,1],r.lo);
  const station=(kind,x,y,turn=0)=>put(kind,x/r.w,-y,turn,0);
  const frame=gymFrame(r),{centre,outer,inner,posts}=frame;
  const dial=.785,spacing=.724;
  const end=posts[2]-.318,start=end-4.835;
  const bag={x:r.a+posts[2]+.886,y:r.lo+inner,radius:.169,drop:1.206};
  const showcase={a:r.a+start,b:r.a+end,lo:r.hi-.394,hi:r.hi,base:1.352,top:2.394,face:.347};
  r.gym={bag,showcase,outboard:outer/r.h,inboard:inner/r.h,start:start/r.w,end:end/r.w,dial,frame};
  for(const x of posts)station('gymColumn',x,inner);
  station('gymPulley',centre,inner+.555);
  station('gymBench',posts[2]-1.479,inner+.625);
  station('rower',centre+1.911,inner-.794);
  for(const j of [-1,1])station('cycle',dial*r.w+j*spacing/2,r.h-1.25,1);
  station('gymLocker',dial*r.w+1.264,r.h-.468);
  // Beesley confirms both rides and motor drive. The relative assignment
  // of horse and camel to the two guarded units remains an interpretation.
  const near=.254*r.w,far=.091*r.w;
  station('camel',far,r.h-1.049);
  station('horse',near,r.h-.782,2);
  station('gymMotor',(near+far)/2,r.h-.782);
  station('gymDrums',.219,r.h-2.556);
  station('gymDrive',.102*r.w,outer+.108);
  station('gymCrank',.22*r.w,outer+.288);
  // The studded curved pad stands in front of the panelled cabinet.
  station('gymChest',centre-1.419,.811);
  station('gymRoller',centre-.395,.799);
  station('gymChair',centre+1.375,.604);
  station('gymCouch',centre+2.876,.554);
}

// Validate the fitted ceiling at compilation time, independently of the
// footprint checks for each floor-mounted object.
export function gymClearance(r){
  const {frame:f}=r.gym;
  if(f.posts[0]<.27||f.posts[2]>r.w-.27||f.cross.length<10)
    throw new LayoutConflict(r.id+'/girders','X','Column bay extends outside the room');
  if(f.cross[0]<gymRadius-.04)throw new LayoutConflict(r.id+'/first-rib','X','First rib enters curved return');
  if(f.outer<1.34||f.inner-f.outer<1.37||r.h-f.inner<1.76)
    throw new LayoutConflict(r.id+'/girders','Y','Insufficient width for chart case or shaft');
  if(!(r.rise-.11>2.757))
    throw new LayoutConflict(r.id+'/girders','Z','Capital or pulley head would enter the roof');
}
