import {acceptedDecks} from '../../alignment/published-envelope.mjs';
import receipt from '../../data/accepted/escapes.json' with {type:'json'};
import {survey} from '../ship/interdeckSurvey.js';
import {escapeStudy} from '../ship/escapeStudy.js';
import {notebookScope} from './interdeckFeedback.js';
import {escapeChecks,hash} from './escapeDecision.js';
import {accessAssembly} from '../ship/access.js';
import {observedAccess} from '../ship/accessRuns.js';

export function verifyAcceptance(notes,scope){
  const events=notes.flatMap(n=>{
    try{
      const e=JSON.parse(n.text);
      return e.parent===receipt.parent?[{...e,key:n.id}]:[];
    }catch{return [];}
  });
  const decision=events.findLast(e=>e.scope===scope&&['accept','reopen','flag'].includes(e.action));
  const flagged=events.some(e=>e.action==='flag'&&!events.some(q=>q.action==='resolve'&&q.ref===e.key));
  if(flagged||receipt.scope!==scope||decision?.action!=='accept'||decision.key!==receipt.acceptance.id)
    throw Error('Escape study changed or reopened. Recheck the accepted study before rebuilding access.');
}

export async function compileAccessStudy(report,spec,parent){
  if(parent.scope!==spec.structuralReadings.envelope.approval.scope||
    report.revision!==spec.revision||report.revision!==receipt.revision)throw Error('Check the published deck revision.');
  const s=survey(acceptedDecks(),report,spec);
  const journal=await notebookScope(parent,s);
  const study=escapeStudy(s,report,journal.identity('tower'));
  const review=await escapeChecks(study);
  if(review.scope!==receipt.scope)throw Error('Escape study differs from the archived parent.');
  const model=accessAssembly(s,study,report);
  const scope=await hash([receipt.scope,model.runs,model.walks,model.areas,model.remaining,model.conflicts]);
  return {...model,s,study,scope,inventoryScope:journal.identity('tower').scope,
    observed:observedAccess(model.runs,s,report)};
}

export async function workingAccess(report,spec,parent,notes){
  if(!parent.promoted)throw Error('Check the published deck revision.');
  verifyAcceptance(notes,receipt.scope);
  return compileAccessStudy(report,spec,parent);
}
