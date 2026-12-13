import {LayoutConflict} from './relativeLayout.js';

// British inquiry, Loss of the Steamship “Titanic”, p. 14. Count
// openings at the floor, excluding a wall that ends under this deck.
// Counts do not establish sill, position or which way the door slid.
export const doorCounts={
  E:{K:2,L:2,M:2,N:2,O:1},
  F:{C:1,D:1,F:2,H:2,J:2,M:1,N:1},
  G:{},orlop:{N:1},lowerOrlop:{}
};
export function checkCrossings(d,list){
  const expected=doorCounts[d];
  if(!expected)return;
  for(const k of new Set([...Object.keys(expected),...list.map(t=>t.ref)])){
    const n=expected[k]??0;
    if(list.filter(t=>t.ref===k).length!==n)
      throw new LayoutConflict(d+'/Bulkhead '+k,'Y','Inquiry p. 14 requires '+n+' doors');
  }
}

// A through alley on the plan justifies an open passage, not a measured
// door size. Use one source for the wall gap, the plan and the traversal.
export function passages(p){
  const list=[];
  function through(ref,y,width=.944,height=2.012,source='Shipbuilder 1911 · Plate IV'){
    list.push({ref,y,width,height,d:p.d,source,status:'Inferred clear opening'});
  }
  return {list,through};
}

export function crossingCuts(ref,width,entries,deck){
  const cuts=entries.filter(t=>t.ref===ref.id).sort((a,b)=>a.y-b.y);
  const path=deck+'/Bulkhead '+ref.id;
  let last=-width;
  return cuts.map(t=>{
    const a=t.y-t.width/2,b=t.y+t.width/2;
    if(!(a>last+.09&&b<width-.09&&t.width>=.52))
      throw new LayoutConflict(path,'Y','Overlapping or unsupported doorway');
    if(!(t.height>=1.88))throw new LayoutConflict(path,'Z','Insufficient headroom');
    last=b;
    return {...t,a,b};
  });
}
