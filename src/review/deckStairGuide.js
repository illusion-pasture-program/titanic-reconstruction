import {interpolate} from '../../alignment/profile-datum.mjs';

// Presentation of the two existing readings. None of the answers changes
// a station, a flight dimension or the coordinates in the source report.
export const stairPrompts={
  grand:{
    question:'Do the orange marks follow the left edges of the steps on both decks?',
    hint:'Check the dashed steps on E and the solid steps on F. The dashed 3D outline is for reference.',
    yes:'Confirm orange edges',no:'An edge is wrong',
    detail:'The E returns and the F cross flight share a left edge in the 3D model. Its position comes from the lift face and the landing width. On F that predicted edge cuts through the printed steps. Both sides of the F flight are almost a metre aft of the prediction, so the width alone cannot explain the difference.'
  },
  forward:{
    question:'Are the orange marks halfway across both printed stairs?',
    hint:'Look from left to right across the steps. The dashed 3D outline and its midpoint are for reference.',
    yes:'Confirm orange midpoints',no:'A midpoint is wrong',
    detail:'The approved stair bank defines the run of each flight. The teal line is halfway along that run. The orange marks are halfway across the printed symbols. Both lower symbols sit closer to No. 2 hatch than the model predicts. Their centres agree within a few centimetres even though the lower flight is narrower.'
  }
};
export function showLegend(id,prior){
  const el=document.getElementById('pairLegend');
  if(!stairPrompts[id]||prior){
    el.textContent=prior?'Earlier fit · The plan was pulled onto each stair reading.':'Same original scan · Two readings';
    return;
  }
  const strong=document.createElement('strong');
  strong.textContent='Confirm the orange marks only.';
  el.replaceChildren(strong,' The gap is measured automatically.');
}

// Invert the fixed deck axes in full scan pixels. The older, locally
// warped fit has no such inverse here. Only use its saved point projection.
export function toPaper(f){
  const inverse=f.stations.map(([u,x])=>[x,u]);
  return ([x,y])=>{
    const dv=-y*f.scale,u=interpolate(inverse,x)+dv*f.skew;
    return [u,interpolate(f.centre,u)+dv];
  };
}

export function stairGuide(r,panel){
  const [deck,,,,,id]=panel,control=r.controls[id],grand=id.startsWith('ink.grand.');
  const boxes=[];
  if(grand){
    const rise=r.units.find(u=>u.core==='grand').rises.find(o=>o.d===deck);
    for(const f of rise.flights){
      if(f.start[0]!==f.finish[0])continue;
      const a=f.treads[0].front,b=f.treads.at(-1).back;
      boxes.push([a[0],a.at(-1),b.at(-1),b[0]]);
    }
  }else{
    const {a,b,lo,hi}=r.structures.find(o=>o.id==='forward-third').flights.find(f=>f.key===deck+'S');
    boxes.push([[a,lo],[b,lo],[b,hi],[a,hi]]);
  }
  const points=boxes.flat(),ys=points.map(p=>p[1]),xs=points.map(p=>p[0]);
  const x=grand?Math.min(...xs):(Math.min(...xs)+Math.max(...xs))/2;
  if(Math.abs(x-control.value)>1e-4)throw Error('Recheck stair projection for '+deck);
  const siblings=Object.entries(r.controls).filter(([key,o])=>key.startsWith(id.slice(0,id.lastIndexOf('.')+1))&&o.axis===1);
  const ink=siblings.map(([,o])=>o.raw[1]);
  return {boxes,axis:[[x,Math.max(...ys)],[x,Math.min(...ys)]],
    ink:[[control.raw[0],Math.min(...ink)],[control.raw[0],Math.max(...ink)]],
    label:grand?'left edge':'midpoint',control};
}
