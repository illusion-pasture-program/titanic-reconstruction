import {boilerBay} from '../ship/boilerBay.js';
import {boilerHeader,boilerControls} from './boilers.js';
import {comparisons} from './evidence.js';
import {turbineBay} from '../ship/turbine.js';
import {sectionView} from './sections.js';
import './room.css';
import layout from './room.html?raw';
import {reviewBay} from '../ship/deckBay.js';
import {cutaway} from './cutaway.js';
import {sheet} from './sheet.js';

import {editSession} from './edit.js';
import {breadth,rawPoint} from '../ship/reviewEdges.js';
import {deckZ} from '../ship/hull.js';

import {path,stages} from './checks.js';
import {reviewPath,caption} from './path.js';

function checks(row,bay,profile){
  if(bay.boilers)return bay.boilers.path.filter(c=>c.n===bay.boilers.group.n);
  if(bay.turbine)return bay.turbine.path.filter(c=>c.profile===profile&&(profile||c.deck===row.deck));
  if(bay.partition)return bay.partition.checks;
  const r=profile?bay.rows.find(r=>r.deck==='D'):row;
  const stage=stages.find(s=>s.deck===r.deck&&s.profile===profile);
  return stage.items.map(c=>{
    const [x,y]=c.locate(r,breadth);
    return {...caption(c),point:[x,y,deckZ(r.deck,x)]};
  });
}

const $=id=>document.getElementById(id);
document.title='Engine room · Titanic review';
document.body.innerHTML=layout;
const params=new URLSearchParams(location.search);
const galley=params.get('review')==='galley';
const turbine=params.get('review')==='turbine';
const boilers=params.get('review')==='boilers';
const structural=turbine||boilers;
const unit=boilers?'boilers':turbine?'turbine':galley?'galley':'engine-room';
const notebook='/api/reviews/'+unit;
const switcher=document.createElement('a');
switcher.href='?review='+(boilers?'turbine':turbine?'boilers':'turbine');
switcher.textContent=boilers?'← 03 · Turbine room':turbine?'04 · Boiler uptakes →':'03 · Turbine room →';
if(boilers)boilerHeader();
document.querySelector('.wordmark').append(switcher);
if(turbine){
  document.title='Turbine room · Titanic review';
  document.body.classList.add('turbine');
  document.querySelector('.wordmark span').textContent='RMS TITANIC   /   STRUCTURAL REVIEW   03';
  document.querySelector('h1').textContent='Turbine room · M to L';
  $('route').setAttribute('aria-label','Review 03 progress');
  document.querySelector('#review-dialog .tag').textContent='Review 03 · Turbine room · M to L';
  $('mode').innerHTML='<button data-mode="joined">Assembled</button><button data-mode="both">M–K</button><button data-mode="apart">Exploded</button><button data-mode="solo">Solo</button><button data-mode="section">Section</button>';
  $('mode').children[1].title='Show the adjoining engine room beyond L';
}
if(galley){
  document.title='Galley partitions · Titanic review';
  document.body.classList.add('galley');
  document.querySelector('.wordmark span').textContent='RMS TITANIC   /   STRUCTURAL REVIEW   02';
  document.querySelector('h1').textContent='Galley partitions · D';
  $('levels').setAttribute('aria-label','Partition groups');
  $('route').setAttribute('aria-label','Review 02 progress');
  document.querySelector('#review-dialog .tag').textContent='Review 02 · D deck · Galley partitions';
  $('plan').parentElement.hidden=true;
  $('mode').innerHTML='<button data-mode="walls">Walls</button><button data-mode="top">From above</button>';
  document.querySelector('.model .foot').innerHTML='<span><i></i> Proposed walls &nbsp; <i class="gold"></i> Selected</span><span>Orbit · Click a wall to review</span>';
  $('edit').textContent='Edit walls';
}
async function start(){
  const state=await (await fetch('/api/alignment')).json();
  const {revision,plans}=state;
  const engine=reviewBay(state);
  const bay=boilers?boilerBay(engine,state):turbine?turbineBay(engine,plans):engine;
  const session=await editSession(bay,state,unit);
  let step=0,records=[];
  const requested=(bay.boilers??bay.turbine)?.path.find(c=>c.id===params.get('check'))??
    (boilers&&!['pin','deck','uptake'].some(key=>params.has(key))?bay.boilers.path.find(c=>!session.answered(c)):null);
  const reviewDeck=c=>boilers&&c?.deck==='D'?'C':c?.deck;
  if(boilers){
    const n=requested?.n??Number(params.get('uptake'));
    if([1,2,3].includes(n))bay.boilers.select(n);
  }
  let row=bay.rows.find(r=>r.deck===(reviewDeck(requested)??(galley?'D':params.get('deck')??(structural?'G':'D'))))??bay.rows.find(r=>r.deck==='D');
  let mode=structural?'joined':galley?'walls':'apart',profile=!!requested?.profile,overlay=true,pinning=false,notes=[],draft=null;
  function pickWall(id){
    const index=bay.partition.checks.findIndex(c=>c.id===id);
    if(index<0||pinning)return;
    step=index;show();
  }
  const pairAt=x=>bay.boilers.groups.find(g=>x>=g.limits[0]&&x<=g.limits[1])??bay.boilers.group;
  function modelHit(d,point){
    if(boilers&&pairAt(point[0])!==bay.boilers.group)choosePair(pairAt(point[0]).n);
    select(d);
    if(pinning)compose('model',point);
  }
  const hover=(deck,point)=>drawing.locate(deck,point);
  const model=cutaway($('scene'),bay,select,modelHit,hover,pickWall);
  const evidence=turbine&&comparisons(bay,plans);
  const frame=structural&&sectionView(bay,refresh,modelHit,hover);
  const editor=session.connect(()=>row,refresh,model,d=>{
    if(d)drawing.invalidate(d);
    refresh();renderNotes();
  },r=>boilers?bay.boilers.affected(r):turbine?bay.turbine.affected(r):galley?bay.partition.checks:path.filter(c=>c.deck===r.deck));
  const drawing=sheet($('ink'),bay,plans,point=>{
    if(pinning){
      compose(profile?'profile':'plan',point);
      if(profile)draft.raw=rawPoint(bay.fit.reconciliation.profile,[point[0],point[2]]);
    }
  },jump,model,editor,pickWall);
  const boilerStep=()=>row.deck==='G'?0:['F','E'].includes(row.deck)?1:2;
  if(boilers)step=boilerStep();
  function choosePair(n){
    drawing.cancel();drawing.clear();editor.enable(false);
    bay.boilers.select(n);
    frame.focus(bay.boilers.group.mid);
    params.set('uptake',n);params.delete('check');params.delete('pin');
    history.replaceState(null,'','?'+params);
    refresh();drawing.fit();
  }
  const pairUI=boilers&&boilerControls(bay,plans,session,choosePair,deck=>{
    if(deck==='Profile')section(true);
    else {profile=false;select(deck);}
  },revision);
  function prepare(){
    drawing.cancel();editor.enable(false);pinMode(false);
    $('panel').hidden=true;
    refresh();
  }
  function go(c){
    prepare();
    if(boilers)choosePair(c.n);
    profile=c.profile;step=0;
    select(reviewDeck(c));
    step=checks(row,bay,profile).findIndex(item=>item.id===c.id);
    show();
  }
  const route=reviewPath(session,bay,revision,go,prepare,refresh,stage=>{
    if(galley)return go(stage.items.find(c=>!session.answered(c))??stage.items[0]);
    step=0;
    if(stage.profile){editor.enable(false);mode=structural?'joined':'compare';}
    profile=stage.profile;
    select(stage.deck);
  });
  const press=(el,on)=>el.setAttribute('aria-pressed',String(on));
  function select(deck){
    drawing.cancel();drawing.clear();
    if(deck!==row.deck)step=0;
    row=bay.rows.find(r=>r.deck===deck);
    params.delete('pin');
    params.set('deck',deck);
    if(structural)params.delete('check');
    if(boilers){step=boilerStep();params.set('uptake',bay.boilers.group.n);}
    history.replaceState(null,'','?'+params);
    refresh();
  }
  function refresh(){
    if(!profile&&mode==='compare')mode='apart';
    if(!galley&&!structural)$('compare').hidden=!profile;
    for(const el of $('mode').children)press(el,el.dataset.mode===mode);
    press($('plan'),!profile);press($('profile'),profile);press($('overlay'),overlay);
    const {deck,x0,x1,y0,y1,area,gap}=row;
    editor.controls(row);
    $('source').textContent=profile?'NARA profile':deck+' deck · '+plans[deck].source.replace('plate','Plate ');
    $('measure-title').textContent=deck+' deck opening';
    $('size').textContent=(x1-x0).toFixed(2)+' × '+(y1-y0).toFixed(2)+' m';
    const modified=Object.keys(session.current(row)).length;
    $('area').textContent=area.toFixed(1)+' m² · '+(modified?'Edited draft':(gap*1000).toFixed(1)+' mm at marks');
    if(profile){
      const [e,d]=bay.rows.slice(-2);
      const dimensions=r=>(r.x1-r.x0).toFixed(2)+' × '+(r.y1-r.y0).toFixed(2)+' m';
      $('measure-title').textContent='Engine room openings';
      $('size').textContent='D  '+dimensions(d);
      $('area').textContent='E  '+dimensions(e);
    }
    const list=checks(row,bay,profile),c=list[step];
    if(boilers){
      const slicing=mode==='section';
      frame.update(deck,slicing);
      $('texture').disabled=slicing;$('home').disabled=slicing;
      $('scene').classList.toggle('slicing',slicing);
    }
    if(turbine){
      evidence.update(c);
      const slicing=mode==='section';
      frame.update(deck,slicing);
      $('texture').disabled=slicing;
      $('home').disabled=slicing;
      $('scene').classList.toggle('slicing',slicing);
      document.querySelector('.model .foot').innerHTML=slicing?
        '<span><i></i> Selected deck &nbsp; <i class="gold"></i> Casing wall</span><span>Slide from M to L · Click a level</span>':
        mode==='both'?'<span><i></i> Turbine room &nbsp; · &nbsp; Blue outlines beyond L show the engine room</span>':
        '<span><i></i> Deck &nbsp; <i class="gold"></i> Casing</span><span>M–K adds the engine room · Drag to orbit</span>';
      if(deck==='G'&&row.platformEnd>x1){
        document.querySelector('.model .foot span').innerHTML+=' &nbsp; <i style="background:#62baff"></i> Platform';
      }
      $('measure-title').textContent=profile?'M to L · profile':deck+' deck · '+(deck==='D'?'Proposed trace':'Opening');
      if(profile){
        $('size').textContent=(row.ends[1]-row.ends[0]).toFixed(2)+' m';
        $('area').textContent='Tank top through D';
      }else{
        $('area').textContent=area.toFixed(1)+' m² · '+(x1===row.ends[1]?'Meets L':(row.ends[1]-x1).toFixed(2)+(row.platformEnd?' m platform':' m to L'));
      }
    }
    if(galley){
      bay.partition.active=c.id;
      const selected=bay.partition.walls.filter(w=>w.group===c.id);
      const length=selected.reduce((sum,{start:a,end:b})=>sum+Math.hypot(a[0]-b[0],a[1]-b[1]),0);
      $('measure-title').textContent=c.label;
      $('size').textContent=length.toFixed(2)+' m';
      $('area').textContent=selected.length+' runs · D to C · Height inferred';
      $('edit').textContent=editor.active()?'Done editing':'Edit walls';
    }
    $('step').textContent=(step+1)+' / '+list.length+' · '+c.label;
    $('check').textContent=c.question;
    route.update(c);
    const yes=session.answered(c);
    press($('yes'),yes);
    $('yes').disabled=!!session.approval;
    $('yes').textContent=session.approval?'✓ Approved':yes?'✓ Yes · Undo':'Yes';
    $('progress').textContent=list.filter(session.answered).length+' of '+list.length+' confirmed';
    $('rev').textContent=(session.approval?'Approved':'Preview')+' · Rev '+revision+' · '+bay.proposed.length+' proposed links';
    if(galley)$('rev').textContent=(session.approval?'Approved':'Preview')+' · Rev '+revision+' · 20 wall runs';
    if(turbine)$('rev').textContent=(session.approval?'Approved':'Proposal')+' · Rev '+revision+' · Stepped walls';
    if(boilers)pairUI(row,profile,mode);
    model.update(deck,mode);drawing.update(row,profile,overlay);
  }
  function show(){
    if(!boilers&&profile&&row.deck!=='D')select('D');
    const c=checks(row,bay,profile)[step];
    params.delete('pin');
    if(boilers){
      if(c.profile)profile=true;
      if(!profile&&row.deck!==c.deck&&!(row.deck==='C'&&c.deck==='D'))select(c.deck);
      frame.focus(c.point[0]);
    }
    if(galley||structural)params.set('check',c.id);
    if(turbine){
      frame.focus(c.point[0]);
      if(c.id==='profile.bottom')mode='section';
      else if(c.id==='F.front')mode='both';
      else if(mode==='both'||mode==='section')mode='joined';
    }
    history.replaceState(null,'','?'+params);
    if(profile&&!boilers&&mode!=='section')mode=structural?'joined':'compare';
    overlay=true;refresh();
    if(boilers&&(profile||row.deck==='C'))drawing.fit();
    else drawing.show(c.point,c.span,profile);
  }
  $('show').onclick=$('check').onclick=()=>{
    const detail=boilers&&profile&&row.deck==='F'&&bay.boilers.group.n===2;
    show();
    if(detail)drawing.zoomToRoof();
  };
  function advance(delta){
    route.advance(checks(row,bay,profile)[step],delta);
  }
  $('prev').onclick=()=>advance(-1);
  $('next').onclick=()=>advance(1);
  $('yes').onclick=()=>{
    const c=checks(row,bay,profile)[step];
    session.answer(c);
    if(session.answered(c))route.advance(c,1,true);
    else refresh();
  };
  $('flag').onclick=()=>{
    if(unfinished())return;
    if(!boilers)show();
    const c=checks(row,bay,profile)[step];
    const point=boilers&&!profile&&c.deck!==row.deck?[row.x0,0,deckZ(row.deck,row.x0)]:c.point;
    compose(profile?'profile':'plan',point);
    $('comment').value=(boilers?'No. '+c.n+' · ':'')+c.label+' — ';
  };
  $('edit').onclick=()=>{
    drawing.cancel();
    pinMode(false);
    if(profile){step=boilers?boilerStep():0;params.delete('check');history.replaceState(null,'','?'+params);}
    profile=false;overlay=true;
    editor.enable(!editor.active());
    refresh();
  };
  function section(on){
    drawing.cancel();drawing.clear();
    if(on){editor.enable(false);mode=structural?'joined':'compare';}
    profile=on;step=boilers?boilerStep():0;
    if(structural){params.delete('check');history.replaceState(null,'','?'+params);}
    refresh();
  }
  $('plan').onclick=()=>section(false);
  $('profile').onclick=()=>section(true);
  $('overlay').onclick=()=>{
    drawing.cancel();drawing.clear();
    overlay=!overlay;if(!overlay)editor.enable(false);refresh();
  };
  $('fit').onclick=()=>{drawing.fit();if(galley)model.reset();};
  $('home').onclick=model.reset;
  for(const b of $('mode').children)b.onclick=()=>{mode=b.dataset.mode;refresh();if(galley)model.reset();};
  const pinMode=on=>{
    if(on){drawing.cancel();editor.enable(false);refresh();}
    pinning=on;
    $('prompt').textContent='Click either view to place a pin · Esc cancels';
    $('prompt').hidden=!on;
    $('pin').textContent=on?'Cancel pin':'＋ Pin feedback';
    document.body.classList.toggle('pinning',on);
  };
  const showPoint=p=>p?' · '+['x','y','z'].map((a,i)=>a+' '+p[i].toFixed(2)).join('  ')+' m':'';
  function unfinished(){
    if(!$('comment').value.trim())return false;
    $('panel').hidden=false;
    $('status').textContent='Save or clear your current note first.';
    return true;
  }
  $('ui').onclick=()=>{if(!unfinished())compose('ui',null);};
  function compose(view,point){
    pinMode(false);
    draft={revision,deck:view==='ui'?null:row.deck,view,point:point?.map(x=>+x.toFixed(4))??null};
    $('panel').hidden=false;
    if(view==='plan'&&point)draft.raw=rawPoint(bay.fit.reconciliation[row.deck],point);
    $('context').textContent=view==='ui'?'UI feedback · No map pin':draft.deck+' deck · '+view+showPoint(point);
    $('status').textContent='';
    $('comment').focus();
  }
  function jump(i){
    const n=notes[i];
    if(structural&&!pinsVisible){pinsVisible=true;showPins();}
    if(n.view==='ui'){if(!unfinished())compose('ui',null);return;}
    editor.enable(false);
    profile=n.view==='profile';step=0;overlay=true;
    if(structural&&mode==='section')mode='joined';
    if(boilers&&n.point)choosePair(pairAt(n.point[0]).n);
    if(profile)mode=structural?'joined':'compare';
    select(n.deck);
    params.set('pin',String(i+1));
    history.replaceState(null,'','?'+params);
    if(n.point){
      const list=checks(row,bay,profile);
      const distance=c=>Math.hypot(c.point[0]-n.point[0],c.point[profile?2:1]-n.point[profile?2:1]);
      const nearest=list.reduce((a,b)=>distance(a)<distance(b)?a:b);
      const [x,y]=n.point;
      if(boilers)step=boilerStep();
      else if(galley||turbine){
        const legacy={'Strip beside L':'G.front','Aft step':'F.aft','Passage at L':'E.link'};
        const item=list.find(c=>n.text.startsWith(c.label+' —')||c.id===legacy[n.text.split(' —')[0]]);
        step=list.indexOf(item??nearest);refresh();
      }else if(!profile&&Math.abs(Math.abs(y)-breadth(n.deck,x))<.5){
        step=list.findIndex(c=>c.id===n.deck+(y>0?'.port':'.starboard'));
      }else if(distance(nearest)<1)step=list.indexOf(nearest);
      refresh();
      drawing.show(n.point,7,profile&&(structural||distance(nearest)<1));
    }else drawing.fit();
    $('panel').hidden=true;
    pinMode(false);
    if(turbine&&n.text.startsWith('Ceiling at E —'))evidence.open('E.link');
    if(turbine&&n.text.startsWith('Hull at G —'))evidence.open('hull');
  }
  let pinsVisible=!structural;
  const togglePins=document.createElement('button');
  function showPins(){
    press(togglePins,pinsVisible);
    const list=pinsVisible?notes:[];
    drawing.annotate(list);model.annotate(list,jump);
  }
  if(structural){
    togglePins.textContent='Pins';
    togglePins.title='Show or hide saved feedback pins in both views';
    $('notes').after(togglePins);
    togglePins.onclick=()=>{pinsVisible=!pinsVisible;showPins();};
  }
  function renderNotes(){
    notes=records.map(n=>n.view==='plan'&&Math.abs(n.point?.[1])>30&&n.text.startsWith('Meta feedback')?
      {...n,view:'ui',point:null,deck:null}:session.project(n));
    $('count').textContent=notes.length;
    $('entries').replaceChildren(...notes.map((n,i)=>{
      const b=document.createElement('button');
      b.textContent=(i+1)+' · '+(n.view==='ui'?'UI feedback':n.deck+' deck · '+n.view)+' · rev '+n.revision+'\n'+n.text;
      b.onclick=()=>jump(i);
      return b;
    }));
    showPins();
  }
  $('pin').onclick=()=>{
    if(unfinished())return;
    $('panel').hidden=true;pinMode(!pinning);
  };
  $('notes').onclick=()=>{
    if(!$('panel').hidden)$('panel').hidden=true;
    else if($('comment').value.trim()&&draft){pinMode(false);$('panel').hidden=false;}
    else compose(profile?'profile':'plan',null);
  };
  $('close').onclick=()=>{$('panel').hidden=true;};
  $('form').onsubmit=async e=>{
    e.preventDefault();
    const text=$('comment').value.trim();
    if(!text||!draft||$('save').disabled)return;
    $('save').disabled=true;
    try{
      const res=await fetch(notebook,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...draft,text})});
      if(!res.ok)throw Error();
      records=await res.json();pinsVisible=true;renderNotes();
      $('comment').value='';$('panel').hidden=true;
    }catch{$('status').textContent='Could not save. Your note is still here.';}
    finally{$('save').disabled=false;}
  };
  document.addEventListener('keydown',e=>{
    if(document.querySelector('dialog[open]'))return;
    if(e.key==='Escape'){
      $('panel').hidden=true;pinMode(false);drawing.cancel();drawing.clear();editor.enable(false);refresh();
    }
    if(e.target===$('comment')){
      if(e.key==='Enter'&&(e.ctrlKey||e.metaKey))$('form').requestSubmit();
      return;
    }
    if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){
      e.preventDefault();$('undo').click();return;
    }
    if(e.altKey||e.ctrlKey||e.metaKey)return;
    const key=e.key.toLowerCase();
    if(key===' '){e.preventDefault();drawing.hide(true);}
    if(e.repeat)return;
    if(galley&&['arrowleft','arrowright'].includes(key))advance(key==='arrowright'?1:-1);
    else if(!galley&&['a','q'].includes(key)){
      const next=bay.rows[bay.rows.indexOf(row)+(key==='a'?-1:1)];
      if(next)select(next.deck);
    }
    if(key==='p')$('pin').click();
  });
  window.addEventListener('keyup',e=>{if(e.key===' ')drawing.hide(false);});
  window.addEventListener('blur',()=>drawing.hide(false));
  if(requested)step=checks(row,bay,profile).indexOf(requested);
  if(galley)step=Math.max(0,bay.partition.checks.findIndex(c=>c.id===params.get('check')));
  refresh();
  drawing.warm();
  try{
    records=await (await fetch(notebook)).json();
    renderNotes();
    const pin=Number(params.get('pin'))-1;
    if(notes[pin])jump(pin);
    else if(requested||galley&&params.has('check'))show();
  }
  catch{$('count').textContent='offline';}
}
start().catch(e=>{$('loading').textContent=e.message;console.error(e);});