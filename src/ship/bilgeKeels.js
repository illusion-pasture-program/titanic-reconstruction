import {SHIP} from './shipDef.js';
import {shellBreadth} from './sidelights.js';
import {LayoutConflict} from './relativeLayout.js';

// Shipbuilder 1911 scan 213. The 15 ft tapers are inferred.
export const bilgeDimensions={length:300*.3048,depth:25*.0254,runOut:15*.3048};

// Fig. 14 on the original scan (211), root near (3067,4917), stroke
// down and out towards (3110,4965). Take a diagonal on the *current*
// bilge radius, without using this coarse section to reshape the hull.
// The setting out amidships and short run-outs are not station readings.
export function bilgeKeels({lengthBP,beam,section}=SHIP,width=shellBreadth,dimensions=bilgeDimensions){
  const {length,depth,runOut}=dimensions,R=section.bilgeRadius;
  if(!(length>2*runOut&&runOut>0&&length<lengthBP))
    throw new LayoutConflict('Shell / bilge keels','X','Check the length between the run-outs');
  const a=(lengthBP-length)/2,b=a+length;
  const rise=section.riseOfFloor*(1-2*R/beam);
  const d=Math.SQRT1_2,z=rise+R*(1-d),count=Math.ceil(length/.4572);
  if(!(z-depth*d>.1&&z>rise))
    throw new LayoutConflict('Shell / bilge keels','Z','Heel below the baseline');
  return [-1,1].map(side=>{
    const stations=Array.from({length:count+1},(_,i)=>{
      const x=a+length*i/count,y=width(x,z);
      const factor=Math.max(0,Math.min(1,(x-a)/runOut,(b-x)/runOut));
      const h=.045+(depth-.045)*factor;
      if(!(y>beam*.32&&y+h*d<beam/2))
        throw new LayoutConflict('Shell / bilge keels','Y','Check bilge clearance at '+x);
      const pt=(v,w=0)=>[x,side*(y+(v+w)*d),z+(w-v)*d];
      // Thin fin, rounded outer bar and a broad seat let into the skin.
      // Plating gauge and fastening arrangement cannot be read in st0187.
      const plate=[[-.056,-.103],[.014,-.103],[.039,-.022],[h-.009,-.013],
        [h,.0],[h-.009,.013],[.039,.022],[.014,.103],[-.056,.103]].map(p=>pt(...p));
      return {x,root:pt(0),edge:pt(h),plate};
    });
    return {side,a,b,depth,stations};
  });
}


// Both the walk and the overall alignment view use this skin. Supply
// the moulded breadth in the latter because it has no outer plating.
export function keelFaces(pair,face){
  for(const {stations} of pair){
    for(let j=1;j<stations.length;j++){
      const a=stations[j-1].plate,b=stations[j].plate;
      for(let k=0;k<a.length;k++){
        const i=(k+1)%a.length;
        face([a[k],a[i],b[i]]);face([a[k],b[i],b[k]]);
      }
    }
    for(const {plate} of [stations[0],stations.at(-1)]){
      for(const t of [[0,1,2],[0,2,6],[0,6,8],[6,7,8],[2,3,5],[2,5,6],[3,4,5]])
        face(t.map(i=>plate[i]));
    }
  }
}
