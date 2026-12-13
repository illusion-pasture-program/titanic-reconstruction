import {releaseIdentity} from './calibration-source.mjs';
import {readFileSync,existsSync} from 'node:fs';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import {fireReferences} from './fire-master.mjs';
import {aftSource,publishedAft} from './aft-source.mjs';
import {checks} from '../src/ship/fireRoute.js';
import {validFire} from './fire-master.mjs';

export function fireSource(root){
  const read=name=>readFileSync(join(root,name));
  const workspace=read('data/alignment-workspace.json'),state=JSON.parse(workspace);
  const parent=aftSource(root);
  const receipt=publishedAft(join(root,'data/accepted/aft-stairs.json'),parent);
  const hash=createHash('sha256').update(parent.basis);
  hash.update(JSON.stringify([receipt?.approval,receipt?.edits]));
  hash.update(fireReferences(state));
  const manifest='evidence/firemen/windows.json';
  for(const path of [manifest,'alignment/fire-master.mjs','src/ship/fireRoute.js','src/ship/fireMesh.js','src/ship/structures.js']){
    hash.update(read(path).toString('utf8').replace(/\r\n/g,'\n'));
  }
  for(const key of Object.keys(JSON.parse(read(manifest))))hash.update(read('evidence/firemen/'+key+'.png'));
  const basis=releaseIdentity(root,'firemen',hash.digest('hex'));
  return {revision:state.revision,parentVersion:receipt?.version??null,basis,
    scope:createHash('sha256').update(workspace).update(basis).digest('hex')};
}
export function publishedFire(file,base){
  if(!base.parentVersion||!existsSync(file))return null;
  const r=JSON.parse(readFileSync(file,'utf8'));
  if(r.status!=='approved'||r.basis!==base.basis||r.approval?.unit!=='firemen'||r.approval.scope!==r.scope||
    !validFire(r.edits)||!checks.every(c=>r.confirmed.includes(c.id)))return null;
  return {...r,...base,promoted:true};
}
export function approvedFire(root){
  return publishedFire(join(root,'data/accepted/firemen.json'),fireSource(root));
}
