import {acceptedDecks} from '../../alignment/published-envelope.mjs';
import report from '../../data/evidence/envelope.json' with {type:'json'};
import {survey} from '../ship/interdeckSurvey.js';
import {escapeStudy,elevation,surveyScope} from '../ship/escapeStudy.js';
import {notebookScope} from './interdeckFeedback.js';
import {isProfile,cm} from './escapeCases.js';
import {paper,sheetName} from './escapePaper.js';
import {escapeScene} from './escapeScene.js';
import {plateAxes} from '../ship/plateVI.js';
const $=id=>document.getElementById(id);
const dialog=document.querySelector('dialog'),content=$('content');
const book='/api/reviews/escapes';
async function get(url,body){
  const r=await fetch(url,body?{method:'POST',body:JSON.stringify(body),headers:{'Content-Type':'application/json'}}:{cache:'no-store'});
  if(!r.ok)throw Error('Could not '+(body?'save':'load')+' '+url);
  return r.json();
}
function open(text){
  $('heading').textContent=text;content.replaceChildren();if(!dialog.open)dialog.showModal();dialog.scrollTop=0;
}
function add(tag,text,host=content){
  const el=document.createElement(tag);el.textContent=text;host.append(el);return el;
}
function btn(text,fn,host=content){const b=add('button',text,host);b.onclick=fn;return b;}
const press=(el,v)=>el.setAttribute('aria-pressed',String(v));
const link=(label,url)=>{const a=add('a',label);a.href=url;a.target='_blank';a.rel='noopener';};
import {escapeChecks} from './escapeDecision.js';
async function start(){
  const [spec,parent,notes]=await Promise.all([get('/data/evidence/reconcile-spec.json'),get('/api/review-draft/envelope'),get(book)]);
  if(!parent.promoted||parent.scope!==spec.structuralReadings.envelope.approval.scope||spec.revision!==report.revision)throw Error('Deck inputs changed. Recheck the accepted inventory.');
  const s=survey(acceptedDecks(),report,spec);
  const journal=await notebookScope(parent,s);
  const study=escapeStudy(s,report,journal.identity('tower'));
  const axes=plateAxes({boilers:{groups:[{limits:[study.wall('K','G')]}]}});
  const {checks,asked,scope}=await escapeChecks(study);
  let events=[],active,group,scene,ink=false,pinning=false,saving=false,comparing=false;
  const papers=['left','right'].map((id,j)=>paper($(id),s,report,spec,p=>edit('comment',{...p,panel:j})));
  const resolved=n=>events.some(e=>e.action==='resolve'&&e.ref===n.key);
  const flags=c=>events.filter(e=>e.action==='flag'&&(!c||e.id===c.key)&&!resolved(e));
  const done=c=>!flags(c).length&&events.some(e=>e.id===c.key&&e.action==='yes'&&
    e.hash===c.hash);
  const accepted=()=>events.findLast(e=>e.scope===scope&&['accept','reopen','flag'].includes(e.action))?.action==='accept'&&!flags().length;
  function read(records){
    events=records.flatMap(n=>{
      try{const e=JSON.parse(n.text);return e.parent===surveyScope?[{...e,key:n.id,at:n.at}]:[];}catch{return [];}
    });
  }
  function list(){
    const count=asked.filter(done).length;
    const optional=checks.filter(c=>!c.decision&&done(c)).length;
    $('progress').textContent=count+' of '+asked.length+' checked · '+flags().length+' flags'+(optional?' · '+optional+' optional confirmed':'');
    $('bar').firstChild.style.width=(count/asked.length*100)+'%';
    $('notes').textContent='Notebook · '+events.filter(n=>['comment','flag'].includes(n.action)).length;
    $('batch').textContent=accepted()?'Study accepted ✓':'Review study →';
    const host=$('list');host.replaceChildren();
    for(const [name,rows] of [['Visual checks',asked],['Findings · optional',checks.filter(c=>!c.decision)]]){
      add('h3',name,host);
      for(const c of rows){
        const el=btn(c.title,()=>go(c),host);
        const label=flags(c).length?'Flagged':done(c)?'✓ Confirmed':c.decision?'Check drawing':c.item.routes?'E doors located':c.item.rings?'Route documented':'Access unresolved';
        const note=add('span',label,el);note.className=flags(c).length?'open':done(c)?'done':'';
        if(c===active)el.setAttribute('aria-current','true');
      }
    }
  }
  function hide(v){papers.forEach(p=>p.hide(v));press($('ink'),v);}
  function place(v){
    pinning=v;press($('pin'),v);document.body.classList.toggle('pinning',v);
    $('pin').textContent=v?'Cancel pin':'Pin on drawing';
    $('status').textContent=v?'Click a drawing to leave a comment or flag.':'';
  }
  function showModel(){
    if($('viewer').hidden)return;
    try{
      scene??=escapeScene($('scene'),study);scene.set(active.item,group.trunk,comparing);
    }catch(e){
      $('viewer').hidden=true;$('figures').classList.add('flat');press($('model'),false);
      $('status').textContent='3D unavailable · '+e.message;console.error(e);
    }
  }
  function go(c,j=0,pin){
    if(saving)return;
    dialog.close();active=c;group=c.groups[j]??c.groups[0];place(false);
    const primary=group===c.groups[0];
    $('step').textContent=(c.decision?'Check '+(asked.indexOf(c)+1)+' of '+asked.length:'Reference')+'   /   '+c.title;
    $('question').textContent=primary?c.question:'Reference · '+group.label;
    $('compare').hidden=!(primary&&c.fit);
    comparing=false;press($('compare'),false);
    $('hint').textContent=primary?c.hint:group.label==='Side view'?'Compare the orange forward wall with the dashed blue model line.':'Use the first tab to return to the question. These views provide context.';
    $('result').textContent=c.finding;
    $('yes').textContent=primary?done(c)?'Confirmed ✓':c.yes:'Return to check';
    $('yes').disabled=primary&&done(c);
    $('options').replaceChildren();
    c.groups.forEach((g,k)=>press(btn(g.label,()=>go(c,k),$('options')),g===group));
    papers.forEach((p,k)=>p.set(group.panels[k],pin?.panel===k?pin:null));
    ink=false;hide(false);list();
    if(flags(c).length)$('status').textContent='Flag open · see Notebook';
    else if(done(c))$('status').textContent=c.fit?'Identity confirmed · fit shown separately':'Saved for this comparison';
    showModel();
    const u=new URL(location.href);u.searchParams.set('case',c.key);
    if(j)u.searchParams.set('view',j);else u.searchParams.delete('view');
    history.replaceState(null,'',u);
  }
  function move(n){
    const rows=active.decision?asked:checks.filter(q=>!q.decision);
    go(rows[(rows.indexOf(active)+n+rows.length)%rows.length]);
  }
  async function save(action,extra={},pin){
    if(saving)return false;saving=true;
    const {key:id,hash}=active;
    try{
      const row={revision:spec.revision,deck:pin?.sheet??null,view:'ui',point:null,
        text:JSON.stringify({parent:surveyScope,scope,hash,id,action,view:active.groups.indexOf(group),...extra,pin})};
      if(pin){
        const d=pin.sheet;
        row.raw=pin.raw;
        row.view=isProfile(d)||d==='plateVI'?'profile':'plan';
        if(d==='plateVI')row.point=axes.world(pin.raw,true);
        else{
          const p=s.maps[d].world(pin.raw);
          if(!p)throw Error('Pin is outside the registered drawing.');
          const [x,y]=p;
          let z=0;
          if(!isProfile(d)){
            const deck=d==='nara-boat'?'boat':d;
            const strip=study.ship.floors.find(f=>f.d===deck).strips.find(t=>t.a<=x&&x<=t.b);
            z=strip?elevation(study.ship,deck,x,y):0;
          }
          row.point=isProfile(d)?[x,0,y]:[x,y,z];
        }
      }
      read(await get(book,row));dialog.close();list();place(false);
      $('status').textContent=action==='comment'?'Comment saved':action==='flag'?'Flag saved':'Saved';
      return true;
    }catch(e){if(dialog.open)add('p',e.message);else $('status').textContent=e.message;return false;}
    finally{saving=false;}
  }
  function edit(action,pin){
    open(action==='flag'?'What needs another look?':'Leave a note');
    add('p',active.title+(pin?' · '+sheetName(pin.sheet)+' · '+pin.raw.map(Math.round).join(', '):''));
    const area=add('textarea','');area.rows=4;area.maxLength=850;area.placeholder='Your question or correction…';
    const ok=btn(action==='flag'?'Save flag':'Save comment',()=>save(action,{note:area.value.trim()||'Unsure'},pin));
    ok.className='primary';area.oninput=()=>ok.disabled=action==='comment'&&!area.value.trim();area.oninput();
    if(pin)btn('Flag this spot',()=>save('flag',{note:area.value.trim()||'Unsure'},pin));
    btn('Cancel',()=>dialog.close());area.focus();
    area.onkeydown=e=>{if(e.key==='Enter'&&(e.ctrlKey||e.metaKey)){e.preventDefault();ok.click();}};
    for(const e of events.filter(n=>n.id===active.key&&n.note).reverse())showNote(e);
  }
  function showNote(n){
    add('p',n.note);

  }
  function notebook(){
    open('Review notebook');
    const notes=events.filter(n=>['comment','flag'].includes(n.action)).reverse();
    if(!notes.length)add('p','No saved comments or flags yet.');
    for(const n of notes){
      const c=checks.find(c=>c.key===n.id);
      add('h3',(c?.title??n.id)+' · '+(resolved(n)?'resolved':n.action));
      showNote(n);
      if(c)btn('Locate',()=>go(c,n.view,n.pin));
      if(c?.fit)btn('Compare with model',()=>{go(c);$('compare').click();});
      if(n.action==='flag'&&!resolved(n))btn('Resolve flag',async()=>{
        if(await save('resolve',{ref:n.key,id:n.id,hash:n.hash})){go(active);notebook();}
      });
    }
  }
  function batch(){
    open('Accept the route study?');
    add('p','Five bays and six escape groups. Confirmation records what the drawings show. It leaves the unmeasured positions open and makes no cuts in the published ship.');
    for(const c of checks.filter(c=>c.fit&&done(c))){
      add('h3',c.title+' · identity confirmed');
      add('p',c.finding);
      btn('Compare with model',()=>{go(c);$('compare').click();});
    }
    const pending=asked.filter(c=>!done(c));
    if(flags().length)btn('Review open flags',notebook);
    else if(pending.length)btn('Continue · '+pending.length+' checks left',()=>go(pending[0]));
    else if(accepted())btn('Reopen study',()=>save('reopen'));
    else btn('Accept study',()=>save('accept')).className='primary';
    btn('Close',()=>dialog.close());
  }
  $('yes').onclick=async()=>{
    if(group!==active.groups[0]){go(active);return;}
    if(flags(active).length){notebook();return;}
    if(!await save('yes'))return;
    const next=asked.find(c=>!done(c));
    if(active.decision&&next)go(next);
    else{go(active);if(!next)$('status').textContent='All checks complete · review the study when ready.';}
  };
  $('proof').onclick=()=>{
    open(active.title);
    if(active.fit){
      add('h3','Drawing minus shared model');
      add('p','Positive gaps point toward the bow on X and toward port on Y. Each value compares the middle of an edge in both registrations.');
      const table=add('table','');
      const signed=n=>(Math.round(n*100)>0?'+':'')+cm(n);
      for(const {sheet,errors} of active.fit.readings){
        const tr=add('tr','',table);
        for(const h of [sheetName(sheet),'Axis','Model','Gap now','Earlier gap'])add('th',h,tr);
        for(const e of errors){
          const tr=add('tr','',table);
          for(const v of [e.label,e.axis?'Y':'X',e.target.toFixed(2)+' m',signed(e.delta),signed(e.prior)])add('td',v,tr);
        }
      }
    }
    for(const f of active.facts)add('p',f);
    const links=study.links.filter(l=>l.group===active.id);
    if(links.length){
      add('h3','Documented endpoints · routing incomplete');
      for(const l of links)add('div',l.from+' → '+l.to+(l.via?' · '+l.via:''));
    }
    const marks=group.trunk?.marks??(active.fit?[...active.fit.readings.flatMap(r=>r.points),...active.item.marks,...(active.fit.profile??active.fit.nearby)]:active.item.marks);
    add('h3','Readings · metres from aft perpendicular');
    const table=add('table','');
    const row=(a,tag='td')=>{const tr=add('tr','',table);a.forEach(v=>add(tag,v,tr));};
    row(['Strip','Pixels','Current X','Earlier X','Fit shift'],'th');
    for(const m of marks)row([sheetName(m.sheet),m.raw.join(', '),m.p[0].toFixed(2),m.prior?.[0].toFixed(2)??'—',m.shift==null?'—':cm(m.shift)]);
    add('p','Fit shift measures how far the same pixel moved between registrations in plan. The images stay fixed.');
    add('h3','Sources');
    for(const source of active.sources)link(...source);
    for(const d of new Set(group.panels.map(p=>p.sheet)))link(sheetName(d),papers[0].url(d));
    link('Method and limits','/docs/escape-study.md');
  };
  $('pin').onclick=()=>{ink=false;hide(false);place(!pinning);};
  $('comment').onclick=()=>edit('comment');$('flag').onclick=()=>edit('flag');
  $('notes').onclick=notebook;$('batch').onclick=batch;
  $('next').onclick=()=>move(1);$('prev').onclick=()=>move(-1);
  $('fit').onclick=()=>{papers.forEach(p=>p.fit());scene?.reset();};
  $('model').onclick=()=>{
    const v=$('viewer').hidden;$('viewer').hidden=!v;$('figures').classList.toggle('flat',!v);press($('model'),v);showModel();
  };
  $('ink').onclick=()=>{ink=!ink;hide(ink);};
  $('compare').onclick=()=>{
    comparing=!comparing;press($('compare'),comparing);
    ink=false;hide(false);papers.forEach(p=>p.compare(comparing));
    showModel();
    $('hint').textContent=comparing?'Orange follows the drawing. Dashed blue shows the shared 3D model. Open Evidence for each gap.':active.hint;
  };
  dialog.onclose=()=>{if(!dialog.open&&pinning)place(false);};
  document.onkeydown=e=>{
    if(dialog.open||e.ctrlKey||e.altKey||e.metaKey)return;
    if(e.key===' '){e.preventDefault();hide(true);}
    if(e.key==='Escape')place(false);
    if(e.key==='ArrowRight')move(1);if(e.key==='ArrowLeft')move(-1);
  };
  document.onkeyup=e=>{if(e.key===' ')hide(ink);};
  read(notes);document.querySelector('article').hidden=false;
  const u=new URLSearchParams(location.search);
  go(checks.find(c=>c.key===u.get('case'))??asked.find(c=>!done(c))??asked[0],Number(u.get('view')));
}
start().catch(e=>{$('error').hidden=false;$('error').textContent=e.message;console.error(e);});

