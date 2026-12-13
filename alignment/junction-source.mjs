import {releaseIdentity} from './calibration-source.mjs';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import {junctionSources,junctionChecks} from '../src/review/stairJunctions.js';
import {edgeSource} from './f-edges-source.mjs';
import {reviewDraft,reviewNotes} from './review-notes.mjs';

export function junctionSource(root){
  const read=p=>readFileSync(join(root,p));
  const {revision,scope}=edgeSource(root);
  if(JSON.parse(read('data/accepted/f-edges.json')).scope!==scope||
    JSON.parse(read('data/evidence/stair-junctions.json')).revision!==revision)
    throw Error('Recheck stair measurements');
  const hash=createHash('sha256').update(scope);
  for(const p of ['data/accepted/f-edges.json','data/accepted/aft-stairs.json','data/evidence/stair-junctions.json',
    'src/review/stairJunctions.js','alignment/published-edges.mjs','evidence/aft-stairs/windows.json','evidence/stairs/windows.json',
    ...Object.values(junctionSources).map(s=>'evidence/'+s.path)]){
    const bytes=read(p);hash.update(p.endsWith('.png')?bytes:bytes.toString('utf8').replace(/\r\n/g,'\n'));
  }
  return {revision,scope:releaseIdentity(root,'stair-junctions',hash.digest('hex'))};
}
export function junctionHandlers(root){
  const data=join(root,'data'),id='stair-junctions';
  const receipt=JSON.parse(readFileSync(join(data,'accepted/stair-junctions.json')));
  return {draft:reviewDraft(data,id,()=>junctionSource(root),{checklist:junctionChecks,
    accepted:{...receipt,applied:{scope:receipt.scope}},
    validate:e=>e&&typeof e==='object'&&!Array.isArray(e)&&!Object.keys(e).length}),
    notes:reviewNotes(data,id,Object.keys(junctionSources))};
}