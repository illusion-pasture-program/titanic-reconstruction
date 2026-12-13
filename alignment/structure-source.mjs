import {reviewIdentity} from './calibration-source.mjs';
import {createHash} from 'node:crypto';
import {readFileSync,existsSync,statSync} from 'node:fs';
import {join} from 'node:path';
import {reviews,ids,windowsFor} from '../src/ship/structureReviews.js';
import {solve} from './network.mjs';
import {structureParts} from '../src/ship/structureMesh.js';
import {structureModel,schemaFor} from '../src/ship/structureModel.js';
import {validStructure} from './structure-master.mjs';
import {reviewDraft,reviewNotes} from './review-notes.mjs';

const cache=new Map();
function digest(path){
  const {mtimeMs,size}=statSync(path),old=cache.get(path);
  if(old?.time===mtimeMs&&old.size===size)return old.hash;
  const hash=createHash('sha256').update(readFileSync(path)).digest('hex');
  cache.set(path,{time:mtimeMs,size,hash});return hash;
}
// Fingerprint what this group actually builds. A code correction to the
// stern must not invalidate every hatch that uses the same mesh module.
const signatures=new Map();
let catalogue;
function signature(root,id,state,workspaceHash){
  const cacheKey=root+'|'+id,old=signatures.get(cacheKey);
  if(old?.workspaceHash===workspaceHash)return old.digest;
  let fit={};
  if(reviews[id].kind==='cargo'){
    if(catalogue?.workspaceHash!==workspaceHash){
      const read=p=>JSON.parse(readFileSync(join(root,p))).plans;
      const plans=read('evidence/plans/index.json'),reg=read('data/evidence/plan-registration.json');
      for(const [d,p] of Object.entries(plans)){
        const [lo,hi]=reg[d].yRange??[-16,16];
        p.height=Math.round((hi-lo)*p.pxPerM);
      }
      Object.assign(plans,read('alignment/nara.json'));
      catalogue={workspaceHash,fit:solve(plans,state.observations,state.sharedWalls)};
    }
    fit=catalogue.fit;
  }
  const hash=createHash('sha256');
  if(!Object.keys(reviews[id].sides??{}).every(k=>fit.consensus['No. '+k[1]+' hatch']?.x))return 'missing';
  const m=structureModel(fit,id);
  hash.update(JSON.stringify(m,(_,v)=>typeof v==='number'?+v.toFixed(6):v));
  structureParts(m,(g,kind)=>{
    hash.update(kind);
    hash.update(Buffer.from(g.attributes.position.array.buffer));
    g.dispose();
  });
  const digest=hash.digest('hex');
  signatures.set(cacheKey,{workspaceHash,digest});
  return digest;
}
// Key a decision to its own evidence and inputs only. No sibling decision,
// edit, note, unrelated crop or queue order participates in its identity.
export function structureSource(root,id){
  const r=reviews[id],workspace=readFileSync(join(root,'data/alignment-workspace.json'));
  const state=JSON.parse(workspace),{observations,sharedWalls=[],revision}=state;
  const marks=observations.filter(o=>Object.keys(r.sides??{}).some(k=>o.feature==='No. '+k[1]+' hatch'));
  const used=new Set(marks.map(o=>o.id));
  const links=sharedWalls.filter(l=>used.has(l.a.id)||used.has(l.b.id));
  const folder=join(root,'evidence/structures');
  const origins=JSON.parse(readFileSync(join(folder,'windows.json')));
  const windows=windowsFor(r).map(k=>[k,origins[k],digest(join(folder,k+'.png'))]);
  const hash=createHash('sha256').update(JSON.stringify([id,r,schemaFor(id),marks,links,windows]));
  const revisionKey=createHash('sha256').update(workspace).digest('hex');
  hash.update(signature(root,id,state,revisionKey));
  for(const file of ['alignment/structure-master.mjs','data/evidence/plan-registration.json']){
    hash.update(readFileSync(join(root,file),'utf8').replace(/\r\n/g,'\n'));
  }
  const basis=reviewIdentity(root,id,hash.digest('hex'));
  return {revision,basis,scope:createHash('sha256').update(workspace).update(basis).digest('hex')};
}
export function publishedStructure(id,file,base){
  if(!existsSync(file))return null;
  const r=JSON.parse(readFileSync(file));
  if(r.status!=='approved'||r.basis!==base.basis||r.approval?.unit!==id||r.approval.scope!==r.scope||
    r.version!==r.approval.draftVersion+1||!validStructure(id,r.edits)||
    !reviews[id].path.every(c=>r.confirmed?.includes(c.id)))return null;
  return {...r,...base,promoted:true};
}
export function approvedStructures(root){
  const receipts={};
  for(const id of ids){
    const file=join(root,'data/accepted',id+'.json');
    if(!existsSync(file))continue;
    const r=publishedStructure(id,file,structureSource(root,id));
    if(r)receipts[id]=r;
  }
  return receipts;
}
export function structureHandlers(root,data,id,changed){
  const file=join(data,'accepted',id+'.json');
  return {
    notes:reviewNotes(data,id,reviews[id].sheets),
    draft:reviewDraft(data,id,()=>structureSource(root,id),{
      checklist:reviews[id].path,validate:edits=>validStructure(id,edits),
      publication:{file,resumeDraft:true,read:(path,base)=>publishedStructure(id,path,base),changed}
    })
  };
}
