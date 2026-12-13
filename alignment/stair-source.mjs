import {reviewIdentity} from './calibration-source.mjs';
import {readFileSync,existsSync} from 'node:fs';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import {stairReferences} from './master.mjs';
import {validStairs,stairChecks} from '../src/ship/stairAnchors.js';

// Sign the exact workspace at the decision. Separately identify the source
// drawings, rules, and parent marks so unrelated annotations can accumulate.
export function stairSource(root){
  const read=name=>readFileSync(join(root,name));
  const workspace=read('data/alignment-workspace.json');
  const state=JSON.parse(workspace),hash=createHash('sha256');
  hash.update(stairReferences(state));
  const manifest='evidence/stairs/windows.json';
  for(const path of [manifest,'alignment/nara.json','evidence/plans/index.json','data/evidence/plan-registration.json',
    ...['master','registration','geometry','network','shared-walls','deck-datum'].map(k=>'alignment/'+k+'.mjs'),
    ...['stairAnchors','stairMesh','shipDef','hull','hullSections'].map(k=>'src/ship/'+k+'.js')]){
    hash.update(read(path).toString('utf8').replace(/\r\n/g,'\n'));
  }
  for(const key of Object.keys(JSON.parse(read(manifest))))hash.update(read('evidence/stairs/'+key+'.png'));
  const basis=reviewIdentity(root,'stairs',hash.digest('hex'));
  return {revision:state.revision,basis,scope:createHash('sha256').update(workspace).update(basis).digest('hex')};
}

export function publishedStairs(file,base){
  if(!existsSync(file))return null;
  const r=JSON.parse(readFileSync(file,'utf8'));
  if(r.status!=='approved'||r.basis!==base.basis||r.approval?.unit!=='stairs'||r.approval.scope!==r.scope||
     !validStairs(r.edits)||!stairChecks.every(c=>r.confirmed.includes(c.id)))return null;
  return {...r,...base,promoted:true};
}

export function approvedStairs(root){
  return publishedStairs(join(root,'data/accepted/stairs.json'),stairSource(root));
}
