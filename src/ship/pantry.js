import {meshMap,registerSheet} from '../../alignment/registration.mjs';
import {deckZ} from './hull.js';

// Plate IV, D.jpg (30 px/m). Measure in the source, then map into the same
// registered metres as the accepted casing. A coordinate key is shared by
// all adjoining walls. Edits are offsets in metres from that drawing.
const readings={
  pantry:[0,3106,130],office:[0,3047,94],officeBase:[1,3070,134],
  knives:[1,3150,225],pantryBase:[1,3150,281],
  small:[0,3267,122],smallBase:[1,3235,197],
  silver:[1,3250,323],silverEnd:[0,3297,350],
  china:[1,3250,630],service:[1,3250,685],chinaEnd:[0,3297,610],
  stores:[1,3150,740],coal:[0,3041,814],larder:[0,3124,815],
  cold:[1,3250,816],storeEnd:[0,3298,840]
};
// Each segment is [constant coordinate, start, end]. Only the connections
// are inferred. No wall thickness, detailed doors or equipment in this pass.
const definitions=[
  ['spine','Casing line','Do the two wall runs on either side of the engine casing line up with its aft face?',
    [['aft','port','top'],['aft','bottom','starboard']],['aft','zero'],30],
  ['pantry','Pantry & knives','Does the long pantry wall end at the knives room, with the divider on the short ink line?',
    [['pantry','port','pantryBase'],['knives','pantry','aft'],['pantryBase','pantry','aft']],['pantry','knives'],11],
  ['office','Office','Does the small office share the pantry wall and end at the inner hull line?',
    [['office','port','officeBase'],['officeBase','office','pantry']],['office','officeBase'],7],
  ['locker','Port enclosure','Does this narrow room forward of the casing line end at the door shown on the plan?',
    [['small','port','smallBase'],['smallBase','aft','small']],['small','smallBase'],9],
  ['silver','Silver','Does the silver room use the casing as its lower boundary, with the door on the right?',
    [['silver','aft','silverEnd'],['silverEnd','silver','top']],['silverEnd','silver'],8],
  ['china','China & service space','Are these two bays separate, with the china room against the casing? The inner symbol is left unmodeled.',
    [['china','aft','chinaEnd'],['service','aft','chinaEnd'],['chinaEnd','bottom','service']],['chinaEnd','china'],9],
  ['larder','Coal & larder','Do the coal room and larder share this front wall and the divider between them?',
    [['stores','coal','aft'],['coal','stores','starboard'],['larder','stores','starboard']],['larder','stores'],13],
  ['cold','Cold store & glass','Does the front wall continue across to the cold store, with the glass room against the hull?',
    [['stores','aft','storeEnd'],['storeEnd','stores','starboard'],['cold','aft','storeEnd']],['storeEnd','cold'],10]
];
export const pantryChecks=definitions.map(([id,label,question,segments,center,span])=>({
  id,deck:'D',profile:false,label,question,segments,center,span,depends:[...new Set(segments.flat())]
}));
export const pantryStages=['Anchor','Port','Starboard'].map((label,i)=>({
  label,items:pantryChecks.slice([0,1,5][i],[1,5,8][i])
}));
export const validPantry=edits=>edits&&typeof edits==='object'&&!Array.isArray(edits)&&
  Object.keys(edits).every(k=>k==='D')&&(!Object.hasOwn(edits,'D')||
    (edits.D&&typeof edits.D==='object'&&!Array.isArray(edits.D)&&Object.entries(edits.D).every(([k,v])=>
      Object.hasOwn(readings,k)&&Number.isFinite(v)&&Math.abs(v)<=.65)));

export function pantryLayout(bay,plan){
  const d=bay.rows.find(row=>row.deck==='D');
  const base=bay.fit.reconciliation.D;
  const raw=(u,v)=>[plan.x0+u/plan.pxPerM,plan.yTop-v/plan.pxPerM];
  // Straighten only the measured extensions of the accepted casing wall.
  // Leave the actual opening, and every vertical coordinate, unchanged.
  const pins=bay.pins.D.filter(p=>p.id===d.mark&&p.axis===0)
    .map(p=>({...p,target:meshMap(base,...p.point)[0]}));
  for(const [a,b,u,v] of [[60,386,3206,3208],[575,902,3209,3210]]){
    for(let i=0;i<=16;i++){
      const y=a+(b-a)*i/16;
      const point=raw(u+(v-u)*i/16,y);
      const [x]=meshMap(base,...point);
      const weight=Math.min(1,Math.abs(y-(a===60?b:a))/60);
      pins.push({id:'extension',axis:0,point,target:x+(d.x0-x)*weight,weight:1});
    }
  }
  const grid=registerSheet(plan,(x,y)=>meshMap(base,x,y),pins);
  if(!grid.minDet)throw Error('Cannot register the pantry walls.');
  bay.fit.reconciliation.D=grid;
  const values={zero:0,aft:d.x0,forward:d.x1,top:d.y1,bottom:d.y0};
  const ink=(u,v)=>meshMap(grid,...raw(u,v));
  values.port=ink(3150,58)[1];
  values.starboard=ink(3150,903)[1];
  for(const [key,[axis,u,v]] of Object.entries(readings))values[key]=ink(u,v)[axis];
  const layout={values,grid,stages:pantryStages,path:pantryChecks};
  layout.apply=(offsets={})=>{
    if(!validPantry({D:offsets}))throw Error('Invalid partition offset.');
    const at=k=>values[k]+(offsets[k]??0);
    const walls=[],handles=[];
    for(const c of pantryChecks){
      for(const [key,a,b] of c.segments){
        const axis=key==='aft'?0:readings[key][0];
        const point=t=>axis?[at(t),at(key)]:[at(key),at(t)];
        const start=point(a),end=point(b);
        walls.push({key,group:c.id,start,end});
        if(readings[key])handles.push({key,axis,at:start.map((n,i)=>(n+end[i])/2),group:c.id});
      }
    }
    const checks=pantryChecks.map(c=>{
      const [x,y]=c.center.map(at);
      return {...c,point:[x,y,deckZ('D',x)]};
    });
    Object.assign(layout,{walls,handles,checks});
  };
  layout.apply();
  return layout;
}
