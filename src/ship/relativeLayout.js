// Source definitions contain local constraints only. Compiled boxes are
// disposable ship coordinates. Lengths in metres, X forward, Y port, Z up.
import {levelZ,bulkhead} from './structures.js';

export function macroFrame({station=id=>bulkhead(id)?.x,level=levelZ}={}){
  return {station,level};
}
export class LayoutConflict extends Error{
  constructor(path,axis,reason){
    super(path+' · '+axis+' · '+reason);
    this.path=path;this.axis=axis;
  }
}

function span(parent,rule,path,axis){
  const [lo,hi]=parent;
  if(!rule)return [lo,hi];
  const {size,from='min',offset=0,inset}=rule;
  const reject=reason=>{throw new LayoutConflict(path,axis,reason);};
  if(!Number.isFinite(offset))reject('Invalid offset');
  let a,b;
  if(inset){
    if(size!==undefined||rule.from!==undefined||rule.offset!==undefined||!Array.isArray(inset)||inset.length!==2||
      !inset.every(n=>Number.isFinite(n)&&n>=0))reject('Expected two insets');
    a=lo+inset[0];b=hi-inset[1];
  }else{
    if(!(size>0&&Number.isFinite(size)))reject('Expected a fixed size');
    if(from==='min')a=lo+offset;
    else if(from==='max')a=hi-size-offset;
    else if(from==='centre')a=(lo+hi)/2+offset-size/2;
    else reject('Unknown reference edge');
    b=a+size;
  }
  const excess=Math.max(lo-a,b-hi,a-b);
  if(a>=b||excess>1e-7)reject('Does not fit by '+Math.round(1000*excess)+' mm');
  return [a,b];
}

// The root follows its deck surfaces. A fixed-height item stays rigid and
// uses its own centre as its support point. The parent can supply a common
// level station for level floors or headers. Validation is transactional.
export function compileLayout(frame,spec){
  const {aft,forward,floor,ceiling,id}=spec;
  const x=[frame.station(aft),frame.station(forward)],y=spec.limits;
  if(!x.every(Number.isFinite)||x[0]>=x[1])throw new LayoutConflict(id,'X','Check bulkhead stations');
  if(!Array.isArray(y)||y.length!==2||!y.every(Number.isFinite)||y[0]>=y[1])
    throw new LayoutConflict(id,'Y','Check transverse limits');
  const rootZ=u=>[frame.level(floor,u),frame.level(ceiling,u)];
  const nodes=new Map();
  function build(row,path,parent,base){
    if(!row.id||row.id.includes('/')||nodes.has(path))throw new LayoutConflict(path,'ID','Invalid or duplicate component');
    const X=span(parent.x,row.x,path,'X'),Y=span(parent.y,row.y,path,'Y');
    const centre=(X[0]+X[1])/2;
    function at(u){
      const v=base(u);
      if(!v.every(Number.isFinite)||v[0]>=v[1])throw new LayoutConflict(path,'Z','Missing or reversed deck surfaces');
      return span(v,row.z,path,'Z');
    }
    const z=at(centre),lock=row.levelAtCentre||row.z?.size!==undefined;
    const surface=lock?()=>z:at;
    const node={path,x:X,y:Y,z,at:surface};
    nodes.set(path,node);
    for(const child of row.children??[])build(child,path+'/'+child.id,node,surface);
  }
  build(spec,id,{x,y},rootZ);
  return nodes;
}

// H5 is an existing surveyed anchor. It sets the floor plan of the
// enclosure independently of the bay length. Never scale its door with it.
export function accessDefinition(opening,v,frame=macroFrame()){
  const {a,b,lo,hi}=opening;
  return {id:'O-N',aft:'O',forward:'N',floor:'orlop',ceiling:'G',limits:[lo-v.gauge,hi+v.gauge],
    children:[{id:'h5',x:{offset:a-frame.station('O'),size:b-a},children:[
      {id:'access',y:{inset:[v.gauge,v.gauge]},z:{inset:[0,.08]},levelAtCentre:true,
        children:[{id:'opening',x:{from:'centre',offset:v.shift,size:v.door},z:{size:v.height}}]}
    ]}]};
}

export function compileAccess(spec,frame=macroFrame()){
  const parts=compileLayout(frame,spec);
  const room=parts.get('O-N/h5/access'),door=parts.get(room.path+'/opening');
  const [a,b]=room.x,[lo,hi]=room.y,[z,top]=room.z,[left,right]=door.x;
  const gauge=spec.limits[1]-hi;
  return {a,b,lo,hi,key:'h5',left,right,gauge,z,top,height:door.z[1]-door.z[0]};
}
