// Apply the accepted structure after the paper solve. The nine readings
// establish geometry. The alternate registration remains a comparison.
import survey from '../data/evidence/envelope.json' with {type:'json'};
import {envelopeChecks} from '../src/review/envelopeChecks.js';
import {compileEnvelope} from '../src/ship/envelope.js';
import {connections} from '../src/ship/shipSections.js';
import {structureModel} from '../src/ship/structureModel.js';
import {sections} from '../src/ship/wallM.js';
import {currentFrame} from './published-electric.mjs';
import {metres} from './network.mjs';
import {meshMap} from './registration.mjs';

export function acceptedDecks(){
  const model=compileEnvelope(survey);
  if(model.issues.length)throw Error('Deck conflict · '+JSON.stringify(model.issues[0]));
  return {...model,spans:connections(survey,model)};
}

function witnesses(result,plans,ship){
  return envelopeChecks.flatMap(q=>q.panels.map(p=>{
    const {sheet,nara,trace}=p[5],plan=plans[sheet];
    const raw=trace.map(([u,v])=>{
      if(sheet==='profile'){
        const [x,y]=sections.profile.window;
        return [x+u,y+v];
      }
      if(!nara)return [u,v];
      const [a,b,c,d,e,f]=plan.toScan;
      return [a*u+b*v+c,d*u+e*v+f];
    });
    const xyz=raw.map(pt=>{
      const [x,y]=meshMap(result.reconciliation[sheet],...metres(plan,pt));
      if(sheet==='profile')return [x,0,y]; // project the section trace in the centre plane
      const level=nara?(sheet==='nara-boat'?'boat':sheet.slice(5).toUpperCase()):sheet;
      const strip=ship.floors.find(f=>f.d===level).strips.find(s=>s.a<=x&&s.b>=x);
      return [x,y,strip?strip.z(x,y):currentFrame.level(level,x)];
    });
    return {sheet,id:'envelope.'+q.id,role:'deck boundary comparison',raw,xyz};
  }));
}

// The worker sends plain data. Strip functions stay in the compiler.
export function deckBoundaries(model){
  return Object.fromEntries(model.floors.map(({d,holes,edges,changes,joints})=>[d,{
    edges:edges.map(e=>e.points),holes,
    houses:model.walls.filter(w=>w.d===d).map(w=>w.ring),
    changes,joints
  }]));
}
export function applyEnvelope(result,state,receipt){
  const parent=result.structuralReadings;
  if(!receipt?.promoted||receipt.status!=='approved'||receipt.approval?.unit!=='envelope'||
    receipt.revision!==state.revision||receipt.revision!==survey.revision||
    receipt.approval.scope!==receipt.scope||receipt.approval.draftVersion+1!==receipt.version||
    !envelopeChecks.every(q=>receipt.confirmed.includes(q.id))||
    parent?.electric?.scope!==survey.scope)return result;
  const ship=acceptedDecks();
  const name='No. 2 hatch',h=result.consensus[name];
  const rim=ship.cuts.find(c=>c.name===name);
  const forward=result.structures.find(m=>m.id==='forward-hatches');
  if(!forward||!h||Math.abs(h.x[0]-rim.reading)>1e-6||Math.abs(h.x[1]-rim.b)>1e-6)
    throw Error('No. 2 hatch · check parent before publishing');
  const x=[rim.a,h.x[1]];
  const perDeck=Object.fromEntries(Object.entries(h.perDeck).map(([d,c])=>[d,{...c,x}]));
  const consensus={...result.consensus,[name]:{...h,x,perDeck}};
  const geometry={...result.geometry};
  for(const o of state.observations)if(o.feature===name&&geometry[o.id]){
    geometry[o.id]=geometry[o.id].map(([u,v])=>[Math.abs(u-h.x[0])<1e-6?x[0]:u,v]);
  }
  const rebuilt=structureModel({consensus},forward.id,forward.values,currentFrame);
  const update=c=>c.id.startsWith('ink.forward-hatches.')&&c.feature==='No. 2 · aft'?
    {...c,comparison:true,hold:true,registrationTarget:c.anchor.value,anchor:{axis:0,value:x[0]}}:c;
  const traces=witnesses(result,state.plans,ship);
  return {...result,consensus,geometry,structures:result.structures.map(m=>m===forward?rebuilt:m),
    stairControls:result.stairControls.map(update),structureControls:result.structureControls.map(update),
    structuralReadings:{...parent,traces:[...parent.traces,...traces],
      envelope:{approval:receipt.approval,sharedEdge:{feature:name,wall:'C',x:x[0],reading:h.x[0]},
        decks:deckBoundaries(ship)}}};
}

export function exportOpening(c){
  const ids={grand:'first class, forward',aftGrand:'first class, aft',second:'second class, forward',
    aftSecond:'second class, aft','bow elevator':'first class lifts','stern elevator':'second class lift',
    'aft-third':'third class, aft','forward-third port':'third class, forward, port',
    'forward-third starboard':'third class, forward, starboard'+(c.from==='G'?', to G deck':''),
    Turbine:'turbine casing'};
  const id=ids[c.name]??c.name.replace(/ hatch$/,'').replace(/^Uptake/,'uptake');
  const kind=c.kind==='cargo'?'hatch':c.kind==='well'?(c.name==='Gallery air space'?'well':'casing'):
    c.kind==='lift'?'lift':'stair';
  return {id,kind,x0:c.a,x1:c.b,y0:c.lo,y1:c.hi,outline:c.outline,...(c.r?{radius:c.r}:{})};
}