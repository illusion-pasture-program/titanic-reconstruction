// Reproduce the accepted working study from committed sources. No review
// events are manufactured and live publication is a separate operation.
import envelope from '../../data/accepted/envelope.json' with {type:'json'};
import inventory from '../../data/accepted/interdeck.json' with {type:'json'};
import escapes from '../../data/accepted/escapes.json' with {type:'json'};
import access from '../../data/accepted/access.json' with {type:'json'};
import report from '../../data/evidence/envelope.json' with {type:'json'};
import {compileAccessStudy} from '../review/accessParent.js';
import {hash} from '../review/escapeDecision.js';
import {questions} from '../review/accessReview.js';

export async function verifyStudy(model,receipt=access){
  let parent=envelope;
  if(parent.status!=='approved'||parent.scope!==parent.approval?.scope)
    throw Error('Unapproved envelope');
  for(const r of [inventory,escapes,receipt]){
    if(!r.acceptance?.id||r.status!=='accepted'||r.parent!==parent.scope||r.revision!==report.revision)
      throw Error('Broken acceptance chain at '+r.unit);
    parent=r;
  }
  if(inventory.scope!==model.inventoryScope||receipt.scope!==await hash([model.scope,questions]))
    throw Error('Working study has changed since acceptance');
  const decisions=new Map(receipt.decisions.map(e=>[e.item,e]));
  if(decisions.size!==model.runs.length||receipt.decisions.length!==decisions.size||
    model.runs.some(q=>!decisions.get(q.id)?.record||decisions.get(q.id).action!=='yes'))
    throw Error('Incomplete stair decision record');
  if(model.conflicts.length)throw Error(model.conflicts.join(' · '));
  return {...model,receipt};
}

export async function acceptedAccess(spec){
  return verifyStudy(await compileAccessStudy(report,spec,envelope));
}
