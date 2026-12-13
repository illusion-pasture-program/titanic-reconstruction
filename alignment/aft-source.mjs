import {releaseIdentity} from './calibration-source.mjs';
import {readFileSync,existsSync} from 'node:fs';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import {aftReferences} from './aft-master.mjs';
import {stairSource,publishedStairs} from './stair-source.mjs';
import {validStairs,stairChecks} from '../src/ship/aftStairs.js';

export function aftSource(root){
  const read=name=>readFileSync(join(root,name));
  const workspace=read('data/alignment-workspace.json'),state=JSON.parse(workspace);
  const parent=stairSource(root);
  const receipt=publishedStairs(join(root,'data/accepted/stairs.json'),parent);
  const hash=createHash('sha256').update(parent.basis);
  hash.update(JSON.stringify([receipt?.approval,receipt?.edits]));
  hash.update(aftReferences(state));
  const manifest='evidence/aft-stairs/windows.json';
  for(const path of [manifest,'alignment/aft-master.mjs','src/ship/aftStairs.js']){
    hash.update(read(path).toString('utf8').replace(/\r\n/g,'\n'));
  }
  for(const key of Object.keys(JSON.parse(read(manifest))))hash.update(read('evidence/aft-stairs/'+key+'.png'));
  const basis=releaseIdentity(root,'aft-stairs',hash.digest('hex'));
  return {revision:state.revision,parentVersion:receipt?.version??null,basis,
    scope:createHash('sha256').update(workspace).update(basis).digest('hex')};
}
export function publishedAft(file,base){
  if(!base.parentVersion||!existsSync(file))return null;
  const r=JSON.parse(readFileSync(file,'utf8'));
  if(r.status!=='approved'||r.basis!==base.basis||r.approval?.unit!=='aft-stairs'||r.approval.scope!==r.scope||
    !validStairs(r.edits)||!stairChecks.every(c=>r.confirmed.includes(c.id)))return null;
  return {...r,...base,promoted:true};
}
export function approvedAft(root){
  return publishedAft(join(root,'data/accepted/aft-stairs.json'),aftSource(root));
}
