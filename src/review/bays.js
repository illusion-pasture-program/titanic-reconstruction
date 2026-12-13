import {titanicB} from '../ship/titanicB.js';
import {acceptedDecks} from '../../alignment/published-envelope.mjs';
import published from '../../data/evidence/envelope.json' with {type:'json'};
import {upperDivisions} from '../ship/escapeStudy.js';
import {compileBays,divisions,lineAt,surfaceAt} from '../ship/bays.js';
import {levels} from '../ship/envelope.js';
import {deckZ,halfBreadth,X_STERN,X_BOW} from '../ship/hull.js';
import {liveRoom} from '../../alignment/published-electric.mjs';
import {bayScene} from './bayScene.js';

const $=id=>document.getElementById(id),clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const title=d=>({boat:'Boat deck',tankTop:'Tank top',lowerOrlop:'Lower orlop',orlop:'Orlop'})[d]??d+' deck';
const label=n=>({grand:'Grand staircase',aftGrand:'Aft Grand',second:'Second class',aftSecond:'Aft second class',
  'forward-third':'Forward third class','aft-third':'Aft third class','bow elevator':'Forward lifts','stern elevator':'Aft lift',
  'forward-third port':'Forward third · port','forward-third starboard':'Forward third · starboard',
  'engineer bow stairs port':'Port spiral','engineer bow stairs starboard':'Starboard spiral',
  'steer engineer stair port':'Engineer shaft','engine casing':'Engine casing'})[n]??n;
const press=(id,on)=>$(id).setAttribute('aria-pressed',on);
function canvas(id){
  const el=$(id),w=el.clientWidth,h=el.clientHeight,s=devicePixelRatio;
  el.width=w*s;el.height=h*s;const g=el.getContext('2d');g.scale(s,s);
  return {g,w,h};
}
async function get(url,opts){
  const response=await fetch(url,{cache:'no-store',...opts});
  if(!response.ok)throw Error('Cannot load '+url);
  return response.json();
}
async function start(){
  let report=published;
  const book='/api/reviews/envelope';
  const [receipt,spec]=await Promise.all([get('/api/review-draft/envelope'),get('/data/evidence/reconcile-spec.json')]);
  if(!receipt.promoted||receipt.scope!==spec.structuralReadings?.envelope?.approval.scope||
    spec.revision!==report.revision)throw Error('The deck publication changed. Recheck the parent and rebuild the export.');
  const params=new URLSearchParams(location.search),plan=$('plan'),paper=$('paper');
  const working=params.get('access')==='1';
  const model=working?await (await import('./accessParent.js')).workingAccess(report,spec,receipt,await get('/api/reviews/escapes')):null;
  if(model){
    report=model.report;
    document.querySelector('header small').textContent='Working model · trial openings';
    $('access').textContent='Review flights ↗';
  }
  const ship=model?.ship??acceptedDecks(),net=model?.net??compileBays(ship,report),scene=bayScene($('space'),ship,report);
  const source=titanicB(ship,report);
  let cell,column,focus=params.get('feature')||'',stack=params.get('stack')==='1',ink=false;
  let pin,placing=false,locate;
  let image,loading,fail,grid,drag,zoom=1,pan=[0,0],pick=[],limits=[];
  const plate=()=>['aft','fore'].includes(paper.value)?source[paper.value]:null;
  $('dismiss').onclick=()=>$('info').close();
  $('why').onclick=()=>{
    const page=plate();if(!page)return;
    $('origin').textContent='Titanic · April 1912 · Fig. 2 · p. '+page.no;
    $('full').href='/'+page.file;
    const add=(tag,t)=>{const el=document.createElement(tag);el.textContent=t;$('basis').append(el);};
    $('basis').replaceChildren();
    add('p',page===source.fore?'The centres of uptakes 1 and 2 set the length scale. Compare the forward stair and lifts independently.':'The two ends of uptake 3 set the length scale. The short baseline makes the ends of the page less certain.');
    add('p','The scan stays fixed. The overlay uses '+page.sx.toFixed(2)+' px/m along the ship and '+page.sy.toFixed(2)+' px/m across it, using the beam as a width estimate.');
    add('b','Drawing position compared with the model');
    for(const q of page.checks)add('div',q.name+' · '+Math.round(Math.abs(q.gap)*100)+' cm '+(q.gap<0?'aft':'forward'));
    if(page===source.fore)add('p','The 189 ft note implies '+source.bowNote.toFixed(2)+' m from AP if measured from the extreme bow. Its endpoint is ambiguous.');
    add('p','The two fits overlap by '+source.overlap.toFixed(1)+' m at the page edges. The gutter is missing. Keep the halves separate and use these as comparisons only.');
    $('info').showModal();
  };
  const options=net.bays.map(({id,name})=>new Option(id+' · '+name,id));
  $('bays').replaceChildren(...options);
  const list=id=>net.cells.filter(c=>c.bay===id);
  const near=(cells,d)=>cells.reduce((best,c)=>Math.abs(levels.indexOf(c.d)-levels.indexOf(d))<
    Math.abs(levels.indexOf(best.d)-levels.indexOf(d))?c:best);
  function go(id,d,n=focus,point=null){
    pin=point;placing=false;
    column=list(id);cell=near(column,d);focus=n;zoom=1;pan=[0,0];ink=false;
    const nd='nara-'+cell.d.toLowerCase();
    paper.options[2].disabled=!report.sheets[nd];
    if(paper.value==='nara'&&!report.sheets[nd])paper.value='plate';
    for(const o of [...paper.options].slice(3)){
      const page=source[o.value];
      o.disabled=cell.d!=='B'||cell.x[1]<page.x[0]||cell.x[0]>page.x[1];
    }
    if(plate()&&paper.selectedOptions[0].disabled){
      const other=[...paper.options].slice(3).find(o=>!o.disabled);
      paper.value=other?.value??(paper.options[2].disabled?'plate':'nara');
    }
    load();render(true);
  }
  function change(i){const b=net.bays[$('bays').selectedIndex+i];if(b)go(b.id,cell.d);}
  function deck(i){const c=column[column.indexOf(cell)+i];if(c)go(c.bay,c.d);}
  function render(reset){
    $('why').hidden=!plate();
    const {d,bay,area,holes,routes}=cell;
    const here=column.indexOf(cell),i=net.bays.findIndex(b=>b.id===bay);
    $('bays').value=bay;
    $('decks').replaceChildren(...column.slice().reverse().map(c=>new Option(title(c.d),c.d)));$('decks').value=d;
    $('prev').disabled=i===0;$('next').disabled=i===net.bays.length-1;
    $('down').disabled=here===0;$('up').disabled=here===column.length-1;
    $('title').textContent=title(d)+'  /  '+bay.replace('-',' – ');
    const edge=r=>!r.top?r.id:(r.active?'Wall ':'Station ')+r.id;
    $('read').textContent=edge(cell.aft)+' to '+edge(cell.fore)+'   ·   '+area.toFixed(1)+' m² of horizontal floor projection   ·   '+holes.length+(holes.length===1?' cut contour':' cut contours')+'   ·   Lower bay · '+net.bays[i].name;
    const names=[...new Set(holes.map(c=>c.name))];
    const links=net.routes.filter(t=>routes.includes(t.id));
    if(!names.includes(focus)&&!links.some(r=>r.name===focus))focus=links[0]?.name??names[0]??'';
    $('steps').replaceChildren();
    const button=(text,hot,fn)=>{
      const el=document.createElement('button');el.textContent=text;el.onclick=fn;
      if(hot)el.className='active';$('steps').append(el);
    };
    const select=n=>{focus=n;ink=false;render(false);};
    for(const n of new Set([...names,...links.map(l=>l.name)]))button(label(n),n===focus,()=>select(n));
    const jumps=new Set();
    for(const route of links.filter(l=>l.name===focus)){
      for(const id of [...route.from,...route.to])if(cell.id!==id)jumps.add(id);
    }
    for(const id of jumps){
      const c=net.cells.find(t=>t.id===id);
      button((levels.indexOf(c.d)>levels.indexOf(d)?'Climb ↑ ':'Descend ↓ ')+title(c.d),false,()=>go(c.bay,c.d,focus));
    }
    if(!jumps.size&&focus){
      for(const delta of [-1,1]){
        const deck=levels[levels.indexOf(d)+delta];
        const others=net.cells.filter(c=>c.d===deck&&c.holes.some(h=>h.name===focus&&holes.some(q=>
          q.name===focus&&h.b>q.a&&h.a<q.b&&h.lo<q.hi&&h.hi>q.lo)));
        const dest=others.find(c=>c.bay===bay)??others[0];
        if(dest)button('Follow '+(delta>0?'↑ ':'↓ ')+title(deck),false,()=>go(dest.bay,deck,focus));
      }
    }
    if(!names.length&&!links.length)$('steps').textContent='No modeled floor cuts in this section.';
    const hit=holes.find(h=>h.name===focus);
    const x=pin?pin[0]:hit?(hit.a+hit.b)/2:(cell.x[0]+cell.x[1])/2;
    $('master').href='/alignment.html?deck='+sheet();
    $('section').href='/deck-fit.html?review=envelope&view=section&sheet='+sheet()+'&x='+x.toFixed(2);
    $('modelKey').textContent=(stack?'All levels in this bay':'Selected floor and nearest levels')+' · gold steps · teal casings · blue shaft guides';
    $('focus').textContent=focus?label(focus):'Floor surface';
    const cutLevels=ship.floors.filter(f=>f.holes.some(o=>o.name===focus)).map(f=>title(f.d).replace(' deck',''));
    $('legend').textContent=cutLevels.length?'Cuts on '+cutLevels.join(' · '):'Only the modeled surfaces are shown';
    const route=links.find(l=>l.name===focus&&l.from.includes(cell.id));
    const check=route&&(model?.checks??spec.support?.stairs)?.[route.i];
    if(check?.min!=null)$('legend').textContent='Closest tread surfaces above this rise · '+check.min.toFixed(2)+' m · excludes beams and finishes';
    if(cell.id==='N-M/tankTop')$('legend').textContent='All four foundation footprints sit on the tank top.';
    const state=new URLSearchParams({bay,deck:d});
    if(working){
      state.set('access','1');
      const run=model.runs.find(q=>q.id===focus);
      $('access').href='/access.html'+(run?'?run='+encodeURIComponent(run.id):'');
      if(run)$('focus').textContent=run.title+' · trial';
    }
    if(focus)state.set('feature',focus);
    if(stack)state.set('stack','1');
    if(paper.value)state.set('paper',paper.value);
    history.replaceState(null,'','?'+state);
    press('stack',stack);map();draw();scene.show(cell,column,focus,stack,reset,pin);
  }
  function map(){
    const {w,h,g}=canvas('map'),X=x=>12+(x-X_STERN)*(w-24)/(X_BOW-X_STERN);
    const refs=(working?upperDivisions:divisions)(cell.d);
    limits=[X(X_STERN),...refs.slice(1,-1).map(b=>X(b.x)),X(X_BOW)];
    const p=new Path2D();
    for(const sign of [1,-1])for(let i=0;i<=500;i++){
      const x=X_STERN+(X_BOW-X_STERN)*(sign===1?i:500-i)/500;
      p.lineTo(X(x),h*.55+sign*halfBreadth(x,deckZ('B',x))*h*.019);
    }
    p.closePath();g.fillStyle='#264651';g.fill(p);g.strokeStyle='#709198';g.stroke(p);
    g.font='bold 12px Segoe UI';g.textAlign='center';
    for(const [i,b] of net.bays.entries()){
      const x=limits[i],u=limits[i+1],ref=refs[i],active=cell.bay===b.id;
      if(active){g.fillStyle='#ffae53';g.fillRect(x,h*.28,u-x,h*.54);}
      if(!i)continue;
      g.strokeStyle=ref.active?'#cce5ec':'#749499';g.setLineDash(ref.active?[]:[3,4]);
      g.beginPath();g.moveTo(x,19);g.lineTo(x,h*.88);g.stroke();
      g.fillStyle=active||net.bays[i-1].id===cell.bay?'#ffbc6b':'#bfd0d5';g.fillText(ref.id,x,14);
    }
  }
  function sheet(){return paper.value==='nara'?'nara-'+cell.d.toLowerCase():cell.d;}
  async function load(){
    image=grid=loading=fail=null;
    if(!paper.value)return;
    const d=sheet(),nara=d!==cell.d,im=new Image();loading=im;
    im.src=plate()?'/'+plate().file:(nara?'/alignment/':'/evidence/plans/')+report.sheets[d].plan.file;
    try{await im.decode();}catch{if(im===loading){loading=null;fail=true;draw();}return;}
    if(im!==loading)return;
    if(plate()&&(im.naturalWidth!==plate().width||im.naturalHeight!==plate().height)){
      loading=null;fail=true;draw();return;
    }
    grid=plate()??(nara?spec.stairs.nara[d]:spec.decks[d]).grid;
    loading=null;image=im;draw();
  }
  function pixel([x,y]){
    if(grid?.pixel)return grid.pixel([x,y]);
    if(!grid)return [x*30,-y*30];
    const {x0,x1,y0,y1,nx,ny,mapX,mapY}=grid;
    const a=clamp((x-x0)/(x1-x0)*(nx-1),0,nx-1),b=clamp((y1-y)/(y1-y0)*(ny-1),0,ny-1);
    const i=Math.min(nx-2,Math.floor(a)),j=Math.min(ny-2,Math.floor(b));
    const coord=m=>{
      const row=k=>m[k][i]*(i+1-a)+m[k][i+1]*(a-i);
      return row(j)*(j+1-b)+row(j+1)*(b-j);
    };
    return [coord(mapX),coord(mapY)];
  }
  function draw(){
    const {g,w,h}=canvas('plan'),[a,b]=cell.x;
    const [cx,cy]=pixel([(a+b)/2,0]),s=zoom*Math.min((w-40)/((b-a+3)*(grid?.sx??30)),(h-30)/(32*(grid?.sy??30)));
    const pt=p=>{const [x,y]=pixel(p);return [w/2+pan[0]+(x-cx)*s,h/2+pan[1]+(y-cy)*s];};
    locate=(u,v)=>{
      let x=(a+b)/2,y=0;
      for(let i=0;i<9;i++){
        const [p,q]=pt([x,y]),[e,f]=pt([x+.01,y]),[k,l]=pt([x,y+.01]);
        if(Math.hypot(u-p,v-q)<.1)break;
        const det=(e-p)*(l-q)-(f-q)*(k-p);
        if(Math.abs(det)<1e-9)return null;
        x+=.01*((u-p)*(l-q)-(v-q)*(k-p))/det;
        y+=.01*((e-p)*(v-q)-(f-q)*(u-p))/det;
      }
      const strip=ship.floors[levels.indexOf(cell.d)].strips.find(t=>t.a<=x&&t.b>=x);
      if(!strip||Math.abs(y)>strip.width(x)||x<lineAt(cell.aft,y)||x>lineAt(cell.fore,y))return null;
      return [x,y,surfaceAt(cell,x,y)??strip.z(x,y)].map(n=>+n.toFixed(4));
    };
    press('pin',placing);
    $('pin').textContent=placing?'Cancel pin':pin?'Clear pin':'Pin note';
    plan.style.cursor=placing?'crosshair':'grab';
    const stroke=(p,color,width,fill,dash=[],closed=true)=>{
      const path=new Path2D();for(const v of p)path.lineTo(...pt(v));if(closed)path.closePath();
      if(fill){g.fillStyle=fill;g.fill(path);}
      if(width){g.setLineDash(dash);g.strokeStyle=color;g.lineWidth=width;g.stroke(path);}
      return path;
    };
    pick=[];press('ink',ink);$('ink').disabled=!image;
    $('planKey').textContent=fail?'Drawing unavailable · showing model':loading?'Loading drawing…':ink?'Original plan strip · overlays hidden':
      image&&plate()?'1912 · p. '+plate().no+' · independent comparison · no local warping':image?'Live registration · orange selection · dashed lines are references':'Orange selection · solid walls · dashed station guides';
    if(placing)$('planKey').textContent='Click inside the selected bay to mark the same point in both views.';
    if(image)g.drawImage(image,w/2+pan[0]-cx*s,h/2+pan[1]-cy*s,image.width*s,image.height*s);
    if(ink&&image)return;
    if(!image){
      const floor=new Path2D();
      for(const p of cell.faces)floor.addPath(stroke(p,null,0));
      g.fillStyle='#bfd7d3';g.fill(floor);
    }
    const continuous=(p,color,width,dash=[])=>{
      const pts=[];
      for(let j=1;j<p.length;j++){
        const [x,y]=p[j-1],[u,v]=p[j],n=Math.max(1,Math.ceil(Math.hypot(u-x,v-y)*3));
        for(let k=0;k<n;k++)pts.push([x+(u-x)*k/n,y+(v-y)*k/n]);
      }
      stroke([...pts,p.at(-1)],color,width,null,dash,false);
    };
    for(const ref of [cell.aft,cell.fore])if(ref.top){
      const pts=[];
      for(let i=-60;i<=60;i++)pts.push([lineAt(ref,i/4),i/4]);
      continuous(pts,ref.active?'#154860':'#52687b',ref.active?2.8:1.5,ref.active?[]:[5,5]);
    }
    for(const f of ship.floors[levels.indexOf(cell.d)].edges)continuous([...f.points,f.points[0]],'#287e79',1.6);
    for(const house of ship.walls.filter(w=>w.d===cell.d))continuous([...house.ring,house.ring[0]],'#33546a',2);
    if(cell.id==='N-M/tankTop')for(const t of liveRoom.beds)stroke(t.ring,'#22696c',2,'#40857766');
    for(const c of cell.holes){
      const hot=c.name===focus,p=c.outline;
      pick.push([stroke(p,null,0,hot?'#ffac4955':'#21728324'),c.name]);
      continuous([...p,p[0]],hot?'#d85b08':'#20757a',hot?3.3:1.7);
    }
    for(const route of net.routes.filter(t=>t.from.includes(cell.id))){
      const c=report.climbs[route.i],selected=focus===route.name;
      for(const f of c.flights){
        for(const t of f.treads)pick.push([stroke(t.polygon,selected?'#994512':'#4e7276',1,selected?'#ffb85678':'#26818420'),route.name]);
        const [x,y]=pt(f.start),[u,v]=pt(f.finish);
        g.save();g.translate(u,v);g.rotate(Math.atan2(v-y,u-x));g.setLineDash([]);
        g.strokeStyle=selected?'#75340c':'#24525c';g.lineWidth=2.5;g.beginPath();g.moveTo(-Math.hypot(v-y,u-x)*.8,0);g.lineTo(-5,0);
        g.moveTo(-10,-5);g.lineTo(-3,0);g.lineTo(-10,5);g.stroke();g.restore();
      }
    }
    if(pin){
      g.beginPath();g.arc(...pt(pin),7,0,Math.PI*2);g.setLineDash([]);
      g.lineWidth=2;g.fillStyle='#ee274a';g.fill();g.strokeStyle='white';g.stroke();
    }
  }
  $('pin').onclick=()=>{
    if(pin){pin=null;render(false);return;}
    placing=!placing;ink=false;draw();
  };
  $('map').onclick=e=>{const j=limits.findIndex(v=>v>e.offsetX);if(j>0)go(net.bays[j-1].id,cell.d);};
  $('bays').onchange=e=>go(e.target.value,cell.d);
  $('decks').onchange=e=>go(cell.bay,e.target.value);
  $('up').onclick=()=>deck(1);$('down').onclick=()=>deck(-1);
  $('prev').onclick=()=>change(-1);$('next').onclick=()=>change(1);
  $('top').onclick=()=>scene.pose(true);$('reset').onclick=()=>scene.pose();
  $('stack').onclick=()=>{stack=!stack;render(true);};
  paper.onchange=()=>{ink=false;load();render(false);};
  $('ink').onclick=()=>{ink=!ink;draw();};
  $('fit').onclick=()=>{pan=[0,0];zoom=1;draw();};
  plan.onwheel=e=>{e.preventDefault();const old=zoom;zoom=clamp(zoom*Math.exp(-e.deltaY*.0015),.55,7);
    pan=pan.map((p,i)=>p+((i?e.offsetY-plan.clientHeight/2:e.offsetX-plan.clientWidth/2)-p)*(1-zoom/old));draw();};
  plan.onpointerdown=e=>{drag=[e.clientX,e.clientY,...pan];plan.setPointerCapture(e.pointerId);};
  plan.onpointermove=e=>{if(drag&&plan.hasPointerCapture(e.pointerId)){
    pan=[drag[2]+e.clientX-drag[0],drag[3]+e.clientY-drag[1]];draw();
  }};
  plan.onpointerup=e=>{
    if(drag&&Math.hypot(drag[0]-e.clientX,drag[1]-e.clientY)<5){
      if(placing){
        pin=locate(e.offsetX,e.offsetY);drag=null;
        if(!pin){$('planKey').textContent='Outside this section. Pick a point between the two station lines, inside the deck edge.';return;}
        placing=false;ink=false;render(false);$('notes').click();return;
      }
      const hit=pick.find(([path])=>plan.getContext('2d').isPointInPath(path,e.offsetX*devicePixelRatio,e.offsetY*devicePixelRatio));
      if(hit){focus=hit[1];render(false);}
    }
    drag=null;
  };
  window.onkeydown=e=>{
    if($('comment').open||$('info').open||e.altKey||e.metaKey||e.ctrlKey)return;
    const actions={KeyQ:$('up'),KeyA:$('down'),ArrowLeft:$('prev'),ArrowRight:$('next')};
    if(actions[e.code]){e.preventDefault();actions[e.code].click();}
  };
  const dialog=$('comment'),input=dialog.querySelector('textarea'),drafts=new Map();
  dialog.onclose=()=>drafts.set(dialog.dataset.key,input.value);
  function notes(rows){
    $('list').replaceChildren();
    for(const n of rows.slice().reverse()){
      const match=n.text.match(/^\[bay (\S+)\/([^ ]+) (.*?)\] (.*)$/s);if(!match)continue;
      const el=document.createElement('button');el.type='button';el.textContent=n.text;
      el.onclick=()=>{
        dialog.close();
        const meta=match[4].match(/^\[source (\w+)(?: pin ([-.\d,]+))?\]/);
        paper.value=meta?.[1]==='model'?'':meta?.[1]??'';
        go(match[1],match[2],match[3],meta?.[2]?.split(',').map(Number));
      };$('list').append(el);
    }
  }
  $('notes').onclick=async()=>{
    dialog.dataset.key=cell.id+' '+focus+' '+paper.value+' '+pin;input.value=drafts.get(dialog.dataset.key)??'';
    $('place').textContent=cell.id+(focus?' · '+label(focus):'')+(pin?' · '+pin[0].toFixed(2)+' m from AP':'');$('result').textContent='';dialog.showModal();input.focus();
    try{notes(await get(book));}catch(e){$('result').textContent=e.message;}
  };
  $('cancel').onclick=()=>dialog.close();
  dialog.querySelector('form').onsubmit=async e=>{
    e.preventDefault();if(!input.value.trim()||$('save').disabled)return;
    $('save').disabled=true;
    try{
      const text='[bay '+cell.id+' '+focus+'] '+(working?'[access trial] ':'')+'[source '+(paper.value||'model')+(pin?' pin '+pin.join(','):'')+'] '+input.value.trim();
      notes(await get(book,{method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({revision:receipt.revision,view:'ui',deck:null,point:null,text})}));
      input.value='';$('result').textContent='Note saved';
    }catch(e){$('result').textContent=e.message;}finally{$('save').disabled=false;}
  };
  if(['plate','nara','aft','fore'].includes(params.get('paper')))paper.value=params.get('paper');
  const d=levels.includes(params.get('deck'))?params.get('deck'):'A';
  const id=params.get('bay'),x=Number(params.get('x'));
  const station=params.has('x')&&Number.isFinite(x)&&net.cells.find(c=>c.d===d&&x>=c.x[0]&&x<=c.x[1]);
  go(list(id).length?id:station?.bay??'G-F',d);
  document.querySelector('main').inert=false;
  new ResizeObserver(()=>{draw();map();}).observe(plan);
}
start().catch(e=>{$('title').textContent='Atlas unavailable';$('read').textContent=e.message;console.error(e);});
