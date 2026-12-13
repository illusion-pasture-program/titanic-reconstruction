import {sectionAt} from '../ship/shipSections.js';
import {levels} from '../ship/envelope.js';
import {SHIP} from '../ship/shipDef.js';
import {deckZ,halfBreadth} from '../ship/hull.js';
import {metres,scan} from '../../alignment/network.mjs';
import {project} from '../../alignment/deck-fit.mjs';
import {native} from './envelopeView.js';
import {explore} from './envelopeScene.js';

const $=id=>document.getElementById(id);
const clamp=(v,l,h)=>Math.max(l,Math.min(v,h));
const key=d=>d.startsWith('nara-')?(d==='nara-boat'?'boat':d.slice(5).toUpperCase()):d;
const label=d=>({tankTop:'Tank top',lowerOrlop:'Lower orlop',orlop:'Orlop',boat:'Boat deck'})[d]??d+' deck';
const tint='#ffab55',mint='#91edd2';
const context=canvas=>{
  const {clientHeight:h,clientWidth:w}=canvas;
  canvas.width=Math.round(w*devicePixelRatio);canvas.height=Math.round(h*devicePixelRatio);
  const c=canvas.getContext('2d');c.scale(devicePixelRatio,devicePixelRatio);
  function line(pts,color,width=1,dash=[]){
    c.beginPath();for(const p of pts)c.lineTo(...p);
    c.lineWidth=width;c.setLineDash(dash);c.strokeStyle=color;c.stroke();c.setLineDash([]);
  }
  function text(s,x,y,color='#d8e6e8',align='left',size=13){
    c.font='600 '+size+'px Segoe UI, sans-serif';c.textAlign=align;c.fillStyle=color;c.fillText(s,x,y);
  }
  return {w,h,c,line,text};
};
export function inspect(r,step,options,onNote){
  const dlg=$('sections'),plan=$('strip'),section=$('transverse'),overview=$('locator');
  const station=$('station'),selector=$('cutSheet'),jump=$('stationJump');
  const mark=options.id&&r.checks.find(o=>o.id===options.id&&o.d===options.d);
  const picked=mark?project(r.sheets[mark.d].fit,mark.pixel):null;
  const start=({seam:82,gallery:58.5,wings:201,entrance:37,terrace:46,boatEnd:54})[step.id]??step.focus[1];
  const hasX=options.x!=null&&Number.isFinite(+options.x);
  let x=picked?.[0]??(hasX?+options.x:start),d=Object.hasOwn(r.sheets,options.d)?options.d:step.focus[0];
  let im,paths,stairs,showStairs=true,drag,fit,zoom=picked?2.1:1,focus=x,cy=picked?.[1]??0,live=false,ink=false,targets=[],error='';
  const jumps=[['Jump to…',null],['Aft hatches',25],['Aft second class',37.5],['Wing hatches',46],['Switchboard gallery',58],
    ['Turbine',77],['Engine casing',96],['Uptake 3',118],['Uptake 2',144],['Grand stair',164.7],['Uptake 1',189],
    ['Bridge wings',201],['Hatch 2',218],['Forward third class',224],['Firemen’s route',230.6]];
  jump.replaceChildren(...jumps.map(([name,u])=>new Option(name,u??'')));
  selector.replaceChildren(...Object.keys(r.sheets).map(k=>new Option((k.startsWith('nara-')?'NARA · ':'1911 · ')+label(key(k)),k)));
  function stripXY(pt){
    const p=r.sheets[d].plan,[u,v]=metres(p,pt);
    return [(u-p.x0)*p.pxPerM,(p.yTop-v)*p.pxPerM];
  }
  const at=(u,v)=>stripXY(native(r.sheets[d].fit,[u,v]));
  function drawPlan(){
    const {w,h,c,text,line}=context(plan);
    if(!im){text(error||'Loading drawing…',18,32);return;}
    const [cx,center]=at(focus,cy);
    const s=Math.min(w/1180,h/960)*zoom;
    const screen=([a,b])=>[w/2+(a-cx)*s,h/2+(b-center)*s];
    fit={s,world:(u,v)=>{
      const p=r.sheets[d].plan;
      return project(r.sheets[d].fit,scan(p,[p.x0+(cx+(u-w/2)/s)/p.pxPerM,p.yTop-(center+(v-h/2)/s)/p.pxPerM]));
    }};
    c.fillStyle='#d8d6cd';c.fillRect(0,0,w,h);
    c.drawImage(im,...screen([0,0]),im.width*s,im.height*s);
    if(ink)return;
    for(const path of paths){
      const pts=(live?path.old:path.trial).map(screen);pts.push(pts[0]);
      line(pts,'#fffefaaf',4);line(pts,live?'#7338a4':'#00756b',2);
    }
    if(showStairs&&!live)for(const polygon of stairs){
      line([...polygon,polygon[0]].map(screen),'#914922bf',1.35);
    }
    const cut=Array.from({length:65},(_,i)=>screen(at(x,i/2-16)));
    line(cut,'#421e0b',4);line(cut,tint,2.3);
    const tag=live?'Live fit · cut located with alternate fit':'Trial fit · port ↑   bow →';
    c.fillStyle='#081c22ea';c.fillRect(10,10,live?267:185,30);text(tag,19,30,'white');
    if(mark&&mark.d===d&&!live){
      const target=picked.slice();target[mark.axis]=mark.target;
      const a=screen(stripXY(mark.pixel)),b=screen(at(...target));
      line([a,b],'#fff',7);line([a,b],'#ae2b3e',4);
      for(const [pt,color] of [[a,'#ae2b3e'],[b,'#00695f']]){
        c.beginPath();c.arc(...pt,6,0,Math.PI*2);c.fillStyle=color;c.fill();c.strokeStyle='white';c.lineWidth=1.5;c.stroke();
      }
    }
  }
  function draw(){
    const cut=sectionAt(r,x);
    station.value=x;$('atStation').textContent=x.toFixed(2)+' m from AP';
    $('bay').textContent='Lower bay · '+cut.bay;
    const ov=context(overview),left=14,X=u=>left+(u+10)*(ov.w-2*left)/270;
    const hull=Array.from({length:270},(_,i)=>[i-10,halfBreadth(i-10,deckZ('C',i-10))]);
    ov.line([...hull.map(([u,v])=>[X(u),44-v*1.36]),...hull.reverse().map(([u,v])=>[X(u),44+v*1.36])],mint,1.6);
    for(const b of SHIP.bulkheads){
      const u=X(b.x);ov.line([[u,25],[u,63]],'#45747b');
      if(ov.w>520)ov.text(b.id,u,18,'#acc7c9','center',12);
    }
    ov.line([[X(x),7],[X(x),72]],tint,3);
    const {w,h,c,line,text}=context(section),s=Math.min((w-60)/32,(h-60)/31);
    const Y=z=>h-21-z*s,pt=([y,z])=>[w/2-y*s,Y(z)];
    text('PORT',14,21,'#a7c0c4','left',11);text('LOOKING FORWARD',w/2,21,'#a7c0c4','center',11);
    text('STARBOARD',w-14,21,'#a7c0c4','right',11);
    line([[w/2,31],[w/2,h-12]],'#517079',1,[4,5]);targets=[];
    const colors={shell:'#a6cbdc',floor:'#a8c2ce',house:'#9ce3e3',shaft:'#78c2ff',lift:'#78c2ff',
      cargo:'#78c2ff',well:mint,machinery:mint,step:'#ffd57d'};
    const active=t=>t.kind==='floor'&&t.name===key(d);
    for(const t of cut.segments.sort((a,b)=>Number(active(a))-Number(active(b)))){
      const dash=['lift','cargo','shaft'].includes(t.kind);
      line(t.pts.map(pt),active(t)?tint:colors[t.kind],active(t)?4:t.kind==='shell'?2.6:1.8,dash?[4,3]:[]);
    }
    for(const id of levels){
      const floor=cut.segments.find(t=>t.kind==='floor'&&t.name===id);
      if(!floor)continue;
      const y=Y(floor.pts[0][1]);targets.push([id,y]);
      text(({tankTop:'TT',lowerOrlop:'LO',orlop:'Orl',boat:'Boat'})[id]??id,7,y+4,key(d)===id?tint:'#b4cdd2','left',12);
    }
    const names=r.model.cuts.filter(t=>t.deck===key(d)&&x>t.a&&x<t.b).map(t=>t.name);
    $('cutReadout').textContent=label(key(d))+' · '+(names.length?[...new Set(names)].join(' / '):targets.some(t=>t[0]===key(d))?'Continuous at cut':'No floor here');
    $('cutHelp').textContent=mark&&mark.d===d&&!live&&!ink?mark.name+' · Red is the drawing reading. Green is its target on the measured axis. Difference '+Math.round(mark.errors[1]*100)+' cm.':
      'Orange marks the selected floor. Teal shows casing and house walls. Blue dashes show opening limits. Gold marks stairs and passage. Brown shows flights up on the trial plan. The section uses '+(r.published?'published':'trial')+' geometry.';
    clearTimeout(saving);
    saving=setTimeout(()=>{
      if(!dlg.open)return;
      const params=new URLSearchParams(initial);
      params.set('view','section');params.set('sheet',d);params.set('x',x.toFixed(2));
      if(mark&&mark.d===d&&Math.abs(x-picked[0])<.01)params.set('mark',mark.id);
      history.replaceState(null,'','?'+params);
    },80);
    drawPlan();
  }
  function move(u,recenter=true){
    x=clamp(u,-9,259.6);if(recenter)focus=x;draw();
  }
  async function sheet(k){
    d=k;selector.value=d;im=null;fit=null;error='';
    const i=levels.indexOf(key(d));$('cutAbove').disabled=i===levels.length-1;$('cutBelow').disabled=!i;
    draw();
    const image=new Image();
    image.src=(d.startsWith('nara-')?'/alignment/':'/evidence/plans/')+r.sheets[d].plan.file;
    try{await image.decode();}catch{if(d===k){error='Plan unavailable. Choose another sheet.';drawPlan();}return;}
    if(d!==k||!dlg.open)return;
    stairs=r.climbs.filter(c=>c.from===key(d)).flatMap(c=>[
      ...c.flights.flatMap(f=>f.treads.map(t=>t.polygon)),...(c.landing?[c.landing]:[])
    ]).map(polygon=>polygon.map(p=>at(...p)));
    im=image;paths=r.lines[d].map(l=>({trial:l.points.map(p=>at(...p)),old:l.old.map(stripXY)}));
    drawPlan();
  }
  function go(level){
    const alt='nara-'+level.toLowerCase();
    sheet(d.startsWith('nara-')&&r.sheets[alt]?alt:level);
  }
  function change(j){const n=levels[levels.indexOf(key(d))+j];if(n)go(n);}
  $('cutAbove').onclick=()=>change(1);$('cutBelow').onclick=()=>change(-1);
  dlg.onkeydown=e=>{
    if(e.target.tagName==='SELECT'&&e.key.length>1)return;
    const k=e.key.toLowerCase();
    if(k==='q'||k==='a'){e.preventDefault();change(k==='q'?1:-1);}
  };
  selector.onchange=()=>sheet(selector.value);
  station.oninput=()=>move(+station.value);
  jump.onchange=()=>{if(jump.value){cy=0;zoom=1;move(+jump.value);jump.value='';}};
  const seek=e=>move((e.clientX-overview.getBoundingClientRect().left-14)/(overview.clientWidth-28)*270-10);
  overview.onpointerdown=e=>{overview.setPointerCapture(e.pointerId);seek(e);};
  overview.onpointermove=e=>{if(overview.hasPointerCapture(e.pointerId))seek(e);};
  section.onclick=e=>{
    const y=e.clientY-section.getBoundingClientRect().top;
    const [id,z]=targets.sort((a,b)=>Math.abs(a[1]-y)-Math.abs(b[1]-y))[0]??[];
    if(id&&Math.abs(z-y)<16)go(id);
  };
  plan.onpointerdown=e=>{if(fit){plan.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY,focus,cy];}};
  plan.onpointermove=e=>{
    if(!fit||!drag||!plan.hasPointerCapture(e.pointerId))return;
    const scale=fit.s*r.sheets[d].plan.pxPerM;
    focus=clamp(drag[2]-(e.clientX-drag[0])/scale,-10,260);
    cy=clamp(drag[3]+(e.clientY-drag[1])/scale,-15,15);drawPlan();
  };
  plan.onpointerup=e=>{
    if(fit&&drag&&Math.hypot(e.clientX-drag[0],e.clientY-drag[1])<5){
      move(fit.world(e.offsetX,e.offsetY)[0],false);
    }
    drag=null;
  };
  plan.onwheel=e=>{e.preventDefault();zoom=clamp(zoom*Math.exp(-e.deltaY*.0016),.32,6);drawPlan();};
  $('cutFit').onclick=()=>{zoom=1;cy=0;focus=x;drawPlan();};
  $('stepsOn').onclick=()=>{showStairs=!showStairs;update();};
  $('cutSource').onclick=()=>{ink=!ink;update();};
  $('cutMode').onclick=()=>{live=!live;ink=false;update();};
  function update(){
    $('stepsOn').disabled=live||ink;
    $('stepsOn').classList.toggle('active',showStairs&&!live&&!ink);
    $('stepsOn').setAttribute('aria-pressed',showStairs);
    $('cutSource').classList.toggle('active',ink);$('cutSource').textContent=ink?'Show overlay':'Ink only';
    $('cutMode').textContent=live?'Live overlay':'Trial overlay';$('cutMode').classList.toggle('active',!live&&!ink);
    draw();
  }
  $('at3d').onclick=()=>explore({id:'section',group:-1,title:label(key(d))+' · '+x.toFixed(2)+' m',focus:[key(d),x,0,42]},r);
  $('cutNote').onclick=()=>onNote('[section '+d+' '+x.toFixed(2)+' m · '+$('bay').textContent+']');
  let saving;
  const initial=location.search;
  dlg.showModal();x=clamp(x,-9,259.6);update();sheet(d);
  const resize=new ResizeObserver(draw);resize.observe(plan);
  dlg.onclose=()=>{
    clearTimeout(saving);resize.disconnect();im=null;paths=stairs=null;history.replaceState(null,'',initial);
  };
}