import './room.css';
import './stairs.css';
import layout from './room.html?raw';
import {editSession} from './edit.js';
import {reviewPath} from './path.js';
import {stairPaper} from './stairPaper.js';
import {firePaper} from './firePaper.js';
import {fireScene} from './fireScene.js';
import {fireContext,fireFit,fireRegistration,validFire} from '../../alignment/fire-master.mjs';
import {buildRoute,settings,defaults,stages,checks as path,sheets,profiles,plans,titles} from '../ship/fireRoute.js';
const number='08',title='Firemen’s passage';
const $=id=>document.getElementById(id);
const press=(id,v)=>$(id).setAttribute('aria-pressed',!!v);
const unit='firemen',notesUrl='/api/reviews/'+unit;
const distance=x=>Math.abs(x)<.005?'under 0.5 cm':Math.round(x*100)+' cm';
document.body.className='stairs firemen';
document.body.innerHTML=layout;
$('summary').disabled=true;
$('resume').disabled=true;
document.title=number+' · '+title;
document.querySelector('.wordmark span').textContent='RMS TITANIC   /   STRUCTURAL REVIEW   '+number;
document.querySelector('h1').textContent=title;
$('levels').setAttribute('aria-label','Route stages');
$('route').setAttribute('aria-label','Review '+number+' progress');
document.querySelector('#review-dialog .tag').textContent='Review '+document.title;
$('ui').textContent='UI note';
$('ui').insertAdjacentHTML('beforebegin','<button id="sources">Evidence ↗</button>');
$('levels').insertAdjacentHTML('afterend','<a id="master" target="_blank" rel="noopener">Full plan ↗</a>');
$('guide').insertAdjacentHTML('afterend','<div class="row"><div id="rises" class="tabs"></div><small id="keys">Q ↑ &nbsp; A ↓</small></div>');
document.querySelector('.paper .bar').innerHTML='<select id="deck" aria-label="Drawing level"></select><button id="profile">Profile</button><button id="aligned" title="Toggle the added stair anchors">Aligned</button><button id="original" title="View unwarped source pixels">Original scan</button><button id="overlay">Ink only</button><button id="fit">Fit</button>';
document.querySelector('.model .bar').innerHTML='<div class="tabs"><button id="single">Detail</button><button id="stack">Route</button></div><select id="isolate" aria-label="Isolate a shaft"><option value="">Both shafts</option><option value="port">Port</option><option value="starboard">Starboard</option></select><button id="top">Plan</button><button id="side">Long cut</button><button id="section">Section</button><button id="home">Orbit</button>';
$('sheet').insertAdjacentHTML('beforeend','<span id="orient"></span>');
$('scene').insertAdjacentHTML('beforeend','<div id="layers"></div>');
$('scene').insertAdjacentHTML('beforeend','<button id="flightFacts" hidden></button>');
document.querySelector('.model .foot').innerHTML='<span><i class="gold"></i> Port &nbsp; <i style="background:#63cedf"></i> Starboard &nbsp; <i></i> Floor</span><span id="direction"></span>';
$('edit').textContent='Adjust';
$('undo').insertAdjacentHTML('afterend','<button id="redo">Redo</button>');
$('reset').remove();
$('show').textContent='Reset view';
$('hint').textContent='Space hides overlay · Wheel zooms';
$('prompt').insertAdjacentHTML('beforebegin','<div id="inspector" hidden><div id="scopes" class="tabs"></div><div id="params"></div><button id="reset">Reset</button></div>');
document.body.insertAdjacentHTML('beforeend','<dialog id="refs"><div class="row"><h2>Evidence and assumptions</h2><button id="dismissRefs">Close</button></div><div id="refsBody"></div></dialog>');
function button(parent,text,action){
  const b=document.createElement('button');b.textContent=text;b.onclick=action;$(parent).append(b);return b;
}
async function get(url){
  const r=await fetch(url);if(!r.ok)throw Error('Could not load '+url);return r.json();
}

function sources(c,ties,u){
  const gap=x=>Math.round(x*100)+' cm';
  $('refsBody').innerHTML='<h3>'+c.label+' · '+titles[$('deck').value]+'</h3><p>'+c.question+'</p>'+
    '<p><a href="/evidence/magazine/pages_full/p0314.jpg" target="_blank">The Shipbuilder, 1911 · p. 121 ↗</a> describes two spiral stairs and a tunnel under the forward holds. Plates IV and V show the paired symbols. Plate V labels the firemen’s passage and pipe tunnel. This is design-era evidence for Olympic and Titanic.</p>'+
    '<p>NARA 5722336 shows the descent from D, the trunk against B and a horizontal line above the tank top that also appears on Plate III. The model treats that line as the walking floor. The profile does not establish pipe positions, winding hand, step counts or every opening. The two flights are mirrored by default. Arrows on the spirals point up.</p>'+
    '<p>Your seven pairs of circles set the axes and diameters. An opening in the drawing does not establish access on that deck. The lower orlop stops at B. No. 1 hatch is forward of the shafts. No. 2 is above the passage at C. Gold frames indicate assumed clear openings, with the boiler entrance beyond D between coal spaces.</p>'+
    '<p>From B to D · '+(u.B-u.D).toFixed(2)+' m &nbsp; · &nbsp; Clear height · '+(u.roof-u.floor).toFixed(2)+' m &nbsp; · &nbsp; Minimum bay to hull · '+gap(u.hullGap)+' &nbsp; · &nbsp; Shaft to enclosure · '+gap(u.shaftGap)+'</p>'+
    '<h3>Measurements on this sheet</h3><p>Adjust → Paper lets you move or exclude individual readings. Differences are measured along the selected axis. A close fit checks registration only. The common dimensions remain editable under Passage and Entrance.</p>'+
    '<table><thead><tr><th>Line</th><th>Scan pixel</th><th>Axis</th><th>Before</th><th>After</th></tr></thead><tbody>'+ties.map(t=>'<tr><td>'+t.id+'</td><td>'+t.raw.join(', ')+'</td><td>'+(t.axis?(profiles.includes($('deck').value)?'Z':'Y'):'X')+'</td><td>'+distance(t.before)+'</td><td>'+(t.disabled?'Excluded':distance(t.after))+'</td></tr>').join('')+'</tbody></table>';
  $('refs').showModal();
}
$('dismissRefs').onclick=()=>$('refs').close();
async function start(){
  const [state,records,fore,aft]=await Promise.all(['/api/alignment',notesUrl,'/api/review-draft/stairs','/api/review-draft/aft-stairs'].map(get));
  if(fore.status!=='approved'||aft.status!=='approved'||aft.parentVersion!==fore.version)throw Error('Review 07 needs approval first.');
  const ctx=fireContext(state,fore.edits,aft.edits);
  const bay={stairs:{stages,path,number},rows:[]},session=await editSession(bay,state,unit);
  const params=new URLSearchParams(location.search);
  const o={whole:false,original:false,aligned:true,overlay:true,rails:true,walls:true,roof:false,decks:true,hull:true,arrows:true,focus:'',pinning:false};
  let current,u,reg,pinning=false,notes=records,draft,preview,scope='spiral';
  const back=[],forward=[];
  const activeEdits=()=>preview??session.edits;
  const view=()=>profiles.includes(o.sheet)?'profile':'plan';
  const model=fireScene($('scene'),{select:id=>go(path.find(c=>c.id===id)),locate:p=>drawing.locate(p),
    pick:(p,m)=>{
      if(pinning)return compose('model',p);
      if(m.side){o.focus=o.focus===m.side?'':m.side;refresh();}
    }});
  const drawing=stairPaper($('ink'),ctx,{locate:p=>model.locate(p),pin:(p,raw)=>compose(view(),p,raw),
    change,commit,cancel:()=>{preview=null;refresh();}},firePaper);
  const route=reviewPath(session,bay,state.revision,go,prepare,refresh,stage=>go(stage.items.find(c=>!session.answered(c))??stage.items[0]));
  const layerButtons=['arrows','rails','decks','hull','walls','roof'].map(k=>[k,button('layers',k,()=>{o[k]=!o[k];refresh();})]);
  const scopeButtons=Object.entries({spiral:'Spirals',steps:'Risers',passage:'Passage',entry:'Entrance',paper:'Paper'}).map(([k,v])=>
    [k,button('scopes',v,()=>{scope=k;edit(true);})]);
  const rowButtons=path.map(c=>button('rises',c.label,()=>go(c)));
  function group(){return scope==='paper'?'ink.fire.'+o.sheet:scope;}
  const schema=k=>settings[k];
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
    $('reset').disabled=!activeEdits()[key];$('reset').textContent='Reset '+(scope==='paper'?'sheet':scope);
    if($('params').dataset.group!==key){
      $('params').dataset.group=key;
      $('params').replaceChildren();
      if(scope==='paper'){
        $('params').textContent='Drag a dot along its axis to move the reading. Click to exclude or restore it. Red dots start over 35 cm out.';
      }else for(const [field,[title,min,max,int]] of Object.entries(schema(key))){
        if(field==='reverse'||field==='same'){
          const b=button('params',title,()=>change(key,field,1-(activeEdits()[key]?.[field]??0)));
          b.id=field;continue;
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
    for(const [field,val] of Object.entries({...defaults[key],...activeEdits()[key]})){
      if(field==='reverse'||field==='same'){press(field,val);continue;}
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
    if(value===(ink?0:defaults[key][field]))delete row[field];
    if(Object.keys(row).length)preview[key]=row;else delete preview[key];
    if(live)refresh();else commit();
  }
  function apply(next){
    const keys=[...new Set([...Object.keys(session.edits),...Object.keys(next)])].filter(k=>JSON.stringify(session.edits[k])!==JSON.stringify(next[k]));
    const affected=path.filter(c=>keys.some(k=>k==='entry'?['holds','entry','cross'].includes(c.id):
      ['steps','spiral'].includes(k)?['heads','turns','trunk','feet'].includes(c.id):true));
    session.replaceDraft(next,affected);refresh();
  }
  function commit(){
    if(!preview)return;
    const next=preview;preview=null;
    if(!validFire(next)||JSON.stringify(next)===JSON.stringify(session.edits))return refresh();
    forward.length=0;back.push(session.edits);apply(next);
  }
  $('edit').onclick=()=>edit(!o.edit);
  $('undo').onclick=()=>{if(back.length){forward.push(session.edits);apply(back.pop());}};
  $('redo').onclick=()=>{if(forward.length){back.push(session.edits);apply(forward.pop());}};
  $('reset').onclick=()=>{preview={...session.edits};delete preview[group()];commit();};

  $('sources').onclick=()=>sources(current,reg.ties,u);
  $('deck').replaceChildren(...sheets.map(k=>new Option(titles[k],k)));
  let lastEdits,lastSheet,fitKey,fields,lastPlan='D';
  function refresh(home=false){
    if(!current)return;
    if(session.approval){o.edit=null;$('inspector').hidden=true;}
    o.sheet=$('deck').value;
    if(params.get('sheet')!==o.sheet){
      params.set('sheet',o.sheet);history.replaceState(null,'','?'+params);
    }
    if(view()==='plan')lastPlan=o.sheet;
    $('profile').textContent=view()==='profile'?'Plan':'Profile';
    $('orient').textContent=view()==='profile'?'Bow →   ·   Z above keel':'Port ↑    Bow →';
    const edits=activeEdits();
    $('master').href='/alignment.html?'+new URLSearchParams({deck:o.sheet,stairs:'fire',preview:unit});
    const key=JSON.stringify(Object.entries(edits).filter(([k])=>!['steps','spiral'].includes(k)));
    const refit=!preview&&fitKey!==key;
    if(lastEdits!==edits)u=buildRoute(ctx.fit,edits);
    if(refit){
      fields=fireFit(ctx,u,edits).fields;
      fitKey=key;
    }
    if(refit||lastSheet!==o.sheet||lastEdits!==edits){
      reg=fireRegistration(ctx,u,o.sheet,edits,fields);
      lastEdits=edits;lastSheet=o.sheet;
    }
    route.update(current);$('guide').hidden=true;
    rowButtons.forEach((button,i)=>{
      button.textContent=(session.answered(path[i])?'✓ ':'')+path[i].label;
      button.setAttribute('aria-pressed',path[i]===current);
    });
    for(const [k,b] of layerButtons)b.setAttribute('aria-pressed',o[k]);
    $('isolate').value=o.focus;
    for(const k of ['home','top','side','section'])press(k,o.camera===k);
    for(const [k,v] of Object.entries({single:!o.whole,stack:o.whole,aligned:o.aligned&&!o.original,original:o.original,overlay:!o.overlay,edit:o.edit}))press(k,v);
    $('aligned').textContent=o.aligned||o.original?'Aligned':'Before ties';
    $('aligned').title=o.original?'Return to the aligned drawing':o.aligned?'Show the original registration':'Apply stair anchors';
    $('edit').textContent=o.edit?'Done':'Adjust';
    $('edit').disabled=!!session.approval||session.busy;
    $('undo').disabled=$('edit').disabled||!back.length;
    $('redo').disabled=$('edit').disabled||!forward.length;
    const list=reg.ties.filter(t=>!t.disabled);
    const peak=k=>Math.max(0,...list.map(t=>Math.abs(t[k])));
    $('reading').textContent=list.length?list.length+(list.length===1?' tie · max ':' ties · max ')+distance(peak('before'))+' → '+distance(peak('after')):'No active ties';
    $('reading').title='Largest difference before and after stair registration. Evidence lists each tie.';
    if(reg.grid.calibration){
      $('reading').textContent='Fixed profile · '+(list.length?'Largest gap '+distance(peak('after')):'No active readings');
      $('reading').title='Readings check the approved profile. Moving a reading leaves the scale and keel fixed.';
    }
    $('hint').textContent=o.edit&&o.edit!=='ink'?'Angles in degrees · Lengths in metres':o.edit?'Click dot to exclude · Drag to adjust':'Space hides overlay · Scroll to zoom';

    const id=current.id,q=u.shafts[0],m=x=>x.toFixed(2)+' m';
    const facts={
      heads:[m(q.r*2)+' diameter',m(2*q.y)+' between axes'],
      turns:[q.treads.length+' risers each','6 turns · '+m(q.levels[0]-u.floor)+' rise'],
      trunk:[m(u.p.span)+' wide',m(u.p.bay)+' deep · aft of B'],
      feet:[m(u.hullGap)+' to shell',m(u.shaftGap)+' shaft clearance'],
      holds:[m(u.B-u.D)+' B to D',m(u.p.width)+' wide · '+m(u.roof-u.floor)+' high'],
      cross:[m(u.e.door)+' opening',m(u.doorTop-u.floor)+' clear height'],
      entry:[m(u.e.depth)+' aft of D',m(u.e.span)+' between coal spaces']
    };
    $('measure-title').textContent=current.label;
    [$('size').textContent,$('area').textContent]=facts[id];
    const wind=u.shafts.map(q=>q.hand>0?'CCW':'CW');
    $('direction').textContent=path.indexOf(current)<4?'Up · '+wind.join(' / '):'B → C → D → Boiler room 6';
    $('direction').title='Winding viewed from above. Port first, starboard second.';
    $('step').textContent=(path.indexOf(current)+1)+' / '+path.length+' · '+current.label;
    if(id==='turns'&&o.follow&&['E','F','G'].includes(o.sheet)){
      const j=plans.indexOf(o.sheet),n=u.steps['n'+j];
      $('size').textContent=n+' risers';
      $('area').textContent=titles[o.sheet]+' to '+titles[plans[j+1]]+' · '+Math.round(1000*(q.levels[j]-q.levels[j+1])/n)+' mm each';
    }
    $('check').textContent=current.question;
    $('progress').textContent=peak('after')>.1?'Check ties over 10 cm':'';
    $('yes').textContent=session.approval?'✓ Approved':session.answered(current)?'✓ Undo check':'Confirm';
    $('yes').disabled=$('edit').disabled;
    $('rev').textContent=session.approval?'Approved · Locked':'Proposal · Inferred geometry';
    $('prev').disabled=path.indexOf(current)===0;$('next').disabled=path.indexOf(current)===path.length-1;
    inspector();drawing.update(u,current,o,reg,home);model.update(u,current,o,home);
  }
  function prepare(){pin(false);$('panel').hidden=true;}
  function go(c,sheet=c.sheet){
    prepare();current=c;preview=null;o.focus='';o.whole=false;o.follow=false;o.overlay=true;o.original=false;
    o.camera=c.id==='holds'?'side':c.id==='cross'?'section':'home';
    scope=['heads','turns'].includes(c.id)?'spiral':['entry','cross'].includes(c.id)?'entry':'passage';
    if(o.edit)o.edit=scope;
    lastPlan=plans.includes(c.sheet)?c.sheet:c.id==='turns'?'D':'tankTop';
    $('deck').value=sheet;
    if(sheet!==c.sheet&&plans.includes(sheet))o.follow=true;
    params.set('check',c.id);params.delete('sheet');history.replaceState(null,'','?'+params);
    refresh(true);
  }
  $('deck').onchange=()=>{
    const d=$('deck').value;
    if(profiles.includes(d)){
      o.follow=false;
    }else{
      // Keep confirmation and note targets in sync with the level being inspected.
      const id=d==='D'?'heads':['E','F','G'].includes(d)?'turns':
        d==='tankTop'?(path.indexOf(current)<3?'feet':current.id):'trunk';
      if(id!==current.id){
        current=path.find(c=>c.id===id);
        params.set('check',id);params.set('sheet',d);history.replaceState(null,'','?'+params);
      }
      o.follow=true;o.whole=false;o.camera='home';
    }
    refresh(true);
  };
  $('profile').onclick=()=>{$('deck').value=view()==='profile'?lastPlan:'profile';refresh(true);};
  $('master').onclick=e=>{
    if(session.dirty||session.busy){
      e.preventDefault();$('progress').textContent='Wait for the draft to save.';
    }
  };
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

  $('fit').onclick=()=>drawing.fit();
  for(const id of ['home','top','side','section'])$(id).onclick=()=>{o.camera=id;refresh(true);};
  for(const id of ['stack','single'])$(id).onclick=()=>{
    o.follow=false;o.whole=id==='stack';o.camera='home';
    if(o.whole&&!profiles.includes(o.sheet))$('deck').value='tankTop';
    if(!o.whole)$('deck').value=current.sheet;
    refresh(true);
  };
  $('prev').onclick=()=>route.advance(current,-1);
  $('next').onclick=()=>route.advance(current,1);
  $('show').onclick=$('check').onclick=()=>{o.focus='';o.overlay=true;o.arrows=true;o.whole=false;go(current);};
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
      $('context').textContent=kind==='ui'?'UI feedback':'08 · '+current.label+' · '+kind+' · '+o.sheet+(raw?' · '+raw.map(Math.round).join(', ')+' px':'');
    }
    $('panel').hidden=false;$('status').textContent='';$('comment').focus();
  }
  function displayNotes(){
    $('count').textContent=notes.length;
    $('entries').replaceChildren();
    notes.forEach((n,i)=>button('entries',(i+1)+' · '+n.view+' · '+n.text,()=>{
      const c=path.find(c=>n.text.startsWith(c.id+' — '));
      if(!c)return;
      go(c,n.deck);
      drawing.locate(n.point);model.locate(n.point);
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
      const i=plans.indexOf(view()==='profile'?lastPlan:o.sheet)+(k==='q'?-1:1);
      if(plans[i]){$('deck').value=plans[i];$('deck').onchange();}
    }
    if(k==='arrowright')$('next').click();
    if(k==='arrowleft')$('prev').click();
  });
  window.addEventListener('keyup',e=>{if(e.key===' ')drawing.hide(false);});
  window.addEventListener('blur',()=>drawing.hide(false));
  const first=path.find(c=>c.id===params.get('check'))??path.find(c=>!session.answered(c))??path[0];
  go(first,sheets.includes(params.get('sheet'))?params.get('sheet'):first.sheet);
  $('summary').disabled=false;
  $('resume').disabled=false;
  displayNotes();
}
start().catch(e=>{$('loading').textContent=e.message;console.error(e);});
