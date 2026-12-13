// These questions concern interpretations that cannot be decided by
// a floor intersection. They do not repeat the accepted inventory.
export const questions={
  'second-g':['Should the G flight arrive toward the bow on F?',
    'Follow the orange climb to the right. Select “Test reverse” to see the gap under the blue return.',
    'Keep bow arrival'],
  'stewards-boat':['Does the Boat stair open at the bottom of the drawing?',
    'Find the little door swing below the orange bank on Boat. The top end meets a continuous wall.',
    'Yes, starboard exit'],
  'fire-p':['Does the C stair run farther aft than the D symbol?',
    'Switch on Model fit. The dashed outline uses the longer C run beside the mess. Aft is left.',
    'Yes, use C length'],
  'wing-1':['Is the E doorway at the forward end?',
    'Look immediately right of the E treads for the curved swing. The F door is at the opposite end.',
    'Yes, forward door'],
  'stores-e':['Does the outer F flight return toward the aft door on E?',
    'Follow the upper row on F. On E, find the door swing at the left end of the outlined stair.',
    'Keep aft return'],
  'open-f':['Keep just the outer F row for the climb to E?',
    'Follow the upper row on F to the combined bank on E. The shorter row below may serve baggage.',
    'Keep one flight'],
  'mail-f':['Keep the two mail flights together at the G landing?',
    'Compare the paired rows on G with the single row on F. Model fit shows how far the F symbol lies forward.',
    'Keep G turn']
};
export const metres=n=>n.toFixed(2)+' m';
export const cm=n=>Math.round(n*100)+' cm';
export const level=d=>({boat:'Boat',orlop:'Orlop'})[d]??d;
export const span=q=>level(q.from)+' → '+level(q.to);
export const direction=(q,reverse)=>q.sign*(reverse?-1:1)>0?q.across?'port ↑':'bow →':q.across?'starboard ↓':'aft ←';
export function assessment(q,reverse){
  const test=reverse?q.reverse:q;
  const min=Math.min(test.head??Infinity,...(test.under??[]));
  const walls=test.approaches.flatMap(a=>a.walls);
  if(walls.length)return {blocked:true,text:'The approach crosses standing bulkhead '+walls.join(' and ')+'.'};
  if(test.approaches.some(p=>!p.clear))return {blocked:true,text:'An approach leaves the available floor.'};
  if(min<2)return {blocked:true,text:'Only '+metres(min)+' between overlapping treads. This fails the 2 m screening test.'};
  if(reverse)return {blocked:false,text:'Both ends have floor.'+(isFinite(min)?' Minimum tread separation is '+metres(min)+'.':'')+' Check the doors and the next flight before changing direction.'};
  return {blocked:false,text:q.reason+(isFinite(min)?' Minimum tread separation is '+metres(min)+'.':'')};
}
export function notebook(records,parent,scope,ids,fingerprints={}){
  const events=records.flatMap(n=>{
    try{
      const e=JSON.parse(n.text);
      return e.unit==='access'&&e.parent===parent?[{...e,key:n.id}]:[];
    }catch{return [];}
  });
  const resolved=e=>events.some(n=>n.action==='resolve'&&n.ref===e.key);
  const flags=events.filter(e=>e.action==='flag'&&!resolved(e));
  const valid=events.filter(e=>e.scope===scope);
  const done=id=>!flags.some(f=>f.id===id)&&events.some(e=>e.id===id&&e.action==='yes'&&
    (e.scope===scope||e.fingerprint&&e.fingerprint===fingerprints[id]));
  const pending=ids.filter(id=>!done(id));
  const accepted=!flags.length&&!pending.length&&valid.findLast(e=>['accept','reopen','flag'].includes(e.action))?.action==='accept';
  return {events,flags,pending,done,resolved,accepted};
}
