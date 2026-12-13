import {releaseIdentity} from './calibration-source.mjs';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import {bankSources,bankChecks} from '../src/review/forwardBank.js';
import {junctionSource} from './junction-source.mjs';
import {reviewDraft,reviewNotes} from './review-notes.mjs';

export function bankSource(root){
  const read=p=>readFileSync(join(root,p));
  const {revision,scope}=junctionSource(root);
  if(JSON.parse(read('data/accepted/stair-junctions.json')).scope!==scope||
    JSON.parse(read('data/evidence/forward-bank.json')).revision!==revision)
    throw Error('Recheck stair measurements');
  const hash=createHash('sha256').update(scope);
  for(const p of ['data/accepted/stair-junctions.json','data/accepted/forward-third.json','data/accepted/forward-hatches.json','data/evidence/forward-bank.json',
    'src/review/forwardBank.js','alignment/published-junctions.mjs','evidence/structures/windows.json',
    ...Object.values(bankSources).map(s=>'evidence/'+s.path)]){
    const bytes=read(p);hash.update(p.endsWith('.png')?bytes:bytes.toString('utf8').replace(/\r\n/g,'\n'));
  }
  return {revision,scope:releaseIdentity(root,'forward-bank',hash.digest('hex'))};
}
export function bankHandlers(root){
  const data=join(root,'data'),id='forward-bank';
  const receipt=JSON.parse(readFileSync(join(data,'accepted/forward-bank.json')));
  return {draft:reviewDraft(data,id,()=>bankSource(root),{checklist:bankChecks,
    accepted:{...receipt,applied:{scope:receipt.scope}},
    validate:e=>e&&typeof e==='object'&&!Array.isArray(e)&&!Object.keys(e).length}),
    notes:reviewNotes(data,id,Object.keys(bankSources))};
}