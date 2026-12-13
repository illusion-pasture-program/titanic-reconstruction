import {checks,fit,references,diameters,photoErrors} from '../ship/rudderFit.js';
import {fitView} from './rudderFitView.js';

const $=id=>document.getElementById(id);
const draft='/api/review-draft/rudder-fit',notebook='/api/reviews/rudder-fit';
const images={},buttons=[];
let state,notes,step,view,busy=false,ink=false,held=false,pinning=false,comment;
async function api(url,method='GET',data){
  const res=await fetch(url,{method,cache:'no-store',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});
  const v=await res.json();
  if(!res.ok)throw Error(v.error||'Could not save.');
  return v;
}
function refresh(){
  const approved=state.status==='approved',done=state.confirmed.includes(step.id);
  const n=state.confirmed.length,i=checks.indexOf(step);
  buttons.forEach((b,j)=>{
    b.textContent=(state.confirmed.includes(checks[j].id)?'✓ ':j+1+' · ')+checks[j].title;
    b.classList.toggle('active',i===j);b.setAttribute('aria-current',i===j?'step':'false');b.disabled=busy;
  });
  $('score').textContent=approved?'Assembly approved':n+' / '+checks.length+' confirmed';
  $('count').textContent='Check '+(i+1)+' of '+checks.length+(done?' · Confirmed':' · Proposal');
  $('prompt').textContent=step.question;$('instruction').textContent=step.hint;
  $('pairLegend').textContent={ribs:'Teal · permanent ribs',eyes:'Teal · moving eyes     /     Amber · fixed seats',section:'Top view · third rib and hinge',heel:'Amber · fixed support     /     Teal · moving hinge'}[step.id];
  $('confirm').textContent=approved?'✓ Confirmed':done?'Undo confirmation':step.yes+' →';
  $('orange').textContent=step.no;
  $('orange').hidden=$('flag').hidden=approved;
  $('next').textContent=i===checks.length-1?'Back to start':done?'Next →':'Skip →';
  $('finalize').hidden=n!==checks.length;
  $('approve').textContent=approved?'Reopen assembly':'Approve assembly';
  $('verdict').textContent=approved?'Decision recorded. The live ship still uses the approved outline.':
    'Approve the visible assembly for integration. Internal stock height and steering gear remain open.';
  for(const id of ['approve','note','submit','next','pin','orange','flag'])$(id).disabled=busy;
  $('confirm').disabled=busy||approved;
  $('notes').replaceChildren();
  for(const note of notes.filter(n=>n.text.startsWith('['+step.id+']'))){
    const b=document.createElement('button');b.textContent=note.text.slice(step.id.length+3);b.disabled=busy;
    const p=note.text.match(/^\[\S+\] pixel (\d+\.?\d*), (\d+\.?\d*)/);
    b.onclick=()=>select(step,p?{pixel:[+p[1],+p[2]]}:{point:note.point});$('notes').append(b);
  }
}
function pinMode(on){
  pinning=on;view.pinMode(on);$('pin').textContent=on?'Cancel pin':'Pin feedback';
  $('work').classList.toggle('pinning',on);
  $('message').textContent=on?'Click the drawing or a part in 3D.':'';
}
function hide(on){
  ink=on;view.guides(on);$('ink').textContent=on?'Show guides':'Source only';$('ink').setAttribute('aria-pressed',on);
}
function select(s,marker=null){
  if(busy)return;
  step=s;held=false;pinMode(false);hide(false);
  history.replaceState(null,'','?check='+s.id);
  const [label,url]=references[s.image];
  $('source').textContent=label;$('full').href=url;
  refresh();view.show(s,images[s.image],marker);
}
async function save(task){
  if(busy)return;
  busy=true;refresh();$('message').textContent=$('noteStatus').textContent='';
  let after;
  try{after=await task();}
  catch(e){$($('comment').open?'noteStatus':'message').textContent=e.message;}
  finally{busy=false;refresh();}
  after?.();
}
async function change(ids){state=await api(draft,'PUT',{...state,confirmed:ids});}
function openComment(reason='',marker=null){
  if(busy)return;
  pinMode(false);
  if(marker)view.mark(marker);
  comment={reason,marker};
  $('noteTitle').textContent=reason?'Flag this check':'Add a note';
  $('where').textContent=[step.title,marker?.pixel?'Pixel '+marker.pixel.join(', '):marker?.role,reason].filter(Boolean).join(' · ');
  $('ask').textContent=reason?'Anything else? (optional)':'Feedback';
  $('text').required=!reason;$('text').value='';$('noteStatus').textContent='';
  $('comment').showModal();$('text').focus();
}
function evidence(){
  $('title').textContent=step.title;$('explain').textContent=step.detail;
  const m=v=>v.toFixed(2)+' m';
  const metrics={ribs:[['Rib heights above keel',fit.ribs.map(r=>r.z.toFixed(2)).join(' / ')+' m'],
    ['Middle three photo checks','within '+Math.max(...photoErrors.map(Math.abs)).toFixed(1)+' px after matching outer ribs']],
    eyes:[['Joint heights above keel',fit.bearings.map(r=>r.joint.toFixed(2)).join(' / ')+' m'],['Stock diameter',m(diameters.stock)],['Pin diameter',m(diameters.pin)]],
    section:[['At the root','62 cm'],['At the thin end','14 cm'],['Axis behind the post',m(-fit.axis)]],
    heel:[['Bottom of seat',m(fit.bearings.at(-1).bottom)],['Keel at post',m(fit.post.base)],['Support depth at post',m(fit.bearings.at(-1).bottom-fit.post.base)]]};
  $('metrics').replaceChildren(...metrics[step.id].map(([l,v])=>{
    const div=document.createElement('div'),b=document.createElement('b');b.textContent=v;div.append(l,b);return div;
  }));
  $('evidence').showModal();
}
function setup(){
  view=fitView(marker=>openComment('',marker));
  for(const s of checks){
    const b=document.createElement('button');b.onclick=()=>select(s);
    buttons.push(b);$('nav').insertBefore(b,$('score'));
  }
  for(const b of document.querySelectorAll('[data-close]'))b.onclick=()=>{if(!busy)b.closest('dialog').close();};
  $('comment').oncancel=e=>{if(busy)e.preventDefault();};
  $('ink').onclick=()=>hide(!ink);
  $('reset').onclick=()=>select(step);
  $('orbit').onclick=()=>view.orbit();
  $('detail').onclick=evidence;
  $('next').onclick=()=>select(checks[(checks.indexOf(step)+1)%checks.length]);
  $('confirm').onclick=()=>save(async()=>{
    const ids=new Set(state.confirmed),add=!ids.delete(step.id);
    if(add)ids.add(step.id);
    await change([...ids]);
    if(add)return ()=>{
      const next=checks.find(s=>!ids.has(s.id));
      if(next)select(next);else $('approve').focus();
    };
  });
  $('approve').onclick=()=>save(async()=>{
    state=await api(draft,'POST',{...state,action:state.status==='approved'?'reopen':'approve'});
  });
  $('pin').onclick=()=>{hide(false);pinMode(!pinning);};
  $('note').onclick=()=>openComment();
  $('orange').onclick=()=>openComment(step.no);
  $('flag').onclick=()=>openComment('Unsure');
  $('form').onsubmit=e=>{
    e.preventDefault();
    const {marker,reason}=comment,extra=$('text').value.trim();
    if(!reason&&!extra)return;
    const anchor=marker?.pixel?'pixel '+marker.pixel.join(', ')+' · '+step.image:
      marker?.point?'3D · '+marker.role+(marker.id?' '+marker.id:''):'';
    const text='['+step.id+'] '+[anchor,reason?'Flag · '+reason:'Note',extra].filter(Boolean).join(' · ');
    save(async()=>{
      if(reason&&state.confirmed.includes(step.id))await change(state.confirmed.filter(id=>id!==step.id));
      notes=await api(notebook,'POST',{revision:state.revision,text,view:marker?.point?'model':'ui',
        deck:marker?.point?step.image:null,point:marker?.point??null});
      $('comment').close();$('message').textContent=reason?'Flag saved. This check stays open.':'Note saved.';
    });
  };
  const restore=()=>{if(held){held=false;hide(false);}};
  addEventListener('keydown',e=>{
    if(e.repeat||busy||document.querySelector('dialog[open]'))return;
    if(e.code==='Space'){e.preventDefault();held=!ink;hide(true);}
    if(e.code==='ArrowRight')$('next').click();
    if(e.code==='ArrowLeft')select(checks[(checks.indexOf(step)+checks.length-1)%checks.length]);
    if(e.code==='Escape')pinMode(false);
    if(e.code==='KeyP')$('pin').click();
  });
  addEventListener('keyup',e=>{if(e.code==='Space')restore();});addEventListener('blur',restore);
}
async function start(){
  state=await api(draft);
  [notes]=await Promise.all([api(notebook),...Object.entries(references).map(async([id,[,url]])=>{
    const img=new Image();img.src=url;await img.decode();images[id]=img;
  })]);
  $('work').hidden=false;setup();
  const key=new URLSearchParams(location.search).get('check');
  select(checks.find(s=>s.id===key)??checks.find(s=>!state.confirmed.includes(s.id))??checks[0]);
}
start().catch(e=>{$('prompt').textContent='Assembly unavailable';$('message').textContent=e.message;});
