import {side,signed,testRun} from './accommodation.js';
import {LayoutConflict} from './relativeLayout.js';

// The inner boundary is given in order from the after to the forward
// jamb. Close along the compiled sheer. Avoid putting any opaque room
// wall over the clear openings in the plate.
export function toShell(p,s,inner,a=inner[0][0],b=inner.at(-1)[0]){
  testRun(p.d,side(s)+' shell',a,b,.3);
  const outside=x=>{
    // At a discontinuity use the breadth on the room's side. In
    // particular the small spiral landing is narrower than No. 1 hold.
    const sample=x===a?x+.00002:x===b?x-.00002:x;
    const strip=p.deck.strips.find(t=>t.a<=sample+.00001&&t.b>=sample-.00001);
    if(!strip)throw new LayoutConflict(p.d+'/'+side(s),'X','Beyond deck edge');
    return [x,strip.width(x)];
  };
  const n=Math.ceil((b-a)/4);
  const rim=Array.from({length:n+1},(_,j)=>outside(b+(a-b)*j/n));
  return {shape:signed([...inner,...rim],s),opt:{shellSide:s,shellSpan:[a,b],
    shellEdges:rim.slice(1).map((_,i)=>inner.length+i)}};
}
export function shellBox(p,s,a,b,h){
  return toShell(p,s,[[a,h],[b,h]]);
}

// A full-width room can have returns and recesses on either end.
// The rim edges never receive a second copy of the shell wall.
export function fullSpan(p,a,b,aft=[],fore=[],portStart=a){
  const rim=toShell(p,1,[[a,0],[b,0]]).shape.slice(2);
  const lower=signed(rim,-1).reverse();
  if(portStart!==a)rim.splice(0,rim.length,...toShell(p,1,[[portStart,0],[b,0]]).shape.slice(2));
  const indices=(j,q)=>q.slice(1).map((_,i)=>i+j);
  const shape=[...lower,...fore,...rim,...aft];
  const shellEdges=indices(0,lower).concat(indices(lower.length+fore.length,rim));
  const banks=[-1,1].map(shellSide=>({shellSide,shellSpan:[shellSide===1?portStart:a,b]}));
  return {shape,opt:{banks,shellEdges}};
}
export const banks=r=>r.banks??(r.shellSpan?[r]:[]);

// Keep tall casework away from glass. A shared room boundary or a
// partition through a reveal is explicitly reported to the caller.
export function assignLights(plan,ports){
  const list=[];
  for(const r of plan.alleyEnds?plan.rooms.concat(plan.alleyEnds):plan.rooms){
    const rows=banks(r);
    if(!rows.length)continue;
    r.sidelights=[];r.shellGlass=[];
    for(const {shellSpan:[a,b],shellSide} of rows){
      const row=ports.filter(t=>t.d===r.d&&t.side===shellSide&&t.x>=a&&t.x<b);
      r.sidelights.push(...row);
      for(const t of row){
        if(t.x-t.rx-.06<a||t.x+t.rx+.06>b)list.push({path:r.id,light:t.id,axis:'X',
          clearance:Math.min(t.x-a,b-t.x)-t.rx});
        const y=t.y;
        r.shellGlass.push({a:t.x-t.rx-.065,b:t.x+t.rx+.065,lo:y-.34,hi:y+.34,sill:t.h-t.rz});
      }
    }
  }
  return list;
}

// Test a proposed wall against the surrounding original apertures before
// fitting furniture. Only slide the partition within the declared allowance.
// Keep the proposal, contact and chosen displacement for independent checks.
export function clearJamb(p,x,key,sign=0,allow=.32){
  const row=p.m.ports.filter(t=>t.d===p.d&&(!sign||sign===t.side)&&Math.abs(t.x-x)<1.32);
  const hits=a=>row.filter(t=>Math.abs(t.x-a)<t.rx+.073);
  const cut=hits(x);
  if(!cut.length)return x;
  const choices=row.flatMap(t=>[t.x-t.rx-.076,t.x+t.rx+.076]).filter(t=>!hits(t).length);
  const nearest=choices.sort((a,b)=>Math.abs(a-x)-Math.abs(b-x))[0];
  if(!(Math.abs(nearest-x)<=allow))throw new LayoutConflict(p.d+'/'+key,'X','Partition overlaps '+cut[0].id);
  (p.jambs??=[]).push({key,x,nearest,delta:nearest-x,lights:cut.map(t=>t.id)});
  return nearest;
}
