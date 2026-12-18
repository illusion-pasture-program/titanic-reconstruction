import {LayoutConflict} from './relativeLayout.js';
import {shellBreadth} from './sidelights.js';
import {upperDivisions} from './escapeStudy.js';

// Closed for the passage. British report, Structure / Ship’s Side Doors.
// Offset from the parent entrance, never from an independent camera.
// Width is clear span on the side of the vessel, not projected X.
export function sideDoor({id,name,d,side,a,b,x,w,h,sill,panes=0,hinge=1,source},frame,breadth=shellBreadth){
  const path=d+'/shell/'+id;
  const base=frame.level(d,x)+sill,z=base+h*.5;
  const above=d==='D'?'C':'D';
  const slope=(breadth(x+.1,z)-breadth(x-.1,z))/.2;
  const rx=.5*w/Math.hypot(1,slope),rz=h*.5;
  if(!(x-rx>=a+.108&&x+rx<=b-.108&&w>=1))
    throw new LayoutConflict(path,'X','No casing clearance in the entrance');
  if(!(sill>.045&&h>=1.85&&base+h+.15<frame.level(above,x)))
    throw new LayoutConflict(path,'Z','Head meets the deck above');
  if(!(breadth(x,z)>2&&Math.abs(slope)<.6))
    throw new LayoutConflict(path,'Y','Check the side at this entrance');
  const rim=(u,v,depth=0)=>[x+u,side*(breadth(x+u,base+v)+depth),base+v];
  return {id,d,kind:'sideDoor',name,path,x,y:side*breadth(x,z),z,side,rx,rz,w,h,hinge,panes,
    base,sill,source,rim,rubber:d==='E',closed:true,a,b};
}

export function sideDoors(m,frame){
  const doors=[],superseded=[];
  const add=spec=>{
    const door=sideDoor(spec,frame);
    const {side,d,x,rx}=door;
    for(const q of upperDivisions(d,frame))if(q.active&&Math.abs(q.x-x)<rx+.073)
      throw new LayoutConflict(door.path,'X','Jamb crosses bulkhead '+q.id);
    for(const t of m.ports){
      if(t.d!==d||t.side!==side||Math.abs(t.x-x)>t.rx+rx+.057)continue;
      // Only the inferred port repeat at the engine room is contradicted
      // by the explicit door swing. Preserve that reading separately.
      if(door.id==='engine-port'&&t.mirrored&&t.id==='E-032')superseded.push(t);
      else throw new LayoutConflict(door.path,'X','Side door overlaps '+t.id);
    }
    if(doors.some(t=>t.d===d&&t.side===side&&Math.abs(t.x-x)<t.rx+rx+.156))
      throw new LayoutConflict(door.path,'X','Conflicting gangway openings');
    doors.push(door);

  };
  const D=m.houses.D.ids,E=m.houses.E.ids;
  for(const side of [-1,1]){
    const s=side===1?'port':'starboard',entry=D.get('d-entry-'+s);
    const [a,b]=entry.shellSpan;
    // White Star sheet 6, ten frame spaces. Centres at roughly 3
    // and 7. In st0406 the door lights are in pairs. The forward
    // and after hinge fittings are on opposite outer jambs.
    for(const hinge of [-1,1])add({
      id:'first-'+s+(hinge===1?'-fore':'-aft'),name:'First-class gangway',
      d:'D',side,a,b,x:(a+b)/2+hinge*(b-a)*.2,w:1.372,h:2.134,sill:.098,panes:2,hinge,
      source:'st0406 · White Star Line sheet 6 · Plates III and IV'
    });
    // Plate IV. E openings lead straight into open cross-passages.
    // Avoid turning a passage into a new room or duplicating its walls.
    const cross=(id,name,a,b,u,source,w=1.245)=>add({
      id:id+'-'+s,name,d:'E',side,a,b,x:a+(b-a)*u,w,h:1.994,sill:.127,source
    });
    const aft=side>0?E.get('e-3gents-6'):E.get('e-2s16');
    const fore=side>0?E.get('e-potato-washing-space'):E.get('e-2s18');
    cross('second','Second-class gangway',aft.b,fore.a,.459,
      'Plate IV, by second-class entrance · Plate III x3040');
    const cab=side>0?E.get('e-port-unlabelled-3'):E.get('cabin-e-2');
    const bar=side>0?E.get('e-arms'):E.get('e-third-bar');
    cross('working','Working passage forward',cab.b,bar.a,.594,
      'Plate IV, ahead of first-class cabins · Plate III x8706');
    // Plate IV x3740. The vertical immediately abaft the swing is
    // bulkhead L. The cooks' wall on the far side is NOT the jamb.
    if(side===1)cross('engine','Working passage by engine room',frame.station('L'),
      E.get('e-engineers-office').a,.5,'Plate IV x3740 · British inquiry report, Structure',1.042);
  }
  // One portable teak accommodation ladder. The report places it
  // overhead here. St0407 suggests a slatted underside but does not
  // establish the side. Length and stowage towards starboard inferred.
  const t=doors.find(q=>q.id==='second-starboard');
  const x=t.x,lo=t.y+.315,hi=lo+6.884,w=.909,z=frame.level('D',x)-.508;
  if(hi>-.176||t.a>x-w/2-.2||t.b<x+w/2+.2)
    throw new LayoutConflict(t.path+'/ladder','XY','Check stowage against entrance');
  if(z-frame.level('E',x)<2.07||z<t.base+t.h+.034)
    throw new LayoutConflict(t.path+'/ladder','Z','Check stowage over doorway');
  return {doors,superseded,ladder:{x,w,z,lo,hi,d:'E',parent:t.id,
    ring:[[x-w/2,lo],[x+w/2,lo],[x+w/2,hi],[x-w/2,hi]]}};
}
