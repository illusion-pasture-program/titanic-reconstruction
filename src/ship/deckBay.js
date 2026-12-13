// Build a reviewable portion of the ship in ship metres. The proposal only
// declares relationships. Coordinates come from the same solver as the editor.
import {solve} from '../../alignment/network.mjs';
import {deckZ,halfBreadth} from './hull.js';
import {bulkhead,bulkheadX} from './structures.js';

export const engineRoom = {
  aft:'L', forward:'K', opening:'engine casing',
  levels:['G','F','E','D'], shoulder:'D',
};

export function reviewBay(state, spec=engineRoom){
  const {plans,observations,sharedWalls=[]}=state;
  const {opening,levels,aft,forward,shoulder}=spec;
  const active=observations.filter(o=>!o.hold&&!o.pendingMirror);
  function sighting(deck,feature,kind){
    const found=active.filter(o=>o.deck===deck&&o.feature===feature&&o.kind===kind);
    if(found.length!==1)throw Error('Expected one active '+feature+' on '+deck+' deck.');
    return found[0];
  }
  const pins={};
  const existing=solve(plans,observations,sharedWalls,pins);
  const proposed=[];
  for(const deck of levels){
    const o=sighting(deck,opening,'box');
    // The upper trunk ends short of the aft bulkhead at the shoulder.
    for(const [side,id] of [['low',aft],['high',forward]]){
      if(deck===shoulder&&side==='low')continue;
      const feature='bulkhead '+id;
      const linked=existing.wallResults.some(w=>!w.issue&&
        w.members.some(m=>m.id===o.id&&m.side===side) &&
        w.members.some(m=>active.find(a=>a.id===m.id)?.feature===feature));
      if(linked)continue;
      const anchor=sighting(deck,feature,'line');
      proposed.push({axis:'x',a:{id:o.id,side},b:{id:anchor.id,side:'line'}});
    }
  }
  const fit=proposed.length?solve(plans,observations,[...sharedWalls,...proposed],pins):existing;
  const problem=fit.wallResults.slice(sharedWalls.length).find(r=>r.issue);
  if(problem)throw Error(problem.issue);
  const bounds=fit.consensus[opening].perDeck;
  const rows=levels.map(deck=>{
    const {x:[x0,x1],y:[y0,y1]}=bounds[deck];
    const ends=[aft,forward].map(id=>{
      const b=bulkhead(id);
      return bulkheadX(b,deckZ(deck,b.x));
    });
    if(Math.abs(x1-ends[1])>1e-6|| (deck!==shoulder && Math.abs(x0-ends[0])>1e-6))
      throw Error('Check the casing and bulkhead links at '+deck+' deck.');
    const prior=existing.consensus[opening].perDeck[deck];
    const moves=[x0-prior.x[0],x1-prior.x[1]];
    return {mark:sighting(deck,opening,'box').id,deck,x0,x1,y0,y1,ends,moves,area:(x1-x0)*(y1-y0),
      gap:fit.reconciliation[deck].residuals[sighting(deck,opening,'box').id]};
  });
  const geometry=buildBay(rows,shoulder);
  return {rows,geometry,proposed,fit,spec,pins};
}

// Each slab is a collection of strips with a hole. Use the same stations
// for floor, hull and opening vertices, including the exact ends of each cut.
export function buildBay(rows,shoulder){
  const [l,k]=rows[0].ends;
  if(!(k>l))throw Error('Bulkhead order is reversed.');
  const stations=[...new Set([l,k,...rows.flatMap(r=>[r.x0,r.x1])])].sort((a,b)=>a-b);
  const xs=[l];
  for(let i=1;i<stations.length;i++){
    const a=stations[i-1],b=stations[i],n=Math.ceil((b-a)/.5);
    for(let j=1;j<n;j++)xs.push(a+(b-a)*j/n);
    xs.push(b);
  }
  const quad=(list,a,b,c,d)=>list.push([a,b,c],[a,c,d]);
  const floor=(r,x,y)=>[x,y,deckZ(r.deck,x)];
  const edge=(r,x,sign)=>floor(r,x,sign*halfBreadth(x,deckZ(r.deck,x)));
  const ring=(r,b=r)=>{
    const path=xs.filter(x=>x>=b.x0&&x<=b.x1);
    return [...path.map(x=>floor(r,x,b.y0)),...path.reverse().map(x=>floor(r,x,b.y1)),floor(r,b.x0,b.y0)];
  };
  return rows.map((r,i)=>{
    if(r.ends[0]!==l||r.ends[1]!==k||r.x0<l||r.x1>k||r.x0>=r.x1||r.y0>=r.y1)
      throw Error('Invalid bay or opening on '+r.deck+' deck.');
    const plates=[],walls=[],hull=[],ends=[],upper=rows[i+1];
    // At a shoulder the broad well runs to the underside of the next deck.
    // The remaining floor at that deck closes it around the narrower opening.
    const top=upper?.deck===shoulder?r:upper;
    if(top && (top.x0!==l||top.x1!==k||r.x0!==l||r.x1!==k))
      throw Error('A partial lower opening needs explicit end walls.');
    for(let j=1;j<xs.length;j++){
      const a=xs[j-1],b=xs[j],cut=a>=r.x0&&b<=r.x1;
      for(const sign of [-1,1]){
        const y=sign<0?'y0':'y1';
        const p=edge(r,a,sign),q=edge(r,b,sign);
        if(sign*p[1]<=sign*r[y]||sign*q[1]<=sign*r[y])throw Error('Opening crosses the hull.');
        quad(plates,p,q,floor(r,b,r[y]),floor(r,a,r[y]));
        if(upper){
          quad(hull,p,q,edge(upper,b,sign),edge(upper,a,sign));
          quad(walls,floor(r,a,r[y]),floor(r,b,r[y]),floor(upper,b,top[y]),floor(upper,a,top[y]));
        }
      }
      if(!cut)quad(plates,floor(r,a,r.y0),floor(r,b,r.y0),floor(r,b,r.y1),floor(r,a,r.y1));
    }
    if(upper)for(const x of [l,k]){
      // K and L are themselves the end walls. Do not overlay a duplicate face.
      const section=(level,b)=>[edge(level,x,-1),floor(level,x,b.y0),floor(level,x,b.y1),edge(level,x,1)];
      const a=section(r,r),b=section(upper,top);
      for(let j=1;j<a.length;j++)quad(ends,a[j-1],a[j],b[j],b[j-1]);
    }
    const outer=[...xs.map(x=>edge(r,x,-1)),...[...xs].reverse().map(x=>edge(r,x,1)),edge(r,l,-1)];
    return {deck:r.deck,plates,walls,hull,ends,outer,opening:ring(r),cap:upper?ring(upper,top):[]};
  });
}