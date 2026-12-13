import {surfaceAt} from './bays.js';
import {LayoutConflict} from './relativeLayout.js';

// Tread banks on the Titanic strips, [deck lip u, free end u, port v,
// starboard v]. The stations come from the approved deck edge, never
// the arithmetic mean of two deck drawings. Length and width are estimates.
export const runs={
  'poop-0':['Poop',1,[1053,1110,250,284],[1054,1110,271,300]],
  'poop-1':['Poop',1,[1051,1104,672,703],[1057,1109,685,709]],
  // Read the two rails and the full bank, including the outer tread.
  'bridge-aft-p':['Bridge deck',-1,[1544.5,1492,144.5,170.5],[1569.5,1524,167,192]],
  'bridge-aft-s':['Bridge deck',-1,[1543,1496.5,806,838],[1564.5,1527,779,802]],
  'bridge-fore':['Bridge deck',1,[6513,6562,385,419],[6495,6541,398,434]],
  'fore-0':['Forecastle',-1,[6976,6922,322,357],[6970,6920,354,389]],
  'fore-1':['Forecastle',-1,[6975,6921,648,680],[6970,6922,670,700]]
};
const aftIds=['bridge-aft-p','bridge-aft-s'];
function read([,,b,c],maps,pair){
  return [b,c].map(([u,t,v,w],j)=>{
    const sheet=j?'nara-c':'nara-b',map=maps[sheet],mid=(v+w)/2;
    const [lip,y]=map.world([u,mid]);
    return {...(pair?{sheet,raw:[u,mid]}:{}),lip,y,length:Math.abs(lip-map.world([t,mid])[0]),
      width:map.world([u,v])[1]-map.world([u,w])[1]};
  });
}
export function wellLadders(ship,net,maps){
  const result=[];
  const measured=Object.fromEntries(Object.entries(runs).map(([id,r])=>[id,read(r,maps,aftIds.includes(id))]));
  // One mirrored proposal from four observations. Use the two central
  // readings on each axis so a single displaced symbol cannot set a side.
  function paired(key){
    const a=aftIds.flatMap(id=>measured[id].map(m=>Math.abs(m[key]))).sort((a,b)=>a-b);
    return (a[1]+a[2])/2;
  }
  for(const [id,[parent,sign]] of Object.entries(runs)){
    const edge=ship.floors.find(f=>f.d==='B').strips.find(s=>s.name===parent);
    const topX=sign>0?edge.b:edge.a;
    const reads=measured[id],pair=aftIds.includes(id);
    const mean=k=>(reads[0][k]+reads[1][k])/2;
    const width=pair?paired('width'):mean('width'),length=pair?paired('length'):mean('length'),footX=topX+sign*length;
    const aligned=Math.abs(reads[0].y-reads[1].y)<width/2;
    const y=pair?Math.sign(reads[0].y)*paired('y'):aligned?mean('y'):reads[0].y;
    if(!(length>0&&width>0))throw new LayoutConflict('Well / '+id,'XY','Check ladder readings');
    const end=(d,x,dir)=>{
      const points=[];
      for(const side of [-1,0,1]){
        const a=x+dir*.02,t=y+side*width/2;
        const z=net.cells.filter(c=>c.d===d).map(c=>surfaceAt(c,a,t)).find(Number.isFinite);
        if(z==null)throw new LayoutConflict('Well / '+id+' / '+d,'XY','Unsupported ladder end');
        points.push([x,t,z]);
      }
      return points;
    };
    const bottom=end('C',footX,sign),top=end('B',topX,-sign);
    if(top[1][2]<=bottom[1][2])throw new LayoutConflict('Well / '+id,'Z','Inverted rise');
    result.push({id,parent,topX,footX,y,width,length,reads,aligned,...(pair?{pair:true}:{}),
      outline:[bottom[0],bottom[2],top[2],top[0]],up:[bottom[1],top[1]]});
  }
  return result;
}
