// Small fittings on the inside of a bed's own footprint. H1724–9,
// st0376 and Shipbuilder 1911 Figs 107–109 establish the repeated
// construction. Occurrence on other solid partitions is an inference.
import {LayoutConflict} from './relativeLayout.js';

// Offsets and elevations are estimates relative to the bed. The two
// studs in H1728 project 137 mm apart. The corresponding oak and Dutch
// rooms show the broad face of the net against the panelling.
const pockets={
  garlands:['H1728',-.05,1.073],
  figured:['H1726',-.13,1.071],
  canopy:['H1729',-.139,1.069],
  oak:['H1724',0,1.06,true],
  oakPanel:['st0228',0,1.06,true],
  dutch:['H1725',.385,1.02,true]
};

// Seek a complete, unbroken bearing on a wall parallel to the specified
// edge. Work in coordinates along and across the bed, including its turn.
export function bearing(room,walls,bed,head=false,offset=0,half=.195){
  const c=Math.cos(bed.angle),s=Math.sin(bed.angle);
  const [dx,dy]=head?[-s,c]:[c,s];
  const x=bed.x+dx*offset,y=bed.y+dy*offset;
  const radius=(head?bed.length:bed.breadth)/2;
  for(const w of walls){
    if(w.opening||!w.shared.includes(room.id))continue;
    const local=([a,b])=>[(a-x)*dx+(b-y)*dy,(b-y)*dx-(a-x)*dy];
    const [a,d]=local(w.p),[b,e]=local(w.q);
    if(Math.abs(d-e)>.0001||Math.min(a,b)>-half||Math.max(a,b)<half)continue;
    if(head&&d<0)continue;
    const gap=Math.abs(d)-radius;
    if(gap<.019||gap>.15)continue;
    // Local +Y points into the room.
    return {x:x-dy*d,y:y+dx*d,angle:Math.atan2(d>0?-dy:dy,d>0?-dx:dx)};
  }
  return null;
}

export function berthFittings(room,plan){
  if(room.purpose!=='first-class stateroom'||room.period)return [];
  const items=[],finish=room.photoFit?.finish;
  const walls=plan.walls.filter(w=>w.shared.includes(room.id));
  for(const bed of room.furnishings){
    if(bed.kind!=='bed'&&bed.kind!=='bedstead')continue;
    // The single and tandem bays have a dedicated luggage shelf,
    // pocket and reading light. Folded uppers carry their own mesh.
    if(room.single||room.tandem&&room.tandem.kind!=='outer')continue;
    const add=(kind,pose,level,why)=>{
      if(!pose)return;
      items.push({...pose,d:bed.d,parent:room.id,id:bed.id+'/'+kind,kind,z:bed.z+level,
        support:bed.id,source:why,inferred:true});
    };
    const [source,offset,z,raised]=(bed.kind==='bedstead'?pockets[finish]:null)??
      ['Figs 108–109 and H1726/9 by analogy',room.photoFit?-.13:0,1.071];
    add(raised?'raisedPocket':'wirePocket',bearing(room,walls,bed,false,offset),z,source);
    // A plate on the solid head partition, never across a passage,
    // sidelight, wardrobe or another bed. Existing photo mounts win.
    if(finish||room.browne)continue;
    const wide=bed.kind==='bedstead';
    const mount=bearing(room,walls,bed,true,0,wide?.236:.146);
    if(mount&&bed.height>=1.35)throw new LayoutConflict(bed.id+'/readingLight','Z','Headboard blocks lamp');
    add(wide?'readingPair':'readingLight',mount,wide?1.739:1.412,'H1724, H1726, Fig. 108 by analogy');
  }
  return items;
}
