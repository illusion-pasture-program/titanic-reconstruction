import './room.css';
import './stairs.css';
import layout from './room.html?raw';
import {editSession} from './edit.js';
import {reviewPath} from './path.js';
import {stairPaper} from './stairPaper.js';
import {structurePaper,flightDeck} from './structurePaper.js';
import {structureScene} from './structureScene.js';
import {reviews,profiles,titles,level} from '../ship/structureReviews.js';
import {structureModel,schemaFor} from '../ship/structureModel.js';
import {structureContext,structureFit,structureRegistration,structureTies,validStructure,inkKey} from '../../alignment/structure-master.mjs';
import {auditGrid,limits} from '../../alignment/distortion.mjs';
import {metres} from '../../alignment/network.mjs';
import {meshMap} from '../../alignment/registration.mjs';
const unit=new URLSearchParams(location.search).get('review');
const r=reviews[unit],{number,title,path,sheets,kind}=r;
const {settings,defaults,labels}=schemaFor(unit);
const plans=sheets.filter(k=>!profiles.includes(k)&&!k.startsWith('nara-'));
const stages=[{label:'Checks',items:path}];
const stairs=kind==='stairs',wing=kind==='wings',tunnel=kind==='tunnels';
const $=id=>document.getElementById(id);
const press=(id,v)=>$(id).setAttribute('aria-pressed',!!v);
const notesUrl='/api/reviews/'+unit;
const distance=x=>Math.abs(x)<.005?'under 0.5 cm':Math.round(Math.abs(x)*100)+' cm';
document.body.className='stairs structures';
document.body.innerHTML=layout;
$('summary').disabled=true;
$('resume').disabled=true;
document.title=number+' · '+title;
document.querySelector('.wordmark span').textContent='RMS TITANIC   /   STRUCTURAL REVIEW   '+number;
document.querySelector('h1').textContent=title;
$('levels').setAttribute('aria-label','Review checks');
$('route').setAttribute('aria-label','Review '+number+' progress');
document.querySelector('#review-dialog .tag').textContent='Review '+document.title;
$('ui').textContent='UI note';
$('ui').insertAdjacentHTML('beforebegin','<button id="sources">Evidence ↗</button>');
$('levels').insertAdjacentHTML('afterend','<a id="master" target="_blank" rel="noopener">Full plan ↗</a>');
$('guide').insertAdjacentHTML('afterend','<div class="row"><div id="rises" class="tabs"></div><small id="keys">Q ↑ &nbsp; A ↓</small></div>');
document.querySelector('.paper .bar').innerHTML='<select id="deck" aria-label="Drawing level"></select><button id="profile">Profile</button><button id="aligned" title="Toggle this review’s anchors">Aligned</button><button id="original" title="View unwarped source pixels">Original scan</button><button id="overlay">Ink only</button><button id="fit">Fit</button>';
document.querySelector('.model .bar').innerHTML='<div class="tabs"><button id="single">Detail</button><button id="stack">All</button></div><select id="isolate" aria-label="Isolate a side"><option value="">Both sides</option><option value="port">Port</option><option value="starboard">Starboard</option></select><button id="top">Plan</button><button id="side">Side</button><button id="section">Section</button><button id="home">Orbit</button>';
$('sheet').insertAdjacentHTML('beforeend','<span id="orient"></span>');
$('scene').insertAdjacentHTML('beforeend','<div id="layers"></div>');
$('isolate').hidden=!(wing||unit==='forward-third');
$('levels').insertAdjacentHTML('beforebegin','<a href="/index.html?review=queue">← Queue</a>');
document.querySelector('.model .foot').innerHTML='<span>'+(stairs?'Amber · Flight &nbsp; White · Up':tunnel?'Amber · Division &nbsp; Blue · Flat':'Amber · Rim &nbsp; Blue · Deck edge')+'</span><span id="direction"></span>';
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

function paperReport(reg){
  const {audit,checks}=reg;
  if(!audit)return '<p>Release the handle to measure the fit.</p>';
  const names={move:'Displacement',change:'Difference across 4 m',bow:'Midpoint bend over 4 m'};
  return '<h3>Effect on this drawing</h3><p>Compared with the same full sheet through Review 08. The last two rows test straight spans across and along the drawing, including areas beyond the ties. Flags call for investigation. They do not measure construction error.</p>'+
    '<table><thead><tr><th>Peak</th><th>Change</th><th>Scan pixel</th><th>Flag above</th></tr></thead><tbody>'+
    Object.entries(names).map(([k,name])=>'<tr><td>'+name+'</td><td>'+(audit.flags.includes(k)?'⚠ ':'')+distance(audit[k].value)+'</td><td>'+audit[k].pixel.join(', ')+'</td><td>'+distance(limits[k])+'</td></tr>').join('')+'</tbody></table>'+
    (checks.length?'<h3>Independent checks</h3><p>'+(profiles.includes($('deck').value)?'The model follows the sloping flat aft of O and stays level forward through N. The ink below the insulated space may show a different surface. These readings have no pull on the paper. ':'The existing centreline and bulkheads define these stations. The partition edges test the proposed widths without displacing those axes.')+' Gap is model minus ink along the indicated axis.</p>'+
    '<table><thead><tr><th>Line</th><th>Scan pixel</th><th>Ink</th><th>Model</th><th>Gap</th></tr></thead><tbody>'+
    checks.map(t=>'<tr><td>'+t.id+' · '+(t.axis?(profiles.includes($('deck').value)?'Z':'Y'):'X')+'</td><td>'+t.origin.join(', ')+'</td><td>'+t.actual.toFixed(2)+' m</td><td>'+t.target.toFixed(2)+' m</td><td>'+Math.round(100*(t.target-t.actual))+' cm</td></tr>').join('')+'</tbody></table>':'');
}
function sources(c,reg,u){
  const {ties}=reg;
  const sheet=$('deck').value;
  const extra=kind==='cargo'?'<p>Horizontal dimensions follow your shared hatch marks. Adjust changes the rim height and the walls between decks. Use the master alignment editor for shared limits. Diagram overlays use the same geometry on every drawing.</p>':'';
  $('refsBody').innerHTML='<h3>'+c.label+' · '+titles[sheet]+'</h3><p>'+c.question+'</p>'+
    '<p>'+r.scope+'</p><p>Plates III–V are 1911 design evidence for Olympic and Titanic. NARA 5722336 is the separate Titanic drawing. Original scan displays the unwarped pixels. Full plan opens a read-only preview of this review alone on top of the approved baseline.</p>'+
    (wing||kind==='cargo'?'<p><a href="/evidence/magazine/pages_full/p0314.jpg" target="_blank">The Shipbuilder · 1911 · p. 121 ↗</a> describes three forward hatches and the two wing openings aft with Nos. 5 and 6.</p>':'')+
    (wing||kind==='cargo'?'<p>Plate V convention · A dashed hatch outline on the orlop is provisionally read as a hatch overhead. Check the profile, labels and door swings before cutting the deck. Solid lines below may enclose a separate space.</p>':'')+
    (unit==='forward-hatches'&&c.id==='h3'?'<p>Plate V shows door swings into the bunker hatch at G and on the orlop. The elevation shows continuous sides there. The model keeps that enclosure. The doors themselves are not resolved in this approved shell.</p>':'')+
    extra+paperReport(reg)+'<h3>Measurements on this sheet</h3><p>'+(ties.length?'Adjust → Paper moves or excludes a reading. Residuals check the fit, not the interpretation.':'No new ties on this drawing. The existing alignment is preserved.')+'</p>'+
    '<table><thead><tr><th>Line</th><th>Scan pixel</th><th>Axis</th><th>Before</th><th>After</th></tr></thead><tbody>'+ties.map(t=>'<tr><td>'+t.id+'</td><td>'+t.raw.join(', ')+'</td><td>'+(t.axis?(profiles.includes($('deck').value)?'Z':'Y'):'X')+'</td><td>'+distance(t.before)+'</td><td>'+(t.disabled?'Excluded':(t.comparison?'Comparison · ':'')+distance(t.after))+'</td></tr>').join('')+'</tbody></table>';
  $('refs').showModal();$('refs').scrollTop=0;
}
$('dismissRefs').onclick=()=>$('refs').close();
async function start(){
  const [state,records,fore,aft,fire]=await Promise.all(['/api/alignment',notesUrl,'/api/review-draft/stairs','/api/review-draft/aft-stairs','/api/review-draft/firemen'].map(get));
  const prior=fore.status==='approved'&&fore.edits;
  const after=prior&&aft.status==='approved'&&aft.parentVersion===fore.version&&aft.edits;
  const routeEdits=after&&fire.status==='approved'&&fire.parentVersion===aft.version&&fire.edits;
  const ctx=structureContext(state,prior,after,routeEdits);
  const bay={stairs:{stages,path,number,scope:r.scope+' Approval adds only Review '+number+' and its active measurements. Reopening withdraws this review alone.'},rows:[]};
  const session=await editSession(bay,state,unit);
  const params=new URLSearchParams(location.search);
  const o={whole:false,original:false,aligned:true,overlay:true,rails:true,walls:true,roof:true,stations:true,decks:true,hull:true,arrows:true,focus:'',pinning:false};
  let current,u,reg,pinning=false,notes=records,draft,preview,scope=path[0].group;
  const back=[],forward=[];
  const activeEdits=()=>preview??session.edits;
  const view=()=>profiles.includes(o.sheet)?'profile':'plan';
  function sheetChange(d){$('deck').value=d;$('deck').onchange();}
  const model=structureScene($('scene'),{select:sheetChange,locate:p=>drawing.locate(p),
    pick:(p,m)=>{
      if(pinning)return compose('model',p);
      if(m.d&&plans.includes(m.d)){
        if(kind==='cargo'&&m.key!==current.id&&path.some(c=>c.id===m.key))go(path.find(c=>c.id===m.key),m.d);
        else sheetChange(m.d);
      }
    }});
  const drawing=stairPaper($('ink'),ctx,{locate:p=>model.locate(p),pin:(p,raw)=>compose(view(),p,raw),
    change,commit,cancel:()=>{preview=null;refresh();}},structurePaper);
  const route=reviewPath(session,bay,state.revision,go,prepare,refresh,stage=>go(stage.items.find(c=>!session.answered(c))??stage.items[0]));
  const layerButtons=(stairs?['arrows','rails','decks','hull']:tunnel?['roof','stations','hull']:['decks','walls','hull']).map(k=>[k,button('layers',k,()=>{o[k]=!o[k];refresh();})]);
  const scopeButtons=Object.entries({...labels,paper:'Paper'}).map(([k,v])=>
    [k,button('scopes',v,()=>{scope=k;edit(true);})]);
  const rowButtons=path.map(c=>button('rises',c.label,()=>go(c)));
  function group(){return scope==='paper'?inkKey(unit,o.sheet):scope;}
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
    $('reset').disabled=!activeEdits()[key];$('reset').textContent='Reset '+(scope==='paper'?'sheet':labels[scope]);
    if($('params').dataset.group!==key){
      $('params').dataset.group=key;
      $('params').replaceChildren();
      if(scope==='paper'){
        $('params').textContent='Drag a dot along its axis to move the reading. Click to exclude or restore it. Red dots start over 35 cm out.';
      }else for(const [field,[title,min,max,int]] of Object.entries(schema(key))){
        if(int&&max===1){
          const b=button('params',title,()=>change(key,field,1-(activeEdits()[key]?.[field]??defaults[key][field])));
          b.id='flag-'+field;b.title='Toggle '+title;continue;
        }
        const l=document.createElement('label');l.textContent=title;
        const input=document.createElement('input');
        Object.assign(input,{type:'number',min,max,step:int||.01,id:'param-'+field});
        input.onchange=()=>{if(input.value!=='')change(key,field,+input.value);else inspector();};
        input.onkeydown=e=>{if(e.key==='Enter')input.blur();};
        l.append(input);$('params').append(l);
      }
    }
    if(scope==='paper'){if(!reg.ties.length)$('params').textContent='No new readings on this sheet. Choose another drawing to adjust its ties.';return;}
    for(const [field,val] of Object.entries({...defaults[key],...activeEdits()[key]})){
      if(key==='bottom'&&unit==='aft-hatches'&&!['h5','h6'].includes(field)){
        const el=$(field==='enclosure'?'flag-enclosure':'param-'+field);
        el.disabled=!!u.values.bottom.h5||(field!=='enclosure'&&!u.values.bottom.enclosure);
      }
      if(schema(key)[field][3]&&schema(key)[field][2]===1){press('flag-'+field,val);$('flag-'+field).textContent=(val?'✓ ':'○ ')+schema(key)[field][0];continue;}
      $('param-'+field).value=val;
    }
  }
  function change(key,field,value,live=false){
    if(session.approval||session.busy)return;
    const ink=key.startsWith('ink.');
    if(!ink){
      const [,min,max,int]=schema(key)[field];
      if(field==='clear')value=Math.min(value,activeEdits().bank?.width??defaults.bank.width);
      if(field==='width'&&key==='bank'&&defaults.bank.clear)value=Math.max(value,activeEdits().bank?.clear??defaults.bank.clear);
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
    const affected=path.filter(c=>keys.some(k=>k.startsWith('ink.')||c.group===k||
      (stairs&&(['steps','bank'].includes(k)||c.id==='climb'))||wing||
      (kind==='cargo'&&c.id==='over')));
    session.replaceDraft(next,affected);refresh();
  }
  function commit(){
    if(!preview)return;
    const next=preview;preview=null;
    if(!validStructure(unit,next)||JSON.stringify(next)===JSON.stringify(session.edits)){lastEdits=null;return refresh();}
    forward.length=0;back.push(session.edits);apply(next);
  }
  $('edit').onclick=()=>edit(!o.edit);
  $('undo').onclick=()=>{if(back.length){forward.push(session.edits);apply(back.pop());}};
  $('redo').onclick=()=>{if(forward.length){back.push(session.edits);apply(forward.pop());}};
  $('reset').onclick=()=>{preview={...session.edits};delete preview[group()];commit();};

  $('sources').onclick=()=>sources({...current,question:question(current)},reg,u);
  $('deck').replaceChildren(...sheets.map(k=>new Option(titles[k],k)));
  let lastEdits,lastSheet,fitKey,fields,lastPlan='D';
  function question(c){
    const edits=activeEdits();
    if(c.id==='over'&&edits.bottom){
      const names=['h5','h6'].filter(k=>u.values.bottom[k]).map(k=>'No. '+k[1]);
      if(names.length)return 'Cut '+names.join(' and ')+' through the orlop as shown?';
      if(!u.cargoAccess)return 'Leave both overhead references with no cargo enclosure below No. 5?';
    }
    if(wing&&c.id==='foot'&&u.values.bottom.pair)return 'Cut both wing openings through the orlop into the stores?';
    if(stairs&&c.id==='climb'&&Object.keys(edits.steps??{}).some(k=>k.startsWith('rev'))){
      return 'Confirm the revised uphill directions from G to C?';
    }
    if(stairs&&c.id==='upper'&&edits.bank)return 'Confirm the revised entrance width, lanes and position?';
    if(stairs&&c.id==='lower'&&edits.foot)return 'Confirm the revised G to F width and position?';
    if(kind==='cargo'&&edits[c.group])return 'Confirm the revised '+c.label+' rims and enclosed spans?';
    return c.question;
  }
  function refresh(home=false){
    if(!current)return;
    if(session.approval){o.edit=null;$('inspector').hidden=true;}
    o.sheet=$('deck').value;
    if(params.get('sheet')!==o.sheet){
      params.set('sheet',o.sheet);history.replaceState(null,'','?'+params);
    }
    if(view()==='plan')lastPlan=level(o.sheet);
    $('profile').textContent=view()==='profile'?'Plan':'Profile';
    $('orient').textContent=view()==='profile'?'Bow →   ·   Z above keel':'Port ↑    Bow →';
    const edits=activeEdits();
    $('master').href='/alignment.html?'+new URLSearchParams({deck:o.sheet,stairs:unit,check:current.id,preview:unit});
    const key=JSON.stringify(edits);
    const refit=!preview&&fitKey!==key;
    if(lastEdits!==edits)u=structureModel(ctx.fit,unit,edits);
    if(refit){
      fields=structureFit(ctx,[u],{[unit]:edits}).fields;
      fitKey=key;
    }
    if(refit||lastSheet!==o.sheet||lastEdits!==edits){
      const ties=structureTies(ctx,u,o.sheet,edits);
      reg=preview?{ties,grid:reg.grid}:structureRegistration(ctx,o.sheet,ties,fields);
      if(!preview){
        const plan=ctx.plans[o.sheet];
        reg.audit=auditGrid(plan,ctx.fit.reconciliation[o.sheet],reg.grid);
        reg.checks=(u.comparisons?.[o.sheet]??[]).map(t=>({...t,actual:meshMap(reg.grid,...metres(plan,t.origin))[t.axis]}));
      }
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
    $('aligned').title=o.original?'Return to the aligned drawing':o.aligned?'Show the original registration':'Apply this review’s anchors';
    $('edit').textContent=o.edit?'Done':'Adjust';
    $('edit').disabled=!!session.approval||session.busy;
    $('undo').disabled=$('edit').disabled||!back.length;
    $('redo').disabled=$('edit').disabled||!forward.length;
    const list=reg.ties.filter(t=>!t.disabled&&Number.isFinite(t.after));
    const peak=k=>Math.max(0,...list.map(t=>Math.abs(t[k])));
    const audit=reg.audit,flag=audit?.flags.length>0,checks=reg.checks??[];
    const gap=Math.max(0,...checks.filter(t=>!profiles.includes(o.sheet)||t.axis===1).map(t=>Math.abs(t.target-t.actual)));
    $('reading').textContent=preview?'Release to refit':!list.length?(checks.length?'Existing alignment · '+(profiles.includes(o.sheet)?'Height gap ':'Gap ')+distance(gap):'No added ties'):
      (flag?'⚠ ':'')+'Paper moves '+distance(audit.move.value)+' · Bend '+distance(audit.bow.value)+
      (checks.length?(profiles.includes(o.sheet)?' · Height gap ':' · Gap ')+distance(gap):' · Fit '+distance(peak('after')));
    $('reading').style.color=flag||gap>limits.move?'#8b380b':'';
    $('reading').title='Full sheet peaks. Bend measures the change at the midpoint of a 4 m span. Open Evidence for locations, fit and independent checks.';
    if(reg.grid.calibration){
      $('reading').textContent='Fixed profile · '+(list.length?'Largest gap '+distance(Math.max(gap,peak('after'))):checks.length?'Largest gap '+distance(gap):'No active readings');
      $('reading').title='Readings check the approved profile. Moving a reading leaves the scale and keel fixed.';
    }
    $('hint').textContent=o.edit&&o.edit!=='ink'?(stairs?'Lengths in metres · Arrows point up':tunnel?'Lengths in metres · Drag the handles':'Lengths in metres · Lit spans have walls'):o.edit?'Click dot to exclude · Drag to adjust':'Space hides overlay · Scroll to zoom';

    $('measure-title').textContent=current.label;
    [$('size').textContent,$('area').textContent]=u.facts[current.id];
    const bank=u.flights.find(f=>f.d===flightDeck(o.sheet,unit));
    if(stairs&&unit==='forward-third'){
      const hasPort=u.flights.some(f=>f.y>0&&(o.whole||view()==='profile'||bank?.d===f.d));
      $('isolate').options[1].disabled=!hasPort;
      if(!hasPort&&o.focus==='port'){o.focus='';$('isolate').value='';home=true;}
    }
    $('direction').textContent=o.sheet==='orlop'&&r.region==='a'&&!tunnel&&u.lines.some(l=>l.d==='orlop'&&l.type==='over')?'Dashed · Overhead':bank?'Up '+(bank.start>bank.end?'aft':'forward')+' · '+bank.n+' × '+Math.round(1000*(bank.high-bank.z)/bank.n)+' mm':
      stairs?'Arrows point up':tunnel?'Tank top to flat':wing?'Port ↑ · Starboard ↓':'Hollow openings';
    $('step').textContent=(path.indexOf(current)+1)+' / '+path.length+' · '+current.label;
    $('check').textContent=question(current);
    if(u.cargoAccess&&current.id==='over')$('direction').textContent='Mint · Access openings';
    $('single').textContent=stairs?'One rise':tunnel?'Detail':o.follow?'Deck':'Detail';
    $('progress').textContent=flag?'Paper distortion · See Evidence':gap>limits.move?'Height uncertain · See Evidence':peak('after')>.1?'Check ties over 10 cm':'';
    $('yes').textContent=session.approval?'✓ Approved':session.answered(current)?'✓ Undo check':'Confirm';
    $('yes').disabled=$('edit').disabled;
    $('rev').textContent=session.approval?'Approved · Locked':'Proposal · Inferred geometry';
    $('prev').disabled=path.indexOf(current)===0;$('next').disabled=path.indexOf(current)===path.length-1;
    inspector();drawing.update(u,current,o,reg,home);model.update(u,current,o,home);
  }
  function prepare(){pin(false);$('panel').hidden=true;}
  function go(c,sheet=c.sheet){
    prepare();current=c;preview=null;o.focus='';o.whole=false;o.follow=false;o.overlay=true;o.original=false;
    o.camera=profiles.includes(sheet)?'side':'home';
    scope=c.group;
    if(o.edit)o.edit=scope;
    lastPlan=plans.includes(level(c.sheet))?level(c.sheet):plans[0];
    if(wing&&viewFor(sheet)==='plan'&&c.id==='foot')o.focus='port';
    if(wing&&c.id==='span'){o.whole=true;o.camera='section';}
    if(c.id==='over'||wing&&c.id==='foot')o.follow=true;
    $('deck').value=sheet;
    params.set('check',c.id);params.delete('sheet');history.replaceState(null,'','?'+params);
    refresh(true);
  }
  function viewFor(sheet){return profiles.includes(sheet)?'profile':'plan';}
  $('deck').onchange=()=>{
    const d=$('deck').value,k=level(d);
    let c=current;
    if(stairs&&!profiles.includes(d)){
      c=path[flightDeck(d,unit)==='G'?2:['F','E'].includes(k)?1:0];
      if(!['C','D'].includes(k))o.focus='';
    }
    if(kind==='cargo'){
      if(['B','lowerOrlop'].includes(k))c=path[0];
      else if(unit==='aft-hatches'&&k==='orlop')c=path[2];
      else if(current.id==='over'&&k!=='orlop'&&!profiles.includes(d))c=path[0];
    }
    if(c!==current){
      current=c;params.set('check',c.id);
      if(scope!=='paper'){scope=c.group;if(o.edit)o.edit=scope;}
    }
    o.follow=!profiles.includes(d);o.whole=false;
    o.camera=o.follow?'home':'side';
    refresh(true);
  };
  $('profile').onclick=()=>sheetChange(view()==='profile'?lastPlan:'profile');
  $('master').onclick=e=>{
    if(session.dirty||session.busy||preview){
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
  $('isolate').onchange=()=>{o.focus=$('isolate').value;refresh(true);};

  $('fit').onclick=()=>drawing.fit();
  for(const id of ['home','top','side','section'])$(id).onclick=()=>{o.camera=id;refresh(true);};
  for(const id of ['stack','single'])$(id).onclick=()=>{
    o.follow=false;o.whole=id==='stack';o.camera='home';
    if(o.whole){o.focus='';if(unit==='forward-hatches'&&['B','lowerOrlop'].includes(level(o.sheet)))$('deck').value='C';}
    else o.follow=true;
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
      $('context').textContent=kind==='ui'?'UI feedback':number+' · '+current.label+' · '+kind+' · '+o.sheet+(raw?' · '+raw.map(Math.round).join(', ')+' px':'');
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
      const i=plans.indexOf(view()==='profile'?lastPlan:level(o.sheet))+(k==='q'?-1:1);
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
