import {reviewIdentity} from './calibration-source.mjs';
import {mkdirSync,readFileSync,existsSync,writeFileSync,renameSync} from 'node:fs';
import {join,dirname} from 'node:path';
import {randomUUID,createHash} from 'node:crypto';
import {path as checklist} from '../src/review/checks.js';

// Separate append-only notebook. A second review tab cannot replace earlier feedback.
export function reviewNotes(data,unit,sheets=[]){
  const dir=join(data,'reviews'),file=join(dir,unit+'.json');
  const load=()=>existsSync(file)?JSON.parse(readFileSync(file,'utf8')):[];
  return async(req,res)=>{
    const send=(status,data)=>{
      res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store'});
      res.end(JSON.stringify(data));
    };
    try{
      if(req.method==='GET')return send(200,load());
      if(req.method!=='POST')return send(405,{error:'Use GET or POST'});
      let body='';
      for await(const chunk of req){body+=chunk;if(body.length>32000)return send(413,{error:'Note too large'});}
      const {revision,deck,view,point,text,raw}=JSON.parse(body);
      const ui=view==='ui';
      const photo=unit==='machinery'&&deck==='fig46';
      const sheet=sheets.includes(deck)||unit==='firemen'&&['D','E','F','G','orlop','lowerOrlop','tankTop','profile','profileIII'].includes(deck)||['stairs','aft-stairs'].includes(unit)&&['boat','A','B','C','D','E','F','nara-boat','nara-a','nara-b','nara-c','profile'].includes(deck)||['D','E','F','G'].includes(deck)||unit==='boilers'&&deck==='C'||
        unit==='machinery'&&['boilerElev','boilerPlan'].includes(deck);
      const validView=ui?deck===null&&point===null:
        photo?(view==='photo'&&point===null||view==='model'&&point!==null):
        sheet&&['plan','profile','model'].includes(view);
      const pixel=photo?view==='photo':['plan','profile'].includes(view)&&point;
      if(!Number.isInteger(revision)||!validView||
        (raw!==undefined&&!(pixel&&Array.isArray(raw)&&raw.length===2&&raw.every(Number.isFinite)))||
        typeof text!=='string'||!text.trim()||text.length>2000||
        !(point===null||(Array.isArray(point)&&point.length===3&&point.every(Number.isFinite))))
        return send(400,{error:'Invalid note'});
      const notes=load();
      notes.push({id:randomUUID(),at:new Date().toISOString(),revision,deck,view,point,raw,text:text.trim()});
      mkdirSync(dir,{recursive:true});
      const tmp=file+'.'+randomUUID()+'.tmp';
      writeFileSync(tmp,JSON.stringify(notes,null,2));
      renameSync(tmp,file);
      send(200,notes);
    }catch(e){send(500,{error:'Could not read or save review notes'});}
  };
}
// Bind a decision to the inputs, registration, geometry rules and checklist.
// Layout and notebook changes do not change the object under review.
export function engineRoomSource(root){
  const read=file=>readFileSync(join(root,file));
  const hash=createHash('sha256');
  const workspace=read('data/alignment-workspace.json');
  hash.update(workspace);
  for(const file of ['evidence/plans/index.json','data/evidence/plan-registration.json','data/evidence/engine-note-positions.json',
    ...['D','E','F','G','profile'].map(d=>'evidence/plans/'+d+'.jpg'),
    ...['deck-datum','geometry','network','registration','shared-walls','alignment-store'].map(f=>'alignment/'+f+'.mjs'),
    ...['shipDef','fromMarks','alignedFootprints','hull','hullSections','structures','deckBay','reviewEdges'].map(f=>'src/ship/'+f+'.js'),
    'src/review/checks.js']){
    const bytes=read(file);
    hash.update(file.endsWith('.jpg')?bytes:bytes.toString('utf8').replace(/\r\n/g,'\n'));
  }
  return {revision:JSON.parse(workspace).revision,scope:reviewIdentity(root,'engine-room',hash.digest('hex'))};
}

// Separate from both the canonical workspace and append-only comments.
// Compare versions before replacing a draft so two windows cannot silently race.
export function reviewDraft(data,unit,source,{checklist:questions=checklist,validate,accepted,publication,resumeChecks}={}){
  const required=new Set(questions.map(c=>c.id));
  const dir=join(data,'reviews'),file=join(dir,unit+'-draft.json');
  // A committed approval keeps its original identity. Its promoted workspace
  // is recognized only for the exact recorded build and receipt.
  const load=base=>{
    const restore=r=>publication?.resumeDraft&&r?.status==='draft'&&r.basis===base.basis?{...r,...base}:r;
    const stored=restore(existsSync(file)?JSON.parse(readFileSync(file,'utf8')):null);
    if(publication&&existsSync(publication.file)){
      const decision=JSON.parse(readFileSync(publication.file,'utf8'));
      if(!stored||decision.version>=stored.version){
        const active=publication.read(publication.file,base);
        if(active)return active;
        if(publication.resumeDraft&&decision.status==='approved')return {version:decision.version};
        return restore(decision);
      }
    }
    if(accepted?.applied.scope===base.scope&&(!stored||
      (stored.status==='approved'&&stored.scope===accepted.scope&&stored.version===accepted.version))){
      const {links,applied,...receipt}=accepted;
      return {...receipt,...base,promoted:true};
    }
    return stored??{version:0};
  };
  const valid=edits=>edits&&typeof edits==='object'&&!Array.isArray(edits)&&
    Object.entries(edits).every(([d,row])=>['D','E','F','G'].includes(d)&&
      row&&typeof row==='object'&&!Array.isArray(row)&&Object.entries(row).every(([k,x])=>
        Number.isFinite(x)&&(k==='width'?x>=.5&&x<=12:k==='aft'?d==='D'&&x>=82&&x<=102:
          ['L','K','port','starboard'].includes(k)&&Math.abs(x)<=1)));
  return async(req,res)=>{
    const send=(code,obj)=>{
      res.writeHead(code,{'Content-Type':'application/json','Cache-Control':'no-store'});
      res.end(JSON.stringify(obj));
    };
    try{
      if(req.method==='GET'){
        const base=source(),stored=load(base);
        if(stored.revision!==base.revision||stored.scope!==base.scope){
          const ids=stored.status==='draft'&&stored.revision===base.revision&&resumeChecks?
            stored.confirmed.filter(id=>required.has(id)&&resumeChecks(stored.scope,base.scope,id)):[];
          return send(200,{...base,version:stored.version,status:'draft',confirmed:ids,edits:{}});
        }
        return send(200,stored);
      }
      if(!['PUT','POST'].includes(req.method))return send(405,{error:'Use GET, PUT or POST'});
      let body='';
      for await(const chunk of req){body+=chunk;if(body.length>(publication||['stairs','aft-stairs','firemen'].includes(unit)?24000:8000))return send(413,{});}
      let request;
      try{request=JSON.parse(body);}catch{return send(400,{error:'Invalid JSON'});}
      const {version,revision,scope,edits,confirmed=[],action}=request??{};
      const base=source(),stored=load(base);
      if(unit==='firemen'&&!base.parentVersion)return send(409,{error:'Review 07 must be approved first.'});
      if(unit==='aft-stairs'&&!base.parentVersion)return send(409,{error:'Review 06 must be approved first.'});
      if(version!==stored.version||revision!==base.revision||scope!==base.scope)
        return send(409,{error:'Review changed. Reload to see the latest version.'});
      const same=stored.scope===scope&&stored.revision===revision;
      let next;
      if(req.method==='PUT'){
        if(same&&stored.status==='approved')return send(409,{error:'Reopen the review before editing.'});
        if(!(validate??valid)(edits)||!Array.isArray(confirmed)||confirmed.length>required.size||
          !confirmed.every(id=>required.has(id)))return send(400,{error:'Invalid draft'});
        next={...base,version:version+1,status:'draft',edits,confirmed:[...new Set(confirmed)]};
      }else{
        // Approval acts only on the exact, already persisted draft. The client
        // cannot send new edits or a set of answers with an approval request.
        if(!same||!['approve','reopen'].includes(action))return send(400,{error:'Invalid decision'});
        if(action==='approve'){
          if(stored.status!=='draft'||!questions.every(c=>stored.confirmed.includes(c.id)))
            return send(409,{error:'Confirm every question on the saved draft first.'});
          next={...stored,version:version+1,status:'approved',
            approval:{unit,revision,scope,draftVersion:version,approvedAt:new Date().toISOString()}};
        }else{
          if(stored.status!=='approved')return send(409,{error:'Review is already open.'});
          next={...stored,version:version+1,status:'draft'};
          delete next.approval;delete next.promoted;
        }
      }
      // The decision itself is the persistent master record. Approval and
      // withdrawal each need just one atomic write, separate from local edits.
      const publish=publication&&req.method==='POST';
      const destination=publish?publication.file:file;
      mkdirSync(dirname(destination),{recursive:true});
      const tmp=destination+'.'+randomUUID()+'.tmp';
      writeFileSync(tmp,JSON.stringify(next,null,2));
      renameSync(tmp,destination);
      if(publish)publication.changed?.();
      send(200,next);
    }catch{send(500,{error:'Could not read or save draft'});}
  };
}
