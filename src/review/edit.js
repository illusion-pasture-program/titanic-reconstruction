import {turbineDrag} from '../ship/turbine.js';
import {rawPoint,reviewEdges} from '../ship/reviewEdges.js';

import {meshMap,registerSheet} from '../../alignment/registration.mjs';
import {mapping} from '../../alignment/network.mjs';
import {deckZ} from '../ship/hull.js';
import {pantryLayout} from '../ship/pantry.js';
const $=id=>document.getElementById(id);
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
export async function editSession(bay,state,unit){
  const galley=unit==='galley';
  const url='/api/review-draft/'+unit;
  const {revision,plans}=state;
  const edges=bay.stairs??bay.boilers??bay.turbine??reviewEdges(bay,plans);
  const response=await fetch(url);
  if(!response.ok)throw Error('Could not load the review draft.');
  const saved=await response.json();
  if(saved.revision!==revision)throw Error('Drawings changed. Reload this review.');
  const {scope}=saved;
  let {version,edits,approval}=saved;
  let notify=()=>{},busy=false;
  const confirmed=new Set(saved.confirmed);
  const answered=c=>confirmed.has(c.id);
  function answer(c){
    if(approval||busy)return;
    if(answered(c))confirmed.delete(c.id);else confirmed.add(c.id);
    save();
  }
  const history={},current=r=>edits[r.deck]??{};
  for(const r of bay.rows){
    if(!bay.boilers||edits[r.deck])edges.apply(r,galley?{}:current(r));
  }
  if(galley){
    bay.partition=pantryLayout(bay,plans.D);
    bay.partition.apply(edits.D);
  }
  function apply(r,next,register=false){
    if(galley)bay.partition.apply(next);
    else edges.apply(r,next,register);
  }
  let enabled=false,gesture,pending=Promise.resolve(),dirty=false;
  const message=(s,error=false)=>{
    $('saved').classList.toggle('error',error);
    $('saved').textContent=s;
  };
  message(approval?'Review approved · Editing locked':confirmed.size?'Draft loaded · Original marks intact':'Edits save as a separate draft');
  let latest;
  function save(){
    const snapshot=latest={revision,scope,edits,confirmed:[...confirmed]};
    dirty=true;
    message('Saving draft…');notify();
    pending=pending.then(async()=>{
      const res=await fetch(url,{method:'PUT',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({version,...snapshot})});
      if(!res.ok)throw Error(res.status===409?'Draft changed elsewhere. Reload before editing.':'Draft unsaved');
      version=(await res.json()).version;
      if(snapshot===latest){dirty=false;message('Draft saved · Original marks intact');}
    }).catch(e=>message(e.message+' · Unsaved',true)).finally(()=>notify());
  }
  async function decide(action){
    if(busy||dirty||gesture)throw Error('Finish saving the current edits first.');
    busy=true;notify();
    try{
      const res=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({version,revision,scope,action})});
      const result=await res.json();
      if(!res.ok)throw Error(result.error||'Decision failed. Reload to check the review.');
      version=result.version;
      approval=result.approval;
      message(approval?'Review approved · Editing locked':'Review reopened · Draft saved');
    }finally{busy=false;notify();}
  }
  window.addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue='';}});
  function connect(getRow,refresh,model,redraw,checksFor){
    // A reviewer can switch pairs without leaving the deck. Undo and reset
    // should restore only the openings currently being reviewed.
    const stack=r=>history[r.deck+(bay.boilers?.group.n??'')]??=[];
    function subset(r,selected){
      const n=bay.boilers?.group.n;
      return Object.fromEntries(Object.entries(current(r)).filter(([key])=>
        (!n||key.startsWith(String(n)))===selected));
    }
    function commit(row,next,undo=false){
      if(approval||busy)return;
      const previous=current(row);
      const register=['L','K','port','starboard'].some(k=>next[k]!==previous[k]);
      apply(row,next,register);
      if(!undo)stack(row).push(subset(row,true));
      // Reopen only the checks that depend on a moved edge.
      for(const check of checksFor(row)){
        if(check.depends.some(k=>next[k]!==previous[k]))confirmed.delete(check.id);
      }
      edits={...edits,[row.deck]:next};
      gesture=null;
      model.rebuild();
      redraw(register?row.deck:null);
      save();
    }
    $('undo').onclick=()=>{
      const r=getRow(),prior=stack(r).pop();
      if(prior)commit(r,{...subset(r,false),...prior},true);
    };
    $('reset').onclick=()=>{
      const r=getRow();
      commit(r,subset(r,false));
    };
    if(bay.boilers){
      $('reset').textContent='Reset pair';
      $('reset').title='Reset only this pair on this deck';
    }
    return {
      active:()=>enabled,
      enable(on){enabled=on&&!approval&&!busy;},
      controls(r){
        $('edit').disabled=!!approval||busy;
        $('undo').disabled=!!approval||busy||!stack(r).length;
        $('reset').disabled=!!approval||busy||!Object.keys(subset(r,true)).length;
        $('edit').textContent=enabled?'Done editing':'Edit edges';
        $('edit').setAttribute('aria-pressed',String(enabled));
        $('hint').textContent=bay.boilers&&enabled?'Drag edges up to 65 cm · Shared walls stay fixed':bay.turbine&&enabled?(r.deck==='D'?'Drag the corner · Edit shared edges on E':'Drag amber handles · Width stays centered'):galley&&enabled?'Drag a handle · Shared ends move together · ±65 cm':enabled?'Amber reshapes opening · Green aligns ink on release':'Space hides overlay · Scroll to zoom';
      },
      begin(){
        const row=getRow();
        gesture={row,next:{...current(row)}};
      },
      preview(edge,to){
        const {row,next}=gesture;
        if(bay.boilers){
          const value=edge.axis?to[1]*Math.sign(edge.at[1]):to[0];
          next[edge.key]=clamp(value-edge.base,-.65,.65);
        }else if(bay.turbine)next[edge.key]=turbineDrag(row,edge,to);
        else if(galley){
          const delta=to[edge.axis]-bay.partition.values[edge.key];
          next[edge.key]=clamp(delta,-.65,.65);
        }else if(edge.key==='width')next.width=clamp(to[1]*Math.sign(edge.at[1]),.5,12);
        else next.aft=clamp(to[0],82,102);
        apply(row,next);
        model.rebuild();refresh();
      },
      finish({fixed,axis,at,key},to){
        const {row,next}=gesture;
        if(fixed){
          const raw=point=>rawPoint(bay.fit.reconciliation[row.deck],point)[axis];
          const shift=(next[key]??0)+raw(to)-raw(at);
          if(Math.abs(shift)>1){
            this.cancel();message('Move within 1 m of the original ink',true);return;
          }
          next[key]=shift;
        }
        commit(row,next);
      },
      cancel(){
        if(!gesture)return;
        const {row}=gesture;
        gesture=null;
        apply(row,current(row));
        model.rebuild();refresh();
      }
    };
  }
  let oldProfile;
  function project(note){
    if(note.view!=='profile'||!note.point)return edges.project(note);
    const [x,y,z]=note.point;
    let raw=note.raw;
    // Reproject ink pins from the approved sheet. A generated check at the
    // exact deck level was attached to the model and should remain there.
    if(!raw&&note.revision===233&&Math.abs(z-deckZ(note.deck,x))>.001){
      oldProfile??=registerSheet(plans.profile,mapping(plans.profile,bay.fit.fields.profile),
        bay.pins.profile.filter(p=>p.id!=='profile:galley-floor'));
      raw=rawPoint(oldProfile,[x,z]);
    }
    if(!raw)return note;
    const [X,Z]=meshMap(bay.fit.reconciliation.profile,...raw);
    return {...note,point:[X,y,Z]};
  }
  return {connect,project,current,answered,answer,decide,
    get edits(){return edits;},
    replaceDraft(next,affected){
      if(approval||busy)return;
      edits=next;
      for(const c of affected)confirmed.delete(c.id);
      save();
    },
    onChange(fn){notify=fn;},
    get approval(){return approval;},get busy(){return busy;},get dirty(){return dirty;}};
}
