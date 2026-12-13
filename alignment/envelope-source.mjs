import {releaseIdentity} from './calibration-source.mjs';
import {existsSync,readFileSync} from 'node:fs';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import {envelopeChecks,envelopeSources} from '../src/review/envelopeChecks.js';
import {reviewDraft,reviewNotes} from './review-notes.mjs';
import {electricSource} from './electric-source.mjs';

export function envelopeSource(root){
  const {revision,scope}=electricSource(root);
  const hash=createHash('sha256').update(scope);
  const read=p=>readFileSync(join(root,p));
  const report=JSON.parse(read('data/evidence/envelope.json'));
  if(report.revision!==revision||report.scope!==scope)throw Error('Recompile envelope after changing the parent');
  for(const file of ['data/accepted/electric-bay.json','data/accepted/turbine.json','data/accepted/boilers.json',
    'data/evidence/envelope.json','alignment/published-electric.mjs','src/ship/envelope.js','src/ship/shipSections.js',
    'src/review/envelopeChecks.js','tools/compile-envelope.mjs','alignment/deck-fit.mjs',
    ...Object.values(envelopeSources).map(s=>'evidence/'+s.path)]){
    const bytes=read(file);hash.update(file.endsWith('.png')?bytes:bytes.toString('utf8').replace(/\r\n/g,'\n'));
  }
  return {revision,scope:releaseIdentity(root,'envelope',hash.digest('hex'))};
}
// Carry forward only unchanged readings from these exact draft builds.
// The first revision corrected three guides. The second clarified B deck.
export function resumeChecks(before,after,id){
  if(after!=='039123620c5f208a29dcc8fa5e7024a04cc4164a12ae19d4fc36ad23b1dcfa55')return false;
  const first='af19b7de76b20ee7575c12fcbc99e9c1b7da18fdca51a9a146804606a48c403b';
  const corrected='c2627af5f9271aa620f8cc557a84192d9c0f13561b3c44a8500638353abbb1e9';
  if(before===corrected&&['gallery','wings'].includes(id))return true;
  return (before===first||before===corrected)&&
    ['wall','apron','seam','entrance','terrace','boatEnd'].includes(id);
}
export function publishedEnvelope(file,base){
  if(!existsSync(file))return null;
  const r=JSON.parse(readFileSync(file));
  if(r.status!=='approved'||r.scope!==base.scope||r.revision!==base.revision||
    r.approval?.unit!=='envelope'||r.approval.scope!==r.scope||r.approval.revision!==r.revision||
    r.version!==r.approval.draftVersion+1||!envelopeChecks.every(q=>r.confirmed?.includes(q.id)))return null;
  return {...r,promoted:true};
}
export function approvedEnvelope(root){
  const file=join(root,'data/accepted/envelope.json');
  if(!existsSync(file))return null;
  let base;
  try{base=envelopeSource(root);}catch(e){
    if(e.message!=='Recompile envelope after changing the parent')throw e;
    return null;
  }
  return publishedEnvelope(file,base);
}
export function envelopeHandlers(root,changed){
  const data=join(root,'data'),id='envelope';
  return {draft:reviewDraft(data,id,()=>envelopeSource(root),{checklist:envelopeChecks,resumeChecks,
    publication:{file:join(data,'accepted/envelope.json'),read:publishedEnvelope,changed},
    validate:e=>e&&typeof e==='object'&&!Array.isArray(e)&&!Object.keys(e).length}),
    notes:reviewNotes(data,id,Object.keys(envelopeSources))};
}
