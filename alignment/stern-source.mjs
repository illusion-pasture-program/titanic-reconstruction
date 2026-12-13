import {checks,references} from '../src/ship/rudderFit.js';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import {reviewNotes,reviewDraft} from './review-notes.mjs';
import {stages} from '../src/ship/sternStudy.js';

export function sternSource(root){
  const hash=createHash('sha256');
  const workspace=JSON.parse(readFileSync(join(root,'data/alignment-workspace.json')));
  const tips={};
  for(const key of ['profile','profileIII']){
    const mark=workspace.observations.find(o=>o.deck===key&&!o.hold&&o.feature==='aftmost point of the hull');
    if(!mark)throw Error('Missing stern mark on '+key);
    tips[key]=mark.points[0];
  }
  hash.update(JSON.stringify(tips));
  for(const name of ['src/ship/sternStudy.js','src/ship/sternReadings.js','src/ship/hull.js',
    'src/ship/shipDef.js','alignment/profile-datum.mjs','data/accepted/macro.json',
    'evidence/stern/profile.png','evidence/stern/profileIII.png',
    'src/ship/sternPhoto.js','src/ship/rudder.js','evidence/stern/elevation.svg','evidence/stern/launch.svg']){
    const data=readFileSync(join(root,name));
    hash.update(/\.(png|jpg)$/.test(name)?data:data.toString('utf8').replace(/\r\n/g,'\n'));
  }
  return {revision:workspace.revision,scope:hash.digest('hex'),tips};
}
export function sternHandlers(root){
  const data=join(root,'data'),unit='stern-study';
  return {
    notes:reviewNotes(data,unit,['profile','profileIII','book']),
    draft:reviewDraft(data,unit,()=>sternSource(root),{
      accepted:JSON.parse(readFileSync(join(data,'accepted',unit+'.json'),'utf8')),
      checklist:stages,validate:e=>e&&typeof e==='object'&&!Array.isArray(e)&&!Object.keys(e).length
    })
  };
}

export function fitSource(root){
  const {scope,revision}=sternSource(root);
  const hash=createHash('sha256').update(scope);
  for(const path of ['src/ship/rudder.js','src/ship/rudderFit.js','src/ship/rudderFitMesh.js',
    'data/accepted/stern-study.json',...Object.values(references).map(r=>r[1].slice(1)),
    'evidence/magazine/pages/p0216.jpg','evidence/magazine/figures/p0213_fig_17.jpg']){
    const bytes=readFileSync(join(root,path));
    hash.update(path.endsWith('.jpg')?bytes:bytes.toString('utf8').replace(/\r\n/g,'\n'));
  }
  return {revision,scope:hash.digest('hex')};
}
export function fitHandlers(root){
  const data=join(root,'data'),unit='rudder-fit';
  return {
    notes:reviewNotes(data,unit,Object.keys(references)),
    draft:reviewDraft(data,unit,()=>fitSource(root),{
      checklist:checks,validate:v=>v&&typeof v==='object'&&!Array.isArray(v)&&!Object.keys(v).length
    })
  };
}
