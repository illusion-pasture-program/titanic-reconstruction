import {accessLines,enclosureMark,electricLines} from './published-electric.mjs';
import {rudder} from '../src/ship/rudder.js';
import {ids as reviewIds,reviews as structureReviews} from '../src/ship/structureReviews.js';
import {linesOn} from '../src/ship/structureModel.js';
import {fireReferences} from './fire-master.mjs';
import {routeLines,profiles as fireProfiles,sheets as fireSheets} from '../src/ship/fireRoute.js';
import {aftReferences} from './aft-master.mjs';
import {wallEditor} from './wall-editor.js';
import {stairReferences} from './master.mjs';
import {registerPicture} from './paper.js';
import {contour} from './geometry.mjs';
import {sharedRules,applyRules,axes,metres,scan,mapping,reconciledMapping} from './network.mjs';
import {warpPicture,invert} from '../src/planWarp.js';
const $=id=>document.getElementById(id);
const canvas=$('canvas'),ctx=canvas.getContext('2d');
const query=new URLSearchParams(location.search);
const endpoint='/api/alignment';
const response=await fetch(endpoint);
if(!response.ok){$('help').textContent='Could not load the alignment workspace.';throw Error(response.status);}
const data=await response.json(),plans=data.plans;
let modelSpec=null;
fetch('/data/evidence/reconcile-spec.json').then(r=>r.ok?r.json():null).catch(()=>null).then(spec=>{modelSpec=spec;draw();});
const deckKeyOf=d=>d.replace(/^nara-([abc])$/,(_,x)=>x.toUpperCase()).replace(/^nara-/,'');
let sharedWalls=data.sharedWalls??[],wallResults=[];
let observations=data.observations,excludedSkeleton=new Set(data.excludedSkeleton??[]),revision=data.revision,deck='E',name='',selected=null,selectedSkeleton=null,mode=null;
let picture=null,warped=null,viewMode='reconciled',fields={},geometry={},errors={},before={},consensus={},diagnostics=null,reconciliation={},zoom=1,ox=0,oy=0,drag=null,draft=[],history=[];
if(Object.hasOwn(plans,query.get('deck')))deck=query.get('deck');
name=query.get('feature')??'';
let version=0,saved=0,saving=false,conflict=false,job=0,finished=0;
const worker=new Worker(new URL('./worker.mjs',import.meta.url),{type:'module'});
const obs=()=>observations.find(o=>o.id===selected);
const plan=()=>plans[deck];
const sheetMap=(d)=>viewMode==='reconciled'?reconciledMapping(plans[d],fields[d],reconciliation[d]):mapping(plans[d],fields[d]);
const map=(d,p)=>sheetMap(d)(...p);
const screen=([x,y])=>[ox+(x-plan().x0)*zoom,oy+(plan().yTop-y)*zoom];
const world=([x,y])=>[(x-ox)/zoom+plan().x0,plan().yTop-(y-oy)/zoom];
function sourceAt(pos){
  const [x,y]=world(pos);
  return viewMode!=='raw'?invert({map:sheetMap(deck)},x,y):[x,y];
}
function pixelPoint(o,s){const v=resolved(o);if(v)return screen(v[o.points.indexOf(s)]);const p=metres(plans[o.deck],s);return screen(viewMode!=='raw'?map(o.deck,p):p);}
function status(s){$('save').textContent=s;}
const wallUI=wallEditor(plans,links=>{remember();sharedWalls=links;changed();},draw);
const previewAft=query.get('preview')==='aft-stairs';
const previewFire=query.get('preview')==='firemen';
const fireKey=fireReferences(data);
let fire=null,fireRoute=null;
const proposal=reviewIds.find(id=>id===query.get('preview'));
let decisions={},models=[],structureVersion='';
const preview=!!proposal||previewFire||previewAft||query.get('preview')==='stairs';
let aft=null;
const aftKey=aftReferences(data);
let structuralReadings,stairs=null,stairUnits=[],stairControls=[],referenceKey,stairFocus=query.get('stairs');
function locateStairs(core){
  if(core==='electric-bay'){
    if(!structuralReadings?.electric||!picture)return;
    if(deck!=='tankTop'){stairFocus=core;return openDeck('tankTop');}
    const {N,fore}=structuralReadings.electric;
    zoom=Math.min(canvas.width/(fore-N+5),canvas.height/22);
    centerView([(N+fore)/2,0]);
    $('stair-back').textContent='Electric room ↗';
    $('stair-back').href='/deck-fit.html?review=electric-bay';
    draw();stairFocus=null;return;
  }
  if(reviewIds.includes(core)){
    const m=models.find(o=>o.id===core);
    if(!m||!picture)return;
    const all=linesOn(m,deck),selected=all.filter(l=>l.key===query.get('check'));
    const pts=(selected.length?selected:all).flatMap(l=>l.points);
    if(!pts.length)return;
    const x=pts.map(p=>p[0]),y=pts.map(p=>p[1]),lo=Math.min(...x),hi=Math.max(...x),b=Math.min(...y),t=Math.max(...y);
    zoom=Math.min(canvas.width/Math.max(18,hi-lo+10),canvas.height/Math.max(13,t-b+7));
    centerView([(lo+hi)/2,(t+b)/2]);
    $('stair-back').textContent='Review '+structureReviews[core].number+' ↗';
    $('stair-back').href='/index.html?'+new URLSearchParams({review:core,check:query.get('check')??'',sheet:deck});
    if(m.scope&&core==='stern-tunnels'){
      $('stair-back').textContent='Tunnel readings ↗';
      $('stair-back').href='/deck-fit.html?review=tunnel-limits';
    }
    draw();stairFocus=null;return;
  }
  if(core==='fire'){
    if(!fireRoute||!picture)return;
    const side=fireProfiles.includes(deck),long=side||deck==='tankTop';
    if(!fireSheets.includes(deck)){stairFocus=core;return openDeck('tankTop');}
    zoom=Math.min(canvas.width/(long?41:14),canvas.height/(side?23:12));
    centerView([long?(fireRoute.B+fireRoute.entry)/2:fireRoute.shafts[0].x,side?10:0]);
    $('stair-back').textContent='Review the passage ↗';
    $('stair-back').href='/index.html?review=firemen&check='+(long?'holds':'heads')+'&sheet='+deck;
    draw();stairFocus=null;return;
  }
  const unit=stairUnits.find(u=>u.core===core);
  if(!unit||!picture)return;
  if(deck!=='profile'&&!unit.rises.some(r=>[r.top,r.d].includes(deckKeyOf(deck)))){
    stairFocus=core;
    return openDeck(unit.rises[0].d);
  }
  const side=deck==='profile';
  zoom=Math.min(canvas.width/22,canvas.height/(side?24:14));
  centerView([(unit.foot+unit.end)/2,side?20:0]);
  const row=unit.rises.find(r=>r.d===deckKeyOf(deck))??unit.rises[0];
  $('stair-back').textContent='Review these stairs ↗';
  $('stair-back').href='/index.html?review='+(unit.aft?'aft-stairs':'stairs')+'&check='+row.id;
  draw();stairFocus=null;
}
for(const k of ['aftGrand','aftSecond'])$('stair-'+k).onclick=()=>locateStairs(k);
for(const [id,d] of [['fire-shafts','D'],['fire-run','tankTop'],['fire-profile','profile']])$(id).onclick=()=>{
  stairFocus='fire';openDeck(d);
};
$('stair-grand').onclick=()=>locateStairs('grand');
$('stair-second').onclick=()=>locateStairs('second');
$('structure-jump').onchange=()=>{
  const id=$('structure-jump').value;
  if(!id)return;
  if(id==='electric-bay')return locateStairs(id);
  const r=structureReviews[id];
  if(r.sheets.includes(deck))locateStairs(id);
  else{stairFocus=id;openDeck(r.path[0].sheet);}
  $('structure-jump').value='';
};
$('stair-show').onchange=draw;
$('stair-use').onchange=solve;
if(preview){
  document.querySelectorAll('aside section:not(:first-child)').forEach(el=>el.hidden=true);
  $('download').hidden=true;
}
let envelope=null;
$('show-decks').onchange=draw;
async function checkStairs(){
  const read=async unit=>{
    const r=await fetch('/api/review-draft/'+unit).then(r=>r.ok?r.json():null).catch(()=>null);
    return (query.get('preview')===unit||r?.status==='approved')&&r?.revision===revision?r:null;
  };
  const ids=proposal?[proposal]:preview?[]:reviewIds;
  const [next,after,route,deckRecord,...records]=await Promise.all(['stairs','aft-stairs','firemen','envelope',...ids].map(read));
  envelope=!preview&&deckRecord?.promoted?deckRecord:null;
  const key=[envelope,...records].map(r=>r?.version).join('/');
  decisions=Object.fromEntries(ids.flatMap((id,i)=>records[i]?[[id,records[i]]]:[]));
  const newAft=next&&(!preview||proposal||previewAft||previewFire)&&after?.parentVersion===next.version?after:null;
  const newFire=newAft&&(!preview||proposal||previewFire)&&route?.parentVersion===newAft.version?route:null;
  if(key!==structureVersion||next?.version!==stairs?.version||newAft?.version!==aft?.version||newFire?.version!==fire?.version){
    structureVersion=key;fire=newFire;
    stairs=next;aft=newAft;if(job)solve();
  }
}
window.addEventListener('focus',checkStairs);
function solve(){
  const active=stairs&&stairReferences({observations,sharedWalls})===referenceKey;
  $('stair-tools').hidden=!active&&!proposal&&!Object.keys(decisions).length;
  const after=active&&aft&&aftReferences({observations,sharedWalls})===aftKey;
  const route=after&&fire&&fireReferences({observations,sharedWalls})===fireKey;
  $('fire-links').hidden=!route;
  $('aft-links').hidden=!after;
  $('stair-use').nextSibling.textContent=previewFire?' Apply Review 08 ties':previewAft?' Apply Review 07 ties':' Apply stair ties';
  $('stair-state').textContent=preview?(previewFire?'08 preview · 06 + 07 approved':previewAft?'07 preview · 06 approved':'06 preview')+' · Read only':route?'06 + 07 + 08 approved':after?'06 + 07 approved':'06 approved';
  if(proposal){
    $('stair-use').nextSibling.textContent=' Apply Review '+structureReviews[proposal].number+' ties';
    $('stair-state').textContent=structureReviews[proposal].title+' · Read only';
  }else if(!preview&&Object.keys(decisions).length){
    $('stair-use').nextSibling.textContent=' Apply approved ties';
    $('stair-state').textContent+=' · '+Object.keys(decisions).map(id=>structureReviews[id].number).join(' + ');
  }
  const apply=$('stair-use').checked;
  const approvedStructures=apply?Object.fromEntries(Object.entries(decisions).map(([id,r])=>[id,r.edits])):{};
  worker.postMessage({job:++job,preview,plans,observations,sharedWalls,revision,
    envelope:apply&&saved===version?envelope:null,
    stairs:active&&(apply||proposal||previewAft||previewFire)?stairs.edits:null,aft:after&&(apply||proposal||previewFire)?aft.edits:null,
    fire:route&&(apply||proposal)?fire.edits:null,approvedStructures});
}
worker.onmessage=({data})=>{
  if(data.job!==job)return;
  wallResults=data.wallResults;
  models=data.structures??[];
  $('structure-jump').hidden=!models.length;
  $('structure-jump').replaceChildren(new Option('Find a structure…',''),...models.map(({id})=>new Option(structureReviews[id].number+' · '+structureReviews[id].title,id)));
  fireRoute=data.fire;
  structuralReadings=data.structuralReadings;
  if(structuralReadings?.electric)$('structure-jump').add(new Option('Electric engine room','electric-bay'));
  stairUnits=data.units??[];
  stairControls=data.stairControls??[];
  fields=data.fields;geometry=data.geometry;errors=data.errors;before=data.before;consensus=data.consensus??{};diagnostics=data.diagnostics??null;reconciliation=data.reconciliation??{};finished=job;warped=null;refresh();
  if(stairFocus)locateStairs(stairFocus);
};
worker.onerror=e=>{status('Alignment calculation failed');$('help').textContent=e.message;};
async function persist(){
  if(preview)return;
  if(saving||conflict)return;
  saving=true;$('retry').hidden=true;
  try{
    while(saved!==version){
      const sent=version;status('Saving…');
      const r=await fetch(endpoint,{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({revision,registrationVersion:data.registrationVersion,observations,sharedWalls,excludedSkeleton:[...excludedSkeleton]})});
      const v=await r.json();if(!r.ok){conflict=r.status===409;throw Error(v.error||r.statusText);}
      revision=v.revision;saved=sent;
    }
    status('Saved');refresh();
  }catch(e){status(e.message);$('retry').hidden=conflict;}finally{saving=false;}
}
window.addEventListener('beforeunload',e=>{if(saved!==version){e.preventDefault();e.returnValue='';}});
function remember(){history.push(JSON.stringify({observations,sharedWalls,excludedSkeleton:[...excludedSkeleton]}));if(history.length>30)history.shift();}
function changed(){version++;solve();refresh();persist();}
function fit(){
  if(!picture)return;
  zoom=Math.min((canvas.clientWidth-24)/picture.width,(canvas.clientHeight-24)/picture.height)*plan().pxPerM;
  ox=(canvas.clientWidth-picture.width*zoom/plan().pxPerM)/2;oy=(canvas.clientHeight-picture.height*zoom/plan().pxPerM)/2;draw();
}
function size(){const r=canvas.getBoundingClientRect();canvas.width=Math.round(r.width);canvas.height=Math.round(r.height);draw();}
new ResizeObserver(size).observe(canvas);
function centerView(p){const [x,y]=screen(p);ox+=canvas.width/2-x;oy+=canvas.height/2-y;}
let compare=null;
const imageURL=d=>(d.startsWith('nara-')?'/alignment/':'/evidence/plans/')+encodeURIComponent(plans[d].file);
async function compareWith(d){
  $('compare').value=d;
  $('wipe').hidden=!d;
  compare=null;
  draw();
  if(!d)return;
  const image=new Image();image.src=imageURL(d);
  try{await image.decode();}catch{if($('compare').value===d)$('help').textContent='Comparison drawing unavailable.';return;}
  if($('compare').value===d){compare={deck:d,image};draw();}
}
$('compare').onchange=()=>compareWith($('compare').value);
$('split').oninput=draw;
function drawPaper(d,image,cache){
  const p=plans[d],scale=zoom/p.pxPerM,[x,y]=screen([p.x0,p.yTop]);
  if(viewMode==='raw'||!fields[d]){
    ctx.drawImage(image,x,y,image.width*scale,image.height*scale);
    return null;
  }
  if(cache?.mode!==viewMode||cache.job!==finished){
    cache=viewMode==='reconciled'&&reconciliation[d]?
      registerPicture(image,reconciliation[d],p.pxPerM):
      warpPicture(image,{map:sheetMap(d)},{K:p.pxPerM,X0:p.x0,YT:p.yTop},48);
    cache.mode=viewMode;cache.job=finished;
  }
  ctx.drawImage(cache.canvas,x-cache.pad*scale,y-cache.pad*scale,cache.canvas.width*scale,cache.canvas.height*scale);
  return cache;
}
function drawComparison(){
  const x=canvas.width*Number($('split').value)/100;
  ctx.save();ctx.beginPath();ctx.rect(x,0,canvas.width-x,canvas.height);ctx.clip();
  ctx.clearRect(x,0,canvas.width-x,canvas.height);
  compare.cache=drawPaper(compare.deck,compare.image,compare.cache);
  ctx.restore();
  ctx.save();
  ctx.fillStyle='#145d51';ctx.fillRect(x-1,0,2,canvas.height);
  ctx.font='600 13px Segoe UI';
  for(const [d,side] of [[deck,-1],[compare.deck,1]]){
    const title=plans[d].label,w=ctx.measureText(title).width+24,left=x+(side<0?-w-7:7);
    ctx.fillStyle='#173932';ctx.fillRect(left,14,w,28);
    ctx.fillStyle='#fff';ctx.fillText(title,left+12,33);
  }
  ctx.restore();
}
function resolved(o){
  return viewMode==='reconciled'&&finished===job&&!(drag?.moved&&selected===o.id)?geometry[o.id]:null;
}
function locate(){
  const o=obs();if(!o||!picture)return;
  const pts=outline(o).map(world);
  const [x,y]=[0,1].map(a=>pts.map(p=>p[a]));
  const [l,r,b,t]=[Math.min(...x),Math.max(...x),Math.min(...y),Math.max(...y)];
  zoom=Math.min(canvas.width/Math.max(8,(r-l)*2.2),canvas.height/Math.max(6,(t-b)*2.2));
  centerView([(l+r)/2,(b+t)/2]);draw();
}
$('locate').onclick=locate;
async function openDeck(d,focus=null){
  const old=plan(),point=picture?world([canvas.width/2,canvas.height/2]):null;
  const previous=obs(),other=$('compare').value,prevDeck=deck;
  const choices=Object.keys(plans).filter(k=>k!==d&&axes(plans[k]).join()===axes(plans[d]).join());
  $('compare').replaceChildren(new Option('Compare with another drawing…',''),...choices.map(k=>new Option(plans[k].label,k)));
  deck=d;$('deck').value=d;selected=focus??observations.find(o=>o.deck===d&&o.feature===name)?.id??null;
  mode=!selected&&previous?.feature===name?previous.kind:null;
  picture=null;warped=null;draft=[];drag=null;refresh();
  const next=other===d?prevDeck:other;
  compareWith(choices.includes(next)?next:'');
  const im=new Image();im.src=imageURL(d);
  try{await im.decode();}catch{if(deck===d)$('help').textContent='Drawing image could not be loaded.';return;}
  if(deck!==d)return;picture=im;
  if(point&&axes(old).join()===axes(plan()).join()&&point[0]>=plan().x0&&point[0]<=plan().x1){centerView(point);draw();}else fit();
  if(focus&&obs())locate();
  if(stairFocus)locateStairs(stairFocus);
  else if(proposal&&structureReviews[proposal].sheets.includes(d))locateStairs(proposal);
}
function stroke(pts,color,closed=false,dashed=false,handles=false){
  if(!pts.length)return;
  ctx.lineWidth=handles?2:1.4;ctx.strokeStyle=color;ctx.fillStyle=color;ctx.setLineDash(dashed?[5,4]:[]);
  ctx.beginPath();pts.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));if(closed)ctx.closePath();ctx.stroke();ctx.setLineDash([]);
  if(handles||pts.length===1)for(const [x,y] of pts)ctx.fillRect(x-3,y-3,6,6);
}
function circleOutline(center,rim){
  const radius=Math.hypot(rim[0]-center[0],rim[1]-center[1]);
  return Array.from({length:80},(_,i)=>{
    const angle=2*Math.PI*i/80;
    return [center[0]+radius*Math.cos(angle),center[1]+radius*Math.sin(angle)];
  });
}
function outline(o){
  const points3D=resolved(o);if(points3D)return contour(o.kind,points3D).map(screen);
  if(o.kind!=='circle')return o.points.map(v=>pixelPoint(o,v));
  const p=plans[o.deck],points=o.points.map(v=>metres(p,v));
  return circleOutline(...points).map(v=>screen(viewMode!=='raw'?map(o.deck,v):v));
}
function inkOutline(o){
  const raw=o.points.map(s=>metres(plans[o.deck],s));
  const path=contour(o.kind,raw);
  const samples=[];
  for(let i=0;i<path.length;i++){
    const a=path[i],b=path[i+1]??(o.kind==='box'?path[0]:a);
    const count=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/.2));
    for(let k=0;k<count;k++)samples.push(screen(map(o.deck,a.map((v,j)=>v+(b[j]-v)*k/count))));
  }
  return samples;
}
function centroid(points){
  return points.reduce((sum,p)=>sum.map((v,a)=>v+p[a]/points.length),[0,0]);
}
function scaleHandle(o){
  if(!o.pair||o.kind==='point'||o.kind==='circle')return null;
  const pts=outline(o);
  return [Math.max(...pts.map(v=>v[0]))+12,Math.min(...pts.map(v=>v[1]))-12];
}
function drawModelProjection(p){
  if(!$('showModel')?.checked)return;
  if(p.plane==='profile')stroke(rudder.outline.map(screen),'#006858',true);
  if(!modelSpec)return;
  const dk=deckKeyOf(deck);
  if(p.plane==='deck'){
    const dSpec=modelSpec.decks?.[dk];
    if(!dSpec)return;
    // Hull floor outline (port & starboard)
    const hull=dSpec.hull.filter(s=>s[1]>0.05);
    if(hull.length>1){
      stroke(hull.map(s=>screen([s[0],s[1]])),'rgba(59,130,246,0.75)',false,false,false);
      stroke(hull.map(s=>screen([s[0],-s[1]])),'rgba(59,130,246,0.75)',false,false,false);
    }
    // Watertight bulkheads reaching this deck
    ctx.save();
    ctx.strokeStyle='rgba(234,179,8,0.75)';ctx.lineWidth=1.4;ctx.setLineDash([6,4]);
    for(const b of dSpec.bulkheads){
      if(b.path){stroke(b.path.map(screen),'rgba(234,179,8,.8)',false,true);continue;}
      const s=dSpec.hull.find(v=>Math.abs(v[0]-b.x)<=1.0);
      const hb=s?s[1]:14;
      if(hb<0.2)continue;
      const [x0,y0]=screen([b.x,hb]),[x1,y1]=screen([b.x,-hb]);
      ctx.beginPath();ctx.moveTo(x0,y0);
      if(b.displayCut)for(const p of b.displayCut)ctx.lineTo(...screen(p));
      ctx.lineTo(x1,y1);ctx.stroke();
    }
    ctx.restore();
    // Structural openings (hatches, casings, stairs, lifts)
    ctx.save();
    for(const op of dSpec.legacyOpenings??dSpec.openings){
      if(excludedSkeleton.has(op.id))continue;
      const isSel=selectedSkeleton?.id===op.id;
      ctx.strokeStyle=isSel?'#dc2626':'rgba(217,70,239,0.85)';
      ctx.fillStyle=isSel?'rgba(220,38,38,0.18)':'transparent';
      ctx.lineWidth=isSel?2.6:1.5;
      if(op.radius){
        const cx=(op.x0+op.x1)/2,cy=(op.y0+op.y1)/2;
        const [sx,sy]=screen([cx,cy]);
        ctx.beginPath();ctx.arc(sx,sy,op.radius*zoom,0,Math.PI*2);
        if(isSel)ctx.fill();
        ctx.stroke();
        if(isSel){ctx.fillStyle='#991b1b';ctx.fillText(`${op.id} (${op.kind})`,sx+6,sy-6);}
      }else{
        const pts=[[op.x0,op.y1],[op.x1,op.y1],[op.x1,op.y0],[op.x0,op.y0]].map(screen);
        ctx.beginPath();pts.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();
        if(isSel)ctx.fill();
        ctx.stroke();
        if(isSel){ctx.fillStyle='#991b1b';ctx.fillText(`${op.id} (${op.kind})`,pts[0][0]+4,pts[0][1]-5);}
      }
    }
    ctx.restore();
  }else if(p.plane==='profile'&&modelSpec.profile){
    if(modelSpec.switchboard)stroke(modelSpec.switchboard.path.map(screen),'#cd5206',false);
    for(const curve of Object.values(modelSpec.profile.deckCurves||{})){
      stroke(curve.map(screen),'rgba(59,130,246,0.55)',false,true,false);
    }
  }
}
$('inspectBay').onclick=()=>{
  const [x]=world([canvas.width/2,canvas.height/2]);
  $('inspectBay').href='/bays.html?'+new URLSearchParams({deck:deckKeyOf(deck),x:x.toFixed(2)});
};
$('inspectSection').onclick=()=>{
  const [x]=world([canvas.width/2,canvas.height/2]);
  const sheet=plan().plane==='deck'?deck:'F';
  $('inspectSection').href='/deck-fit.html?'+new URLSearchParams({review:'envelope',view:'section',sheet,x:x.toFixed(2)});
};
function draw(){
  const floor=viewMode==='reconciled'&&finished===job&&structuralReadings?.envelope?.decks[deckKeyOf(deck)];
  $('inspectBay').hidden=$('deck-envelope').hidden=!floor;
  $('inspectSection').hidden=!picture||plan().plane!=='deck'||viewMode==='raw';
  ctx.clearRect(0,0,canvas.width,canvas.height);if(!picture)return;
  const p=plan();
  warped=drawPaper(deck,picture,warped);
  if(compare)drawComparison();
  if(viewMode!=='raw')drawModelProjection(p);
  if(floor&&$('show-decks').checked){
    for(const path of floor.edges)stroke(path.map(screen),'#006057',true);
    for(const c of floor.holes)stroke(c.outline.map(screen),'#076678',true);
    for(const path of floor.houses)stroke(path.map(screen),'#9b4b1a',true);
  }
  if(finished===job&&$('stair-show').checked&&stairControls.length){
    if(viewMode==='reconciled')for(const m of models){
      for(const l of linesOn(m,deck)){
        stroke(l.points.map(screen),l.type==='rim'?'#00655b':l.type==='over'?'#783b84':'#a94309',false,l.type==='over');
      }
    }
    if(viewMode==='reconciled'&&p.plane==='profile')for(const roof of structuralReadings?.roofs??[]){
      stroke(roof.path.map(screen),'#ab540e',false);
    }
    if(viewMode==='reconciled')for(const l of accessLines(structuralReadings?.access,deck)){
      stroke(l.points.map(screen),l.door||l.arc?'#a94309':'#00655b',false,!!l.arc);
    }
    if(viewMode==='reconciled')for(const l of electricLines(structuralReadings?.electric,deck)){
      stroke(l.points.map(screen),l.reference?'#4c7092':l.number?'#00655b':'#ab540e',false,!!l.reference);
    }
    // Approved evidence follows its own sheet. It never pulls the paper.
    if(viewMode==='reconciled'&&zoom>10)for(const r of structuralReadings?.traces??[]){
      if(r.sheet!==deck)continue;
      const pts=r.raw.map(pixel=>screen(map(deck,metres(plans[deck],pixel))));
      if(r.role==='height only'){
        const [x,y]=pts[1],end=pts[2];
        const ticks=r.id==='stair'?[[x,y]]:[[x,y],end];
        for(const [a,b] of ticks)stroke([[a-8,b],[a+8,b]],'#087563',false);
      }else stroke(pts,'rgba(22,101,113,.75)',false,true,false);
    }
    if(viewMode==='reconciled')for(const u of stairUnits){
      const rows=deck==='profile'?u.rises:u.rises.filter(r=>r.d===deckKeyOf(deck)||(r===u.rises[0]&&r.top===deckKeyOf(deck)));
      for(const row of rows){
        if(deck!=='profile')stroke(row.landing.map(screen),'#00624f',true);
        for(const f of row.flights){
          if(deck==='profile'&&row.id==='grand.F'){
            for(const t of f.treads){
              const xs=[...t.front,...t.back].map(p=>p[0]);
              stroke([[Math.min(...xs),t.z],[Math.max(...xs),t.z]].map(screen),'#9e560f',false);
            }
            if(f.first)stroke(f.treads[0].front.map(([x])=>screen([x,f.lo])),'#00624f',false);
          }else if(deck==='profile')stroke([[f.start[0],f.lo],[f.finish[0],f.hi]].map(screen),'#9e560f',false);
          else for(const t of f.treads)stroke(t.front.map(screen),f.first?'#9e560f':'#00624f',false);
        }
      }
    }
    if(viewMode==='reconciled'&&fireRoute&&fireSheets.includes(deck)){
      for(const l of routeLines(fireRoute,deck)){
        const color=({edge:'#79518b',port:'#ae4904',starboard:'#0c607b',door:'#b6500c'})[l.kind]??'#00624f';
        stroke(l.points.map(screen),color,l.closed);
      }
    }
    if(zoom>12)for(const c of stairControls.filter(t=>t.deck===deck)){
      const [x,y]=pixelPoint(c,c.points[0]);
      ctx.fillStyle=c.comparison?'#d85305':'#00735c';ctx.strokeStyle='#fff';ctx.lineWidth=1.5;
      ctx.beginPath();ctx.arc(x,y,4,0,Math.PI*2);ctx.fill();ctx.stroke();
    }
  }
  const thr=diagnostics?.summary?.outlierThreshold??0.25;
  for(const o of observations){
    if(viewMode==='reconciled'&&structuralReadings?.access&&enclosureMark(o)&&o.id!==selected)continue;
    const own=o.deck===deck,active=o.feature===name;
    if(!own&&(viewMode!=='aligned'||!active||axes(plans[o.deck]).join()!==axes(p).join()))continue;
    if(own&&!active&&!$('everything').checked)continue;
    const pts=o.points.map(s=>pixelPoint(o,s));
    const isOutlier=own&&!o.hold&&(errors[o.id]??0)>thr;
    const color=own?(o.pendingMirror?'#9a5c19':o.hold?'#ae512b':isOutlier?'#c0392b':active?'#00624f':'#82978a'):'#335fbb';
    stroke(outline(o),color,['circle','box'].includes(o.kind),!own||o.pendingMirror||!!(structuralReadings?.tunnelScope&&o.deck==='orlop'&&o.feature==='No. 6 hatch'),false);
    if(o.id===selected){
      if(resolved(o)&&reconciliation[deck]?.residuals[o.id]>.01){
        const ink=inkOutline(o);
        stroke(ink,'#d97706',['box','circle'].includes(o.kind),true);
      }
      ctx.fillStyle=color;for(const [x,y] of pts)ctx.fillRect(x-3,y-3,6,6);
      const handle=scaleHandle(o);
      if(handle){ctx.fillStyle='#aa5919';ctx.fillRect(handle[0]-4,handle[1]-4,8,8);}
    }
    if(!own){ctx.fillStyle='#23498e';ctx.fillText(plans[o.deck].label,pts[0][0]+5,pts[0][1]-4);}
  }
  for(const [index,face] of wallUI.highlights().entries()){
    const pts=face.indices.map(i=>pixelPoint(face.o,face.o.points[i]));
    ctx.save();
    ctx.strokeStyle=index===0?'#006dd1':'#d96b10';
    ctx.lineWidth=3.5;ctx.globalAlpha=.85;
    ctx.beginPath();pts.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.stroke();
    ctx.restore();
  }
  // Draw solved 3D consensus ghost for the active feature on this plane so drawing errors are immediately visible
  if(name && (viewMode==='aligned'||(viewMode==='reconciled'&&!obs()))){
    const ax=axes(p);
    for(const c of Object.values(consensus)){
      if(c.feature!==name||c.tiedCount<2)continue;
      if(c.kind==='box'&&c[ax[0]]?.every(Number.isFinite)&&c[ax[1]]?.every(Number.isFinite)){
        const [x0,x1]=c[ax[0]],[y0,y1]=c[ax[1]];
        stroke([[x0,y1],[x1,y1],[x1,y0],[x0,y0]].map(screen),'#0d6efd',true,true,false);
      }else if(c.kind==='circle'&&ax[0]==='x'&&ax[1]==='y'&&c.x!=null&&c.y!=null&&c.radius!=null){
        stroke(circleOutline([c.x,c.y],[c.x+c.radius,c.y]).map(screen),'#0d6efd',true,true,false);
      }
    }
  }
  if(draft.length)stroke(draft.map(v=>screen(viewMode!=='raw'?map(deck,v):v)),'#b34c15',false,false,true);
  if(drag?.type==='circle')stroke(circleOutline(drag.start,drag.end).map(v=>screen(viewMode!=='raw'?map(deck,v):v)),'#b34c15',true);
  if(drag?.type==='box')stroke(box(drag.start,drag.end).map(v=>screen(viewMode!=='raw'?map(deck,v):v)),'#b34c15',true);
}
function refresh(){
  const url=new URL('/index.html',location.origin);
  url.searchParams.set('deck',deck);
  if(name)url.searchParams.set('feature',name);
  $('model').href=url;
  $('deck').value=deck;if(document.activeElement!==$('feature'))$('feature').value=name;
  $('names').replaceChildren(...[...new Set(observations.map(o=>o.feature))].sort().map(n=>new Option(n,n)));
  const matches=observations.filter(o=>o.feature===name);
  $('sightings').replaceChildren(new Option(matches.length?'Choose a sighting…':'No sightings yet',''),...matches.map(o=>new Option(plans[o.deck].label+' · '+o.kind+(o.pair?(o.copy?' · mirrored':' · original'):''),o.id)));
  $('sightings').value=selected??'';const o=obs();
  wallUI.render({o,observations,geometry,links:sharedWalls,results:finished===job?wallResults:[],busy:finished!==job});
  const count=stairControls.filter(c=>c.deck===deck).length;
  $('stair-count').textContent=finished!==job?'Fitting drawings…':count+' on this sheet · '+stairControls.length+' across the ship'+(stairControls.some(c=>c.deck===deck&&c.comparison)?' · Orange marks are comparisons':'');
  for(const id of ['stair-grand','stair-second'])$(id).disabled=!count;
  $('properties').hidden=preview||!o;$('locate').disabled=!o;$('download').disabled=finished!==job||preview||!!stairs&&!$('stair-use').checked;
  if(o){
    for(const k of ['tie','center','sym','straight','rect','hold'])$(k).checked=!!o[k];
    const released=enclosureMark(o);
    $('tie').disabled=$('hold').disabled=released;
    if(released){$('tie').checked=false;$('hold').checked=true;}
    $('direction').disabled=o.kind!=='line';$('direction').value=o.direction??'';$('weight').value=o.weight;$('tieAxis').value=o.tieAxis??'';$('side').value=o.side??'';$('side').disabled=o.kind!=='box'||!o.tieAxis;
    $('mirror').disabled=!axes(plan()).includes('y');
    $('mirror').textContent=o.pair?'Select matched partner':'Mirror across centre';
    $('confirmMirror').hidden=!o.pendingMirror;
    $('rect').disabled=o.kind!=='box';$('straight').disabled=o.kind!=='line';$('center').disabled=!axes(plan()).includes('y');$('sym').disabled=$('center').disabled||o.points.length<2||o.kind==='circle';
    $('anchor').replaceChildren(new Option('None',''),...axes(plan()).map((a,i)=>new Option(a,String(i))));
    $('anchor').value=o.anchor?String(o.anchor.axis):'';$('value').value=o.anchor?.value??'';$('value').disabled=!o.anchor;
    $('origin').textContent=released?'Original wall trace · excluded from the hatch fit':o.origin??'Workspace trace';
    const shift=Math.max(...o.points.map(s=>{const q=metres(plan(),s),v=map(deck,q);return Math.hypot(v[0]-q[0],v[1]-q[1]);}));
    $('metrics').textContent=finished!==job?'Solving…':(errors[o.id]==null?'No active comparison':(o.hold?'Withheld error ':'Smooth fit ')+before[o.id].toFixed(2)+' to '+errors[o.id].toFixed(2)+' m')+' · Peak movement '+shift.toFixed(2)+' m';
    const gap=reconciliation[deck]?.residuals[o.id];
    if(gap!=null && finished===job)$('metrics').textContent+=' · Ink gap '+(gap<.001?'<1':Math.round(gap*1000))+' mm'+(gap>.01&&viewMode==='reconciled'?' (orange dashes)':'');
  }
  $('skeleton-restore').hidden=preview||excludedSkeleton.size===0;
  $('restore-skeleton').textContent=`Restore removed (${excludedSkeleton.size})`;
  if(selectedSkeleton&&excludedSkeleton.has(selectedSkeleton.id))selectedSkeleton=null;
  $('skeleton-panel').hidden=preview||!selectedSkeleton;
  if(selectedSkeleton){
    $('skeleton-name').textContent=selectedSkeleton.id;
    $('skeleton-info').textContent=`${selectedSkeleton.kind} · x ${selectedSkeleton.x0}–${selectedSkeleton.x1} m · y ${selectedSkeleton.y0}–${selectedSkeleton.y1} m`;
  }
  $('aligned').classList.toggle('active',viewMode==='aligned');$('reconciled').classList.toggle('active',viewMode==='reconciled');$('raw').classList.toggle('active',viewMode==='raw');
  $('undo').disabled=!history.length;$('finish').hidden=mode!=='line'||draft.length<2;
  document.querySelectorAll('[data-kind]').forEach(b=>b.classList.toggle('active',b.dataset.kind===mode));
  if(diagnostics){
    const s=diagnostics.summary, sd=diagnostics.perSheet[deck];
    $('diag-summary').textContent=finished!==job?'Solving…':`Smooth fit RMS ${s.rmsBefore.toFixed(2)} → ${s.rmsAfter.toFixed(2)} m · ${s.outlierCount} outlier${s.outlierCount===1?'':'s'} (> ${s.outlierThreshold} m)${s.foldWarnings.length?' · FOLD WARNING':' · fold-free'}`;
    $('sheet-warp').textContent=sd?`Sheet: RMS ${sd.rmsBefore.toFixed(2)} → ${sd.rmsAfter.toFixed(2)} m · max warp ${sd.maxWarp.toFixed(2)} m · scale ${sd.affine.scaleX.toFixed(3)}×${sd.affine.scaleY.toFixed(3)} · rot ${sd.affine.rotDeg.toFixed(2)}° · min det(J) ${sd.minDetJ.toFixed(2)}`:'';
    const gaps=observations.flatMap(o=>{
      const gap=reconciliation[o.deck]?.residuals[o.id];
      return gap>.01?[[o,gap]]:[];
    }).sort((a,b)=>b[1]-a[1]);
    const grids=Object.values(reconciliation);
    $('registration').textContent=finished!==job?'Solving…':`Revision ${revision} · ${grids.length} registered sheets`+(grids.some(g=>g.minDet==null)?' · Check warp':'');
    const issues=wallResults.flatMap((r,i)=>r.issue?[{...sharedWalls[i],issue:r.issue}]:[]);
    if(finished===job&&sharedWalls.length)$('registration').textContent+=' · '+(sharedWalls.length-issues.length)+' active wall link'+(sharedWalls.length-issues.length===1?'':'s');
    $('review').hidden=!gaps.length&&!issues.length;
    $('review').replaceChildren(new Option(issues.length?`Inspect ${issues.length} inactive wall links…`:`Inspect ${gaps.length} ink gaps over 1 cm…`,''),
      ...issues.map(({a,issue})=>new Option(observations.find(o=>o.id===a.id)?.feature+' · '+issue,a.id)),...gaps.map(([o,gap])=>new Option(`${(gap*100).toFixed(1)} cm · ${plans[o.deck].label} · ${o.feature}`,o.id)));
    const prevOut=$('outliers').value;
    $('outliers').replaceChildren(
      new Option(diagnostics.outliers.length?`Inspect ${diagnostics.outliers.length} flagged error${diagnostics.outliers.length===1?'':'s'}…`:'No outliers above 0.25 m',''),
      ...diagnostics.outliers.slice(0,40).map(e=>new Option(`${e.residual.toFixed(2)} m · ${plans[e.deck]?.label??e.deck} · ${e.feature}`,e.id))
    );
    if(diagnostics.outliers.some(e=>e.id===prevOut))$('outliers').value=prevOut;
  }
  $('detail').textContent=plan().source+' · '+observations.filter(o=>o.deck===deck).length+' observations on this drawing';
  $('help').textContent=mode==='circle'?'Drag from the centre to the rim. Drag the rim handle to resize.':mode==='box'?'Drag around the opening. Drag individual corners afterward.':mode==='line'?'Click along the ink. Enter finishes the trace; Esc cancels.':mode==='point'?'Click the landmark on the drawing.':o?.pair?(o.kind==='circle'?'Matched pair · Drag inside to move; drag the rim handle to resize.':o.kind==='point'?'Matched pair · Drag the point onto the ink.':'Matched pair · Drag the shape to move; drag the orange handle to scale.'):'Select a feature or draw one. Q up a deck · A down · wheel to zoom · drag to pan.';
  if(preview)$('help').textContent='Full drawing preview · Q / A changes decks · Drag to pan · Scroll to zoom';
  draw();
}
function box(a,b){const l=Math.min(a[0],b[0]),r=Math.max(a[0],b[0]),t=Math.max(a[1],b[1]),bt=Math.min(a[1],b[1]);return [[l,t],[r,t],[r,bt],[l,bt]];}
function inheritRules(){applyRules(plans,observations);}
inheritRules();
function create(kind,pts){
  remember();const o={id:crypto.randomUUID(),deck,feature:name,kind,points:pts.map(p=>scan(plan(),p)),weight:1,tie:true};
  observations.push(o);inheritRules();selected=o.id;draft=[];mode=null;changed();
}
function setName(){name=$('feature').value.trim();selected=observations.find(o=>o.feature===name&&o.deck===deck)?.id??null;mode=null;draft=[];refresh();}
$('feature').onchange=setName;
for(const b of document.querySelectorAll('[data-kind]'))b.onclick=()=>{
  if($('feature').value.trim()!==name)setName();
  if(!name){$('feature').focus();$('help').textContent='Enter a feature name first.';return;}
  mode=b.dataset.kind;draft=[];refresh();
};
$('finish').onclick=()=>{if(draft.length>=2)create('line',draft);};
const deckSeries = [
  ['boat', 'A', 'B', 'C', 'D', 'E', 'F', 'G', 'orlop', 'lowerOrlop', 'tankTop'],
  ['nara-boat', 'nara-a', 'nara-b', 'nara-c'],
];
window.addEventListener('keydown', event => {
  const key = event.key.toLowerCase();
  if (!['q', 'a'].includes(key) || event.ctrlKey || event.metaKey || event.altKey || event.isComposing) return;
  const target = event.target;
  if (target instanceof Element && (target.closest('input, textarea, select:not(#deck)') || target.isContentEditable)) return;
  const series = deckSeries.find(levels => levels.includes(deck));
  if (!series) return;
  event.preventDefault();
  if (event.repeat || drag || draft.length) return;
  const next = series[series.indexOf(deck) + (key === 'q' ? -1 : 1)];
  if (next) openDeck(next);
});
window.addEventListener('keydown',e=>{
  if(e.key==='Escape'){mode=null;draft=[];selectedSkeleton=null;refresh();}
  if(e.key==='Enter'&&mode==='line'&&draft.length>=2)$('finish').click();
  if((e.key==='Delete'||e.key==='Backspace')&&selectedSkeleton&&!(e.target instanceof Element&&e.target.closest('input,textarea,select'))){
    e.preventDefault();$('delete-skeleton').click();
  }
});
$('delete-skeleton').onclick=()=>{
  if(!selectedSkeleton)return;
  remember();
  excludedSkeleton.add(selectedSkeleton.id);
  selectedSkeleton=null;
  version++;refresh();persist();
};
$('restore-skeleton').onclick=()=>{
  if(!excludedSkeleton.size)return;
  remember();
  excludedSkeleton.clear();
  version++;refresh();persist();
};
$('sightings').onchange=()=>{const o=observations.find(q=>q.id===$('sightings').value);if(o)openDeck(o.deck,o.id);};
$('outliers').onchange=async()=>{
  const id=$('outliers').value,c=stairControls.find(q=>q.id===id);
  if(c){await openDeck(c.deck);locateStairs(c.id.split('.')[1]);return;}
  const o=observations.find(q=>q.id===id);if(o){name=o.feature;openDeck(o.deck,o.id);}
};
$('review').onchange=()=>{const o=observations.find(q=>q.id===$('review').value);if(o){name=o.feature;openDeck(o.deck,o.id);}};
$('deck').onchange=()=>openDeck($('deck').value);
$('aligned').onclick=()=>{viewMode='aligned';warped=null;refresh();};$('reconciled').onclick=()=>{viewMode='reconciled';warped=null;refresh();};$('raw').onclick=()=>{viewMode='raw';warped=null;refresh();};$('fit').onclick=fit;$('everything').onchange=draw;$('showModel').onchange=draw;
for(const k of ['tie','center','sym','straight','rect','hold','weight','tieAxis','side','direction','anchor','value'])$(k).onchange=()=>{
  const o=obs();if(!o)return;remember();
  if(k==='anchor'||k==='value'){if($('anchor').value==='')delete o.anchor;else o.anchor={axis:Number($('anchor').value),value:Number($('value').value)};}
  else o[k]=k==='weight'?Number($(k).value):['tieAxis','side','direction'].includes(k)?$(k).value:$(k).checked;
  if(k==='tie' && o.tie)inheritRules();
  if(sharedRules.includes(k))applyRules(plans,observations,k,o);
  changed();
};
$('mirror').onclick=()=>{
  const o=obs(),y=axes(plan()).indexOf('y');
  if(!o||y<0)return;
  const other=o.pair&&observations.find(v=>v.id!==o.id&&v.pair===o.pair);
  if(other){selected=other.id;mode=null;refresh();return;}
  remember();
  o.pair=crypto.randomUUID();
  const points=o.points.map(s=>{
    const at=map(deck,metres(plan(),s));at[y]*=-1;
    return scan(plan(),invert({map:sheetMap(deck)},...at));
  });
  const copy={...o,id:crypto.randomUUID(),points,copy:true,pendingMirror:true,origin:'Mirrored sighting'};
  if(copy.anchor?.axis===y)copy.anchor={axis:y,value:-copy.anchor.value};
  observations.push(copy);selected=copy.id;mode=null;draft=[];changed();
};
$('confirmMirror').onclick=()=>{if(obs()?.pendingMirror){remember();delete obs().pendingMirror;changed();}};
$('remove').onclick=()=>{remember();
  const o=obs();if(o?.pair)observations=observations.filter(v=>v.id===o.id||v.pair!==o.pair||!v.pendingMirror);
  if(o?.pair)for(const v of observations)if(v.id!==o.id&&v.pair===o.pair){delete v.pair;delete v.copy;delete v.pendingMirror;}
sharedWalls=sharedWalls.filter(l=>l.a.id!==selected&&l.b.id!==selected);
observations=observations.filter(o=>o.id!==selected);selected=null;changed();};
$('undo').onclick=()=>{if(history.length){const prev=JSON.parse(history.pop());sharedWalls=prev.sharedWalls??[];observations=Array.isArray(prev)?prev:prev.observations;if(!Array.isArray(prev))excludedSkeleton=new Set(prev.excludedSkeleton??[]);if(!obs())selected=null;selectedSkeleton=null;changed();}};
$('retry').onclick=persist;
$('download').onclick=()=>{
  const alignment={revision,plans,observations,sharedWalls,wallResults,geometry,excludedSkeleton:[...excludedSkeleton],
    reconciliation:Object.fromEntries(Object.entries(reconciliation).map(([d,g])=>[d,{...g,offsets:[...g.offsets]}])),
    fitCurrent:finished===job,fields:Object.fromEntries(Object.entries(fields).map(([k,v])=>[k,[...v]])),consensus,diagnostics,errors,before};
  if(models.length){
    alignment.structures=models;
    alignment.structureApprovals=Object.fromEntries(models.map(m=>[m.id,decisions[m.id].approval]));
  }
  if(stairControls.length)alignment.stairs={approval:stairs?.approval,aftApproval:stairUnits.some(u=>u.aft)?aft?.approval:undefined,fireApproval:fireRoute?fire?.approval:undefined,fire:fireRoute,controls:stairControls,units:stairUnits,structuralReadings};
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([JSON.stringify(alignment)],{type:'application/json'}));
  a.download='titanic-alignment.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000);
};
const position=e=>{const r=canvas.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top];};
canvas.oncontextmenu=e=>e.preventDefault();
canvas.onwheel=e=>{e.preventDefault();const s=position(e),factor=Math.exp(Math.max(-1,Math.min(1,-e.deltaY*.002))),next=Math.min(900,Math.max(.2,zoom*factor)),ratio=next/zoom;ox=s[0]+(ox-s[0])*ratio;oy=s[1]+(oy-s[1])*ratio;zoom=next;draw();};
canvas.onpointerdown=e=>{
  if(!picture)return;
  canvas.setPointerCapture(e.pointerId);const s=position(e),q=sourceAt(s);
  // The comparison side is a read-only view of a different scan.
  if(preview||compare && s[0]>canvas.width*Number($('split').value)/100){
    drag={type:'pan',s,ox,oy};return;
  }
  if(e.button===0&&mode){
    if(mode==='box'||mode==='circle')drag={type:mode,start:q,end:q};
    else if(mode==='point')create('point',[q]);else{draft.push(q);refresh();}
    return;
  }
  if(e.button===0){
    const handle=obs()&&scaleHandle(obs());
    if(handle && Math.hypot(handle[0]-s[0],handle[1]-s[1])<9){
      const original=obs().points.map(v=>metres(plan(),v));
      drag={type:'scale',s,q,original,center:centroid(original)};return;
    }
    const visible=observations.filter(o=>o.deck===deck&&(o.feature===name||$('everything').checked));
    for(const o of visible.sort((a,b)=>Number(b.id===selected)-Number(a.id===selected))){
      const i=o.points.findIndex(v=>{const [x,y]=pixelPoint(o,v);return Math.hypot(x-s[0],y-s[1])<8;});
      if(i>=0){
        selected=o.id;name=o.feature;
        drag=o.kind==='circle'&&i===0?{type:'move',s,q,original:o.points.map(v=>metres(plan(),v))}:{type:'handle',i,start:s};
        refresh();return;
      }
    }
  }
  if(e.button===0){
    const candidates=observations.filter(o=>o.deck===deck&&(o.feature===name||$('everything').checked));
    for(const o of candidates.sort((a,b)=>Number(b.id===selected)-Number(a.id===selected))){
      const pts=outline(o);
      ctx.beginPath();pts.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));
      const closed=o.kind==='box'||o.kind==='circle';
      if(closed)ctx.closePath();
      ctx.lineWidth=8;
      if((closed&&ctx.isPointInPath(...s))||ctx.isPointInStroke(...s)){
        selected=o.id;selectedSkeleton=null;name=o.feature;drag={type:'move',s,q,original:o.points.map(v=>metres(plan(),v))};refresh();return;
      }
    }
    // Hit-test projected 3D skeleton openings so the user can inspect & delete bad references
    if($('showModel')?.checked&&modelSpec&&plan().plane==='deck'){
      const dSpec=modelSpec.decks?.[deckKeyOf(deck)];
      if(dSpec){
        const [wx,wy]=world(s), pad=6/zoom;
        let best=null, bestArea=Infinity;
        for(const op of dSpec.legacyOpenings??dSpec.openings){
          if(excludedSkeleton.has(op.id))continue;
          let hit=false, area=0;
          if(op.radius){
            const cx=(op.x0+op.x1)/2,cy=(op.y0+op.y1)/2;
            hit=Math.hypot(wx-cx,wy-cy)<=op.radius+pad;
            area=Math.PI*op.radius*op.radius;
          }else{
            hit=wx>=op.x0-pad&&wx<=op.x1+pad&&wy>=op.y0-pad&&wy<=op.y1+pad;
            area=(op.x1-op.x0)*(op.y1-op.y0);
          }
          if(hit&&area<bestArea){best=op;bestArea=area;}
        }
        if(best){selectedSkeleton=best;selected=null;refresh();return;}
      }
    }
  }
  drag={type:'pan',s,ox,oy};
};
canvas.onpointermove=e=>{
  const s=position(e),q=sourceAt(s);$('coords').textContent=axes(plan()).map((a,i)=>a+' '+world(s)[i].toFixed(2)+' m').join('    ');
  if(drag?.type==='pan'){ox=drag.ox+s[0]-drag.s[0];oy=drag.oy+s[1]-drag.s[1];draw();}
  if(drag?.type==='box'||drag?.type==='circle'){drag.end=q;draw();}
  if(drag?.type==='scale'){
    if(!drag.moved){if(Math.hypot(s[0]-drag.s[0],s[1]-drag.s[1])<2)return;remember();drag.moved=true;}
    const dist=p=>Math.hypot(p[0]-drag.center[0],p[1]-drag.center[1]);
    const ratio=Math.max(.02,dist(q)/Math.max(1e-8,dist(drag.q)));
    obs().points=drag.original.map(v=>scan(plan(),v.map((x,i)=>drag.center[i]+(x-drag.center[i])*ratio)));draw();
  }
  if(drag?.type==='move'){
    if(!drag.moved){if(Math.hypot(s[0]-drag.s[0],s[1]-drag.s[1])<2)return;remember();drag.moved=true;}
    obs().points=drag.original.map(p=>scan(plan(),p.map((v,i)=>v+q[i]-drag.q[i])));draw();
  }
  if(drag?.type==='handle'){
    if(!drag.moved){if(Math.hypot(s[0]-drag.start[0],s[1]-drag.start[1])<2)return;remember();drag.moved=true;}
    obs().points[drag.i]=scan(plan(),q);draw();
  }
};
canvas.onpointerup=e=>{
  if(drag?.moved){delete obs().pendingMirror;changed();}
  if(drag?.type==='circle'){const q=sourceAt(position(e));if(Math.hypot(q[0]-drag.start[0],q[1]-drag.start[1])*zoom>3)create('circle',[drag.start,q]);}
  if(drag?.type==='box'){const q=sourceAt(position(e));if(Math.min(...q.map((v,i)=>Math.abs(v-drag.start[i])))*zoom>3)create('box',box(drag.start,q));}
  drag=null;draw();
};
canvas.onpointercancel=()=>{if(drag?.moved){delete obs().pendingMirror;changed();}drag=null;draw();};
for(const [id,p] of Object.entries(plans))$('deck').add(new Option(p.label,id));
const focus=observations.find(o=>o.feature===name && o.deck===deck)?.id;
const initialCompare=query.get('compare');
if(focus)worker.addEventListener('message',()=>{if(selected===focus)locate();},{once:true});
referenceKey=stairReferences({observations,sharedWalls});
await checkStairs();solve();await openDeck(deck,focus);
if(initialCompare && [...$('compare').options].some(op=>op.value===initialCompare))compareWith(initialCompare);
status(preview?'Read only':'Saved');
