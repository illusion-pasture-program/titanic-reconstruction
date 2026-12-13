import {releaseIdentity} from './calibration-source.mjs';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import {edgeChecks,edgeWindows} from '../src/review/fEdges.js';
import {runSource} from './structure-run-source.mjs';
import {reviewDraft,reviewNotes} from './review-notes.mjs';

export function edgeSource(root){
  const read=p=>readFileSync(join(root,p));
  const {revision,scope}=runSource(root);
  if(JSON.parse(read('data/accepted/structure-run.json')).scope!==scope||
    JSON.parse(read('data/evidence/f-edges.json')).revision!==revision)throw Error('Recheck F sources');
  const hash=createHash('sha256').update(scope);
  for(const p of ['data/accepted/structure-run.json','data/accepted/structure-run-notes.json','data/accepted/stairs.json',
    'data/evidence/f-edges.json','src/review/fEdges.js','alignment/live-alignment.mjs',
    ...Object.keys(edgeWindows).map(k=>'evidence/f-edges/'+k+'.png')]){
    const bytes=read(p);hash.update(p.endsWith('.png')?bytes:bytes.toString('utf8').replace(/\r\n/g,'\n'));
  }
  return {revision,scope:releaseIdentity(root,'f-edges',hash.digest('hex'))};
}
export function edgeHandlers(root){
  const data=join(root,'data'),id='f-edges';
  const receipt=JSON.parse(readFileSync(join(data,'accepted/f-edges.json')));
  return {draft:reviewDraft(data,id,()=>edgeSource(root),{checklist:edgeChecks,
    accepted:{...receipt,applied:{scope:receipt.scope}},
    validate:e=>e&&typeof e==='object'&&!Array.isArray(e)&&!Object.keys(e).length}),
    notes:reviewNotes(data,id,Object.keys(edgeWindows))};
}