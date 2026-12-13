import {LayoutConflict} from './relativeLayout.js';

// Local index relative to G, not historical frame numbers. The frame
// count belongs to each bay. Beyond this run spacing changes at the ends.
export const commonBays=[['M',-93],['L',-74],['K',-51],['J',-39],['H',-19],
  ['G',0],['F',19],['E',38],['D',56],['C',73]];
export function standardFrames(p){
  const path=p.d+'/36-inch frame run';
  const stations=commonBays.map(([id,i])=>[id,i,p.frame.station(id)]);
  for(let k=1;k<stations.length;k++){
    const [name,i,a]=stations[k-1],[id,j,b]=stations[k];
    if(!(b-a>=(j-i)*.84))throw new LayoutConflict(path+'/'+name+'-'+id,'X','Compressed frame pitch');
  }
  return n=>{
    for(let k=1;k<stations.length;k++){
      const [,i,a]=stations[k-1],[,j,b]=stations[k];
      if(i<=n&&n<=j)return a+(b-a)*(n-i)/(j-i);
    }
    throw new LayoutConflict(path,'X','Index outside standard bays '+n);
  };
}
