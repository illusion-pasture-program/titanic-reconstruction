import {previousGrid,macroReceipt} from '../../alignment/profile-datum.mjs';
import {guides,highlight} from './macroGuide.js';
let explore=false;
import {setupComparison} from './macroScene.js';
import {profiles,checkProfiles,stats,proposedZ,proposalFrame,previousFrame,stages} from '../../alignment/macro-profile.mjs';
import {auditGrid} from '../../alignment/distortion.mjs';
import {meshMap} from '../../alignment/registration.mjs';
import {metres} from '../../alignment/network.mjs';
import {invert} from '../planWarp.js';
import {previousDeckZ as deckZ} from '../ship/hull.js';
import {ids} from '../ship/structureReviews.js';
import {structureModel} from '../ship/structureModel.js';

const $=id=>document.getElementById(id);
const read=async(url,options)=>{
  const res=await fetch(url,options);
  if(!res.ok)throw Error((await res.json()).error||url+' failed');
  return res.json();
};
const draftURL='/api/review-draft/',notesURL='/api/reviews/macro';
const query=new URLSearchParams(location.search);
let index=Math.max(0,stages.findIndex(s=>s.id===query.get('check')));
let mode='proposed',X,deck,range,hide=false,decision,notes,busy=false,access;
const sheets={},images={},decks=['keel','tankTop','G','F','E','D','C','B','A','boat'];
const label=k=>k==='tankTop'?'Tank top':k==='keel'?'Keel':k==='boat'?'Boat deck':k+' deck';
const m=v=>v.toFixed(2)+' m',cm=v=>Math.round(v*100)+' cm';
const limit=(x,a,b)=>Math.max(a,Math.min(b,x));
const stage=()=>stages[index];
const Z=(d,x,proposal=true)=>d==='keel'?0:(proposal?proposedZ:deckZ)(d,x);
const descriptions=[
  'The keel sags on the paper. Follow its marked stroke and scale each profile vertically from the midship deck ladder. No stair or hatch can bend this fit.',
  'The C to D spacing stays close to the midship dimension farther aft than the old curve allowed. Try a smooth transition from N to the aft perpendicular.',
  'The drawings hold D through G lower toward the bow. Start their extra rise at bulkhead C and reach the same height as before at the forward perpendicular.',
  'Both profiles show a distinct lower run over the boilers between G and E bulkheads. Check how far this extends across the ship before treating it as the level of a stair landing.'
];
function canvas(id){
  const el=$(id),w=el.clientWidth,h=el.clientHeight,k=window.devicePixelRatio||1;
  el.width=Math.round(w*k);el.height=Math.round(h*k);
  const g=el.getContext('2d');g.scale(k,k);
  return {g,w,h};
}
function path(g,points,color,width,dash=[]){
  g.beginPath();g.strokeStyle=color;g.lineWidth=width;g.setLineDash(dash);
  points.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.stroke();g.setLineDash([]);
}
function drawSheet(d){
  const {g,w,h}=canvas(d),{fit,plan,live,points}=sheets[d];
  const center=metres(plan,fit.invert([X,Z(deck,X)])),K=w/range;
  const xy=([x,y])=>[w/2+(x-center[0])*K,h/2-(y-center[1])*K];
  const raw=p=>xy(metres(plan,p));
  const [a,b]=xy([plan.x0,plan.yTop]);
  const img=images[d];
  g.drawImage(img,a,b,img.width*K/plan.pxPerM,img.height*K/plan.pxPerM);
  if(hide||mode==='bare')return;
  const screen=(x,z)=>mode==='published'?xy(invert({map:(u,v)=>meshMap(live,u,v)},x,z)):raw(fit.invert([x,z]));
  const u0=Math.max(-10,X-range*.54-1),u1=Math.min(261,X+range*.54+1);
  if(!explore){
    highlight({g,w,h,stage:stage(),points,raw,screen,Z});return;
  }
  for(const [u,x,name] of fit.stations){
    if(x<u0||x>u1)continue;
    const sx=screen(x,Z(deck,x))[0];
    path(g,[[sx,0],[sx,h]],'#27495c88',1,[4,5]);
    g.fillStyle='#1a404a';g.fillRect(sx-12,h-24,24,21);
    g.fillStyle='white';g.font='bold 12px Segoe UI';g.textAlign='center';
    g.fillText(name.startsWith('bulkhead')?name.slice(-1):x===0?'AP':'FP',sx,h-9);
  }
  const draw=(key,prop,color,width,dash)=>{
    const line=[];
    for(let x=u0;x<=u1;x+=Math.max(.1,range/240))line.push(screen(x,Z(key,x,prop)));
    path(g,line,color,width,dash);
  };
  for(const k of decks){
    if(Math.abs(Z(k,X)-Z(deck,X))>h/K/2+1)continue;
    if(k!==deck){draw(k,mode!=='published','#19557088',1.2);continue;}
    if(mode==='proposed'&&['D','E','F','G'].includes(deck))draw(k,false,'#c64b20',2,[7,5]);
    draw(k,mode==='proposed',mode==='published'?'#b1411a':'#007465',2.5);
  }
  const marks=deck==='keel'?fit.keel.map(pixel=>({pixel})):points.filter(p=>p.deck===deck);
  for(const p of marks){
    const [x,y]=raw(p.pixel);if(x<-8||x>w+8)continue;
    g.beginPath();g.arc(x,y,4.5,0,2*Math.PI);
    g.fillStyle=p.context?'#bc3225':p.group==='verify'?'#fcaf22':'#225274';g.fill();
    g.lineWidth=1.4;g.strokeStyle='white';g.stroke();
  }
  path(g,[[w/2,0],[w/2,h]],'#162e3888',1,[2,4]);
}
function drawOverview(){
  for(const k of ['published','proposed','bare'])$(k).classList.toggle('active',mode===k);
  $('legend').innerHTML=mode==='bare'?'Original rectified drawings · no local fit':
    (mode==='published'?'<b class="rust">━ Previous model and registration</b>':'<b class="green">━ Live</b> <span class="rust">┄ Previous height on live fit</span>')+
    '<span class="gold">● Verification</span> <span>● Other readings</span> <span class="rust">● Local feature</span>';
  const {g,w,h}=canvas('ruler'),pos=x=>20+(w-40)*x/260;
  g.fillStyle='#82dbc52b';g.fillRect(pos(X-range/2),0,range*(w-40)/260,h);
  g.font='11px Segoe UI';g.textAlign='center';
  for(let x=0;x<=250;x+=25){
    g.fillStyle='#bdcecf';g.fillText(x===0?'AP':x,pos(x),h-7);
    path(g,[[pos(x),6],[pos(x),h-22]],'#38545b',1);
  }
  for(const current of [true,false]){
    const line=[];
    for(let x=0;x<=259;x++)line.push([pos(x),43-(proposedZ('D',x)-deckZ('D',105)+(current?deckZ('D',x)-proposedZ('D',x):0))*9]);
    path(g,line,current?'#ff9876':'#89e6cc',1.7,current?[4,3]:[]);
  }
  path(g,[[pos(X),0],[pos(X),h]],'white',1.5);
}
function draw(){
  if(!access)return;
  const q=guides[stage().id];
  $('extras').hidden=!explore;
  $('work').classList.toggle('exploring',explore);
  $('inspect').textContent=explore?'Back to guided view':'Inspect drawings';
  $('inspect').setAttribute('aria-expanded',explore);
  $('toggleInk').hidden=explore;
  $('toggleInk').textContent=mode==='bare'?'Show guides':'Show ink only';
  $('toggleInk').setAttribute('aria-pressed',mode==='bare');
  $('key').innerHTML=explore?'Free inspection · Return to the guide to answer':
    hide||mode==='bare'?'Original ink · Guides hidden':
    '<span>'+q.key+'</span>'+(q.compare?'<span class="old">Previous height</span>':'')+'<span class="ink">Drawing</span>';
  $('confirm').disabled=busy||decision.status==='approved'||explore;
  $('confirm').hidden=explore;
  $('flag').hidden=explore||decision.status==='approved';
  $('orange').hidden=$('flag').hidden||!q.compare;
  $('next').hidden=explore;
  $('station').textContent='Station '+m(X)+' from AP · '+label(deck);
  $('deck').value=deck;
  if(explore)drawOverview();
  for(const d of profiles)drawSheet(d);
  const below=Z(deck,X)-Z(deck,X,false);
  const data=deck==='keel'?profiles.flatMap(d=>{
    const label=d==='profile'?'NARA':'Plate III',s=sheets[d];
    return [[label+' vertical scale',s.fit.scale.toFixed(2)+' px/m'],[label+' peak bend',s.bend]];
  }):[['Previous height',m(Z(deck,X,false))],['Live height',m(Z(deck,X))],
    ['Change at this station',cm(below)],['C to D spacing',m(Z('C',X)-Z('D',X))]];
  $('metrics').innerHTML=data.map(([a,b])=>'<div>'+a+'<strong>'+b+'</strong></div>').join('');
}
function refresh(){
  const approved=decision.status==='approved',done=k=>decision.confirmed.includes(k);
  const q=guides[stage().id],checked=done(stage().id);
  buttons.forEach((b,i)=>{
    b.classList.toggle('active',index===i);
    b.setAttribute('aria-current',index===i?'step':'false');
    b.disabled=busy;
    b.textContent=(done(stages[i].id)?'✓ ':'')+(i+1)+' · '+stages[i].label;
  });
  $('confirm').disabled=busy||approved||explore;
  $('confirm').textContent=approved?'✓ Confirmed':checked?'✓ Undo confirmation':q.yes+' →';
  $('flag').disabled=busy;
  $('orange').disabled=busy;
  $('orange').hidden=explore||approved||!q.compare;
  $('flag').hidden=explore||approved;
  $('flag').textContent=q.compare?'Mixed or unsure': 'No or unsure';
  $('note').disabled=busy;
  $('next').disabled=busy;
  $('finalize').hidden=!approved&&!stages.every(s=>done(s.id));
  $('approve').textContent=approved?'Reopen calibration':'Approve calibration proposal';
  $('approve').disabled=busy;
  $('next').textContent=index===3?'Back to start':checked?'Next →':'Skip →';
  $('score').textContent=approved?'Calibration approved':decision.confirmed.length+' / 4 checked';
  $('title').textContent=stage().label+' · Evidence';
  $('count').textContent='Check '+(index+1)+' of 4'+(checked?'  /  Confirmed':'');
  $('instruction').textContent=q.hint;
  $('why').textContent=descriptions[index];
  $('prompt').textContent=stage().question;
  $('detail').textContent=index===0?'How was scale checked?':'Evidence & numbers';
  $('scale').textContent='I set one vertical scale per drawing from the marked midship decks. At 135 other readings, the median gap between ink and model changed from '+scores('profile')+' on NARA and '+scores('profileIII')+' on Plate III. That comparison includes the live deck curves. The drawings may differ from the completed ship.';
  const {now,next}=access;
  $('impact').textContent=[
    'The visual check identifies the edge to use as zero. The scale comes from known deck heights, so you don’t have to estimate it from these boxes.',
    !now?'No. 5 enclosure omitted by the draft.':!next?access.issue:'No. 5 cargo enclosure · Recompiled clear height '+m(now.top-now.z)+' → '+m(next.top-next.z)+'. The opening stays '+m(next.right-next.left)+' wide and '+m(next.height)+' high.',
    'D through G move together. The C-to-D rise changes, including any stairs spanning it. The forward orlops follow G where their depth is defined from G.',
    'The existing bunker roof already has a step. The F readings here sit about half a metre below the general deck. Its extent at the Grand Staircase remains unresolved.'
  ][index];
  $('saved').replaceChildren();
  for(const n of notes.filter(n=>n.text.startsWith('['+stage().id+']'))){
    const b=document.createElement('button');b.textContent=n.text.slice(n.text.indexOf('] ')+2);
    b.onclick=()=>{
      const k=b.textContent.split(' · ')[0];
      if(!n.point||!decks.includes(k))return;
      explore=true;X=n.point[0];deck=k;mode='proposed';draw();
    };
    $('saved').append(b);
  }
}
function scores(d){
  const pts=sheets[d].points.filter(p=>p.group==='verify');
  return cm(stats(pts,'prior').median)+' to '+cm(stats(pts,'gap').median);
}
function resetView(){
  const q=explore?stage():guides[stage().id];
  X=q.x;deck=stage().deck;range=q.range;
  mode='proposed';hide=false;
}
function select(i){
  index=i;explore=false;resetView();
  $('message').textContent='';
  history.replaceState(null,'','?check='+stage().id);
  refresh();draw();
}
const buttons=stages.map((s,i)=>{
  const b=document.createElement('button');b.disabled=true;b.textContent=s.label;
  b.onclick=()=>select(i);$('nav').insertBefore(b,$('score'));return b;
});
async function send(url,method,body){
  if(busy)return false;
  busy=true;refresh();$('message').textContent='';$('noteStatus').textContent='';
  try{
    const result=await read(url,{method,headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
    if(url===notesURL)notes=result;
    else decision=result;
    return true;
  }catch(e){$($('comment').open?'noteStatus':'message').textContent=e.message;return false;}
  finally{busy=false;refresh();}
}
function mark(confirmed){
  return send(draftURL+'macro','PUT',{...decision,confirmed:[...confirmed]});
}
function controls(){
  for(const k of decks)$('deck').add(new Option(label(k),k));
  $('deck').onchange=()=>{deck=$('deck').value;draw();};
  for(const k of ['published','proposed','bare'])$(k).onclick=()=>{mode=k;draw();};
  $('toggleInk').onclick=()=>{mode=mode==='bare'?'proposed':'bare';draw();};
  $('inspect').onclick=()=>{
    explore=!explore;
    if(!explore)resetView();
    else mode='proposed';
    draw();
  };
  $('detail').onclick=()=>$('evidence').showModal();
  for(const b of document.querySelectorAll('[data-dismiss]'))b.onclick=()=>b.closest('dialog').close();
  $('confirm').onclick=async()=>{
    const confirmed=new Set(decision.confirmed),k=stage().id;
    const adding=!confirmed.delete(k);
    if(adding)confirmed.add(k);
    if(!await mark(confirmed)||!adding)return;
    const pending=stages.findIndex((s,i)=>i>index&&!confirmed.has(s.id));
    const next=pending<0?stages.findIndex(s=>!confirmed.has(s.id)):pending;
    if(next!==-1){select(next);$('message').textContent='Saved · '+stages.find(s=>s.id===k).label;}
    else $('approve').focus();
  };
  $('approve').onclick=()=>send(draftURL+'macro','POST',{...decision,action:decision.status==='approved'?'reopen':'approve'});
  $('next').onclick=()=>{
    select((index+1)%stages.length);
  };
  $('reset').onclick=()=>{resetView();draw();};
  let noteContext;
  function comment(flag){
    noteContext={id:stage().id,x:X,z:Z(deck,X),deck,mode,flag};
    $('noteStatus').textContent='';
    $('commentTitle').textContent=flag?'Flag this check':'Add a note';
    $('location').textContent=stage().label+' · '+label(deck)+' · '+m(X)+(flag&&decision.confirmed.includes(stage().id)?' · Saving will undo this confirmation.':'');
    $('reasons').hidden=!flag;
    $('reason').replaceChildren(...guides[stage().id].reasons.map(r=>new Option(r,r)));
    $('sheet').value='both';
    $('noteLabel').textContent=flag?'Anything else? (optional)':'Your feedback';
    $('text').value='';$('text').required=!flag;
    $('submitNote').textContent=flag?'Save flag':'Save note';
    $('comment').showModal();
    $(flag?'reason':'text').focus();
  }
  $('orange').onclick=()=>comment(true);
  $('flag').onclick=()=>{
    comment(true);
    if(guides[stage().id].compare)$('reason').selectedIndex=1;
  };$('note').onclick=()=>comment(false);
  $('form').onsubmit=async e=>{
    e.preventDefault();const p=noteContext;
    const extra=$('text').value.trim();
    if(busy||(!p.flag&&!extra))return;
    const which=$('sheet').selectedOptions[0].textContent;
    const prefix=p.flag?'Flag · '+which+' · '+$('reason').value+(extra?' · ':''):'';
    if(p.flag&&decision.confirmed.includes(p.id)&&!await mark(decision.confirmed.filter(k=>k!==p.id)))return;
    if(!await send(notesURL,'POST',{revision:decision.revision,view:'model',deck:p.flag&&$('sheet').value==='profileIII'?'profileIII':'profile',point:[p.x,0,p.z],
      text:'['+p.id+'] '+p.deck+' · '+m(p.x)+' · '+p.mode+' · '+prefix+extra}))return;
    $('comment').close();
    $('message').textContent=p.flag?'Flag saved. This check is still open.':'Feedback saved';
  };
  $('ruler').onclick=e=>{X=limit(260*(e.offsetX-20)/($('ruler').clientWidth-40),0,259);draw();};
  function zoom(k){range=limit(range*k,7,266);draw();}
  $('plus').onclick=()=>zoom(.7);$('minus').onclick=()=>zoom(1/.7);
  for(const d of profiles){
    const c=$(d);let start;
    c.onwheel=e=>{if(!explore)return;e.preventDefault();zoom(Math.exp(e.deltaY*.001));};
    c.onpointerdown=e=>{if(!explore)return;start=[X,e.clientX];c.setPointerCapture(e.pointerId);};
    c.onlostpointercapture=()=>start=null;
    c.onpointermove=e=>{if(explore&&start){X=limit(start[0]-(e.clientX-start[1])*range/c.clientWidth,0,259);draw();}};
  }
  window.addEventListener('resize',draw);
  window.onkeydown=e=>{
    if(document.querySelector('dialog[open]')||e.target.matches('textarea,select,input')||e.metaKey||e.ctrlKey||e.altKey)return;
    if(e.code==='Space'){e.preventDefault();hide=true;draw();}
    if(['KeyQ','KeyA'].includes(e.code)){
      if(!explore){explore=true;mode='proposed';}
      deck=decks[limit(decks.indexOf(deck)+(e.code==='KeyQ'?1:-1),0,decks.length-1)];draw();
    }
  };
  window.onkeyup=e=>{if(e.code==='Space'){hide=false;draw();}};
  window.onblur=()=>{hide=false;draw();};
}
async function start(){
  const keys=['stairs','aft-stairs','firemen',...ids];
  const [state,source,draft,feedback,...records]=await Promise.all(['/api/alignment','/data/evidence/macro-profile-checks.json',draftURL+'macro',notesURL,...keys.map(id=>draftURL+id)].map(url=>read(url)));
  if(draft.revision!==state.revision)throw Error('Workspace changed. Reload the page.');
  decision=draft;notes=feedback;
  const edits=key=>{
    const r=records[keys.indexOf(key)];return r.status==='approved'&&r.revision===state.revision?r.edits:null;
  };
  const worker=new Worker(new URL('../../alignment/worker.mjs',import.meta.url),{type:'module'});
  const solved=new Promise((resolve,reject)=>{
    worker.onmessage=e=>resolve(e.data);worker.onerror=e=>reject(Error(e.message));
    worker.postMessage({...state,stairs:edits('stairs'),aft:edits('aft-stairs'),fire:edits('firemen'),
      approvedStructures:Object.fromEntries(ids.filter(id=>edits(id)).map(id=>[id,edits(id)]))});
  }).finally(()=>worker.terminate());
  const [fit]=await Promise.all([solved,...profiles.map(async d=>{
    const img=new Image();img.src='/evidence/plans/'+state.plans[d].file;await img.decode();images[d]=img;
  })]);
  const info=[];
  for(const d of profiles){
    const response=await fetch('/'+macroReceipt.previous.grids[d].path);
    if(!response.ok)throw Error('Could not load previous profile for '+d);
    const live=previousGrid(d,new Uint8Array(await response.arrayBuffer())),plan=state.plans[d];
    const s=sheets[d]={plan,live,...checkProfiles(state,d,source,live)};
    const bow=g=>cm(auditGrid(plan,null,g).bow.value);
    s.bend=bow(live)+' → '+bow(s.grid);
    info.push((d==='profile'?'NARA':'Plate III')+' · '+s.fit.scale.toFixed(2)+' vertical px/m · peak bend over 4 m '+s.bend+'.');
  }
  $('method').textContent=info.join(' ')+' The overview shows D deck with exaggerated vertical scale. Stations are metres forward from the aft perpendicular.';
  const h5=structureModel(fit,'aft-hatches',records[keys.indexOf('aft-hatches')].edits,previousFrame());
  access={now:h5.cargoAccess};
  try{
    access.next=structureModel(fit,'aft-hatches',records[keys.indexOf('aft-hatches')].edits,proposalFrame()).cargoAccess;
  }catch(e){access.issue='Rebuild conflict · '+e.message;}
  setupComparison(fit,Object.fromEntries(keys.map((k,i)=>[k,records[i]])));
  controls();select(index);
}
start().catch(e=>{$('score').textContent='Could not load review';$('message').textContent=e.message;console.error(e);});
