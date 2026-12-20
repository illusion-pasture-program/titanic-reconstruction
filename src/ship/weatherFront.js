import data from '../../data/evidence/weather-decks.json' with {type:'json'};
import {upperEdge} from './lifeboats.js';
import {LayoutConflict} from './relativeLayout.js';
import {macroReceipt} from '../../alignment/profile-datum.mjs';

export function roofHeight(id){
  const q=data.naraHeights.find(m=>m.id===id);
  if(!q)throw Error('Missing NARA profile height for '+id);
  return (q.floor[1]-q.roof[1])/macroReceipt.calibrated.profile.scale;
}

export function promenades(model,width=upperEdge){
  const strip=(d,name)=>model.ship.floors.find(f=>f.d===d).strips.find(s=>s.name===name);
  const boat=strip('boat','Boat deck'),A=strip('A','Promenade 4');
  if(!(width>Math.max(boat.width(boat.a),A.width(A.a))))
    throw new LayoutConflict('Upper decks/waterway','Y','Outer edge falls inside accepted strip');
  // British report, p.17. The front screen stops short of the end of
  // A, leaving three open bays under the wing in the departure photo.
  const length=192*.3048,b=boat.b-6.06,a=b-length;
  if(!(A.a<boat.a&&boat.a<a&&a<b&&b<A.b))throw new LayoutConflict('A deck/screen','X','Insufficient promenade');
  const image=data.stuart.find(q=>q.id.includes('a-screen'));
  const steps=image.points.slice(1).map(([u],j)=>u-image.points[j][0]);
  const gap=steps.indexOf(Math.max(...steps))+1;
  // One wider interval across the expansion joint on the photograph.
  // Do not turn photographic foreshortening into progressively wider bays.
  const count=image.points.length,pitch=length/(count+.72);
  const windows=image.points.map(([u,v],i)=>({
    x:a+pitch*(i+.5+(i>=gap?.72:0)),w:.72,h:1.31,sill:1.01,photo:[u,v]
  }));
  const edge=(d,s)=>({d,a:s.a,b:s.b,inner:s.width(s.a),outer:width,lip:width-.036});
  return {a,b,width,length,pitch,gap,windows,boat:edge('boat',boat),A:edge('A',A)};
}
