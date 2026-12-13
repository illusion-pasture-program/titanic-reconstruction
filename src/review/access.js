import {acceptedAccess} from '../ship/acceptedAccess.js';
import report from '../../data/evidence/envelope.json' with {type:'json'};
import receipt from '../../data/accepted/escapes.json' with {type:'json'};
import {workingAccess} from './accessParent.js';
import {questions,level,span,direction,assessment,cm,metres,notebook} from './accessReview.js';
import {hash} from './escapeDecision.js';
import {paper,sheetName} from './escapePaper.js';
import {planSheets,adjacent,thirdPlan,planView} from './accessPlans.js';
import {deckOf} from '../ship/interdeckSurvey.js';
import {accessScene} from './accessScene.js';
import {overview} from './accessOverview.js';
import {accessExport} from '../ship/accessExport.js';
import {connectedFlights} from '../ship/access.js';
import {elevation} from '../ship/escapeStudy.js';

const $=id=>document.getElementById(id),dialog=document.querySelector('dialog'),content=$('content');
const book='/api/reviews/interdeck';
const press=(id,v)=>$(id).setAttribute('aria-pressed',v);
const add=(tag,text,host=content)=>{
  const e=document.createElement(tag);e.textContent=text;host.append(e);return e;
};
function button(label,fn,host){
  const b=add('button',label,host);b.onclick=fn;return b;
}
function link(label,url){
  const a=add('a',label);a.href=url;a.target='_blank';a.rel='noopener';
}
function open(title){
  $('heading').textContent=title;content.replaceChildren();
  if(!dialog.open)dialog.showModal();dialog.scrollTop=0;
}
async function api(url,row){
  const r=await fetch(url,row?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(row)}:{cache:'no-store'});
  if(!r.ok)throw Error('Could not '+(row?'save to ':'load ')+url);
  return r.json();
}
async function start(){
  const [spec,parent,notes,records]=await Promise.all(['/data/evidence/reconcile-spec.json','/api/review-draft/envelope','/api/reviews/escapes',book].map(url=>api(url)));
  const model=notes.length?await workingAccess(report,spec,parent,notes):await acceptedAccess(spec);
  if(!parent.promoted||parent.scope!==spec.structuralReadings.envelope.approval.scope)throw Error('Deck approval changed.');
  const {observed:runs,ship,walks,s,checks}=model,ids=Object.keys(questions);
  const scope=await hash([model.scope,questions]);
  const find=id=>runs.find(q=>q.id===id);
  // Preserve an unchanged decision when an unrelated group is revised.
  // Include connected flights, drawings, approaches and the reverse test.
  const fingerprints=Object.fromEntries(await Promise.all(model.runs.map(async q=>[
    q.id,await hash([receipt.scope,q.id,questions[q.id],connectedFlights(model.runs,q)])
  ])));
  const read=log=>notebook(log,receipt.scope,scope,ids,fingerprints);
  let journal=read(records),active,reverse=false,stack=false,compare=false,ink=false,pinning=false,saving=false,scene;
  const sheets=planSheets(s.maps);
  let selected=1,triple=false;
  const panels=['left','right','third'].map((id,j)=>{
    const el=$(id),host=el.parentElement,bar=add('div','',host);
    bar.className='sheets';
    const title=['Left','Right','Third'][j]+' plan';
    const menu=add('select','',bar);
    menu.setAttribute('aria-label',title+' drawing');
    for(const key of sheets)menu.add(new Option(sheetName(key),key));
    menu.onchange=()=>{select(j);change(j,menu.value);menu.blur();syncLink();};
    const arrows=[1,-1].map(step=>{
      const b=button(step===1?'↑':'↓',()=>stepPlan(j,step),bar);
      b.title=title+(step===1?' · Up a deck (Q)':' · Down a deck (A)');
      b.setAttribute('aria-label',b.title);return b;
    });
    host.onpointerdown=host.onfocusin=()=>select(j);
    el.addEventListener('wheel',()=>select(j),{passive:true});
    return {el,host,menu,arrows,...paper(el,s,report,spec,p=>edit('comment',{...p,panel:j}))};
  });
  function select(j){
    selected=j;
    panels.forEach((p,i)=>p.host.classList.toggle('active',i===j));
  }
  const displayed=()=>panels.filter(p=>!p.host.hidden).map(p=>p.sheet);
  function syncLink(overviewOpen=false){
    const params=new URLSearchParams({run:active.id});
    if(triple||!$('original').hidden)params.set('plans',displayed().join(','));
    if(overviewOpen)params.set('view','ship');
    history.replaceState(null,'','?'+params);
  }
  function change(j,sheet,camera=panels[j].camera(),spot){
    const p=panels[j],view=planView(active,sheet);
    p.menu.value=p.sheet=sheet;
    p.el.setAttribute('aria-label',sheetName(sheet)+(view.context?' · reference':' · reading'));
    p.host.classList.toggle('reference',!!view.context);
    p.arrows.forEach((b,i)=>b.disabled=!adjacent(sheets,sheet,i?-1:1));
    const {start,finish}=active.c.flights[0];
    if(!view.context)view.up=reverse?[finish,start]:[start,finish];
    p.set(view,spot,camera);p.compare(compare);
    $('original').hidden=active.readings.every((m,i)=>panels[i].sheet===m.sheet);
  }
  function stepPlan(j,step){
    const sheet=adjacent(sheets,panels[j].sheet,step);
    if(sheet){select(j);change(j,sheet);syncLink();}
  }
  function third(on){
    triple=on;panels[2].host.hidden=!on;
    $('figures').classList.toggle('triple',on);
    press('extra',on);$('extra').textContent=on?'− Third plan':'+ Third plan';
  }
  $('extra').onclick=()=>{
    const camera=panels[selected].camera();
    third(!triple);
    if(triple)change(2,thirdPlan(sheets,active),camera);
    select(triple?2:1);syncLink();
  };
  $('original').onclick=()=>{
    active.readings.forEach((m,j)=>change(j,m.sheet,null));
    select(1);syncLink();
  };
  function list(){
    $('progress').textContent=runs.length+' flights · '+(ids.length-journal.pending.length)+' of '+ids.length+' checked'+(journal.flags.length?' · '+journal.flags.length+' flags':'');
    $('bar').firstChild.style.width=(1-journal.pending.length/ids.length)*100+'%';
    $('notes').textContent='Notebook · '+journal.events.filter(e=>e.note).length;
    $('batch').textContent=journal.accepted?'Trial accepted ✓':'Review batch →';
    const host=$('list');host.replaceChildren();
    function item(q,check){
      const b=button(q.key==='stewards'?'Stewards · '+span(q):q.title,()=>go(q),host);
      const flagged=journal.flags.some(e=>e.id===q.id);
      const tag=add('span',flagged?'Flagged':journal.done(q.id)?'✓ Confirmed':span(q)+(check?' · review':q.hypothesis?' · inferred':' · drawn direction'),b);
      if(flagged)tag.className='open';else if(journal.done(q.id))tag.className='done';
      if(q===active)b.setAttribute('aria-current','true');
    }
    add('h3','Start here · '+ids.length+' decisions',host);
    ids.forEach(id=>item(find(id),true));
    for(const group of new Set(runs.map(q=>q.group))){
      const others=runs.filter(q=>q.group===group&&!questions[q.id]);
      if(!others.length)continue;
      add('h3',group+' · optional',host);others.forEach(q=>item(q,false));
    }
  }
  function hide(v){panels.forEach(p=>p.hide(v));press('ink',v);}
  function pin(v){
    pinning=v;document.body.classList.toggle('pinning',v);press('pin',v);
    $('pin').textContent=v?'Cancel pin':'Pin on drawing';
    $('status').textContent=v?'Click a drawing to add your note.':'';
  }
  function show(reframe=true){
    const q=active,question=questions[q.id],result=assessment(q,reverse);
    const {start,finish}=q.c.flights[0];
    panels.forEach(p=>p.direction(reverse?[finish,start]:[start,finish]));
    press('reverse',reverse);press('stack',stack);press('compare',compare);
    $('mode').textContent='Up · '+direction(q,reverse);
    $('reverse').hidden=q.edge;
    $('reverse').textContent=reverse?'Back to trial':'Test reverse';
    $('finding').classList.toggle('bad',result.blocked);
    $('findingTitle').textContent=reverse?result.blocked?'Reverse · conflict':'Reverse · alternative only':q.hypothesis?'Inferred direction · trial':'Direction from plans · trial';
    $('result').textContent=result.text;
    $('stats').textContent=metres(q.width)+' wide · '+metres(q.c.top-q.c.bottom)+' rise · '+(q.edge?'Existing edge':'Trial cut on '+level(q.to))+' · '+(compare?'Dashed blue = model':'Orange = drawing and proposed climb');
    $('yes').textContent=reverse?'Return to trial':journal.done(q.id)?'Confirmed ✓':question?.[2]??'Looks right';
    $('yes').disabled=!reverse&&journal.done(q.id);
    $('hint').textContent=reverse?'This tests one reversed flight. The trial is unchanged. Comment or flag this version to suggest it.':
      question?.[1]??'Follow the orange uphill arrow. Use Model fit to compare the proposed flight with each drawing.';
    if(scene){
      const {range,rises}=scene.show(q,reverse,stack,reframe);
      const decks=range.length>3?level(range[0])+' → '+level(range.at(-1)):range.map(level).join(' → ');
      $('caption').textContent=(reverse?'Reverse':'3D')+' · '+decks;
      $('viewer').querySelector('span').textContent=rises.length>1?'Orange trial · Blue nearby stairs':'Orange flight · Green approaches';
    }
  }
  function go(q,spot,alt=false,context){
    if(saving||!q)return;
    dialog.close();active=q;reverse=alt&&!q.edge;pin(false);ink=false;hide(false);
    const i=ids.indexOf(q.id),question=questions[q.id];
    stack=['stewards-boat','mail-f','stores-e','second-g','open-f'].includes(q.id);
    compare=['mail-f','fire-p'].includes(q.id);
    $('step').textContent=(question?'Decision '+(i+1)+' of '+ids.length:'Optional')+'  /  '+q.title+'  /  '+span(q);
    $('question').textContent=question?.[0]??'Climb toward '+direction(q,false)+' on this flight?';
    third(spot?.panel===2||(context?context.length===3:triple));
    panels.forEach((p,j)=>{
      if(p.host.hidden)return;
      const marker=spot?.panel===j?spot:null;
      const key=marker?.sheet??context?.[j];
      change(j,sheets.includes(key)?key:q.readings[j]?.sheet??thirdPlan(sheets,q),null,marker);
    });
    select(spot?.panel??(triple?2:1));
    $('atlas').href='/bays.html?access=1&bay='+q.route.from[0].split('/')[0]+'&deck='+q.from+'&feature='+encodeURIComponent(q.id);
    list();show();
    $('status').textContent=journal.flags.some(e=>e.id===q.id)?'Flag open · see Notebook':journal.done(q.id)?'Decision saved':'';
    syncLink();
  }
  function next(step){
    const set=questions[active.id]?ids.map(find):runs.filter(r=>!questions[r.id]);
    go(set[(set.indexOf(active)+set.length+step)%set.length]);
    $('list').querySelector('[aria-current]')?.scrollIntoView({block:'nearest'});
  }
  async function save(action,extra={},spot){
    if(saving)return false;
    saving=true;
    try{
      const e={unit:'access',scope,parent:receipt.scope,id:active.id,fingerprint:fingerprints[active.id],action,reverse,...extra,pin:spot};
      const row={revision:report.revision,deck:null,point:null,view:'ui',text:JSON.stringify(e)};
      if(spot){
        const xy=s.maps[spot.sheet].world(spot.raw);
        if(!xy)throw Error('Pin is outside the calibrated strip.');
        const d=deckOf(spot.sheet);
        const strip=ship.floors.find(f=>f.d===d)?.strips.find(t=>t.a<=xy[0]&&xy[0]<=t.b);
        Object.assign(row,{deck:spot.sheet,view:'plan',raw:spot.raw,point:[...xy,strip?elevation(ship,d,...xy):0]});
      }
      journal=read(await api(book,row));dialog.close();pin(false);list();
      $('status').textContent='Saved';return true;
    }catch(err){if(dialog.open)add('p',err.message);else $('status').textContent=err.message;return false;}
    finally{saving=false;}
  }
  function edit(action,spot){
    open(action==='flag'?'What needs another look?':'Leave a note');
    add('p',active.title+' · '+span(active)+(reverse?' · reverse test':'')+(spot?' · '+sheetName(spot.sheet):''));
    const text=add('textarea','');text.rows=4;text.maxLength=950;text.placeholder='Your question or correction…';
    const details=()=>({note:text.value.trim()||'Unsure',sheets:displayed()});
    const submit=button(action==='flag'?'Save flag':'Save comment',()=>save(action,details(),spot));
    submit.className='primary';
    text.oninput=()=>submit.disabled=action!=='flag'&&!text.value.trim();text.oninput();text.focus();
    text.onkeydown=e=>{if(e.key==='Enter'&&(e.ctrlKey||e.metaKey))submit.click();};
    if(spot)button('Flag this spot',()=>save('flag',details(),spot));
    button('Cancel',()=>dialog.close());
  }
  function notesView(){
    open('Access notebook');
    const notes=journal.events.filter(e=>e.note).reverse();
    if(!notes.length)add('p','No comments or flags yet.');
    for(const n of notes){
      const q=find(n.id);
      add('h3',(q?.title??n.id)+' · '+(journal.resolved(n)?'resolved':n.action)+(n.reverse?' · reverse':''));
      add('p',n.note).className='note';
      if(n.sheets)add('div',n.sheets.map(sheetName).join('  /  '));
      if(q)button('Locate',()=>go(q,n.pin,n.reverse,n.sheets));
      if(journal.flags.includes(n))button('Resolve flag',async()=>{
        if(await save('resolve',{ref:n.key,id:n.id})){go(active);notesView();}
      });
    }
  }
  function batch(){
    open(journal.accepted?'Working trial accepted':'Review the working assembly');
    add('p',runs.length+' proposed flights across '+model.areas.filter(e=>e.removed).length+' newly pierced levels. The working assembly also carries the earlier court, turbine, spiral and A/B returns.');
    add('p','This records the working geometry for coordination. Riser counts, unresolved routes and final publication remain separate.');
    if(journal.flags.length)button('Review flags',notesView);
    else if(model.conflicts.length)add('p',model.conflicts.join(' · ')).className='warn';
    else if(journal.pending.length)button('Continue · '+journal.pending.length+' decisions left',()=>go(find(journal.pending[0])));
    else if(journal.accepted)button('Reopen trial',()=>save('reopen'));
    else button('Accept working trial',()=>save('accept')).className='primary';
    button('Close',()=>dialog.close());
  }
  function table(headers,rows){
    const t=add('table','');
    for(const [i,r] of [headers,...rows].entries()){
      const tr=add('tr','',t);
      r.forEach(v=>add(i?'td':'th',v,tr));
    }
  }
  function proof(){
    const q=active;
    open(q.title+' · '+span(q));
    add('p',q.reason);
    add('h3','Fixed dimensions · '+q.parent);
    add('p',metres(q.length)+' run × '+metres(q.width)+' wide. The '+q.count+' trial risers divide this rise into '+cm(q.riser)+' steps with '+cm(q.going)+' going. The printed bars are too schematic to establish tread counts.');
    add('p',q.edge?'Uses the existing open well.':'Proposed opening removes '+q.removed.toFixed(2)+' m² on '+level(q.to)+'.');
    add('h3','Largest corner difference');
    table(['Drawing','Earlier fit','Master fit','Grid shift'],q.readings.map(m=>[sheetName(m.sheet),cm(m.before),cm(m.gap),cm(m.shift)]));
    add('p','Fit compares the worst X or Y difference to the model. Grid shift is the largest distance the same corner moved between registrations. No drawing was adjusted.');
    if(q.readings.some(m=>m.trace))add('p','On E the orange line follows the combined bank. Numerical differences compare an inferred lane inside that bank. Its corners are uncertain.');
    if(q.readings.some(m=>m.shift>.5||m.gap>.5))add('p','Over 50 cm. Keep these readings available for comparison only.').className='warn';
    add('h3','Floor test · '+q.route.from.join(', ')+' to '+q.route.to.join(', '));
    for(const [j,p] of q.approaches.entries())add('div',(j?'Upper':'Lower')+' · '+(p.clear?'supported across full width for 60 cm':'approach conflict'));
    if(q.reverse)add('p','Reversing only this flight — '+assessment(q,true).text);
    add('h3','Original readings');
    for(const m of q.readings){
      add('div',sheetName(m.sheet)+' · strip '+m.raw[0].join(', ')+' to '+m.raw[2].join(', '));
      if(m.supersedes)add('p',m.note+' Earlier reading '+m.supersedes.raw[0].join(', ')+' to '+m.supersedes.raw[2].join(', ')+'.');
      link('Open '+sheetName(m.sheet)+' ↗',panels[0].url(m.sheet));
    }
    link('Inventory evidence ↗','/interdeck.html?item='+q.key);
    link('Method and limits ↗','/docs/access.md');
  }
  function audit(){
    open('What fits together?');
    if(model.conflicts.length)add('p',model.conflicts.join(' · ')).className='warn';
    const holes=runs.filter(q=>!q.edge);
    add('p',runs.length+' flights · '+holes.length+' new openings · '+runs.reduce((a,q)=>a+q.count-1,0)+' trial treads. '+model.net.routes.length+' stair rises including the published ones.');
    add('p',checks.filter(c=>c.overlap>0).length+' obstructed openings. '+runs.flatMap(q=>q.approaches).filter(p=>p.clear).length+' of '+2*runs.length+' approach strips have floor across the entire width.');
    button('Download working coordinates · JSON',()=>{
      const url=URL.createObjectURL(new Blob([JSON.stringify(accessExport(model))],{type:'application/json'}));
      const a=document.createElement('a');a.download='titanic-access-trial-'+report.revision+'.json';a.href=url;
      a.click();setTimeout(()=>URL.revokeObjectURL(url),10000);
    });
    add('h3','Proposed changes to floor area');
    table(['Floor','Openings','Removed'],model.areas.filter(e=>e.removed).map(e=>[level(e.d),holes.filter(q=>q.to===e.d).length,e.removed.toFixed(2)+' m²']));
    add('h3','Connected landings and boiler approaches');
    add('p','Each test uses a continuous 70 cm strip including the turns. It tests floor support and transverse walls. Partitions, machinery, doors and usable headroom still need separate checks.');
    table(['Approach','Deck','Floor'],walks.map(w=>[w.id,w.d,w.clear?'Supported':'Conflict']));
    add('h3','Drawing differences over 50 cm');
    add('p','Includes changes between registrations. Select any flight to see the original readings.');
    for(const q of runs.filter(q=>q.readings.some(m=>m.shift>.5||m.gap>.5)))
      button(q.title+' · '+span(q),()=>go(q));
    add('h3','Remaining evidence');
    add('p','These '+model.remaining.length+' stair leads have no new trial flight. The court, upper turbine and spiral landing remain in the trial. Machinery ladders, lifts and other fittings stay in the inventory.');
    for(const item of model.remaining)link(item.name+' ↗','/interdeck.html?item='+item.id);
    link('All remaining leads ↗','/interdeck.html');
    link('Method and limits ↗','/docs/access.md');
  }
  $('yes').onclick=async()=>{
    if(reverse){reverse=false;show();return;}
    if(journal.flags.some(e=>e.id===active.id)){notesView();return;}
    if(!await save('yes'))return;
    if(questions[active.id]&&journal.pending.length)go(find(journal.pending[0]));
    else{go(active);if(!journal.pending.length&&!journal.accepted)batch();}
  };
  $('batch').onclick=batch;$('audit').onclick=audit;$('proof').onclick=proof;$('notes').onclick=notesView;
  $('prev').onclick=()=>next(-1);$('next').onclick=()=>next(1);
  $('compare').onclick=()=>{compare=!compare;ink=false;hide(false);panels.forEach(p=>p.compare(compare));show(false);};
  $('ink').onclick=()=>{ink=!ink;hide(ink);};
  $('pin').onclick=()=>{ink=false;hide(false);pin(!pinning);};
  $('comment').onclick=()=>edit('comment');$('flag').onclick=()=>edit('flag');
  $('reverse').onclick=()=>{reverse=!reverse;ink=false;hide(false);show(false);};
  $('stack').onclick=()=>{stack=!stack;show();};
  $('top').onclick=()=>scene?.reset(true);
  $('reset').onclick=()=>{panels.forEach(p=>p.fit());scene?.reset();};
  dialog.onclose=()=>{if(pinning&&!dialog.open)pin(false);};
  let openMap;
  $('overview').onclose=()=>syncLink();
  $('overviewButton').onclick=()=>{
    openMap??=overview(model,go);openMap();
    syncLink(true);
  };
  document.onkeydown=e=>{
    if(dialog.open||$('overview').open||e.ctrlKey||e.altKey||e.metaKey)return;
    if(e.target.tagName==='SELECT'&&!['q','a'].includes(e.key.toLowerCase()))return;
    if(e.key===' '){e.preventDefault();hide(true);}
    if(e.key==='Escape')pin(false);
    if(e.key==='ArrowRight')next(1);
    if(e.key==='ArrowLeft')next(-1);
    if(['q','a'].includes(e.key.toLowerCase())){
      const step=e.key.toLowerCase()==='q'?1:-1;
      e.preventDefault();
      if(!e.shiftKey){stepPlan(selected,step);return;}
      const other=runs.filter(q=>step>0?q.from===active.to:q.to===active.from)
        .sort((a,b)=>Math.hypot(a.x-active.x,a.y-active.y)-Math.hypot(b.x-active.x,b.y-active.y))[0];
      if(other&&Math.hypot(other.x-active.x,other.y-active.y)<5)go(other);
      else $('status').textContent='No nearby trial flight on that level';
    }
  };
  document.onkeyup=e=>{if(e.key===' ')hide(ink);};
  document.querySelector('article').hidden=false;
  try{scene=accessScene($('scene'),model);}
  catch(e){$('viewer').hidden=true;$('figures').classList.add('flat');$('top').hidden=true;$('stack').hidden=true;$('overviewButton').hidden=true;$('error').hidden=false;$('error').textContent='3D unavailable · '+e.message;}
  const params=new URLSearchParams(location.search);
  go(find(params.get('run'))??find(journal.pending[0]??ids[0]),null,false,params.get('plans')?.split(','));
  if(params.get('view')==='ship'&&scene)$('overviewButton').click();
}
start().catch(e=>{$('error').hidden=false;$('error').textContent=e.message;console.error(e);});
