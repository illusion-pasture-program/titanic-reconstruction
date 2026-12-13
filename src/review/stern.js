import {rudder} from '../ship/rudder.js';
import {openLaunchPhoto} from './sternPhoto.js';
import {stages,ruler,sternCheck,bladeCheck,bladeX} from '../ship/sternStudy.js';
import {readings} from '../ship/sternReadings.js';
import {paper} from './sternPaper.js';
import {sternScene} from './sternScene.js';

const $=id=>document.getElementById(id);
const draft='/api/review-draft/stern-study',feedback='/api/reviews/stern-study';
const images={},mode={ink:false,pin:false},nav=[];
let record,notes,step,comment,busy=false,held=false,scene=false;
const bladeStep=()=>step.id==='blade'||step.id==='shoulder';
const sheets=()=>mode.source?['profile','book']:step.sheets;
const panels=[...document.querySelectorAll('.sheet canvas')].map(c=>paper(c,(d,p)=>openNote('',d,p)));
const cm=x=>Math.round(Math.abs(x)*100)+' cm';
const gap=([a,b])=>cm(a)+' → '+cm(b);
const mean=(rows,k)=>rows.reduce((s,r)=>s+Math.abs(r[k]),0)/rows.length;

async function api(url,method='GET',body){
  const response=await fetch(url,{method,cache:'no-store',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
  const data=await response.json();
  if(!response.ok)throw Error(data.error||'Could not save review');
  return data;
}
function evidence(){
  const [plate,nara]=['profileIII','profile'].map(d=>sternCheck(d,record.tips[d]));
  const pitches=d=>{const r=ruler(d);return r.livePitch.toFixed(2)+' → '+r.pitch.toFixed(2)+' px/m';};
  const blade=(part,d,s)=>{const rows=bladeCheck(d,s,part);return gap([mean(rows,'live'),mean(rows.map(r=>({gap:r.x-bladeX(rudder.outline,r.z)})),'gap')]);};
  const info={
    edge:['What did the original mark pick up?',
      'On Plate III the saved point is on the projecting lip. The upright below it is about 12 scan pixels farther forward. NARA shows a much smaller separation.',
      [['Plate III · lip to upright',cm((readings.profileIII.face[0]-record.tips.profileIII[0])/ruler('profileIII').livePitch)],
       ['NARA · corner to upright',cm((readings.profile.face[0]-record.tips.profile[0])/ruler('profile').livePitch)],
       ['Plate III · live gap at lip',cm(plate.tip[0])],['Plate III · live gap at upright',cm(plate.face[0])]],
      'Changing which edge we compare explains only part of the 96 cm discrepancy. Both original marks stay in place. The launch photograph shows the upper edge over the curved plating.'],
    post:['Which way does the post run?',
      'The live ruler carries the aft perpendicular straight up the page. The trial follows the tilt measured farther down the post. The arrow marks an upper point reserved for this check.',
      [['Plate III · upper gap',gap(plate.upper)],['NARA · upper gap',gap(nara.upper)],
       ['Plate III · horizontal scale',pitches('profileIII')],['NARA · horizontal scale',pitches('profile')]],
      'The trial uses a line through six lower readings. A closer fit at the top supports testing that line as a local reference. The post may differ from the exact length datum. Subpixel agreement rounds to zero.'],
    bend:['Would we have to lengthen the hull?',
      'Both guides use the live hull. Teal measures from the post using three spans farther forward. Neither the corner nor the lip sets that scale.',
      [['Plate III · bend gap',gap(plate.bend)],['NARA · bend gap',gap(nara.bend)],
       ['Plate III · original lip gap',gap(plate.tip)],['NARA · original tip gap',gap(nara.tip)],
       ['Plate III · upright gap',gap(plate.face)],['NARA · upright gap',gap(nara.face)]],
      'Keep the ship length fixed. The bend improves on both prints, but the upright on NARA gets worse. The model’s bend already draws on NARA, so the Plate III comparison carries more weight. The trial stays local.'],
    shoulder:['How narrow is the upper blade?',
      'The previous blade flares outward near the post. The trace from NARA stays narrower. The table compares average horizontal gaps at the upper edge in two other sources.',
      [['Plate III · 8 readings',blade('shoulder','profileIII')],['Manual · 9 readings',blade('shoulder','book')],['Manual · alternate hinge axis',blade('shoulder','book',.32)]],
      'I used the manual’s printed scale and load waterline. The front of the hinges serves as a tentative reference. Using the hinge centres shifts the comparison by 32 cm. The detailed stock and hinges are outside this outline check.'],
    blade:['Does a fuller lower blade fit other sources?',
      'Teal follows the manual below the widest part. The manual readings now define that curve. Use Plate III and the launch measurements as comparisons.',
      [['Plate III · 7 readings',blade('blade','profileIII')],['Manual · 8 readings',blade('blade','book')],
       ['Manual · alternate hinge axis',blade('blade','book',.32)]],
      'The manual is a later reconstruction. Its 10 m bar gives 62.5 pixels per metre. I placed the printed load waterline at the ship’s design draft and used the forward hinge edges as a tentative reference. Moving that reference 32 cm to the hinge centres also favours the fuller curve. The manual trace continues beneath the bottom hinge and meets the original mounting edge.']
  }[step.id];
  $('title').textContent=info[0];$('why').textContent=info[1];$('impact').textContent=info[3];
  $('metrics').replaceChildren(...info[2].map(([label,value])=>{
    const row=document.createElement('div'),b=document.createElement('b');b.textContent=value;row.append(label,b);return row;
  }));
  $('method').textContent='Arrows compare the master ruler with the local ruler, or the previous blade with the approved outline. The live horizontal scale beyond the last station uses the short span from the aft perpendicular to P. The trial uses the median scale of P–O, O–N and N–M with the tilt of the rudder post. Both retain the calibrated keel and vertical scale. The blade comparison uses the same ruler for both shapes on each drawing. No guide stretches the original pixels.';
  $('evidence').showModal();
}
function refresh(){
  const approved=record.status==='approved',done=record.confirmed.includes(step.id);
  const index=stages.indexOf(step),count=record.confirmed.length;
  nav.forEach((b,i)=>{
    const yes=record.confirmed.includes(stages[i].id);
    b.textContent=(yes?'✓ ':i+1+' · ')+stages[i].label;
    b.classList.toggle('active',i===index);b.disabled=busy;
    b.setAttribute('aria-current',i===index?'step':'false');
  });
  $('score').textContent=record.promoted?'In model · Approved':approved?'Proposal approved':count+' / '+stages.length+' checked';
  $('count').textContent='Check '+(index+1)+' of '+stages.length+(done?'  /  Confirmed':'');
  $('prompt').textContent=step.question;$('instruction').textContent=step.hint;
  if(record.promoted&&step.id==='bend')$('instruction').textContent='The bend fits better with teal. Look above it at the upright. Teal falls aft of the ink on both sheets.';
  if(record.promoted&&step.id==='blade'){
    $('prompt').textContent='How does the live blade follow the manual at the heel?';
    $('instruction').textContent='Follow teal down the right plot. The dashed Plate III edge on the left turns inward earlier.';
  }
  $('confirm').textContent=approved?'✓ Confirmed':done?'Undo confirmation':step.yes+' →';
  $('orange').textContent=step.no;
  $('flag').textContent=['post','edge'].includes(step.id)?'Unsure':'Mixed or unsure';
  $('next').textContent=index===stages.length-1?'Back to start':done?'Next →':'Skip →';
  for(const id of ['confirm','orange','flag','approve','note','next','pin','submitNote'])$(id).disabled=busy;
  $('confirm').disabled=approved||busy;
  $('flag').hidden=$('orange').hidden=approved;
  $('finalize').hidden=count!==stages.length;
  $('approve').textContent=approved?'Reopen proposal':'Approve proposal';
  $('verdict').textContent=record.promoted?'The approved blade is in the ship. Hull and master grids unchanged.':
    approved?'Decision saved. The ship still uses the published blade.':'Review the NARA outline and local ruler. Reopening this review leaves the published ship in place.';
  $('saved').replaceChildren();
  for(const n of notes.filter(n=>n.text.startsWith('['+step.id+']'))){
    const b=document.createElement('button');b.textContent=n.text.slice(n.text.indexOf(']')+2);
    b.disabled=busy;b.onclick=()=>select(step,n);$('saved').append(b);
  }
}
function redraw(){
  $('toggleInk').textContent=mode.ink?'Show guides':'Hide guides';
  $('toggleInk').setAttribute('aria-pressed',mode.ink);
  $('pin').textContent=mode.pin?'Cancel pin':'Pin feedback';
  $('pin').classList.toggle('active',mode.pin);$('work').classList.toggle('pinning',mode.pin);
  $('key').replaceChildren();
  const labels=mode.ink?[['Source view','ink']]:step.id==='edge'?[['Upright extended',''],['Drawing','ink']]:
    bladeStep()?[[step.id==='blade'?'Live · Manual':'Live · NARA',''],...(mode.source?[['NARA samples','samples']]:[]),['Before','old']]:[['Post-based ruler',''],['Live ruler','old']];
  for(const [text,cls] of labels){
    const span=document.createElement('span');span.textContent=text;span.className=cls;$('key').append(span);
  }
  panels.forEach(p=>p.render());
}
function select(s,note){
  if(busy)return;
  step=s;mode.source=bladeStep()&&(note?.deck==='profile'||note===true);
  $('source').hidden=!bladeStep();
  $('source').textContent=mode.source?'Back to comparison':'See NARA trace';
  mode.pin=mode.ink=held=false;$('message').textContent='';
  history.replaceState(null,'','?check='+s.id);
  refresh();
  sheets().forEach((d,i)=>panels[i].show(d,s,images[d],record.tips[d],mode,note?.deck===d?note.raw:null));
  redraw();
}
async function save(task){
  if(busy)return;
  busy=true;refresh();$('message').textContent=$('noteStatus').textContent='';
  let follow;
  try{follow=await task();}
  catch(e){$($('comment').open?'noteStatus':'message').textContent=e.message;}
  finally{busy=false;refresh();}
  follow?.();
}
async function mark(ids){record=await api(draft,'PUT',{...record,confirmed:ids});}
function openNote(reason='',d,raw){
  if(busy)return;
  mode.pin=false;redraw();
  comment={reason,raw};
  $('sheet').replaceChildren(new Option('Both drawings','both'),...sheets().map(k=>new Option(readings[k].name,k)));
  $('sheet').value=d??'both';$('sheet').disabled=!!raw;
  $('commentTitle').textContent=reason?'Flag this check':'Add a note';
  $('location').textContent=step.label+(raw?' · Pixel '+raw.join(', '):'')+(reason?' · '+reason+'. This check will stay open.':'');
  $('noteLabel').textContent=reason?'Anything else? (optional)':'Feedback';
  $('text').required=!reason;$('text').value='';$('noteStatus').textContent='';
  $('submitNote').textContent=reason?'Save flag':'Save note';
  $('comment').showModal();$('text').focus();
}
function controls(){
  for(const s of stages){
    const b=document.createElement('button');b.onclick=()=>select(s);nav.push(b);$('nav').insertBefore(b,$('score'));
  }
  for(const b of document.querySelectorAll('[data-dismiss]'))b.onclick=()=>b.closest('dialog').close();
  $('next').onclick=()=>select(stages[(stages.indexOf(step)+1)%stages.length]);
  $('source').onclick=()=>select(step,!mode.source);
  $('reset').onclick=()=>select(step);
  $('toggleInk').onclick=()=>{mode.ink=!mode.ink;redraw();};
  $('photo').onclick=openLaunchPhoto;
  $('detail').onclick=evidence;
  $('rebuild').disabled=false;
  $('rebuild').onclick=()=>{
    $('build').showModal();
    if(!scene){sternScene($('build'));scene=true;}
  };
  $('confirm').onclick=()=>save(async()=>{
    const ids=new Set(record.confirmed),adding=!ids.delete(step.id);
    if(adding)ids.add(step.id);
    await mark([...ids]);
    if(!adding)return;
    const pending=s=>!ids.has(s.id);
    const next=stages.slice(stages.indexOf(step)+1).find(pending)??stages.find(pending);
    return ()=>{if(next)select(next);else $('approve').focus();};
  });
  $('approve').onclick=()=>save(async()=>{
    record=await api(draft,'POST',{...record,action:record.status==='approved'?'reopen':'approve'});
  });
  $('pin').onclick=()=>{mode.pin=!mode.pin;mode.ink=false;redraw();};
  $('orange').onclick=()=>openNote(step.no);
  $('flag').onclick=()=>openNote($('flag').textContent);
  $('note').onclick=()=>openNote();
  $('comment').oncancel=e=>{if(busy)e.preventDefault();};
  $('form').onsubmit=e=>{
    e.preventDefault();
    const {reason,raw}=comment,extra=$('text').value.trim(),deck=$('sheet').value;
    if(!reason&&!extra)return;
    const [x,z]=raw?ruler(deck).read(raw):[];
    const text='['+step.id+'] '+[reason?'Flag · '+reason:'Note',$('sheet').selectedOptions[0].textContent,extra].filter(Boolean).join(' · ');
    save(async()=>{
      if(reason&&record.confirmed.includes(step.id))await mark(record.confirmed.filter(k=>k!==step.id));
      notes=await api(feedback,'POST',{revision:record.revision,text,view:raw?'profile':'ui',point:raw?[x,0,z]:null,deck:raw?deck:null,raw});
      $('comment').close();$('message').textContent=reason?'Flag saved. Check remains open.':'Note saved.';
    });
  };
  addEventListener('keydown',e=>{
    if(e.repeat||busy||document.querySelector('dialog[open]'))return;
    if(e.code==='Space'){e.preventDefault();held=!mode.ink;mode.ink=true;redraw();}
    if(e.key==='ArrowRight')$('next').click();
    if(e.key==='ArrowLeft')select(stages[(stages.indexOf(step)+stages.length-1)%stages.length]);
    if(e.key.toLowerCase()==='p')$('pin').click();
    if(e.key==='Escape'&&mode.pin)$('pin').click();
  });
  const restore=()=>{if(held){held=mode.ink=false;redraw();}};
  addEventListener('keyup',e=>{if(e.code==='Space')restore();});addEventListener('blur',restore);
}
async function start(){
  record=await api(draft);
  [notes]=await Promise.all([api(feedback),...Object.keys(readings).map(async d=>{
    const img=new Image();img.src=d==='book'?'/evidence/stern/elevation.svg':'/evidence/stern/'+d+'.png';
    await img.decode();images[d]=img;
  })]);
  $('work').hidden=$('answer').hidden=false;controls();
  const params=new URLSearchParams(location.search),key=params.get('check');
  select(stages.find(s=>s.id===key)??stages.find(s=>!record.confirmed.includes(s.id))??stages[0]);
  if(params.has('photo'))openLaunchPhoto();
}
start().catch(e=>{$('prompt').textContent='Could not load the stern review';$('score').textContent='';$('error').textContent=e.message;});
