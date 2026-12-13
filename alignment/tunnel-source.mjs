import {releaseIdentity} from './calibration-source.mjs';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import {tunnelSources,tunnelChecks} from '../src/review/tunnelLimits.js';
import {hatchSource} from './hatch-source.mjs';
import {reviewDraft,reviewNotes} from './review-notes.mjs';

export function tunnelSource(root){
  const read=p=>readFileSync(join(root,p));
  const {revision,scope}=hatchSource(root);
  if(JSON.parse(read('data/accepted/hatch-limits.json')).scope!==scope||
    JSON.parse(read('data/evidence/tunnel-limits.json')).revision!==revision)
    throw Error('Recheck tunnel measurements');
  const hash=createHash('sha256').update(scope);
  for(const p of ['data/accepted/hatch-limits.json','src/review/tunnelView.js','data/evidence/tunnel-limits.json',
    'src/review/tunnelLimits.js','alignment/published-hatches.mjs','evidence/structures/windows.json',
    ...Object.values(tunnelSources).map(s=>'evidence/'+s.path)]){
    const bytes=read(p);hash.update(p.endsWith('.png')?bytes:bytes.toString('utf8').replace(/\r\n/g,'\n'));
  }
  return {revision,scope:releaseIdentity(root,'tunnel-limits',hash.digest('hex'))};
}
export function tunnelHandlers(root){
  const data=join(root,'data'),id='tunnel-limits';
  const receipt=JSON.parse(readFileSync(join(data,'accepted/tunnel-limits.json')));
  return {draft:reviewDraft(data,id,()=>tunnelSource(root),{checklist:tunnelChecks,
    accepted:{...receipt,applied:{scope:receipt.scope}},
    validate:e=>e&&typeof e==='object'&&!Array.isArray(e)&&!Object.keys(e).length}),
    notes:reviewNotes(data,id,Object.keys(tunnelSources))};
}