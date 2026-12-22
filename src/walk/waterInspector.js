import {atmosphere} from '../ship/ventilation.js';
import {levels} from '../ship/envelope.js';
import {clearFraction} from '../ship/floodDoors.js';
import {atTime} from '../ship/hydraulicRun.js';
import {floodField} from './floodField.js';

export function upstream(map,run,i){
  const steps=[],seen=new Set();
  while(i>=0){
    const edge=map.links[run.parent[i]];
    if(!edge||seen.has(i)||edge.a!==i&&edge.b!==i)return [];
    seen.add(i);steps.push({i,edge,time:run.birth[i]});
    const from=edge.a===i?edge.b:edge.a;
    if(from>=0&&!(run.birth[from]<run.birth[i]))return [];
    i=from;
  }
  return steps.reverse();
}
export function ledger(map,pose,i){
  const pump=pose.pump?.(i)??0;
  let incoming=0,outgoing=pump;
  const edges=map.cells[i].edges.map(e=>{
    const flow=pose.discharge(e.i)*(i===e.a?-1:1);
    if(flow>0)incoming+=flow;else outgoing-=flow;
    return {e,flow,other:i===e.a?e.b:e.a};
  });
  edges.sort((a,b)=>Math.abs(b.flow)-Math.abs(a.flow));
  return {incoming,outgoing,pump,edges,volume:pose.load(i)};
}
const deckName=d=>({tankTop:'Tank top',orlop:'Orlop',lowerOrlop:'Lower Orlop',boat:'Boat deck'})[d]??d+' deck';
const rate=v=>(v*1000).toLocaleString('en-US',{maximumFractionDigits:1})+' L/s';
const name=e=>e.gate?'WT '+e.gate.ref:e.label??(e.ref?'Breach · '+e.ref:e.kind==='floor'?'Open floor':e.kind);
const colour={water:'#47c1dc',hot:'#ffb552',plate:'#ff7771',steel:'#e4eced',quiet:'#5f7d82'};
export function inspectWater({map,run,sim,field:live,current,open,button,add,seek,clock,nav,go,view}){
  const {cells,decks,audit,links}=map;
  let field=live,pose=sim.pose,previewField;
  open('Flooding   /   '+clock(pose.time),'Where did the water come from?',true);
  const grid=add('section','');grid.className='waterReview';
  const left=add('div','',grid),bar=add('div','',left);bar.className='waterBar';
  const deck=add('select','',bar);deck.ariaLabel='Hydraulic deck';
  for(const d of levels.slice().reverse())deck.add(new Option(deckName(d),d));
  const walking=current&&view.state.mode==='walk',here=walking?field.face(current.d,current.x,current.y,current.z):null;
  const initial=here?.cell??cells[map.holes.find(h=>h.link.ref==='D')?.link.b??map.holes[0].link.b];
  let chosen=initial,d=initial.d,x=here?current.x:initial.x,y=here?current.y:initial.y,px=x,py=y,width=42,drag;
  const resize=v=>{width=Math.max(5,Math.min(290,v));paint();};
  function focus(i){
    if(i<0)return;
    chosen=cells[i];d=chosen.d;
    const f=chosen.faces.reduce((a,b)=>a.area>b.area?a:b);
    x=px=f.x;y=py=f.y;draw();
  }
  button('−',()=>resize(width*1.45),bar);button('+',()=>resize(width/1.45),bar);
  button('Full deck',()=>{x=125;y=0;resize(285);},bar);
  button('Selection',()=>{width=36;focus(chosen.i);},bar);
  const walls=button('Barriers',()=>{strong=!strong;walls.setAttribute('aria-pressed',strong);paint();},bar);
  let strong=false;
  const canvas=add('canvas','',left),ctx=canvas.getContext('2d');
  canvas.width=1420;canvas.height=754;
  const hint=add('div','',left);hint.className='waterHint';
  for(const [c,t] of [['hot','Selected & first route'],['water','Wet'],['plate','Shut plate'],['steel','Steel'],['quiet','Partition']])
    add('span','━ '+t,hint).style.color=colour[c];
  const strip=add('div','',left);strip.className='waterBar';
  const time=add('strong','',strip),slider=add('input','',strip);
  Object.assign(slider,{type:'range',min:0,max:run.end,value:pose.time,step:1});slider.ariaLabel='Inspect flood time';
  const preview=t=>{
    if(t===sim.pose.time){field=live;pose=sim.pose;}
    else{
      if(!previewField){
        previewField=floodField(map,run);
        previewField.fittings(view.waterPlans.tankTop.plant.plates,[]);
      }
      field=previewField;pose=atTime(run,t);field.seek(pose);
    }
    draw();
  };
  slider.oninput=()=>preview(+slider.value);
  button('Use this time',()=>{seek(pose.time,1);document.getElementById('modal').close();},strip);
  add('small','Click a floor to trace it. Drag to pan, scroll to zoom. The time slider previews a moment without moving you.',left);
  const right=add('aside','',grid),detail=add('details','',left);
  const missing=run.active.filter(i=>!upstream(map,run,i).length);
  add('summary',missing.length+' wet cells without a source · '+map.issues.length+' unmatched openings · Review assumptions',detail);
  add('p',cells.length.toLocaleString()+' storage cells · '+links.length.toLocaleString()+' connections · Peak volume imbalance '+run.peakError.toExponential(1)+' m³. Timing, damage and inferred apertures are estimates.',detail);
  for(const q of map.issues)button(q.d+' · '+q.name+' · '+q.reason,()=>{d=q.d;x=q.x;y=q.y;width=18;draw();},detail);
  for(const i of missing)button(cells[i].name,()=>focus(i),detail);
  add('p',audit.isolated.length+' named spaces have no potential route even with all modeled gates open. '+audit.unmapped.length+' labels have no independent floor sample, including shared zones and passage labels.',detail);
  const select=add('select','',detail);select.ariaLabel='Review isolated and shared spaces';
  select.add(new Option('Check a space…',''));
  for(const [title,ids] of [['Isolated',audit.isolated],['Shared or unsampled',audit.unmapped]])for(const id of ids)select.add(new Option(title+' · '+id,id));
  select.onchange=()=>{
    for(const sheet of decks.values()){
      const r=sheet.plan.ids.get(select.value);
      if(!r)continue;
      const f=sheet.faces.find(f=>f.room===r)??map.locate(sheet.d,r.x,r.y);
      width=23;
      if(f)focus(f.cell.i);else{x=r.x;y=r.y;d=sheet.d;draw();}
    }
  };
  const screen=(a,b)=>[(a-x)*canvas.width/width+710,377-(b-y)*canvas.width/width];
  const point=e=>{
    const box=canvas.getBoundingClientRect();
    return [(e.clientX-box.left)/box.width-.5,(.5-(e.clientY-box.top)/box.height)*754/1420];
  };
  function stroke(a,b,color,size){
    ctx.beginPath();ctx.moveTo(...screen(...a));ctx.lineTo(...screen(...b));ctx.strokeStyle=color;ctx.lineWidth=size;ctx.stroke();
  }
  function dot(x,y,r,color){
    ctx.beginPath();ctx.arc(...screen(x,y),r,0,Math.PI*2);ctx.fillStyle=color;ctx.fill();
  }
  function paint(){
    deck.value=d;
    ctx.fillStyle='#06151e';ctx.fillRect(0,0,1420,754);
    const sheet=decks.get(d);
    const route=upstream(map,run,chosen.i);
    const path=new Set(route.map(s=>s.i));
    for(const f of sheet.faces){
      if(Math.abs(f.x-x)>width/2+5)continue;
      const selected=f.cell===chosen;
      ctx.beginPath();ctx.moveTo(...screen(f.a,f.lo));ctx.lineTo(...screen(f.b,f.lo1));
      ctx.lineTo(...screen(f.b,f.hi1));ctx.lineTo(...screen(f.a,f.hi));ctx.closePath();
      ctx.fillStyle=selected?'#985e26':path.has(f.cell.i)?'#826139':f.hole?'#0f242f':'#1f3842';
      ctx.fill();ctx.strokeStyle=ctx.fillStyle;ctx.lineWidth=1;ctx.stroke();
    }
    if(!strong){
      const {vertices,indices}=field.floorPlan(d);
      ctx.beginPath();
      for(let j=0;j<indices.length;j+=3){
        const a=4*indices[j],b=4*indices[j+1],c=4*indices[j+2];
        if(Math.abs(vertices[a]-x)>width/2+5)continue;
        ctx.moveTo(...screen(vertices[a],vertices[a+1]));
        ctx.lineTo(...screen(vertices[b],vertices[b+1]));
        ctx.lineTo(...screen(vertices[c],vertices[c+1]));
        ctx.closePath();
      }
      ctx.fillStyle='#168db2a8';ctx.fill();
    }
    for(const l of sheet.lines)if(['wall','steel','cut'].includes(l.kind))
      stroke(l.p,l.q,l.kind==='steel'?colour.steel:l.kind==='wall'?'#829ca1':'#476570',l.kind==='steel'?5:strong?3:1.8);
    for(const e of links)if(e.d===d){
      if(e.gate){
        const f=clearFraction(e.gate,pose.time);
        stroke([e.x,e.y-e.width/2],[e.x,e.y+e.width/2],f<.01?colour.plate:'#7cf4b9',7);
      }else if(e.a<0&&e.kind==='breach')dot(e.x,e.y,9,colour.plate);
      else if(e.kind!=='floor'&&e.a>=0&&Math.abs(pose.discharge(e.i))>.0001)dot(e.x,e.y,5,colour.water);
    }
    // Mark the actual crossings. Straight lines between aperture
    // centres can appear to pass through a return wall.
    for(const {edge:e} of route)if(e.d===d)dot(e.x,e.y,5,colour.hot);
    if(chosen.d===d){
      dot(px,py,13,colour.hot);dot(px,py,6,'#0c222c');
    }
    ctx.font='bold 22px Segoe UI';ctx.fillStyle='#06151edd';ctx.fillRect(13,12,220,43);
    ctx.fillStyle='#e7fafa';ctx.fillText('PORT ↑     BOW →',27,41);
  }
  function draw(){
    time.textContent=clock(pose.time);slider.value=pose.time;paint();right.replaceChildren();
    const {i}=chosen,rows=ledger(map,pose,i),steps=upstream(map,run,i);
    const level=field.water(chosen.d,px,py,chosen.bed+.01);
    const f=field.face(chosen.d,px,py,chosen.bed+.01),bed=f?field.bedAt(f,px,py):chosen.bed;
    add('small',deckName(chosen.d)+'  /  Cell '+i,right);
    add('h2',chosen.name,right);
    const readouts=add('div','',right);readouts.className='waterNumbers';
    for(const [label,value] of [['Depth at mark',Math.max(0,(level-bed)*100).toFixed(1)+' cm'],['In cell',rows.volume.toFixed(2)+' m³'],
      ['In',rate(rows.incoming)],['Out',rate(rows.outgoing)]]){
      const el=add('div','',readouts);add('small',label,el);add('b',value,el);
    }
    const air=atmosphere(run,pose,chosen),stress=pose.stress(chosen.x);
    if(air)add('p','Estimated air · '+air.temperature.toFixed(1)+' °C · '+Math.round(air.humidity*100)+
      '% RH · '+air.speed.toFixed(1)+' m/s · '+air.pressure.toFixed(1)+' kPa above ambient',right);
    add('small','Additional hull bending here '+stress.moment.toFixed(0)+' MN·m · estimated fibre stress '+
      stress.mpa.toFixed(1)+' MPa. Relative to the loaded ship. No fracture limit is assumed.',right);
    if(rows.pump)add('p','Included in outflow · Bilge suction '+rate(rows.pump),right);
    add('p','Net '+rate(rows.incoming-rows.outgoing)+' · '+(steps.length?'First water at '+clock(run.birth[i]):'No water reaches this cell in this run.'),right);
    const actions=add('div','',right);actions.className='waterBar';
    if(steps.length)button('First arrival',()=>preview(run.birth[i]),actions);
    const pt=nav.nearest(chosen.d,px,py,.7);
    if(pt&&map.locate(chosen.d,pt.x,pt.y)?.cell===chosen){
      const last=steps.at(-1)?.edge;
      button('Walk here',()=>{seek(pose.time,1);go({p:pt,heading:last?Math.atan2(last.y-pt.y,last.x-pt.x):0,pitch:-.45});},actions);
    }
    if(steps.length){
      add('h3','First route from the sea',right);
      const route=add('div','',right);route.className='waterRoute';
      for(const {edge:e,i:k,time:t} of steps){
        const label=name(e)+(e.inferred?' *':'');
        const b=button('',()=>focus(k),route);
        add('small',clock(t),b);add('span',deckName(cells[k].d)+' · '+label,b);
      }
    }
    add('h3','Connections at '+clock(pose.time),right);
    const edges=add('div','',right);edges.className='waterRoute';
    for(const {e,flow,other} of rows.edges){
      const shut=e.gate&&clearFraction(e.gate,pose.time)===0||e.burst&&pose.time<run.burst[e.i];
      const b=button('',()=>other>=0&&focus(other),edges);
      add('small',shut?'Shut':(flow>0?'↓ ':flow<0?'↑ ':'')+rate(Math.abs(flow)),b);
      add('span',name(e)+(e.inferred?' *':'')+' · '+(other<0?'Sea':cells[other].name),b);
      if(shut)b.className='sealed';
    }
    add('small','* Estimated opening or position. Rates cover the last calculation step. The first route stays visible after flow changes.',right);
  }
  deck.onchange=()=>{
    d=deck.value;
    const f=map.locate(d,px,py);
    if(f){chosen=f.cell;draw();return;}
    const near=decks.get(d).faces.reduce((a,b)=>Math.hypot(a.x-px,a.y-py)<Math.hypot(b.x-px,b.y-py)?a:b);
    focus(near.cell.i);
  };
  canvas.onpointerdown=e=>{drag={u:point(e),x,y};canvas.setPointerCapture(e.pointerId);};
  canvas.onpointermove=e=>{
    if(!drag)return;
    const [a,b]=point(e);x=drag.x+(drag.u[0]-a)*width;y=drag.y+(drag.u[1]-b)*width;paint();
  };
  canvas.onpointerup=e=>{
    if(drag&&Math.hypot(x-drag.x,y-drag.y)<width*.005){
      const [a,b]=point(e),f=map.locate(d,x+a*width,y+b*width);
      if(f){chosen=f.cell;px=x+a*width;py=y+b*width;draw();}
    }
    drag=null;
  };
  canvas.onpointercancel=()=>{drag=null;};
  canvas.onwheel=e=>{e.preventDefault();resize(width*Math.exp(e.deltaY*.001));};
  draw();
}
