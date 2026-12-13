import {halfBreadth,xFwd} from './hull.js';
import {currentFrame,liveRoom} from '../../alignment/published-electric.mjs';
import {upperDivisions} from './escapeStudy.js';
import {LayoutConflict} from './relativeLayout.js';

// Project the shelf to the standing wall above it. The B/A change of
// plane and the high switchboard flat already have separate receipts.
// Never use a long strip from M to D across the machinery void.
export function workingFlats(ship,frame=currentFrame,room=liveRoom){
  const f=ship.floors.find(t=>t.d==='orlop');
  const add=(name,a,b,z)=>{
    if(!(b>a&&b-a<15))throw new LayoutConflict('Orlop / '+name,'X','Invalid return to bulkhead');
    const n=Math.ceil((b-a)/.4);
    const width=x=>halfBreadth(x,z(x));
    const strip={deck:'orlop',name,a,b,z,width,stops:[],trial:true};
    const edges=[[],[]];
    for(let i=0;i<=n;i++){
      const x=i===n?b:a+(b-a)*i/n,h=z(x),w=width(x);
      if(!(h>0&&frame.level('G',x)>h+2&&w>=0))throw new LayoutConflict(name,'Z','Unsupported flat');
      edges[0].push([x,-w,h]);edges[1].push([x,w,h]);
      if(i)f.faces.push([edges[0][i-1],edges[0][i],edges[1][i],edges[1][i-1]]);
    }
    f.edges.push({name,points:[...edges[1],...edges[0].reverse()],trial:true});
    f.strips.push(strip);
    return strip;
  };
  const foot=f.strips.find(t=>t.name==='Gallery'),fore=f.strips.at(-1);
  if(Math.abs(foot.b-room.M)>.001||Math.abs(fore.b-frame.station('A'))>.001)
    throw new LayoutConflict('Orlop / returns','X','Check shelf and tank parents');
  const shelf=add('Switchboard return',foot.b,room.fore,()=>room.shelf);
  const dx=frame.level('G',fore.b)-fore.z(fore.b);
  const z=x=>frame.level('G',x)-dx;
  const A=upperDivisions('orlop',frame,room).find(t=>t.id==='A').x;
  let end=A;
  for(let i=0;i<12;i++)end=xFwd(z(end));
  const chain=add('Locker flat',fore.b,A,z);
  const tank=add('Forepeak lid',A,end,z);
  f.strips.sort((u,v)=>u.a-v.a);
  return {shelf,chain,tank};
}
