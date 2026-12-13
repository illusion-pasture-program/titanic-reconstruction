import {releaseIdentity} from './calibration-source.mjs';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import {questions,sections,wallSection} from '../src/ship/wallM.js';
import {reviewDraft,reviewNotes} from './review-notes.mjs';

export function wallSource(root){
  const read=p=>readFileSync(join(root,p));
  const revision=JSON.parse(read('data/alignment-workspace.json')).revision;
  const hash=createHash('sha256').update(JSON.stringify(wallSection()));
  for(const path of ['data/accepted/macro.json','data/accepted/deck-fit.json','src/ship/wallM.js',
    'alignment/profile-datum.mjs','src/ship/shipDef.js','src/ship/structures.js',
    ...Object.keys(sections).map(key=>'evidence/wall-m/'+key+'.png')]){
    const file=read(path);hash.update(path.endsWith('.png')?file:file.toString('utf8').replace(/\r\n/g,'\n'));
  }
  return {revision,scope:releaseIdentity(root,'wall-m',hash.digest('hex'))};
}
export function wallHandlers(root){
  const data=join(root,'data');
  const receipt=JSON.parse(readFileSync(join(data,'accepted/wall-m.json')));
  return {draft:reviewDraft(data,'wall-m',()=>wallSource(root),{checklist:questions,
    accepted:{...receipt,applied:{scope:receipt.scope}},
    validate:e=>e&&typeof e==='object'&&!Array.isArray(e)&&!Object.keys(e).length}),
    notes:reviewNotes(data,'wall-m',Object.keys(sections))};
}