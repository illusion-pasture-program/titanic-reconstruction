import {releaseIdentity} from './calibration-source.mjs';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import {windows,runChecks} from '../src/review/structureRun.js';
import {reviewDraft,reviewNotes} from './review-notes.mjs';

export function runSource(root){
  const read=p=>readFileSync(join(root,p));
  const revision=JSON.parse(read('data/alignment-workspace.json')).revision;
  const measurements='data/evidence/structure-run.json';
  if(JSON.parse(read(measurements)).revision!==revision)throw Error('Recheck the structure readings');
  const hash=createHash('sha256');
  for(const path of [measurements,'data/accepted/macro.json','data/accepted/deck-fit.json','data/accepted/wall-m.json',
    'src/review/structureRun.js',...Object.keys(windows).map(key=>'evidence/structure-run/'+key+'.png')]){
    const file=read(path);
    hash.update(path.endsWith('.png')?file:file.toString('utf8').replace(/\r\n/g,'\n'));
  }
  return {revision,scope:releaseIdentity(root,'structure-run',hash.digest('hex'))};
}
export function runHandlers(root){
  const data=join(root,'data');
  const receipt=JSON.parse(readFileSync(join(data,'accepted/structure-run.json')));
  return {draft:reviewDraft(data,'structure-run',()=>runSource(root),{checklist:runChecks,
    accepted:{...receipt,applied:{scope:receipt.scope}},
    validate:e=>e&&typeof e==='object'&&!Array.isArray(e)&&!Object.keys(e).length}),
    notes:reviewNotes(data,'structure-run',Object.keys(windows))};
}