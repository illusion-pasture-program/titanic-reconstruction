import './room.css';
import './stairs.css';
import layout from './room.html?raw';
import * as fore from '../ship/stairAnchors.js';
import * as aft from '../ship/aftStairs.js';
import * as aftMaster from '../../alignment/aft-master.mjs';
import {editSession} from './edit.js';
import {reviewPath} from './path.js';
import {stairPaper} from './stairPaper.js';
import {stairScene} from './stairScene.js';
import {stairFit as foreFit} from '../../alignment/master.mjs';

const aftMode=new URLSearchParams(location.search).get('review')==='aft-stairs';
const {buildStairs,stairChecks:path,stages,controls,names,label,validStairs}=aftMode?aft:fore;
const {stairContext,stairRegistration}=aftMode?aftMaster:fore;
const stairFit=aftMode?aftMaster.stairFit:foreFit;
const number=aftMode?'07':'06',title=aftMode?'Aft stairs':'Passenger stairs';

const $=id=>document.getElementById(id);
const press=(id,v)=>$(id).setAttribute('aria-pressed',!!v);
const unit=aftMode?'aft-stairs':'stairs',notesUrl='/api/reviews/'+unit;
const distance=x=>Math.abs(x)<.005?'under 0.5 cm':Math.round(x*100)+' cm';
document.body.className='stairs';
document.body.innerHTML=layout;
$('summary').disabled=true;
$('resume').disabled=true;
document.title=number+' · '+title;
document.querySelector('.wordmark span').textContent='RMS TITANIC   /   STRUCTURAL REVIEW   '+number;
document.querySelector('h1').textContent=title;
$('levels').setAttribute('aria-label','Stairwells');
$('route').setAttribute('aria-label','Review '+number+' progress');
document.querySelector('#review-dialog .tag').textContent='Review '+document.title;
$('ui').textContent='UI note';
$('ui').insertAdjacentHTML('beforebegin','<button id="sources">Evidence ↗</button>');
$('levels').insertAdjacentHTML('afterend','<a id="master" target="_blank" rel="noopener">Full plan ↗</a>');
$('guide').insertAdjacentHTML('afterend','<div class="row"><div id="rises" class="tabs"></div><small id="keys">Q ↑ &nbsp; A ↓</small></div>');
document.querySelector('.paper .bar').innerHTML='<select id="deck" aria-label="Drawing level"></select><div class="tabs"><button id="plate">1911</button><button id="nara">NARA</button><button id="profile">Profile</button></div><button id="aligned" title="Toggle the added stair anchors">Aligned</button><button id="original" title="View unwarped source pixels">Original scan</button><button id="overlay">Ink only</button><button id="fit">Fit</button>';
document.querySelector('.model .bar').innerHTML='<div class="tabs"><button id="single">One rise</button><button id="stack">Stack</button></div><select id="isolate" aria-label="Highlight a flight"></select><button id="top">Plan</button><button id="side">Side</button><button id="home">Orbit</button>';
$('sheet').insertAdjacentHTML('beforeend','<span id="orient"></span>');
$('scene').insertAdjacentHTML('beforeend','<div id="layers"></div>');
$('scene').insertAdjacentHTML('beforeend','<button id="flightFacts" hidden></button>');
document.querySelector('.model .foot').innerHTML='<span><i class="gold"></i> First flight &nbsp; <i style="background:#ffda8d"></i> Return &nbsp; <i></i> Landing</span><span id="direction"></span>';
$('edit').textContent='Adjust';
$('undo').insertAdjacentHTML('afterend','<button id="redo">Redo</button>');
$('reset').remove();
$('show').textContent='Reset view';
$('hint').textContent='Space hides overlay · Wheel zooms';
$('prompt').insertAdjacentHTML('beforebegin','<div id="inspector" hidden><div id="scopes" class="tabs"></div><div id="params"></div><button id="reset">Reset</button></div>');
document.body.insertAdjacentHTML('beforeend','<dialog id="refs"><div class="row"><h2>Reading the stairs</h2><button id="dismissRefs">Close</button></div><div id="refsBody"></div></dialog>');
function button(parent,text,action){
  const b=document.createElement('button');b.textContent=text;b.onclick=action;$(parent).append(b);return b;
}
async function get(url){
  const r=await fetch(url);if(!r.ok)throw Error('Could not load '+url);return r.json();
}
const evidence={
  aftGrand:{
    B:'Follow UP on NARA B toward the bow, then out to each side. A shows DOWN. Check the flared foot against the two wells.',
    C:'The profile starts at C above the galley. Compare the curved centre flight and the two short returns with NARA C.'
  },
  aftSecond:{
    C:'NARA C labels the centre WELL. Follow UP aft on starboard, across the landing and forward on port. Compare DOWN on B.',
    D:'The profile shows a taller rise here. Check the landing against No. 5 hatch (purple). The side of ascent follows C.',
    E:'Plate IV shows the open well and both flights. The profile fixes the aft turn. The side of ascent follows C.',
    F:'The dashed profile ends at F. Plate V shows a separate offset stair on G. Check the bottom landing and inferred ascent.'
  },
  grand:{
    A:'The A plan labels the central climb UP. Boat shows the curved opening and lift gear. Figure 73 suggests flared nosings.',
    B:'NARA B separates the central uphill run from the two outward returns. The well edges narrow toward the turn.',
    C:'Follow the opposing UP and DOWN arrows on NARA C. Each outside branch meets the same landing.',
    D:'The profile shows a taller rise from reception. Figure 76 shows two uphill arrows across a bowed flight with a centre divider.',
    E:'Plate IV shows a narrower, straight central run. The strip on the port side belongs to the F connection.',
    F:'The Plate V cross flight lies about 1 m aft of the E projection before alignment. The dashed profile suggests a turn aft. Test this assumption against both sheets.'
  },
  second:{
    A:'NARA A labels the starboard run UP. The Boat plan labels the opposite descent. Lift service is separate from the shaft outline.',
    B:'The arrows on NARA B show the starboard ascent and port descent at the aft end of the shaft.',
    C:'NARA C shows both directions on the port flight. Check the turn across the forward end of the lift.',
    D:'The side profile shows a taller rise here. The upper plans supply the assumed handedness below C.',
    E:'Plate IV only shows part of the starboard run. The landing meets bulkhead M (purple). Check the inferred continuation.',
    F:'Plate V and the profile put the bottom at F. Handedness follows the upper levels. The landing stops at bulkhead M (purple).'
  }
};
const refs={grand:[[261,73,'Promenade staircase · illustration'],[262,74,'Lift entrances'],[264,76,'Reception plan · uphill arrows'],[265,77,'Reception room']],second:[[291,112,'Entrance hall · side of stair']]};
function sources(c,ties){
  const grand=c.core==='grand';
  const details=c.core==='aftGrand'?
    'Scan 260 places the after Grand between promenade and shelter decks. Your A–C outline fixes the outside edges. The light and air space forward is separate.':
    'Scan 288 describes the after stair across five decks. Plate IV and V and the dashed profile support B through F. The landing shares the No. 5 hatch boundary on C–F. The narrow port stair on G is outside this review. Direction below C is inferred.';
  const files=(aftMode?[c.core==='aftGrand'?260:288]:grand?[259,260,288,300]:[288,300]).map(i=>'<a href="/evidence/magazine/pages_full/p0'+i+'.jpg" target="_blank">Scan '+i+' ↗</a>').join(' · ');
  $('refsBody').innerHTML='<h3>'+names[c.core]+' · '+c.label+'</h3><p>'+evidence[c.core][c.d]+'</p>'+
    '<p><b>The Shipbuilder, 1911</b> describes Olympic and Titanic before Titanic entered service. Its illustrations and plates document the proposed arrangement. The NARA Titanic drawing 5722336 is a separate witness. Neither establishes every as-built detail.</p>'+
    '<p>'+(aftMode?details:grand?'Scan 260 describes the stair from F to Boat and gives 16 ft for its width. I used that as a check on the broad foot. The three lifts run E to A. The article gives more than 60 ft overall. The model measures about 55 ft between deck surfaces. The upper architectural extent is unresolved. Figure 76 says C while the general arrangement puts reception on D. Use it for shape only.':'Scan 288 distinguishes seven levels of stairs from six lift stops. The model preserves the marked shaft without assigning stops. The landing meets bulkhead M by default. Figure 112 shows the balustrade in context.')+'</p>'+
    '<p>'+files+'</p><div id="figures">'+(refs[c.core]??[]).map(([p,n,title])=>{
      const url='/evidence/magazine/figures/p0'+p+'_fig_'+n+'.jpg';
      return '<a href="'+url+'" target="_blank"><img src="'+url+'">Fig. '+n+' · '+title+' ↗</a>';
    }).join('')+'</div><h3>Drawing ties · this sheet</h3><p>Distances are signed differences along the measured axis. A small fitted residual shows agreement with the constraint. It cannot verify the historical interpretation. Select Adjust → Paper to move or exclude a reading.</p>'+
    '<table><thead><tr><th>Line</th><th>Scan pixel</th><th>Axis</th><th>Before</th><th>After</th></tr></thead><tbody>'+ties.map(t=>'<tr><td>'+t.id+'</td><td>'+t.raw.join(', ')+'</td><td>'+(t.axis?(t.key.endsWith('.profile')?'Z':'Y'):'X')+'</td><td>'+distance(t.before)+'</td><td>'+(t.disabled?'Excluded':(t.comparison?'Comparison · ':'')+distance(t.after))+'</td></tr>').join('')+'</tbody></table>'+
    '<p>Unconstrained common dimensions use the median of paired drawings on each deck, then the median across levels. '+(aftMode?'Review 06 and the existing marks stay fixed.':'The existing lift alignment is fixed.')+' The landing heights use the NARA profile. Tread counts, curves, rails and local deck edges are inferred. Arrows show ascent. Bow is right and port is up in plan.</p>';
  $('refs').showModal();
}
$('dismissRefs').onclick=()=>$('refs').close();
async function start(){
  const [state,records]=await Promise.all([get('/api/alignment'),get(notesUrl)]);
  const parent=aftMode?await get('/api/review-draft/stairs'):null;
  if(aftMode&&(parent.status!=='approved'||parent.revision!==state.revision))throw Error('Review 06 needs approval first.');
  const ctx=stairContext(state,parent?.edits);
  const bay={stairs:{stages,path,number},rows:[]},session=await editSession(bay,state,unit);
  const params=new URLSearchParams(location.search);
  const o={stack:false,original:false,aligned:true,overlay:true,rails:true,lift:true,decks:true,arrows:true,focus:'',pinning:false};
  let current,units,u,r,reg,source='nara',pinning=false,notes=records,draft,preview,scope='rise';
  const back=[],forward=[];
  const activeEdits=()=>preview??session.edits;
  const view=()=>source==='profile'?'profile':'plan';
  const model=stairScene($('scene'),(row,f,p)=>{
    if(pinning&&p)return compose('model',p);
    if(row.id!==current.id)return go(path.find(c=>c.id===row.id));
    o.focus=f===o.focus?'':f??'';refresh();
  },p=>drawing.locate(p));
  const drawing=stairPaper($('ink'),ctx,{locate:p=>model.locate(p),pin:(p,raw)=>compose(view(),p,raw),
    change,commit,cancel:()=>{preview=null;refresh();},select:row=>go(path.find(c=>c.id===row.id))});
  const route=reviewPath(session,bay,state.revision,go,prepare,refresh,stage=>go(stage.items.find(c=>!session.answered(c))??stage.items[0]));
  const layerButtons=['arrows','rails','lift','decks'].filter(k=>!aftMode||k!=='lift').map(k=>[k,button('layers',k,()=>{o[k]=!o[k];refresh();})]);
  const scopeButtons=['whole','rise','paper'].map(k=>[k,button('scopes',({whole:'Stairwell',rise:'This rise',paper:'Paper'})[k],()=>{scope=k;edit(true);})]);
  let rowButtons=[];
  function group(){return scope==='whole'?current.core:scope==='rise'?current.id:'ink.'+current.core+'.'+o.sheet;}
  function schema(key){
    return controls[key]??{...controls.flight,...(ctx.defaults[key]?.width?controls.fan:{})};
  }
  function edit(enabled){
    enabled=enabled&&!session.approval;
    o.edit=enabled?(scope==='paper'?'ink':scope):null;
    o.overlay=true;if(enabled&&scope!=='paper')o.original=false;
    $('inspector').hidden=!enabled;
    refresh();
  }
  function inspector(){
    if(!o.edit)return;
    const key=group();
    for(const [k,b] of scopeButtons)b.setAttribute('aria-pressed',k===scope);
    $('reset').disabled=!activeEdits()[key];$('reset').textContent='Reset '+(scope==='whole'?'well':scope==='rise'?'rise':'sheet');
    if($('params').dataset.group!==key){
      $('params').dataset.group=key;
      $('params').replaceChildren();
      if(scope==='paper'){
        $('params').textContent='Drag a dot along its axis to move the reading. Click to exclude or restore it. Red dots start over 35 cm out.';
      }else for(const [field,[title,min,max,int]] of Object.entries(schema(key))){
        if(field==='reverse'){
          const b=button('params','Reverse rise',()=>change(key,field,1-(activeEdits()[key]?.reverse??0)));
          b.id='reverse';continue;
        }
        const l=document.createElement('label');l.textContent=title;
        const input=document.createElement('input');
        Object.assign(input,{type:'number',min,max,step:int??.01,id:'param-'+field});
        input.onchange=()=>{if(input.value!=='')change(key,field,+input.value);else inspector();};
        input.onkeydown=e=>{if(e.key==='Enter')input.blur();};
        l.append(input);$('params').append(l);
      }
    }
    if(scope==='paper')return;
    for(const [field,val] of Object.entries({...ctx.defaults[key],...activeEdits()[key]})){
      if(field==='reverse'){press('reverse',val);continue;}
      $('param-'+field).value=val;
    }
  }
  function change(key,field,value,live=false){
    if(session.approval||session.busy)return;
    const ink=key.startsWith('ink.');
    if(!ink){
      const [,min,max,int]=schema(key)[field];
      const factor=int?1:100;
      value=Math.round(Math.min(max,Math.max(min,value))*factor)/factor;
    }
    preview={...session.edits};
    const row={...preview[key],[field]:value};
    if(value===(ink?0:ctx.defaults[key][field]))delete row[field];
    if(Object.keys(row).length)preview[key]=row;else delete preview[key];
    if(live)refresh();else commit();
  }
  function apply(next){
    const keys=[...new Set([...Object.keys(session.edits),...Object.keys(next)])].filter(k=>JSON.stringify(session.edits[k])!==JSON.stringify(next[k]));
    const affected=path.filter(c=>keys.some(k=>k===c.id||k===c.core||k.startsWith('ink.'+c.core+'.')));
    session.replaceDraft(next,affected);refresh();
  }
  function commit(){
    if(!preview)return;
    const next=preview;preview=null;
    if(!validStairs(next)||JSON.stringify(next)===JSON.stringify(session.edits))return refresh();
    forward.length=0;back.push(session.edits);apply(next);
  }
  $('edit').onclick=()=>edit(!o.edit);
  $('undo').onclick=()=>{if(back.length){forward.push(session.edits);apply(back.pop());}};
  $('redo').onclick=()=>{if(forward.length){back.push(session.edits);apply(forward.pop());}};
  $('reset').onclick=()=>{preview={...session.edits};delete preview[group()];commit();};
  const ties=()=>reg.ties.filter(t=>t.core===current.core);
  $('sources').onclick=()=>sources(current,ties());
  let lastEdits,lastSheet,fields,fitKey;
  function refresh(home=false){
    if(!current)return;
    if(session.approval){o.edit=null;$('inspector').hidden=true;}
    o.deck=$('deck').value;
    const nara=['boat','A','B','C'].includes(o.deck);
    $('nara').disabled=!nara;
    $('deck').hidden=source==='profile';
    $('orient').textContent=source==='profile'?'NARA 5722336 · Bow →':'Port ↑    Bow →';
    o.sheet=source==='profile'?'profile':source==='nara'&&nara?'nara-'+o.deck.toLowerCase():o.deck;
    const edits=activeEdits();
    $('master').href='/alignment.html?'+new URLSearchParams({deck:o.sheet,stairs:current.core,preview:unit});
    $('master').title='Inspect saved stair ties on the full drawing';
    const key=JSON.stringify(Object.entries(edits).filter(([k])=>!k.includes('.')||k.startsWith('ink.')));
    const refit=!preview&&fitKey!==key;
    if(lastEdits!==edits||lastSheet!==o.sheet||refit){
      units=buildStairs(ctx,edits);
      if(refit){
        fields=stairFit(ctx,units,edits).fields;
        fitKey=key;
      }
      reg=stairRegistration(ctx,units,o.sheet,edits,fields);
      lastEdits=edits;lastSheet=o.sheet;
    }
    u=units.find(s=>s.core===current.core);r=u.rises.find(s=>s.id===current.id);
    route.update(current);
    $('guide').hidden=true;
    if(rowButtons.length!==u.rises.length){
      $('rises').replaceChildren();
      rowButtons=u.rises.map((row,i)=>button('rises',row.label,()=>go(stages.find(s=>s.items[0].core===current.core).items[i])));
    }
    rowButtons.forEach((b,i)=>{
      const c=u.rises[i];
      b.textContent=(session.answered(c)?'✓ ':'')+c.label;
      b.setAttribute('aria-pressed',c.id===r.id);
    });
    const choices=r.flights.map(f=>f.name).concat('Landing');
    $('isolate').replaceChildren(new Option('All flights',''),...choices.map(f=>new Option(f,f)));
    $('isolate').value=o.focus;
    const flight=r.flights.find(f=>f.name===o.focus);
    $('flightFacts').hidden=!o.focus;
    if(flight){
      const length=Math.hypot(...flight.finish.map((v,i)=>v-flight.start[i]));
      const rise=flight.hi-flight.lo;
      $('flightFacts').textContent=flight.name+' · '+flight.count+' × '+Math.round(1000*rise/flight.count)+' mm rise · '+Math.round(1000*length/flight.count)+' mm going · '+Math.round(Math.atan2(rise,length)*180/Math.PI)+'°  ×';
    }else $('flightFacts').textContent='Landing · '+r.z.toFixed(2)+' m above keel  ×';
    for(const [k,b] of layerButtons)b.setAttribute('aria-pressed',o[k]);
    for(const [key,val] of Object.entries({single:!o.stack,stack:o.stack,plate:o.sheet===o.deck,nara:o.sheet.startsWith('nara'),profile:source==='profile',aligned:o.aligned&&!o.original,original:o.original,overlay:!o.overlay,edit:o.edit}))press(key,val);
    $('aligned').textContent=o.aligned||o.original?'Aligned':'Before ties';
    $('aligned').title=o.original?'Return to the aligned drawing':o.aligned?'Show the original registration':'Apply stair anchors';
    $('edit').textContent=o.edit?'Done':'Adjust';
    $('edit').disabled=!!session.approval||session.busy;
    $('undo').disabled=$('edit').disabled||!back.length;
    $('redo').disabled=$('edit').disabled||!forward.length;
    const list=ties().filter(t=>!t.disabled);
    const peak=k=>Math.max(0,...list.map(t=>Math.abs(t[k])));
    $('reading').textContent=list.length?list.length+' ties · max '+distance(peak('before'))+' → '+distance(peak('after')):'No active ties';
    $('reading').title='Largest difference before and after stair registration. Evidence lists each tie.';
    if(reg.grid.calibration){
      $('reading').textContent='Fixed profile · '+(list.length?'Largest gap '+distance(peak('after')):'No active readings');
      $('reading').title='Readings check the approved profile. Moving a reading leaves the scale and keel fixed.';
    }
    $('hint').textContent=o.edit&&o.edit!=='ink'?'Drag + handles · Dimensions in metres':o.edit?'Click dot to exclude · Drag to adjust':'Space hides overlay · Scroll to zoom';
    $('measure-title').textContent=names[r.core]+' · '+r.label;
    $('size').textContent=(r.topZ-r.bottom).toFixed(2)+' m rise';
    $('area').textContent=r.v.first+' + '+r.v.last+' risers · '+r.v.split+'% landing';
    $('direction').textContent='Up · '+r.flights.filter(f=>f.first).map(f=>f.name).join(' / ')+' → '+r.flights.filter(f=>!f.first).map(f=>f.name).join(' / ');
    $('step').textContent=(path.indexOf(current)+1)+' / '+path.length+' · '+r.label+' · '+(!u.grand&&r.d>='D'||r.lower?'Direction inferred':'Check ascent');
    $('check').textContent=evidence[r.core][r.d];
    $('progress').textContent=peak('after')>.1?'Check ties over 10 cm':'';
    $('yes').textContent=session.approval?'✓ Approved':session.answered(current)?'✓ Undo check':'Confirm';
    $('yes').disabled=$('edit').disabled;
    $('rev').textContent=scope==='whole'&&o.edit?'Shared across '+u.rises.length+' rises':session.approval?'Approved · Locked':'Proposal · Counts inferred';
    $('prev').disabled=path.indexOf(current)===0;$('next').disabled=path.indexOf(current)===path.length-1;
    inspector();drawing.update(u,r,o,reg,home);model.update(u,r,o,home);
    if(home&&source==='profile')model.reset('side');
  }
  function prepare(){pin(false);$('panel').hidden=true;}
  function go(c){
    prepare();current=c;o.focus='';preview=null;
    $('deck').replaceChildren(...[c.d,c.top].map(d=>new Option(label(d)+' deck',d)));
    params.set('check',c.id);history.replaceState(null,'','?'+params);
    refresh(true);
  }
  $('deck').onchange=()=>refresh(true);
  $('master').onclick=e=>{
    if(session.dirty||session.busy){
      e.preventDefault();$('progress').textContent='Wait for the draft to save.';
    }
  };
  for(const id of ['plate','nara','profile'])$(id).onclick=()=>{source=id;refresh(true);};
  $('aligned').onclick=()=>{
    if(o.original){o.original=false;o.overlay=true;o.aligned=true;}
    else o.aligned=!o.aligned;
    refresh();
  };
  $('original').onclick=()=>{
    o.original=!o.original;o.overlay=!o.original||o.edit==='ink';refresh();
  };
  $('overlay').onclick=()=>{o.overlay=!o.overlay;refresh();};
  $('isolate').onchange=()=>{o.focus=$('isolate').value;refresh();};
  $('flightFacts').onclick=()=>{o.focus='';refresh();};
  $('fit').onclick=()=>drawing.fit();
  for(const id of ['home','top','side'])$(id).onclick=()=>model.reset(id);
  for(const id of ['stack','single'])$(id).onclick=()=>{o.stack=id==='stack';refresh(true);};
  $('prev').onclick=()=>route.advance(current,-1);
  $('next').onclick=()=>route.advance(current,1);
  $('show').onclick=$('check').onclick=()=>{o.focus='';o.overlay=true;o.arrows=true;o.stack=false;go(current);};
  $('yes').onclick=()=>{
    session.answer(current);
    if(session.answered(current))route.advance(current,1,true);
    refresh();
  };
  function pin(on){
    pinning=o.pinning=on;
    if(on){$('panel').hidden=true;if(o.edit)edit(false);}
    document.body.classList.toggle('pinning',on);
    $('prompt').hidden=!on;$('pin').textContent=on?'Cancel pin':'＋ Pin feedback';
  }
  function compose(kind,point=null,raw){
    pin(false);
    if(!$('comment').value.trim()){
      draft={revision:state.revision,deck:kind==='ui'?null:o.sheet,view:kind,point,raw,label:current.id};
      $('context').textContent=kind==='ui'?'UI feedback':names[current.core]+' · '+current.label+' · '+kind+' · '+o.sheet+(raw?' · '+raw.map(Math.round).join(', ')+' px':'');
    }
    $('panel').hidden=false;$('status').textContent='';$('comment').focus();
  }
  function displayNotes(){
    $('count').textContent=notes.length;
    $('entries').replaceChildren();
    notes.forEach((n,i)=>button('entries',(i+1)+' · '+n.view+' · '+n.text,()=>{
      const c=path.find(c=>n.text.startsWith(c.id+' — '));
      if(!c)return;
      source=n.deck==='profile'?'profile':n.deck.startsWith('nara-')?'nara':'plate';
      go(c);if(n.deck.toLowerCase().replace('nara-','')===c.top.toLowerCase())$('deck').value=c.top;
      refresh(true);drawing.locate(n.point);model.locate(n.point);
    }));
    drawing.annotate(notes);
  }
  $('pin').onclick=()=>pin(!pinning);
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
  $('comment').maxLength=1970;
  document.addEventListener('keydown',e=>{
    if(document.querySelector('dialog[open]'))return;
    if(e.key==='Escape'){prepare();if(o.edit)edit(false);return;}
    if(e.target===$('comment')){if(e.ctrlKey&&e.key==='Enter')$('form').requestSubmit();return;}
    if(e.target.matches('input'))return;
    if(e.target.matches('select')&&!['q','a'].includes(e.key.toLowerCase()))return;
    if(e.ctrlKey&&e.key==='z')return $(e.shiftKey?'redo':'undo').click();
    if(e.altKey||e.ctrlKey||e.metaKey)return;
    if(e.key===' '){e.preventDefault();drawing.hide(true);}
    if(e.repeat)return;
    const k=e.key.toLowerCase();
    if(k==='p')$('pin').click();
    if(k==='q'||k==='a'){
      const i=path.indexOf(current)+(k==='q'?-1:1);
      if(path[i]?.core===current.core)go(path[i]);
    }
    if(k==='arrowright')$('next').click();
    if(k==='arrowleft')$('prev').click();
  });
  window.addEventListener('keyup',e=>{if(e.key===' ')drawing.hide(false);});
  window.addEventListener('blur',()=>drawing.hide(false));
  go(path.find(c=>c.id===params.get('check'))??path.find(c=>!session.answered(c))??path[0]);
  $('summary').disabled=false;
  $('resume').disabled=false;
  displayNotes();
}
start().catch(e=>{$('loading').textContent=e.message;console.error(e);});
