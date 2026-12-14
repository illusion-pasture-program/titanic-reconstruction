import {LayoutConflict} from './relativeLayout.js';
import {halfBreadth} from './hull.js';

// The two outlines on V are partial flats on the port wing. Keep the
// observed edges, recompute with L and K, and clip to the local shell.
export function coldPlant(reference,div,chill){
  if(!reference)return null;
  const {cool,pump,ceiling,returns}=reference;
  const x=t=>div.L+(t-reference.L)*(div.K-div.L)/(reference.K-reference.L);
  const z=ceiling-2.442;
  const a=x(cool.a),b=x(pump.b),split=x((cool.b+pump.a)/2),lo=cool.lo;
  const hi=Math.min(cool.hi,pump.hi,halfBreadth(a,z)-.114,halfBreadth(b,z)-.114);
  const check=(valid,axis,detail)=>{
    if(!valid)throw new LayoutConflict('L–K / Hall refrigeration',axis,detail);
  };
  check(split-a>7.25&&b-split>2.213,'X','Four evaporators or brine pump bank cannot fit');
  check(hi-lo>4.21,'Y','Shell crowds orlop recess');
  check(chill.every(q=>q.w>4.361&&q.h>1.94&&q.a>=a&&q.b<b),'X','Compressor bed outside the partial flat');
  check(chill.every(q=>q.base+2.96<z),'Z','Flywheel or steam header hits the flat');
  const units=chill.flatMap((q,i)=>[-1,1].map((s,j)=>{
    const index=2*i+j;
    const evaporator=[(a+split)/2+(index-1.5)*1.781,hi-1.392,z+.88];
    const compressor=[q.a+.326,q.y+s*.571,q.base+1.359];
    const crank=[q.b-.682,compressor[1],compressor[2]];
    const cylinder=[q.a+1.461,compressor[1],compressor[2]];
    return {evaporator,compressor,crank,cylinder,s,index};
  }));
  const pumps=[0,1,2].map(i=>[(split+b)/2,lo+.913+i*1.395,z]);
  return {a,b,z,ceiling,lo,hi,split,units,pumps,returns:[x(returns.x),returns.y,ceiling+.56]};
}

export const hallThrow=.187,hallRod=1.057;
export function compressorMotion(angle){
  const dx=hallThrow*Math.cos(angle),dz=hallThrow*Math.sin(angle);
  const span=Math.sqrt(hallRod**2-dz**2);
  return {dx,dz,head:dx-span,swing:Math.atan2(dz,span)};
}
