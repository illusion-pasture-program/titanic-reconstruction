import {releaseIdentity} from './calibration-source.mjs';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import {hatchSources,hatchChecks} from '../src/review/hatchLimits.js';
import {bankSource} from './bank-source.mjs';
import {reviewDraft,reviewNotes} from './review-notes.mjs';

export function hatchSource(root){
  const read=p=>readFileSync(join(root,p));
  const {revision,scope}=bankSource(root);
  if(JSON.parse(read('data/accepted/forward-bank.json')).scope!==scope||
    JSON.parse(read('data/evidence/hatch-limits.json')).revision!==revision)
    throw Error('Recheck hatch measurements');
  const hash=createHash('sha256').update(scope);
  for(const p of ['data/accepted/forward-bank.json','data/accepted/wing-hatches.json','src/ship/hatchAccess.js','src/ship/swingDoor.js','src/ship/relativeLayout.js','data/evidence/hatch-limits.json',
    'src/review/hatchLimits.js','alignment/published-bank.mjs','evidence/structures/windows.json',
    ...Object.values(hatchSources).map(s=>'evidence/'+s.path)]){
    const bytes=read(p);hash.update(p.endsWith('.png')?bytes:bytes.toString('utf8').replace(/\r\n/g,'\n'));
  }
  return {revision,scope:releaseIdentity(root,'hatch-limits',hash.digest('hex'))};
}
export function hatchHandlers(root){
  const data=join(root,'data'),id='hatch-limits';
  const receipt=JSON.parse(readFileSync(join(data,'accepted/hatch-limits.json')));
  return {draft:reviewDraft(data,id,()=>hatchSource(root),{checklist:hatchChecks,
    accepted:{...receipt,applied:{scope:receipt.scope}},
    validate:e=>e&&typeof e==='object'&&!Array.isArray(e)&&!Object.keys(e).length}),
    notes:reviewNotes(data,id,Object.keys(hatchSources))};
}