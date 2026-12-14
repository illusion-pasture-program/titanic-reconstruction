import readings from '../../data/evidence/engine-service-marks.json' with {type:'json'};
import {rectangle} from './paperRegions.js';
import {tankTopZ} from './structures.js';
import {LayoutConflict} from './relativeLayout.js';
const inch=.0254;

// pp. 55–56, measured BETWEEN outer blade edges, not the overall drum.
// The sequence of expanding rows is illustrative. The plates show the
// casing, not the pitch and setting of individual vanes.
export function exhaustHood(turbine,q){
  const s=Math.sign(q.y),x=turbine.body.x-1.34,z=turbine.z;
  const w=8.5*.3048,h=10.5*.3048;
  return [
    [[x,s*1.026,z+1.72],w,.968],
    [[x,s*2.71,z+2.81],w,h],
    [[x,s*3.745,z+2.81],w,h],
    [[q.x,q.y-s*q.h*.284,q.base+7.234],q.w-.162,1.86]
  ];
}

export function parsons(axes,turbine,condensers,thrust){
  const {body,shaft}=turbine;
  const length=164*inch,radius=72*inch;
  const tilt=Math.atan2(shaft.to[2]-shaft.from[2],shaft.to[0]-shaft.from[0]);
  const bearing=shaft.at(body.x);
  const rows=19,stages=rows*2-1,section=.081;
  if(body.w<length+1.18)throw new LayoutConflict('M–L / Parsons rotor','X','End clearances lost');
  const rings=Array.from({length:stages},(_,j)=>{
    const ratio=j/(stages-1);
    const h=(18+7.5*ratio)*inch;
    const x=(.5-ratio)*(length-section);
    const fixed=j%2===1,inner=radius+(fixed?.021:0),outer=radius+h-(fixed?0:.017);
    return {fixed,inner,outer,x,section,index:j};
  });
  if(bearing[2]-turbine.base<radius+25.5*inch+.171)
    throw new LayoutConflict('M–L / Parsons rotor','Z','Casing cuts tank top');
  const airPumps=readings.air.flatMap((row,j)=>row.map((pt,i)=>{
    const [x,y]=axes.plan(pt),s=j?-1:1,base=tankTopZ(x,y);
    const a=x-1.127,b=x+1.127,lo=y-.577,hi=y+.577;
    const id=(s>0?'Port':'Starboard')+' dual air pump '+(i+1);
    const ring=rectangle({a,b,lo,hi});
    if(!base||ring.some(p=>!tankTopZ(...p))||Math.abs(y)<3.414||Math.abs(y)+.541>Math.abs(thrust[j].shaft.at(x)[1])-.343)
      throw new LayoutConflict(id,'Y','Air pump overlaps shaft or rotor');
    return {a,b,lo,hi,id,ring,x,y,w:b-a,h:hi-lo,s,base,point:[x,y,base+1.411],key:'air',condenser:condensers[j].id};
  }));
  return {airPumps,radius,length,rings,tilt,bearing};
}
