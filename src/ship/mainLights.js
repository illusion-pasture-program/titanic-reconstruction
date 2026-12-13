import {sight} from './bridgePlan.js';
import {sectionCentres,shellBreadth,toElevation} from './sidelights.js';
import {assignLights} from './shellRooms.js';
import {LayoutConflict} from './relativeLayout.js';

// The small dark blocks on the December passenger plan sit between
// frames, including the doubled columns either side of the stepped necks.
// Stuart's starboard photograph is withheld. Use the D perspective to
// quantify slip, without moving the cabin walls to chase the camera.
const aft=[-92.5,-90.5,-88.5,-86.5,-84.5,-83.5,-81.5,-79.5,-78.5,-76.5,-74.5,-72.5,-70.5,-68.5,-66.5,-65.5,-63.5,-61.5,-59.5,-57.5,-55.5,-54.5,-51.5,-49.5,-47.5,-45.5,-43.5,-42.5,-40.5,-38.5];
const run=[-33.5,-31.5,-29.5,-27.5,-26.5,-24.5,-22.5,-20.5,-18.5,-17.5,-15.5,-13.5,-11.5,-9.5,-8.5,-6.5,-4.5,-2.5,-0.5,0.5,2.5,4.5,6.5,8.5,9.5,11.5,13.5,15.5,17.5,19.5,21.5,23.5,25.5,26.5,28.5,30.5,32.5,34.5,35.5,37.5,39.5,41.5,43.5,44.5,46.5,48.5,50.5,52.5,53.5,55.5,57.5,59.5];
const pixels=[1123,1146,1171,1195,1206,1229,1253,1280,1306,1318,1342,1369,1394,1420,1434,1461,1490,1517,1546,1559,1584,1612,1641,1671,1687,1718,1745,1772,1805,1840,1870,1904,1933,1951,1984,2019,2054,2088,2105,2140,2178,2215,2253,2272,2311,2352,2395,2436,2457,2501,2549,2593];
export function mainLights(plan,ports,frame,x){
  const {a,b}=plan.first;
  const keep=[],retired=[],fitted=[];
  for(const t of ports)(t.d==='E'&&t.side===-1&&t.x>=a&&t.x<b?retired:keep).push(t);
  const ties=ports.filter(t=>t.d==='D'&&t.side===-1&&t.comparison?.control)
    .filter((t,i,a)=>!i||t.x!==a[i-1].x);
  const camera=sight(...ties.map(t=>t.photoU),...ties.map(t=>t.x));
  if(run.length!==pixels.length)throw new LayoutConflict('E/stuart','X','Photo count changed');
  for(const [i,n] of aft.concat(run).entries()){
    const X=x(n),photoU=pixels[i-aft.length],h=sectionCentres.E,w=.3048;
    const z=frame.level('E',X)+h,slope=(shellBreadth(X+.08,z)-shellBreadth(X-.08,z))/.16;
    const id='E-light-'+n,path='E/'+id,[u,v]=toElevation([X,z]);
    const station=photoU&&camera(photoU);
    if(z+w/2+.09>=frame.level('D',X))throw new LayoutConflict(path,'Z','Overhead clearance');
    fitted.push({id,path,d:'E',x:X,y:-shellBreadth(X,z),z,u,v,side:-1,h,b:w,w,rz:w/2,rx:w/2/Math.hypot(1,slope),
      mirrored:false,kind:'round',photoU,source:'White Star Line · E deck, sheets 2 and 4',
      comparison:photoU?{station,delta:X-station,source:'STUART-TITANIC-DEPARTURE-1912'}:null});
  }
  const all=keep.concat(fitted).sort((a,b)=>a.d.localeCompare(b.d)||a.x-b.x||a.side-b.side);
  const cut=assignLights(plan,all);
  for(const t of cut)if(t.light.startsWith('E-light-'))
    throw new LayoutConflict('E/'+t.path,'X','Partition through '+t.light);
  return {all,retired,fitted,cut};
}
