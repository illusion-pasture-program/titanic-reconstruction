import {releaseIdentity} from './calibration-source.mjs';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import {electricSources,electricChecks} from '../src/review/electricBay.js';
import {tunnelSource} from './tunnel-source.mjs';
import {reviewDraft,reviewNotes} from './review-notes.mjs';

export function electricSource(root){
  const read=p=>readFileSync(join(root,p));
  const {revision,scope}=tunnelSource(root);
  if(JSON.parse(read('data/accepted/tunnel-limits.json')).scope!==scope||
    JSON.parse(read('data/evidence/electric-bay.json')).revision!==revision)
    throw Error('Recheck electric measurements');
  const hash=createHash('sha256').update(scope);
  for(const p of ['data/accepted/tunnel-limits.json','src/review/electricView.js','data/evidence/electric-bay.json',
    'src/review/electricBay.js','alignment/published-tunnels.mjs','evidence/structures/windows.json',
    ...Object.values(electricSources).map(s=>'evidence/'+s.path)]){
    const bytes=read(p);hash.update(/\.(png|jpg)$/.test(p)?bytes:bytes.toString('utf8').replace(/\r\n/g,'\n'));
  }
  return {revision,scope:releaseIdentity(root,'electric-bay',hash.digest('hex'))};
}
export function electricHandlers(root){
  const data=join(root,'data'),id='electric-bay';
  const receipt=JSON.parse(readFileSync(join(data,'accepted/electric-bay.json')));
  return {draft:reviewDraft(data,id,()=>electricSource(root),{checklist:electricChecks,
    accepted:{...receipt,applied:{scope:receipt.scope}},
    validate:e=>e&&typeof e==='object'&&!Array.isArray(e)&&!Object.keys(e).length}),
    notes:reviewNotes(data,id,Object.keys(electricSources))};
}