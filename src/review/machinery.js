import './room.css';
import layout from './room.html?raw';
import {reviewBay} from '../ship/deckBay.js';
import {boilerBay} from '../ship/boilerBay.js';
import {plateVI,plateChecks} from '../ship/plateVI.js';
import {reviewPath} from './path.js';
import {editSession} from './edit.js';
import {machineryModel} from './machineryModel.js';
import {plateSheet} from './plateSheet.js';

const $=id=>document.getElementById(id);
const press=(b,on)=>b.setAttribute('aria-pressed',String(on));
const unit='machinery',notesUrl='/api/reviews/'+unit;
document.body.innerHTML=layout;
document.body.className='machinery';
document.title='Plate VI · Boiler rooms 1 and 2';
document.querySelector('.wordmark span').textContent='RMS TITANIC   /   STRUCTURAL REVIEW   05';
document.querySelector('h1').textContent='Boiler rooms 1 & 2';
document.querySelector('.wordmark').insertAdjacentHTML('beforeend','<a href="?review=boilers">← 04 · Boiler uptakes</a> &nbsp; <a href="/uptakes.html">Link references ↗</a>');
$('levels').setAttribute('aria-label','Machinery checks');
$('route').setAttribute('aria-label','Review 05 progress');
document.querySelector('#review-dialog .tag').textContent='Review 05 · Plate VI';
$('mode').innerHTML='<button data-mode="assembly">Assembly</button><button data-mode="banks">Boilers</button><button data-mode="ducts">Flues</button><button data-mode="casing">Casing</button><button data-mode="bay">In hull</button>';
$('profile').textContent='Elevation';
$('profile').insertAdjacentHTML('afterend','<button id="photo">Fig. 46</button>');
$('texture').textContent='Match view';
$('texture').removeAttribute('aria-pressed');
$('texture').title='Face the model in the same direction as the drawing';
$('edit').parentElement.innerHTML='<a target="_blank" rel="noopener" href="/evidence/plans/plateVI.png">Original Plate VI ↗</a>';
$('hint').textContent='Scroll to zoom · Drag to pan · Hold Space for ink';
$('reading').textContent='10,710 × 5,600 px';
$('show').textContent='◎ Show me';
document.querySelector('.model .foot').innerHTML='<span><i style="background:#8fbaca"></i> Boiler &nbsp; <i class="gold"></i> Flue &nbsp; <i style="background:#62baff"></i> Casing</span><span>Drag to orbit · Scroll to zoom</span>';

async function get(url){
  const r=await fetch(url);if(!r.ok)throw Error('Could not load '+url);return r.json();
}
async function start(){
  const [state,previous,records,references]=await Promise.all([get('/api/alignment'),get('/api/review-draft/boilers'),get(notesUrl),get('/api/uptake-links').catch(()=>null)]);
  const bay=boilerBay(reviewBay(state),state);
  for(const r of bay.rows)if(previous.edits[r.deck])bay.boilers.apply(r,previous.edits[r.deck]);
  const m=plateVI(bay,state),path=plateChecks;
  const stages=['Boilers','Connections','Trunk'].map((label,i)=>({label,items:path.slice(i*2,i*2+2)}));
  const fits=m.clearances.every(c=>c.count&&c.min>0);
  bay.machinery={stages,path,fits};
  const session=await editSession(bay,state,unit);
  const params=new URLSearchParams(location.search);
  let current,mode,profile,photo=false,overlay=true,pinning=false,draft,notes=records;
  const view=()=>photo?'photo':profile?'profile':'plan';
  const model=machineryModel($('scene'),m,bay,p=>{if(pinning)compose('model',p);},p=>drawing.locate(p),references?.pose);
  const drawing=plateSheet($('ink'),m,bay,(p,raw)=>{if(pinning)compose(view(),p,raw);},model.locate,jump);
  const route=reviewPath(session,bay,state.revision,go,prepare,refresh,stage=>go(stage.items.find(c=>!session.answered(c))??stage.items[0]));
  const facts=[
    ['Two banks','5 + 5 boilers','Approx. '+(2*m.radius).toFixed(2)+' m diameter'],
    ['Supports','2 + 4 saddles','Per shell · Shape inferred'],
    ['Room 1','5 uptake legs','One per short boiler'],
    ['Room 2','10 uptake legs','Two per long boiler'],
    ['Collector','3 × 5 legs','Tapers and junctions inferred'],
    ['Deck openings',Math.min(...m.clearances.map(c=>c.min)).toFixed(2)+' m','Smallest gap at G through C']
  ];
  function refresh(){
    route.update(current);
    const i=path.indexOf(current);
    const [title,size,detail]=facts[i];
    $('measure-title').textContent=title;$('size').textContent=size;$('area').textContent=detail;
    $('source').textContent=photo?'Shipbuilder · Fig. 46':'Plate VI · '+(profile?'Elevation':'Plan');
    $('hint').textContent=photo?'Scroll to zoom · Drag to pan':'Scroll to zoom · Drag to pan · Hold Space for ink';
    $('reading').textContent=photo?'Workshop photo · Unscaled':'10,710 × 5,600 px';
    $('overlay').hidden=photo;
    $('texture').textContent=photo?'Photo angle':'Match view';
    $('texture').title=photo?'Approximate viewpoint of the workshop photograph':'Face the model in the same direction as the drawing';
    $('step').textContent=(i+1)+' / '+path.length+' · '+current.label;
    $('check').textContent=current.question;
    $('progress').textContent=fits?'':'Check deck clearance';
    $('yes').textContent=session.approval?'✓ Approved':session.answered(current)?'✓ Yes · Undo':'Yes';
    $('yes').disabled=!!session.approval||session.busy;
    $('prev').disabled=i===0;$('next').disabled=i===path.length-1;
    $('rev').textContent=(session.approval?'Approved':'Proposal')+' · No. 3 uptake';
    $('saved').textContent=session.dirty?$('saved').textContent:session.approval?'Review locked':'Original marks intact';
    press($('plan'),!photo&&!profile);press($('profile'),!photo&&profile);press($('photo'),photo);press($('overlay'),overlay);
    for(const b of $('mode').children)press(b,b.dataset.mode===mode);
    drawing.update(profile,mode,overlay,photo);model.update(mode);
  }
  function prepare(){
    pin(false);$('panel').hidden=true;
  }
  function go(c){
    prepare();
    current=c;photo=c.view==='Figure 46';profile=c.view==='Elevation';overlay=true;
    mode=({seats:'banks',merge:'ducts',collar:'casing'})[c.id]??'assembly';
    params.set('check',c.id);history.replaceState(null,'','?'+params);
    refresh();drawing.fit(c.id);model.reset(photo?'photo':'orbit');
  }
  function side(on,showPhoto=false){
    const wasPhoto=photo;
    profile=on;photo=showPhoto;
    if(photo)mode='ducts';
    refresh();drawing.fit();
    if(photo||wasPhoto)model.reset(photo?'photo':'orbit');
  }
  $('photo').onclick=()=>side(false,true);
  $('profile').onclick=()=>side(true);$('plan').onclick=()=>side(false);
  $('fit').onclick=()=>drawing.fit();
  $('texture').onclick=()=>model.reset(photo?'photo':profile?'elevation':'plan');
  $('home').onclick=()=>model.reset();
  $('overlay').onclick=()=>{overlay=!overlay;refresh();};
  for(const b of $('mode').children)b.onclick=()=>{mode=b.dataset.mode;refresh();};
  $('prev').onclick=()=>route.advance(current,-1);
  $('next').onclick=()=>route.advance(current,1);
  $('show').onclick=$('check').onclick=()=>go(current);
  $('yes').onclick=()=>{
    session.answer(current);
    if(session.answered(current))route.advance(current,1,true);
    refresh();
  };
  function pin(on){
    pinning=on;document.body.classList.toggle('pinning',on);
    $('prompt').hidden=!on;$('pin').textContent=on?'Cancel pin':'＋ Pin feedback';
    $('prompt').textContent='Click the reference or a solid model surface · Esc cancels';
    if(on)$('panel').hidden=true;
  }
  function unfinished(){
    if(!$('comment').value.trim())return false;
    $('panel').hidden=false;$('status').textContent='Save or clear the current note first.';return true;
  }
  function compose(view,point=null,raw){
    if(unfinished())return;
    pin(false);
    draft={label:current.label,revision:state.revision,deck:view==='ui'?null:photo?'fig46':profile?'boilerElev':'boilerPlan',view,point,raw};
    $('panel').hidden=false;$('status').textContent='';
    $('context').textContent=view==='ui'?'UI feedback':current.label+' · '+(view==='model'?'3D':photo?'Figure 46':profile?'Elevation':'Plan')+
      (raw?' · '+raw.map(Math.round).join(', ')+' px':'');
    $('comment').focus();
  }
  function jump(i){
    const n=notes[i];if(unfinished())return;
    prepare();
    const step=path.find(c=>n.text.startsWith(c.label+' — '));
    if(step)go(step);
    if(n.view==='ui')return compose('ui');
    if(n.deck==='fig46'){
      side(false,true);if(n.raw)drawing.focus(n.raw);return;
    }
    side(n.deck==='boilerElev');
    overlay=true;mode='casing';refresh();
    if(n.raw)drawing.focus(n.raw);
    if(n.view==='model'){model.reset();drawing.locate(n.point);}
  }
  function displayNotes(){
    $('count').textContent=notes.length;
    $('entries').replaceChildren(...notes.map((n,i)=>{
      const b=document.createElement('button');b.textContent=(i+1)+' · '+n.view+' · '+n.text;
      b.onclick=()=>jump(i);return b;
    }));
    drawing.annotate(notes);model.annotate(notes,jump);
  }
  $('pin').onclick=()=>{if(!unfinished())pin(!pinning);};
  $('ui').onclick=()=>compose('ui');
  $('flag').onclick=()=>compose(view());
  $('notes').onclick=()=>{if(!$('panel').hidden)$('panel').hidden=true;else compose(view());};
  $('close').onclick=()=>$('panel').hidden=true;
  $('form').onsubmit=async e=>{
    e.preventDefault();
    const text=$('comment').value.trim();
    if(!draft||!text||$('save').disabled)return;
    $('save').disabled=true;
    try{
      const res=await fetch(notesUrl,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...draft,text:draft.view==='ui'?text:draft.label+' — '+text})});
      if(!res.ok)throw Error();
      notes=await res.json();$('comment').value='';$('panel').hidden=true;displayNotes();
    }catch{$('status').textContent='Could not save this note.';}
    finally{$('save').disabled=false;}
  };
  document.addEventListener('keydown',e=>{
    if(document.querySelector('dialog[open]'))return;
    if(e.key==='Escape'){prepare();return;}
    if(e.target===$('comment')){if(e.ctrlKey&&e.key==='Enter')$('form').requestSubmit();return;}
    if(e.altKey||e.ctrlKey||e.metaKey)return;
    if(e.key===' '){e.preventDefault();drawing.hide(true);}
    if(e.repeat)return;
    const k=e.key.toLowerCase();
    if(k==='p')$('pin').click();
    if(k==='q'||k==='a')side(k==='q');
    if(k==='arrowright')$('next').click();
    if(k==='arrowleft')$('prev').click();
  });
  window.addEventListener('keyup',e=>{if(e.key===' ')drawing.hide(false);});
  window.addEventListener('blur',()=>drawing.hide(false));
  go(path.find(c=>c.id===params.get('check'))??path.find(c=>!session.answered(c))??path[0]);
  displayNotes();
}
start().catch(e=>{$('loading').textContent=e.message;console.error(e);});
