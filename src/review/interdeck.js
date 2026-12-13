import {acceptedDecks} from '../../alignment/published-envelope.mjs';
import report from '../../data/evidence/envelope.json' with {type:'json'};
import {levels} from '../ship/envelope.js';
import {deckName} from '../ship/interdeck.js';
import {survey,span,deckOf} from '../ship/interdeckSurvey.js';
import {drawings,$,title,height,clamp,isProfile} from './interdeckCanvas.js';
import {bayScene} from './bayScene.js';
import {titanicB} from '../ship/titanicB.js';
import {notebookScope,guide,followUp} from './interdeckFeedback.js';

const book='/api/reviews/interdeck',inquiry='https://titanicinquiry.org/BOTInq/BOTReport/botRepAccomo.php';
async function get(url,init){
  const r=await fetch(url,{cache:'no-store',...init});
  if(!r.ok)throw Error('Could not load or save '+url);
  return r.json();
}
const dialog=$('dialog'),body=$('body');
function open(name){
  $('heading').textContent=name;body.replaceChildren();
  if(!dialog.open)dialog.showModal();dialog.scrollTop=0;
}
function add(tag,text,cls=''){
  const el=document.createElement(tag);el.textContent=text;el.className=cls;body.append(el);return el;
}
const para=t=>add('p',t);
function button(t,fn,cls){const b=add('button',t,cls);b.onclick=fn;return b;}
function link(t,href){const a=add('a',t,'action');a.href=href;a.target='_blank';a.rel='noopener';}
const eq=(v,b)=>$(v).setAttribute('aria-pressed',b);
const label=i=>i.name+' · '+span(i);
const lead=i=>i.kind==='lead';
const first=['tower','court','second-g','bridge-aft-p','bridge-aft-s','bridge-fore','bridge-low-0','bridge-up-0','stewards','dining','restaurant','recess'];
async function start(){
  const [spec,receipt,notes]=await Promise.all([get('/data/evidence/reconcile-spec.json'),get('/api/review-draft/envelope'),get(book)]);
  if(!receipt.promoted||receipt.scope!==spec.structuralReadings?.envelope?.approval.scope||spec.revision!==report.revision)
    throw Error('Published deck inputs changed. Rebuild the envelope export before reviewing.');
  const ship=acceptedDecks(),data=survey(ship,report,spec);
  const {items,list,net,coverage}=data;
  const journal=await notebookScope(receipt,data);
  const physical=list.filter(i=>lead(i)&&!i.context),published=list.filter(i=>!lead(i)&&i.status!=='Aligned');
  const unplaced=list.filter(i=>i.status==='Unplaced'),missing=coverage.filter(c=>!c.runs.length&&!c.possible.length);
  const held=physical.filter(i=>i.status==='Check fit');
  const queue=[...list.filter(lead),...list.filter(i=>!lead(i))];
  const byTopic=[...new Set(queue.map(i=>i.section))].flatMap(section=>queue.filter(i=>i.section===section));
  const filters={'All items':byTopic,'Follow-up':followUp.map(id=>items.get(id)),'Key findings':first.map(id=>items.get(id)),'Route proposals':physical,
    'Check fit':held,'Unplaced':unplaced,'Escape open':published.filter(i=>i.status==='Escape open'),
    'Published geometry':published,'Local steps':list.filter(i=>i.local)};
  $('summary').textContent=ship.cuts.length+' published cuts  ·  '+physical.length+' proposals  ·  '+unplaced.length+' search areas';
  const paper=drawings(ship,report,spec,data,(i,d)=>{clear();go(i,d);},blank,p=>flag(p));
  const filter=$('filter'),level=$('level'),query=$('query');
  filter.replaceChildren(...Object.entries(filters).map(([t,a])=>new Option(t+' ('+a.length+')',t)));
  level.replaceChildren(new Option('All decks',''),...[...levels].reverse().map(d=>new Option(deckName(d),d)));
  function clear(){query.value='';level.value='';filter.selectedIndex=0;}
  let state,flags,comments,approved,saving=false,item,rows=[],placing=false,scene;
  function read(records){
    const events=journal.parse(records);
    state=new Map(events.filter(n=>['agree','flag','route'].includes(n.action)).map(n=>[n.id,n.action]));
    flags=events.filter(n=>n.action==='flag'&&!events.some(q=>
      q.action==='resolve'&&q.ref===n.key||q.action==='agree'&&q.id===n.id&&q.resolves===n.key));
    comments=events.filter(n=>n.action==='comment').reverse();
    $('comments').textContent='Comments · '+comments.length;
    approved=events.findLast(n=>['accept','reopen','flag'].includes(n.action))?.action==='accept'&&!flags.length;
    $('notebook').textContent='Flags · '+flags.length;
    $('finish').textContent=approved?'Survey accepted ✓':'Review batch →';
  }
  read(notes);
  function showList(scroll=false){
    const host=$('list'),last=host.scrollTop;
    rows=filters[filter.value].filter(i=>(!level.value||i.decks.includes(level.value))&&
      (label(i)+' '+i.id+' '+i.section+' '+i.why+' '+i.marks.map(m=>m.ref).join(' ')).toLowerCase().includes(query.value.trim().toLowerCase()));
    host.replaceChildren();let section,active;
    for(const i of rows){
      if(i.section!==section){
        section=i.section;const h=document.createElement('h3');h.textContent=section;host.append(h);
      }
      const b=document.createElement('button'),s=document.createElement('span'),note=document.createElement('em');
      b.textContent=i.name;b.onclick=()=>go(i,level.value||undefined);s.textContent=span(i);
      const flagged=flags.some(n=>n.id===i.id),ok=state.get(i.id)==='agree'&&!flagged;
      note.textContent=flagged?'Flagged':ok?'✓ Reviewed':state.get(i.id)==='route'?'Route reviewed':i.status;
      note.className=flagged||['Check fit','Escape open','Unplaced'].includes(i.status)&&!ok?'open':ok||i.connection?'ok':'';
      s.append(note);b.append(s);host.append(b);
      if(i===item){b.setAttribute('aria-current','true');active=b;}
    }
    if(!rows.length)host.textContent='No matches. Clear the search or change deck.';
    host.scrollTop=last;
    if(scroll&&active)host.scrollTop=active.offsetTop-host.firstElementChild.offsetTop-host.clientHeight*.32;
  }
  function place(v){
    placing=v;eq('pin',v);paper.placing(v);
    $('pin').textContent=v?'Cancel pin':'+ Pin a gap';
    $('saved').textContent=v?'Click the missing spot on either drawing.':'';
  }
  function go(i,d,pin){
    dialog.close();place(false);item=i;
    const empty=i.id==='blank';
    $('tag').textContent=span(i)+'   /   '+i.status+'   /   '+i.name;
    $('measure').textContent=lead(i)&&!i.context&&i.delta!=null?'Largest offset '+Math.round(100*i.delta)+' cm':i.xy[0].toFixed(1)+' m from AP';
    $('question').textContent=empty?'What is missing here?':i.local?'Keep these steps out of the inter-deck list?':
      i.context?'Keep this as a search area?':!lead(i)?i.status==='Escape open'?'Keep the escape route open for further work?':'Does the published outline fit the ink?':
      i.id.startsWith('iron-')?'Reserve access at this corner?':i.decks.length>2?'Do these marks belong to one route?':'Do these marks connect the two decks?';
    const warnings=i.warnings?.filter(w=>!w.includes('Offset'));
    $('why').textContent=i.why+(warnings?.length?'  •  '+warnings.join(' · '):'');
    $('instruction').textContent=empty?'Pin a gap on either drawing.':lead(i)?i.context?'Orange marks the search area.':'Compare orange marks. Dashed blue is reference only.':'Trace the orange outline. Dashed blue is reference only.';
    if(i.preview)$('instruction').textContent='Check the orange rim. Compare both versions in 3D.';
    if(i.run)$('instruction').textContent='Follow the orange arrow up from C to the B edge.';
    $('space').textContent=i.preview||i.run?'3D preview':'3D';
    $('agree').hidden=empty;$('agree').textContent=i.context?'Keep classification':lead(i)?'Keep proposal':'Looks right';
    if(guide[i.id]){
      const [question,why,instruction,answer]=guide[i.id];
      $('question').textContent=question;$('why').textContent=why;$('instruction').textContent=instruction;$('agree').textContent=answer;
    }
    if(i.run?.pair)$('measure').textContent='B edge · '+i.run.topX.toFixed(2)+' m from AP';
    const focus=followUp.includes(i.id);
    document.body.classList.toggle('focused',focus);
    $('flag').textContent=focus?'No / unsure':'Flag / unsure';
    if(i.id==='court'){
      const e=i.profile.E;
      $('measure').textContent='E rises '+Math.round((e.at(-1)[1]-e[0][1])*100)+' cm over '+(e.at(-1)[0]-e[0][0]).toFixed(2)+' m';
    }
    if(i.connection){
      $('measure').textContent='B to G · B to F modeled';
      $('agree').hidden=true;
    }
    $('towerLevels').hidden=i.id!=='tower';
    if(i.id==='tower'){
      $('measure').textContent='';
      $('towerLevels').replaceChildren(...[undefined,'D','C','B','A','boat'].map(level=>{
        const b=document.createElement('button');
        b.textContent=level?deckName(level):'C · Before & after';
        b.setAttribute('aria-pressed',!pin&&level===d);
        b.onclick=()=>go(i,level);
        return b;
      }));
    }
    if(pin)$('instruction').textContent='Red marks your pin. Fit returns to the full feature.';
    $('model').hidden=true;eq('space',false);
    paper.set(i,d,pin);showList(true);
    const url=new URL(location.href);url.search='';url.searchParams.set('item',i.id);
    if(filter.value==='Key findings')url.searchParams.set('tour','1');
    if(filter.value==='Follow-up')url.searchParams.set('tour','followup');
    if(d)url.searchParams.set('deck',d);
    if(empty)url.searchParams.set('at',i.xy.join(','));
    history.replaceState(null,'',url);
    $('saved').textContent=flags.some(f=>f.id===i.id)?'Flag open':state.get(i.id)==='agree'?'Reviewed':state.get(i.id)==='route'?'Route reviewed':'';
  }
  $('returnCheck').onclick=()=>go(item);

  function blank(d,xy,p){
    const j=levels.indexOf(d),other=levels[j===10?9:j+1];
    go({id:'blank',kind:'lead',context:true,status:'Inspect',xy,decks:[d,other],name:'Free inspection',
      marks:[],stations:[],width:0,why:'The two drawings share a ship position. Use Q or A to move the comparison up or down. Shift-click the map to pick a different point.'},d,p);
  }
  function step(n){
    if(!rows.length)return;
    const j=rows.indexOf(item);go(rows[j<0?0:(j+n+rows.length)%rows.length],level.value||undefined);
  }
  $('prev').onclick=()=>step(-1);$('next').onclick=()=>step(1);
  for(const e of [filter,level,query])e.oninput=()=>{
    showList();if(rows.length)go(rows[0],level.value||undefined);
  };
  $('pin').onclick=()=>{paper.hide(false);place(!placing);};
  function showScene(trial,reset){
    try{
      scene??=bayScene($('scene'),ship,report);
      const d=item.id==='court'?'F':item.id==='tower'?'C':deckOf(paper.menus[0].value),x=item.xy[0];
      const study=trial&&item.preview;
      const cells=(study?data.preview.net:net).cells;
      const cell=cells.find(c=>c.d===d&&x>=c.x[0]&&x<=c.x[1])??cells.find(c=>x>=c.x[0]&&x<=c.x[1]);
      if(!cell)throw Error('No bay at this station');
      const markers=(item.stations??[]).map(({d,pos})=>[...pos,height(ship,d,...pos)]).filter(p=>Number.isFinite(p[2]));
      const [u,v]=data.preview.spiral.centre;
      const detail=item.id==='tower'?{decks:['D','C','B'],target:[u-.65,v-.52,height(ship,'C',u,v)],eye:[28,74,-32],size:6.5}:
        item.id==='court'?{decks:['G','F','E'],target:[x,0,height(ship,'F',x,0)],eye:[0,14,80],size:12,sectionDepth:data.preview.court.width/2-.01,
          trace:item.profile.E.map(([x,z])=>[x,0,z+.015])}:null;
      scene.show(cell,cells.filter(c=>c.bay===cell.bay),item.preview??item.id,!item.run,reset,null,item.preview||item.run?[]:markers,study?data.preview.ship:ship,item.run,trial,detail);
      $('toggle').hidden=!item.preview&&!item.run;
      $('toggle').textContent=trial?'Show published':'Show proposal';
      $('toggle').onclick=()=>showScene(!trial,false);
      $('model').querySelector('label').textContent=cell.bay+' · '+(trial?item.run?'Proposed slope only':item.id==='restaurant'?'Spiral shaft to D':item.id==='court'?'Section · G floor to E deck':item.id==='tower'?'D to B · C corner':'Proposed opening':!item.preview&&!item.run&&markers.length?'Orange rings are readings only':'Published surfaces');
    }catch(e){$('model').hidden=true;eq('space',false);$('saved').textContent=e.message;}
  }
  $('space').onclick=()=>{
    const shown=$('model').hidden;
    $('model').hidden=!shown;eq('space',shown);if(shown)showScene(!!(item.preview||item.run),true);
  };
  const profile=$('profile').onclick;
  $('profile').onclick=()=>{if(!$('model').hidden)$('space').click();profile();};
  function audit(){
    open('What is still open?');
    para('The published envelope passes its geometry checks. It still lacks routes visible on the plans. No proposed opening has been cut.');
    add('h3','Start with these differences');
    for(const [id,t] of [['tower','Upper turbine casing'],['second-g','G extension'],['bridge-aft-p','Two aft ladders'],['bridge-up-0','Split bridge flights'],['stewards','E to Boat service'],['restaurant','Spiral base'],['court','Court height'],['dining','Wall H'],['recess','Casing at L']])
      button(t,()=>{clear();go(items.get(id));});
    add('h3','F to E where watertight doors close');
    para('Of '+coverage.length+' transverse bays, '+coverage.filter(c=>c.runs.length).length+' have a published stair start and '+missing.length+' have no distinct F to E start in this check. The rest have proposals only. A start does not prove a clear path for every room.');
    const gaps={'stern-P':'After store beside steering gear. No clear treads.','H-G':'Dining lanes span H. Check which side each serves.','E-D':'Wing stair sits aft of E. The D to E run does not prove a flight to F.','B-A':'Firemen’s quarters. The spirals pass through without a proven exit.','A-bow':'Chain locker and stores. No clear stair.'};
    const view={'stern-P':[6,0],'H-G':[131.7,0],'E-D':[184,6],'B-A':[231.3,2],'A-bow':[249,0]};
    for(const c of missing)button(c.bay+' · '+(gaps[c.bay]??'Inspect area'),()=>blank('F',view[c.bay]??[.5*(c.x[0]+c.x[1]),0]));
    add('h3','Extent of the audit');
    para(data.leadCount+' earlier marks reconciled. I also checked the eleven 1911 plans and four Titanic deck sheets for missed runs. The screening can miss dashed ladders and cannot locate a route hidden inside a casing.');
    para(physical.length+' proposals include '+held.length+' with a fit question. '+unplaced.length+' additional search areas cover hoists, ash equipment and vertical fittings. Six published structures have unresolved escape paths. Many individual ventilation and pipe runs are still untraced.');
    para(ship.cuts.length+' deck cuts · '+ship.links.length+' links · '+spec.layout.routes.length+' stair rises · '+ship.contacts.length+' contacts · '+ship.issues.length+' envelope issues.');
    link('British inquiry · routes',inquiry);link('Methods & limits','/docs/interdeck.md');
  }
  $('report').onclick=audit;
  $('details').onclick=()=>{
    open(label(item));para(item.why);para(item.source??'Free inspection');
    if(item.checks){
      const e=item.profile.E;
      add('h3','Rise toward the bow across the court');
      para('E deck at centreline · '+e[0][1].toFixed(3)+' m to '+e.at(-1)[1].toFixed(3)+' m above keel. The previous guide used one height across the whole court.');
      for(const c of item.checks)para(title(c.sheet)+' · about '+Math.round(c.rise*100)+' cm from the black stroke.');
      para('The strokes bracket the modeled rise. On NARA the model sits about 7–12 cm above the ink. Neither profile gives a finished ceiling thickness.');
    }
    if(item.comparisons){
      add('h3','Distance to the ink · corner / stair centre');
      para('C uses the NARA corner. One shaft passes through all four upper decks, centred on the mean of the NARA hubs. The drawings disagree on hub position and symbol size. The bore keeps its published diameter.');
      for(const p of item.pockets.filter(p=>p.corner.d!=='boat'))button(title(p.sheet)+' · '+Math.round(p.wallError*100)+' / '+Math.round(p.axisError*100)+' cm',()=>go(item,p.corner.d));
      link('Boat deck · remeasured edges and stair pocket ↗','/escapes.html?case=Turbine');
      add('h3','Outer edges');
      para('Edge differences against the proposed rim in cm, ordered aft, forward, port and starboard. The A and B ledges use these readings. This is a fit check, not independent confirmation.');
      for(const m of item.comparisons.filter(m=>m.d!=='boat'))button(title(m.sheet)+' · '+m.errors.map(e=>Math.round(e*100)).join(' / '),()=>go(item,m.d));
    }
    if(item.run){
      const r=item.run;
      para('B edge at '+r.topX.toFixed(2)+' m · estimated run '+r.length.toFixed(2)+' m × '+r.width.toFixed(2)+' m. Both ends land on the published surfaces. The band indicates slope only. Tread count and railing details are unassigned.');
      para('Drawn lip minus published station on B and C · '+r.reads.map(q=>Math.round(100*(q.lip-r.topX))+' cm').join(' / '));
      if(r.pair){
        para('Both ladders use the middle two of four NARA measurements for length, width and distance from centre. Matching the tops translates the two views for comparison. Master fit shows the original registration.');
        for(const m of r.reads)para(title(m.sheet)+' · '+Math.abs(m.y).toFixed(2)+' m from centre · '+m.length.toFixed(2)+' m long × '+m.width.toFixed(2)+' m wide');
      }
    }
    const refs=[...item.marks.filter(m=>m.role==='reading'),...item.refs??[]];
    for(const m of refs){
      const [x,y]=m.p[0];
      button(title(m.sheet)+' · '+(m.ref??m.raw.map(Math.round).join(', '))+' · '+x.toFixed(2)+' m / '+y.toFixed(2)+' m · fit shift '+Math.round(100*m.shift)+' cm',()=>{
        dialog.close();paper.menus[1].value=m.sheet;$('model').hidden=true;eq('space',false);$('fit').click();
      });
    }
    if(item.delta!=null&&!item.run?.pair)para('Offsets compare primary plan symbols between levels. Fit shift compares the same pixels under the alternate and master registrations. Over 50 cm prompts investigation. Different ends of a sloping run can be offset.');
    if(item.rises?.length)para('Published rises · '+item.rises.join(' / '));
    if(item.warnings?.length)para(item.warnings.join(' · '));
    add('h3','Inspect the same station');
    link('Bay in 3D','/bays.html?deck='+item.decks[0]+'&x='+item.xy[0]+'&stack=1&feature='+encodeURIComponent(lead(item)?'':item.id));
    if(item.decks.includes('B')){
      const pages=titanicB(ship,report);
      for(const key of ['aft','fore']){
        const page=pages[key],x=item.xy[0];
        if(x>=page.x[0]&&x<=page.x[1])link('1912 · B plan p. '+page.no,'/bays.html?deck=B&x='+x+'&paper='+key);
      }
    }
    link('Section','/deck-fit.html?review=envelope&view=section&sheet='+item.decks[0]+'&x='+item.xy[0]);
    if(item.source?.includes('Inquiry'))link('British inquiry',inquiry);
    for(const n of item.source?.match(/\b[23]\d\d\b/g)??[])link('1911 · p. '+n,'/evidence/magazine/pages/p0'+n+'.jpg');
    for(const m of paper.menus)link(title(m.value),paper.imageURL(m.value));
  };
  async function record(action,extra={},pin){
    if(saving)return false;saving=true;
    try{
      const text=JSON.stringify({...journal.identity(item.id),id:item.id,action,xy:item.xy,decks:item.decks,...extra,pin});
      const body={revision:spec.revision,deck:pin?.sheet??null,view:pin?isProfile(pin.sheet)?'profile':'plan':'ui',point:null,text};
      if(pin){
        const [x,y]=pin.p;
        body.raw=pin.raw;
        body.point=isProfile(pin.sheet)?[x,0,y]:[x,y,height(ship,deckOf(pin.sheet),x,y)??0];
      }
      const records=await get(book,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
      read(records);showList();dialog.close();place(false);$('saved').textContent=action==='comment'?'Comment saved':'Saved';return true;
    }catch(e){if(dialog.open)para(e.message);else $('saved').textContent=e.message;return false;}
    finally{saving=false;}
  }
  function locate(entry){
    const i=items.get(entry.id);
    if(i){
      if(!rows.includes(i))clear();
      go(i,undefined,entry.pin);
    }else blank(entry.decks[0],entry.xy,entry.pin);
    if(entry.sheets&&!entry.pin&&!followUp.includes(entry.id)){
      paper.menus.forEach((menu,j)=>menu.value=entry.sheets[j]);
      paper.draw();
    }
  }
  function showComments(entries,all=false){
    for(const n of entries){
      const i=items.get(n.id);
      const name=i?label(i):deckName(n.decks[0])+' · '+n.xy[0].toFixed(1)+' m from AP';
      const context=n.pin?title(n.pin.sheet)+' · pinned':n.sheets.map(title).join(' / ');
      add('h3',name);
      add('div',context+' · '+new Date(n.at).toLocaleString());
      add('p',n.note,'comment');
      if(all||n.pin)button('Locate',()=>locate(n));
    }
  }
  function commentButton(input,p){
    const save=button('Save comment',()=>{
      const note=input.value.trim();
      if(note)record('comment',{note,sheets:paper.menus.map(m=>m.value)},p);
    },p?'':'primary');
    input.oninput=()=>save.disabled=!input.value.trim();
    input.oninput();
    input.onkeydown=e=>{if(e.key==='Enter'&&(e.ctrlKey||e.metaKey)){e.preventDefault();save.click();}};
  }
  $('comment').onclick=()=>{
    open('Add a comment');
    para(label(item)+' · Your review decision stays unchanged.');
    const input=add('textarea','');input.rows=4;input.maxLength=700;
    input.placeholder='Leave a note or question…';input.setAttribute('aria-label','Comment');
    commentButton(input);
    button('Cancel',()=>dialog.close());
    showComments(comments.filter(n=>n.id===item.id&&(item.id!=='blank'||n.decks[0]===item.decks[0]&&n.xy.every((x,j)=>x===item.xy[j]))));
    input.focus();
  };
  $('comments').onclick=()=>{
    open('Comments');
    if(!comments.length)para('No comments on this version yet.');
    button('Comment on current item',()=>$('comment').click());
    showComments(comments,true);
  };
  function flag(p){
    open(p?'What is missing here?':'What needs another look?');
    para(label(item)+(p?' · '+title(p.sheet)+' · '+p.raw.map(Math.round).join(', '):''));
    const input=add('textarea','');input.rows=4;input.maxLength=700;input.placeholder='Optional note or correction';input.focus();
    button('Save flag',()=>record('flag',{note:input.value.trim()||'Uncertain'},p),'primary');
    if(p)commentButton(input,p);
    button('Cancel',()=>dialog.close());
  }
  dialog.onclose=()=>{if(placing&&!dialog.open)place(false);};
  $('flag').onclick=()=>flag();
  $('agree').onclick=async()=>{
    if(flags.some(f=>f.id===item.id)){notebook();return;}
    const i=item;
    if(await record('agree',{})&&item===i){
      if(filter.value!=='Follow-up'){step(1);return;}
      const pending=rows.find(q=>state.get(q.id)!=='agree'||flags.some(f=>f.id===q.id));
      if(pending)go(pending);
      else {go(i);$('saved').textContent='Follow-up complete · 2 of 2';}
    }
  };
  function notebook(){
    open('Open flags');
    if(!flags.length)para('No open flags on this version.');
    for(const f of flags){
      const i=items.get(f.id);
      add('div',(i?label(i):'Free inspection')+' · '+f.note,'row');
      button('Locate',()=>locate(f));
      button('Resolve flag',async()=>{if(await record('resolve',{ref:f.key}))notebook();});
    }
  }
  $('notebook').onclick=notebook;
  $('finish').onclick=()=>{
    open('Accept this inventory?');
    para('One decision covers '+published.length+' published structures, three inner casings, '+physical.length+' route and space proposals, '+unplaced.length+' search areas and '+list.filter(i=>i.local).length+' local steps. Individual answers are optional.');
    para('Acceptance records the survey as the working list. It leaves unresolved positions open. It does not cut decks, certify every escape or authorize accommodation work.');
    if(flags.length){button('Review '+flags.length+' open flags',notebook);return;}
    if(approved){para('Inventory accepted for this version.');button('Reopen',()=>record('reopen'));return;}
    button('Accept survey',async()=>{if(await record('accept')&&!approved)notebook();},'primary');
    button('See audit findings',audit);button('Keep reviewing',()=>dialog.close());
  };
  document.onkeydown=e=>{
    if(dialog.open||e.ctrlKey||e.altKey||e.metaKey||['INPUT','TEXTAREA'].includes(e.target.tagName))return;
    const k=e.key.toLowerCase();
    if(e.target.tagName==='SELECT'&&k!=='q'&&k!=='a')return;
    if(k==='escape')place(false);
    if(k===' '){e.preventDefault();paper.hide(true);}
    if(k==='arrowright'||k==='arrowleft')step(k==='arrowright'?1:-1);
    if(k==='q'||k==='a'){
      e.preventDefault();
      const m=paper.menus[1],j=levels.indexOf(deckOf(m.value));
      if(!$('model').hidden)$('space').click();
      m.value=levels[clamp(j+(k==='q'?1:-1),0,10)];paper.draw();
    }
  };
  document.onkeyup=e=>{if(e.key===' '&&!dialog.open)paper.hide(false);};
  const url=new URLSearchParams(location.search),d=url.get('deck'),xy=url.get('at')?.split(',').map(Number);
  if(url.get('tour')==='1')filter.value='Key findings';
  if(url.get('tour')==='followup')filter.value='Follow-up';
  if(levels.includes(d)&&xy?.length===2&&xy.every(Number.isFinite))blank(d,xy);
  else {
    const requested=items.get(url.get('item'));
    if(requested&&!filters[filter.value].includes(requested))clear();
    const pending=filter.value==='Follow-up'&&filters[filter.value].find(i=>state.get(i.id)!=='agree'||flags.some(f=>f.id===i.id));
    go(requested||pending||filters[filter.value][0],levels.includes(d)?d:undefined);
  }
}
start().catch(e=>{$('error').hidden=false;$('error').textContent=e.message;console.error(e);});
