import {envelopeChecks,envelopeGroups,envelopeSources} from './envelopeChecks.js';
import {envelopeReport,envelopeGuide,envelopeAudit,envelopeEvidence} from './envelopeView.js';
import {electricGroups,electricChecks,electricSources} from './electricBay.js';
import {electricGuide,electricEvidence,electricReport,paired} from './electricView.js';
import {tunnelGroups,tunnelChecks,tunnelSources} from './tunnelLimits.js';
import {tunnelGuide,tunnelEvidence,tunnelReport} from './tunnelView.js';
import {checks as readings,crops} from './deckQuestions.js';
import {stairPrompts,showLegend} from './deckStairGuide.js';
import {questions,sections,wallSection} from '../ship/wallM.js';
import {wallGuide,wallEvidence} from './wallMView.js';
import {edgeGroups,edgeChecks,edgeWindows} from './fEdges.js';
import {edgeEvidence,edgeReport,edgeGuide} from './fEdgeView.js';
import {groups as structureGroups,runChecks} from './structureRun.js';
import {runWindows,runGuide,runEvidence,runReport} from './structureRunView.js';
import {junctionGroups,junctionSources,junctionChecks} from './stairJunctions.js';
import {junctionGuide,junctionEvidence,junctionReport} from './junctionView.js';
import {bankGroups,bankChecks,bankSources} from './forwardBank.js';
import {bankReport,bankGuide,bankEvidence} from './bankView.js';
import {hatchGroups,hatchSources} from './hatchLimits.js';
import {hatchDisplay,hatchGuide,hatchEvidence,hatchReport} from './hatchView.js';
const route=new URLSearchParams(location.search).get('review');
const envelope=route==='envelope',electric=route==='electric-bay',tunnel=route==='tunnel-limits',hatch=route==='hatch-limits',bank=route==='forward-bank',junctions=route==='stair-junctions',edges=route==='f-edges';
const batches={
  envelope:[envelopeGroups,envelopeChecks,envelopeSources,envelopeGuide,envelopeEvidence,envelopeReport,'Ship structure · Decks and openings'],
  'electric-bay':[electricGroups,electricChecks,electricSources,electricGuide,electricEvidence,electricReport,'Electric engine room · Figure 122'],
  'tunnel-limits':[tunnelGroups,tunnelChecks,tunnelSources,tunnelGuide,tunnelEvidence,tunnelReport,'Stern tunnels · Roof and partitions'],
  'hatch-limits':[hatchGroups,hatchDisplay,hatchSources,hatchGuide,hatchEvidence,hatchReport,'Aft hatches and cargo access'],
  'forward-bank':[bankGroups,bankChecks,bankSources,bankGuide,bankEvidence,bankReport,'Forward third-class stairs and No. 2 hatch'],
  'stair-junctions':[junctionGroups,junctionChecks,junctionSources,junctionGuide,junctionEvidence,junctionReport,'Stair junctions'],
  'f-edges':[edgeGroups,edgeChecks,null,edgeGuide,edgeEvidence,edgeReport,'F deck · Stair and roof edges'],
  'structure-run':[structureGroups,runChecks,null,runGuide,runEvidence,runReport,'Structural checks']
};
const batch=Object.hasOwn(batches,route);
const [groups,batchChecks,sources,guide,showEvidence,makeReport,batchTitle]=batch?batches[route]:[];
const windows=sources?Object.fromEntries(Object.entries(sources).map(([k,v])=>[k,v.window])):edges?Object.fromEntries(Object.entries(edgeWindows).map(([k,v])=>[k,v.slice(1)])):runWindows;
const wall=new URLSearchParams(location.search).get('review')==='wall-m';
const unit=batch?route:wall?'wall-m':'deck-fit';
const checks=batch?batchChecks:wall?questions:readings.map(r=>({...r,...stairPrompts[r.id]}));
import {deckView} from './deckView.js';
import {evidence,audit} from './deckEvidence.js';
let report;
const $=id=>document.getElementById(id);
const draft='/api/review-draft/'+unit,notebook='/api/reviews/'+unit;
const images={},buttons=[];
let state,notes,step,view,busy=false,ink=false,held=false,pinning=false,comment;
async function api(url,method='GET',data){
  const res=await fetch(url,{method,cache:'no-store',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});
  const v=await res.json();
  if(!res.ok)throw Error(v.error||'Could not save.');
  return v;
}
function refresh(){
  const approved=state.status==='approved',done=state.confirmed.includes(step.id);
  const n=state.confirmed.length,i=checks.indexOf(step);
  const flagged=q=>!state.confirmed.includes(q.id)&&notes.some(note=>note.text.startsWith('['+q.id+']')&&note.text.includes('Flag ·'));
  if(batch)Array.from($('groups').children).forEach((b,g)=>{
    const rows=checks.filter(q=>q.group===g);
    b.disabled=busy;b.classList.toggle('active',g===step.group);b.setAttribute('aria-pressed',g===step.group);
    b.lastChild.textContent=rows.filter(q=>state.confirmed.includes(q.id)).length+'/'+rows.length+(rows.some(flagged)?' ⚑':'');
  });
  buttons.forEach((b,j)=>{
    b.textContent=(state.confirmed.includes(checks[j].id)?'✓ ':j+1+' · ')+checks[j].title;
    if(batch){
      b.hidden=checks[j].group!==step.group;
      b.classList.toggle('flagged',flagged(checks[j]));
      if(flagged(checks[j]))b.textContent='⚑ '+b.textContent;
    }
    b.classList.toggle('active',i===j);b.setAttribute('aria-current',i===j?'step':'false');b.disabled=busy;
  });
  $('score').textContent=approved?'Readings approved':n+' / '+checks.length+' confirmed';
  $('count').textContent='Check '+(i+1)+' of '+checks.length+(done?' · Confirmed':' · Proposal');
  $('prompt').textContent=step.question;$('instruction').textContent=step.hint;
  $('work').classList.toggle('review-ink',batch||wall||!!stairPrompts[step.id]);
  $('confirm').classList.toggle('answered',done);
  if(batch){
    const strong=document.createElement('strong');strong.textContent='Confirm the orange marks only.';
    $('pairLegend').replaceChildren(strong,step.panels.some(p=>p[5].ref.length)?' Dashed guides are for context.':' Read the ink in the gaps.');
    $('plan').textContent=(step.plan??(step.group===0))?'Plan':'Side';
    $('new').textContent=(step.plan??(step.group===0))?'Independent fit':'Calibrated profile';
  }else if(wall){
    const strong=document.createElement('strong');strong.textContent='Confirm the orange path only.';
    $('pairLegend').replaceChildren(strong,' The dashed line shows a straight wall.');
  }else showLegend(step.id,$('prior').getAttribute('aria-pressed')==='true');
  if(sources){
    const overlay=$('ghost').getAttribute('aria-pressed')==='true';
    $('ghost').hidden=false;
    $('ghost').textContent=overlay?'Back to orange marks':tunnel?'Show earlier model':hatch?'Show model':'Show earlier stair';
    $('pairLegend').lastChild.textContent=' The breaks leave the ink visible.';
    if(overlay)$('pairLegend').textContent=tunnel?(step.id==='cross'?'Teal marks bulkhead P on the orlop and the earlier tunnel proposal on the tank top.':step.plan?'Dashed teal shows the earlier partition proposal.':'Dashed teal shows the existing roof on the calibrated drawing.'):
      hatch?
      (report.hasDoors(step)?'Dashed teal shows the proposed enclosure on the orlop and the hatch on G.':'Dashed teal shows the hatch on the independent drawing axes.'):
      'Dashed teal shows the stair at review time on the independent drawing axes.';
    if(hatch&&!overlay&&step.id==='dash')$('pairLegend').lastChild.textContent=' Orange follows the printed dashes.';
    $('orbit').textContent=hatch&&report.hasDoors(step)?'Try doors in 3D':'Compare in 3D';
    $('tools').hidden=overlay;
    if(envelope){
      const old=$('prior').getAttribute('aria-pressed')==='true';
      $('ghost').textContent=overlay?'Back to marks':'Overlay model';
      $('prior').hidden=!overlay;
      $('prior').textContent=old?'Trial fit':'Live fit';
      $('orbit').textContent='Explore in 3D';
      if(overlay)$('pairLegend').textContent=(old?'Purple · live fit':'Teal · trial fit')+' on the original ink'+(step.id==='gallery'?' · plan only':'');
      else $('pairLegend').lastChild.textContent=step.panels.some(p=>p[5].ref.length)?' Dashed lines give context.':' Read the ink in the gaps.';
    }
    if(electric){
      $('ghost').hidden=!paired(step);
      $('ghost').textContent=overlay?'Back to orange marks':'Overlay Figure 122';
      if(overlay)$('pairLegend').textContent='Dashed teal projects the right drawing onto the left using the inner face at M.';
      const hasFig=step.panels.some(p=>p[0]==='fig');
      $('old').hidden=$('new').hidden=!hasFig;
      $('old').textContent='63 ft to outer face';$('new').textContent='63 ft to inner face';
      $('support').querySelector('span').textContent=step.plane==='section'?'Transverse section · as printed':'← Aft   ·   Bow →';
      $('iso').textContent=step.plan?'Room in 3D':'Angled';
      if(step.plane==='section')$('plan').textContent='End view';
    }
  }
  if(edges){
    $('ghost').hidden=step.group>1||['foreGap','lift'].includes(step.id);
    if(step.id==='lift'){
      $('pairLegend').lastChild.textContent=' Look where the black lines join.';
    }else if(step.id==='foreGap'){
      $('pairLegend').lastChild.textContent=' Orange sits just beside the same black line in both views.';
      $('instruction').textContent='Follow the upright along the right ends of the treads. Both views show the same profile.';
    }else if(step.id==='stop'){
      $('instruction').textContent='The orange bar is the last drawn step. The short ends extend toward the F deck floor.';
    }
    const overlay=$('ghost').getAttribute('aria-pressed')==='true';
    $('ghost').textContent=overlay?'Back to orange marks':'Show earlier stair';
    if(overlay)$('pairLegend').textContent='Dashed teal shows the stair at review time. Return to orange to answer.';
    $('tools').hidden=overlay;
  }
  $('confirm').textContent=approved?'✓ Confirmed':done?'Undo confirmation':step.yes+' →';
  $('orange').textContent=step.no;
  $('orange').hidden=$('flag').hidden=approved;
  $('next').textContent=i===checks.length-1?'Back to start':done?'Next →':'Skip →';
  $('finalize').hidden=n!==checks.length;
  $('approve').textContent=approved?'Reopen readings':edges||sources?'Approve all '+checks.length+' readings':'Approve readings';
  $('following').hidden=envelope||!approved;
  $('verdict').textContent=batch?(approved?(envelope?(state.promoted?'Decks, openings and outer walls are live. The alternate sheet fit is for comparison.':'Drawing readings saved. Publication pending.'):electric?'Room boundary and four approximate foundations incorporated.':tunnel?'Roof, tunnel partitions and cargo access updated in the ship.':hatch?'The hatch ends at G. The enclosure and doors are in the master model.':bank?'Forward stairs updated. The profile sets the runs and the plans set the widths.':junctions?'The aft Grand turn and second-class landing heights have been updated.':edges?'Recorded in the master drawings. The F stair and roof sections have been updated.':'Floor height applied. Widths and stair opening remain open.'):'Approve all '+checks.length+' drawing readings together. Geometry stays unchanged until incorporated.'):
    wall?(approved?'Section incorporated. The 2.6 m display slice is provisional.':'Approve the two turns in section. The width remains open.'):
    approved?'Readings incorporated. The full sheet calibration remains a trial.':'Approve just the drawing readings. The 3D ship and the sheet alignment stay unchanged.';
  for(const id of ['approve','note','submit','next','pin','orange','flag'])$(id).disabled=busy;
  $('confirm').disabled=busy||approved;
  $('notes').replaceChildren();
  for(const note of notes.filter(n=>n.text.startsWith('['+step.id+']'))){
    const b=document.createElement('button');b.textContent=note.text.slice(step.id.length+3);b.disabled=busy;
    const p=note.text.match(/^\[\S+\] pixel (\d+\.?\d*), (\d+\.?\d*)/);
    const station=note.text.match(/\[section (\S+) ([\d.-]+) m/);
    b.onclick=()=>envelope&&station?$('sectionTool').onclick({d:station[1],x:station[2]}):select(step,p?{pixel:[+p[1],+p[2]],side:note.text.includes(' · right · ')?1:0}:null);$('notes').append(b);
  }
}
function pinMode(on){
  pinning=on;view.pinMode(on);$('pin').textContent=on?'Cancel pin':'Pin feedback';
  $('work').classList.toggle('pinning',on);
  $('message').textContent=on?'Click either drawing to pin a note.':'';
}
function hide(on){
  ink=on;view.guides(on);$('ink').textContent=on?'Show guides':'Source only';$('ink').setAttribute('aria-pressed',on);
}
function select(s,marker=null){
  if(busy)return;
  if(envelope)$('prior').setAttribute('aria-pressed','false');
  step=s;held=false;$('ghost').setAttribute('aria-pressed','false');pinMode(false);hide(false);
  history.replaceState(null,'',(batch||wall?'?review='+unit+'&':'?')+'check='+s.id);
  $('source').textContent=s.panels[0][1].replace('Published ·','Earlier ·');$('view').textContent=s.panels[1][1];
  view.show(s,marker);refresh();
}
async function save(task){
  if(busy)return;
  busy=true;refresh();$('message').textContent=$('noteStatus').textContent='';
  let after;
  try{after=await task();}
  catch(e){$($('comment').open?'noteStatus':'message').textContent=e.message;}
  finally{busy=false;refresh();}
  after?.();
}
async function change(ids){state=await api(draft,'PUT',{...state,confirmed:ids});}
function openComment(reason='',marker=null){
  if(busy)return;
  pinMode(false);
  if(marker)view.mark(marker);
  comment={reason,marker};
  $('noteTitle').textContent=reason?'Flag this check':'Add a note';
  $('where').textContent=[step.title,marker?step.panels[marker.side][1]+' · pixel '+marker.pixel.join(', '):'',reason].filter(Boolean).join(' · ');
  $('ask').textContent=reason?'Anything else? (optional)':'Feedback';
  $('text').required=!reason;$('text').value='';$('noteStatus').textContent='';
  $('comment').showModal();$('text').focus();
}
function setup(){
  view=deckView(report,images,marker=>openComment('',marker),batch?{draw:args=>guide(args,report),windows}:wall?{
    draw:wallGuide,windows:Object.fromEntries(Object.entries(sections).map(([key,s])=>[key,s.window]))
  }:null);
  if(batch){
    $('groups').hidden=false;
    groups.forEach((name,g)=>{
      const b=document.createElement('button');b.append(name,document.createElement('span'));
      b.onclick=()=>{
        const rows=checks.filter(s=>s.group===g);
        select(rows.find(s=>!state.confirmed.includes(s.id))??rows[0]);
      };
      $('groups').append(b);
    });
  }
  for(const s of checks){
    const b=document.createElement('button');b.onclick=()=>select(s);
    buttons.push(b);$('nav').insertBefore(b,$('score'));
  }
  for(const b of document.querySelectorAll('[data-close]'))b.onclick=()=>{if(!busy)b.closest('dialog').close();};
  $('comment').oncancel=e=>{if(busy)e.preventDefault();};
  $('ink').onclick=()=>hide(!ink);
  $('ghost').onclick=()=>{
    const b=$('ghost');
    b.setAttribute('aria-pressed',b.getAttribute('aria-pressed')!=='true');
    hide(false);refresh();
  };
  $('reset').onclick=()=>select(step);
  $('orbit').onclick=async()=>{
    try{if(envelope)(await import('./envelopeScene.js')).explore(step,report);else (await import('./deckScene.js')).compare(step,report);}
    catch(e){$('message').textContent=e.message;}
  };
  if(envelope)$('prior').onclick=()=>{
    const b=$('prior');b.setAttribute('aria-pressed',b.getAttribute('aria-pressed')!=='true');
    hide(false);refresh();
  };
  if(envelope){
    $('sectionTool').hidden=false;
    $('sectionTool').onclick=async(options={})=>{
      const {inspect}=await import('./sectionView.js');
      inspect(report,step,options,where=>{
        openComment();comment.station=where;$('where').textContent=where;
      });
    };
  }
  $('audit').onclick=()=>envelope?envelopeAudit(report):audit(report);
  $('detail').onclick=()=>batch?showEvidence(step,report):wall?wallEvidence(step):evidence(step,report);
  $('next').onclick=()=>select(checks[(checks.indexOf(step)+1)%checks.length]);
  $('confirm').onclick=()=>save(async()=>{
    const ids=new Set(state.confirmed),add=!ids.delete(step.id);
    if(add)ids.add(step.id);
    await change([...ids]);
    if(add)return ()=>{
      const start=batch?checks.indexOf(step)+1:0;
      const next=[...checks.slice(start),...checks.slice(0,start)].find(s=>!ids.has(s.id));
      if(next){
        select(next);
        if(batch&&$('brief').getBoundingClientRect().top<0)$('brief').scrollIntoView({block:'start'});
      }else{
        $('approve').focus();
        $('finalize').scrollIntoView({block:'nearest'});
      }
    };
  });
  $('approve').onclick=()=>save(async()=>{
    state=await api(draft,'POST',{...state,action:state.status==='approved'?'reopen':'approve'});
  });
  $('pin').onclick=()=>{hide(false);pinMode(!pinning);};
  $('note').onclick=()=>openComment();
  $('orange').onclick=()=>openComment(step.no);
  $('flag').onclick=()=>openComment('Unsure');
  $('form').onsubmit=e=>{
    e.preventDefault();
    const {marker,reason,station}=comment,extra=$('text').value.trim();
    if(!reason&&!extra)return;
    const anchor=station??(marker?'pixel '+marker.pixel.join(', ')+' · '+(marker.side?'right':'left')+' · '+step.panels[marker.side][0]:'');
    const text='['+step.id+'] '+[anchor,reason?'Flag · '+reason:'Note',extra].filter(Boolean).join(' · ');
    save(async()=>{
      if(reason&&state.confirmed.includes(step.id))await change(state.confirmed.filter(id=>id!==step.id));
      notes=await api(notebook,'POST',{revision:state.revision,text,view:'ui',deck:null,point:null});
      $('comment').close();$('message').textContent=reason?'Flag saved. This check stays open.':'Note saved.';
    });
  };
  const restore=()=>{if(held){held=false;hide(false);}};
  addEventListener('keydown',e=>{
    if(e.repeat||busy||document.querySelector('dialog[open]'))return;
    if(e.code==='Space'){e.preventDefault();held=!ink;hide(true);}
    if(e.code==='ArrowRight')$('next').click();
    if(e.code==='ArrowLeft')select(checks[(checks.indexOf(step)+checks.length-1)%checks.length]);
    if(e.code==='Escape')pinMode(false);
    if(e.code==='KeyP')$('pin').click();
  });
  addEventListener('keyup',e=>{if(e.code==='Space')restore();});addEventListener('blur',restore);
}
async function start(){
  if(!wall)$('old').textContent='Earlier fit';
  if(batch){
    $('unitTitle').textContent=batchTitle;
    document.title='Titanic · '+$('unitTitle').textContent;
    if(electric){
      $('following').href='/deck-fit.html?review=envelope';
      $('following').textContent='Next review · Decks and openings →';
    }else if(tunnel){
      $('following').href='/deck-fit.html?review=electric-bay';
      $('following').textContent='Next review · Electric engine room →';
    }else if(hatch){
      $('following').href='/deck-fit.html?review=tunnel-limits';
      $('following').textContent='Next review · Stern tunnels →';
    }else if(bank){
      $('following').href='/deck-fit.html?review=hatch-limits';
      $('following').textContent='Next review · Aft hatches and cargo access →';
    }else if(junctions){
      $('following').href='/deck-fit.html?review=forward-bank';
      $('following').textContent='Next review · Forward stairs and No. 2 hatch →';
    }else if(edges){
      $('following').href='/deck-fit.html?review=stair-junctions';
      $('following').textContent='Next review · Stair junctions →';
    }else if(!envelope){
      $('following').href='/deck-fit.html?review=f-edges';
      $('following').textContent='Next review · F deck widths and stair opening →';
    }
    $('audit').hidden=!envelope;$('old').textContent='Earlier alignment';
  }
  if(wall){
    $('following').href='/deck-fit.html?review=structure-run';
    $('following').textContent='Next review · 12 structural checks →';
    $('unitTitle').textContent='Bulkhead M · Switchboard';
    document.title='Titanic · Switchboard wall';
    $('audit').hidden=true;
    $('plan').textContent='Side';
    $('old').textContent='Straight wall';
    $('new').textContent='Accepted section';
  }
  [state,notes,report]=await Promise.all([api(draft),api(notebook),batch?api('/data/evidence/'+unit+'.json').then(makeReport):wall?{before:wallSection({dx:0}),trial:wallSection()}:api('/data/evidence/deck-calibration.json'),
    ...Object.keys(batch?windows:wall?sections:crops).map(async id=>{
      const img=new Image();img.src='/evidence/'+(sources?sources[id].path:unit+'/'+id+'.png');await img.decode();images[id]=img;
    })]);
  if(!batch&&!wall&&state.key!==report.key)throw Error('The calibration changed. Reload this review.');
  if(envelope){report.published=!!state.promoted;$('section-status').textContent=report.published?'Published structure':'Structural trial';}
  $('work').hidden=false;setup();
  const params=new URLSearchParams(location.search),key=params.get('check');
  select(checks.find(s=>s.id===key)??checks.find(s=>!state.confirmed.includes(s.id))??checks[0]);
  if(envelope&&params.get('view')==='section'){
    await $('sectionTool').onclick({d:params.get('sheet'),x:params.get('x'),id:params.get('mark')});
  }
  if(envelope&&params.get('view')==='ship'){
    await $('orbit').onclick();
    if($('build').open)$('new').click();
  }
}
start().catch(e=>{$('prompt').textContent='Deck review unavailable';$('message').textContent=e.message;});
