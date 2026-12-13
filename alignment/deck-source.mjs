import {releaseIdentity} from './calibration-source.mjs';
import {createHash} from 'node:crypto';
import {readFileSync,existsSync} from 'node:fs';
import {join} from 'node:path';
import {checks,crops} from '../src/review/deckQuestions.js';
import {reviewDraft,reviewNotes} from './review-notes.mjs';

export const reportPath='data/evidence/deck-calibration.json';
export function buildKey(root){
  const hash=createHash('sha256');
  const paths=['data/alignment-workspace.json','data/accepted/boilers.json','data/evidence/plan-registration.json',
    'tools/deck-replay.mjs','tools/check-decks.mjs','src/review/deckQuestions.js','alignment/nara.json','evidence/plans/index.json',
    ...['deck-fit','deck-projection','profile-datum','registration','network','alignment-store','geometry','shared-walls',
      'distortion','master','aft-master','fire-master','structure-master'].map(n=>'alignment/'+n+'.mjs'),
    ...['hull','shipDef','structures','deckBay','turbine','steppedBay','boilerBay','boilerProfile','plateVI',
      'fireRoute','stairAnchors','aftStairs','structureReviews','structureModel'].map(n=>'src/ship/'+n+'.js'),
    ...['engine-room','turbine','machinery','macro','stairs','aft-stairs','firemen','forward-hatches','wing-hatches','forward-third','aft-third'].map(id=>'data/accepted/'+id+'.json')];
  paths.push('alignment/deck-readings.mjs','data/accepted/deck-fit.json');
  for(const path of paths)hash.update(readFileSync(join(root,path),'utf8').replace(/\r\n/g,'\n'));
  for(const key in crops)hash.update(readFileSync(join(root,'evidence/deck-fit/'+key+'.png')));
  return hash.digest('hex');
}
export function sourceKey(root){
  return releaseIdentity(root,'deck-replay',buildKey(root));
}
export function deckSource(root){
  const content=readFileSync(join(root,reportPath));
  const {revision,key}=JSON.parse(content);
  if(sourceKey(root)!==key)throw Error('Calibration inputs changed. Rebuild with node tools/check-decks.mjs --write.');
  return {revision,scope:createHash('sha256').update(content).digest('hex'),key};
}
export function deckHandlers(root){
  const data=join(root,'data'),unit='deck-fit';
  const {readings,...receipt}=JSON.parse(readFileSync(join(data,'accepted/deck-fit.json')));
  const fallback=existsSync(join(data,'reviews/deck-fit-draft.json'))?{}:
    {accepted:{...receipt,applied:{scope:receipt.scope}}};
  return {notes:reviewNotes(data,unit,['D','E','F','G']),
    draft:reviewDraft(data,unit,()=>deckSource(root),{...fallback,checklist:checks,
      validate:e=>e&&typeof e==='object'&&!Array.isArray(e)&&!Object.keys(e).length})};
}