import {compileWalk} from '../walk/assembly.js';
import {world} from '../walk/batch.js';
import {engineClock,serviceOrders,movement,wrap,rad,cylinderCycle} from '../ship/engineMotion.js';
import {medium} from '../ship/steamCircuit.js';
import {inspectPlant} from './identify.js';
import {display} from './display.js';
import {stations} from './stations.js';
import {engineSound} from './sound.js';
import {createWatch,watchSteps} from './watch.js';
import {drawingViewer} from './drawings.js';

const $=id=>document.getElementById(id);
const el=(parent,tag,text='',klass='')=>{
  const n=document.createElement(tag);n.textContent=text;n.className=klass;parent.append(n);return n;
};
const button=(parent,text,click,cls)=>{const b=el(parent,'button',text,cls);b.onclick=click;return b;};
const press=(n,v)=>n.setAttribute('aria-pressed',v);
const toggle=(id,fn)=>$(id).onclick=fn;
const row=(parent,label,value)=>{
  const n=el(parent,'div','','fact');el(n,'span',label);return el(n,'b',value);
};
const frame=()=>new Promise(requestAnimationFrame);
async function boot(){
  const stage=async(p,label)=>{$('status').textContent=label;document.querySelector('progress').value=p;await frame();};
  const params=new URLSearchParams(location.search);
  const spec=await (await fetch('./data/evidence/reconcile-spec.json')).json();
  const {model}=await compileWalk(spec,async p=>stage(p,'Locating bulkheads K and L…'));
  const tank=model.houses.tankTop;
  const reference=drawingViewer(tank);
  const clock=engineClock(30),sound=engineSound(clock);
  if(params.has('transfer')){
    const state=sessionStorage.getItem('plant-transfer');
    if(state)clock.restore(state);
  }
  await stage(67,'Fitting the running gear…');
  const canvas=$('view'),view=display(canvas,model,clock);
  const tabs=[...document.querySelectorAll('[data-view]')],sides=[...document.querySelectorAll('[data-side]')];
  let selected=/^[0-3]$/.test(params.get('cyl'))?Number(params.get('cyl')):null;
  let side=params.get('side')==='starboard'?-1:1,sets=stations(tank,side,selected);
  let tab=Object.hasOwn(sets,params.get('view'))?params.get('view'):'engine';
  let current,cut=false,frames=true,labels=true,showCycle=true,independent=clock.wings[0].order!==clock.wings[1].order;
  const lesson=createWatch(clock,tank.drive.room.banks[0]);
  const returnSpot=params.has('transfer')?sessionStorage.getItem('plant-position'):null;
  const tags=[],instruments=[],sliders=[];
  const dials=['Port','Starboard','Centre'].map(label=>{
    const n=el($('dials'),'div','','meter');el(n,'span',label+' · rpm');return el(n,'b');
  });
  const trace=el($('traces'),'canvas');trace.width=680;trace.height=96;
  const pen=trace.getContext('2d');
  function refreshTrace(){
    pen.clearRect(0,0,680,96);
    const w=clock.wings[side>0?0:1];
    const bank=tank.drive.room.banks[side>0?0:1];
    pen.font='bold 19px system-ui';
    bank.stations.forEach((c,i)=>{
      const x=i*173,y=10;
      pen.fillStyle='#829b9c';pen.fillText(['LP','IP','HP','LP'][i],x,51);
      const d=movement(w.phase-c.phase,c.stroke).drop/c.stroke;
      pen.fillStyle='#233a3f';pen.fillRect(x+42,y,83,64);
      pen.fillStyle=i===current?.cyl?'#e9bb79':'#8cdaca';
      pen.fillRect(x+42,y+d*54,83,10);pen.fillRect(x+80,y+d*54+9,7,70-d*54);
    });
    trace.setAttribute('aria-label',(side>0?'Port':'Starboard')+' piston travel, aft to forward');
  }
  function setSpeed(v,s=0){clock.order(v,s);clock.paused=false;refresh();}
  const orders=serviceOrders.map(([label,rpm])=>button($('orders'),label,()=>setSpeed(rpm)));
  function sliderSetup(){
    $('speed').replaceChildren();sliders.length=0;
    for(const w of clock.wings.slice(0,independent?2:1)){
      const title=independent?(w.s>0?'Port':'Starboard'):'Both engines';
      const label=el($('speed'),'label',title),value=el(label,'b');
      const n=el($('speed'),'input');n.type='range';n.min=-75;n.max=83;n.value=w.order;
      n.id=w.s===1?'portRpm':'starboardRpm';label.htmlFor=n.id;
      n.oninput=()=>setSpeed(+n.value,independent?w.s:0);
      sliders.push({n,value,w});
    }
    press($('split'),independent);
  }
  sliderSetup();
  toggle('split',()=>{independent=!independent;if(!independent)clock.order(clock.wings[0].order);sliderSetup();refresh();});
  toggle('bypass',()=>{clock.automatic=!clock.automatic;refresh();});
  toggle('pause',()=>{clock.paused=!clock.paused;refresh();});
  for(const [id,deg] of [['back',-5],['step',5]])toggle(id,()=>{clock.jog(deg);refresh();});
  $('rate').value=String(clock.rate).replace(/^0\./,'.');
  if(!$('rate').value){$('rate').add(new Option(clock.rate+'×',String(clock.rate),true,true));}
  $('rate').onchange=e=>{clock.rate=+e.target.value;clock.paused=false;};
  toggle('sound',async()=>{
    const on=await sound.toggle();
    $('sound').textContent=on?'Sound on':'Sound off';press($('sound'),on);
  });
  const walkIndex={stand:0,gauge:0,governor:3,reverse:0,guide:2,top:3,pumps:4,feed:4,ice:5,cold:5,brine:5,aux:6,parsons:7,proell:7,oil:7,blades:7,air:8,thrust:9,gate:9,condense:8,cool:8,wheel:10};
  toggle('walk',()=>{sessionStorage.setItem('plant-transfer',clock.record());});
  function refresh(){
    const legs=[...clock.wings,clock.centre];
    dials.forEach((n,i)=>n.textContent=legs[i].rpm.toFixed(1));
    for(const {w,value,n} of sliders){
      value.textContent=w.order+' rpm';n.value=w.order;
    }
    $('admission').textContent=clock.centre.governed?'Governor override':clock.wings.some(w=>w.tripped)?'Governor trip':clock.wings.some(w=>w.barring||w.mesh)?'Turning gear selected':clock.change===1?'Turbine admitted':clock.change===0?'Direct exhaust':
      (clock.cutIn?'Admitting · ':'Closing · ')+Math.round(clock.change*100)+'%';
    $('pause').textContent=clock.paused?'▶':'Ⅱ';
    $('pause').setAttribute('aria-label',clock.paused?'Resume motion':'Pause motion');
    press($('bypass'),!clock.automatic);
    orders.forEach((n,i)=>press(n,clock.wings.every(w=>w.order===serviceOrders[i][1])));
    for(const fn of instruments)fn();
    refreshTrace();
  }
  function focus(id,transition=false){
    if(tab==='engine'&&/^c[0-3]$/.test(id)&&selected!==Number(id[1])){
      selected=Number(id[1]);sets=stations(tank,side,selected);
    }
    const items=sets[tab],f=items.find(t=>t.id===id)??items[0];
    const j=items.indexOf(f);
    current=f;cut=!!f.cut;frames=!cut&&!['rod','crank','valves'].includes(f.id);reference(f,tab,side);
    if((tab==='plant'||f.diagram)&&!$('paper').hidden)$('compare').click();
    $('compare').hidden=tab==='plant'||!!f.diagram;
    $('chapter').textContent='INSPECTION   '+String(j+1).padStart(2,'0')+' / '+String(items.length).padStart(2,'0');
    $('focus').replaceChildren(...items.map(t=>new Option(t.title,t.id)));
    $('focus').value=f.id;
    $('cylinders').hidden=f.cyl==null;
    $('cylinders').replaceChildren();
    if(f.cyl!=null){
      const bore=f.id==='c'+f.cyl;
      for(const [i,label] of ['Aft LP','IP','HP','Fwd LP'].entries()){
        const n=button($('cylinders'),label,()=>{
          selected=i;sets=stations(tank,side,i);focus(bore?'c'+i:f.id,true);
        });
        press(n,i===f.cyl);
      }
    }
    $('subject').textContent=f.subject;
    $('description').textContent=f.description;
    $('facts').replaceChildren();$('live').replaceChildren();$('legend').replaceChildren();
    $('context').open=false;$('evidence').textContent=f.source;
    $('reading').parentNode.scrollTop=0;
    for(const [label,v] of f.facts)row($('facts'),label,v);
    $('walk').href=returnSpot?'./walk.html'+returnSpot:'./walk.html?transfer=1&station='+(walkIndex[f.id]??1);
    $('walk').textContent=returnSpot?'Return aboard ↗':'Walk aboard ↗';
    instruments.length=0;
    if(id==='pumps'||id==='feed'){
      const status=row($('live'),'Feed pairs','');
      const box=el($('live'),'div','','pairs');
      const switches=clock.feed.map((pair,i)=>{
        const t=button(box,(i<2?'Port':'Stbd')+(i%2?' forward':' aft'),()=>{
          pair.running=!pair.running;refresh();
        });
        t.title='Switch this feed pair on or off';
        return t;
      });
      instruments.push(()=>{
        const count=clock.feed.filter(p=>p.running).length;
        status.textContent=count?count+' of 4 running':'No water delivery';
        status.style.color=count>=2?'var(--sea)':'var(--gold)';
        switches.forEach((n,i)=>press(n,clock.feed[i].running));
      });
    }
    if(id==='oil'){
      const value=row($('live'),'Oil reserve','');
      const graph=el(el($('live'),'div','','bar'),'i');
      const control=button($('live'),'',()=>{clock.oil.running=!clock.oil.running;refresh();},'action');
      instruments.push(()=>{
        const {seconds,running}=clock.oil;
        value.textContent=Math.floor(seconds/60)+' min '+Math.floor(seconds%60)+' s';
        graph.style.width=seconds/6+'%';
        control.textContent=running?'Stop return pumps':'Restart pumps';
        press(control,!running);
      });
    }
    if(id==='proell'||id==='gate'){
      const valve=row($('live'),'Governor','');
      const reading=row($('live'),'Admission','');
      const test=button($('live'),'',()=>{
        clock.centre.limit=clock.centre.limit===190?132:190;
        clock.paused=false;refresh();
      },'action');
      instruments.push(()=>{
        const {limit,governed}=clock.centre;
        valve.textContent=governed?'Diverting steam':limit+' rpm setting';
        reading.textContent=Math.round(clock.change*100)+'%';
        test.textContent=limit===190?'Test at 132 rpm':'Restore 190 rpm setting';
        press(test,limit!==190);
      });
    }
    if(id==='governor'){
      const w=clock.wings[side===1?0:1],name=side===1?'Port':'Starboard';
      const mode=row($('live'),name+' throttle','');
      const graph=el(el($('live'),'div','','bar'),'i');
      const run=button($('live'),'',()=>{
        if(w.rpm*w.order<=0||w.mesh||w.barring)setSpeed(75,side);
        else clock.trip(side);
        independent=true;sliderSetup();refresh();
      },'action');
      instruments.push(()=>{
        mode.textContent=w.tripped?'Locked closed':Math.round(100*w.throttle)+'% open';
        graph.style.width=w.throttle*100+'%';
        run.disabled=w.tripped;
        run.textContent=w.tripped?'Coasting to a stop':w.rpm*w.order>0&&!w.mesh&&!w.barring?
          'Trip '+name.toLowerCase()+' governor':'Order '+name.toLowerCase()+' full ahead';
        press(run,w.tripped);
      });
    }
    if(id==='reverse'){
      const v=row($('live'),'Port gear','');
      instruments.push(()=>{
        const {gear}=clock.wings[0];
        v.textContent=Math.abs(gear)<.01?'Mid gear':(gear>0?'Ahead ':'Astern ')+Math.round(Math.abs(gear)*100)+'%';
      });
    }
    if(id==='wheel'){
      const w=clock.wings[side===1?0:1];
      const indicator=row($('live'),'Pinion','');
      const lever=button($('live'),'',()=>{clock.bar(side);independent=true;sliderSetup();refresh();},'action');
      instruments.push(()=>{
        indicator.textContent=w.mesh===1?'Engaged':w.mesh>0?(w.barring?'Engaging':'Withdrawing'):w.barring?'Waiting for stop':'Clear';
        lever.textContent=w.barring?'Disengage turning engine':'Stop and engage '+(side===1?'port':'starboard')+' turning gear';
        press(lever,w.barring);
      });
    }
    if(f.cyl!=null){
      const i=side>0?0:1,w=clock.wings[i],q=tank.drive.room.banks[i].stations[f.cyl];
      const travel=row($('live'),'From top','');
      const graph=el(el($('live'),'div','','bar'),'i');
      const angle=row($('live'),'Crank angle','');
      const overlay=el($('live'),'div');
      const upper=row(overlay,'Top end',''),lower=row(overlay,'Bottom end','');
      el(overlay,'span','Illustrative timing · orange steam drives, blue exhausts','timing');
      instruments.push(()=>{
        const a=wrap(w.phase-q.phase),m=movement(a,q.stroke);
        travel.textContent=Math.round(m.drop*1000)+' mm';
        graph.style.width=m.drop/q.stroke*100+'%';
        angle.textContent=(a/rad).toFixed(1)+'°';
        overlay.hidden=!(cut&&showCycle);
        if(!overlay.hidden){
          const cycle=cylinderCycle(q,w);
          upper.textContent=cycle.top.mode;lower.textContent=cycle.bottom.mode;
          for(const n of [upper,lower])n.style.color=/Admission|Expansion/.test(n.textContent)?'#f8bb6d':'#71cced';
        }
      });
    }
    $('legend').hidden=!f.keys;$('hint').hidden=!!f.keys;
    for(const key of f.keys??[]){
      const [label,hue]=medium[key],n=el($('legend'),'span','','legend');el(n,'i').style.background=hue;el(n,'span',label);
    }
    tabs.forEach(n=>press(n,n.dataset.view===tab));
    sides.forEach(n=>press(n,+n.dataset.side===side));
    $('side').hidden=tab!=='engine'&&!['governor','pumps','condense','bundle'].includes(id);
    $('section').hidden=tab!=='engine'&&!(tab==='turbine'&&['parsons','blades','condense','bundle'].includes(f.id));press($('section'),cut);
    $('labelsToggle').hidden=!f.tags;press($('labelsToggle'),labels);
    $('labels').replaceChildren();tags.length=0;
    for(const [id,title,p,section] of f.tags??[]){
      const tag=button($('labels'),title,()=>{if(section)tab=section;focus(id,true);},'tag');
      tags.push({tag,v:world(p),h:id.startsWith('c')?31:24});
    }
    view.select(f,tab,side,cut,transition);
    showSection();
    const url=new URL(location.href);url.search='';
    url.searchParams.set('view',tab);url.searchParams.set('part',current.id);
    if(['rod','crank','valves'].includes(f.id))url.searchParams.set('cyl',f.cyl);
    if(side<0)url.searchParams.set('side','starboard');
    history.replaceState(null,'',url);refresh();
  }
  function positionTags(){
    $('labels').hidden=!labels||lesson.active;
    if(!labels||!tags.length)return;
    const w=canvas.clientWidth,h=canvas.clientHeight,boxes=[];
    for(const {v,tag,h:height} of tags){
      const p=v.clone().project(view.camera);
      const x=(p.x+1)*w*.5,y=(1-p.y)*h*.5;
      let stem=height;
      const r=tag.offsetWidth/2||50;
      for(const other of boxes)if(Math.abs(other.x-x)<r+other.r+6&&Math.abs(other.y-y+stem)<34)stem+=36;
      const limit=h<520?53:84;
      if(y-stem<limit+7&&y>limit+10)stem=y-limit-7;
      const ok=x-r>3&&x+r<w-3&&y-stem>limit&&y<h-45&&Math.abs(p.z)<1;
      tag.hidden=!ok;if(!ok)continue;
      tag.style.setProperty('--stem',stem+'px');
      tag.style.left=x+'px';tag.style.top=y-stem+'px';boxes.push({x,y:y-stem,r});
    }
  }
  canvas.ondblclick=event=>{
    if(lesson.active||tab==='circuit')return;
    const hit=inspectPlant(view.plant,tank.drive,view.camera,event.offsetX*2/canvas.clientWidth-1,
      1-event.offsetY*2/canvas.clientHeight,620);
    if(!hit)return;
    selected=hit.cyl??null;side=hit.side;sets=stations(tank,side,selected);tab=hit.view;
    focus(hit.id,true);
    if(hit.caption)$('chapter').textContent=hit.caption;
  };
  function watchFrame(){
    if(!lesson.active)return;
    lesson.update();
    if(!lesson.armed)return;
    if(lesson.done&&$('proceed').hidden){
      const item=lesson.log.at(-1);
      $('watchFeedback').textContent='✓  '+lesson.step.done;
      $('watchFeedback').classList.add('success');
      $('issue').hidden=true;$('proceed').hidden=false;
      $('proceed').textContent=lesson.index===watchSteps.length-1?'Return to free inspection':'Next station →';
      $('watchProgress').children[lesson.index].className='achieved';
      row($('logbook'),item.name,item.seconds.toFixed(1)+' s');
      $('logTitle').textContent='Watch log  ·  '+lesson.log.length+' / '+watchSteps.length;
    }
    if(!lesson.done){
      const text=clock.paused?'Paused. Resume or repeat the order.':lesson.step.wait+'…';
      if($('watchFeedback').textContent!==text)$('watchFeedback').textContent=text;
    }
  }
  function visitStep(){
    const step=lesson.step;
    tab=step.view;side=1;selected=null;sets=stations(tank,side,selected);
    if(!$('paper').hidden)$('closePlate').click();
    focus(step.part);
    for(const n of tabs)press(n,false);
    $('side').hidden=$('labelsToggle').hidden=$('section').hidden=true;
    $('labels').hidden=true;
    $('watchTitle').textContent=step.title;$('watchText').textContent=step.read;
    $('watchIndex').textContent='WATCH   '+(lesson.index+1)+' / '+watchSteps.length;
    $('watchProgress').replaceChildren(...watchSteps.map((x,i)=>{
      const node=document.createElement('i');
      node.className=i<lesson.index?'achieved':i===lesson.index?'active':'';
      return node;
    }));
    $('watchFeedback').classList.remove('success');$('watchFeedback').textContent='';
    $('issue').textContent=step.cue;$('issue').hidden=false;$('proceed').hidden=true;
    $('lesson').parentNode.scrollTop=0;
    history.replaceState(null,'','?view=watch');
  }
  function watchMode(active){
    if(active){
      lesson.start();$('logbook').replaceChildren();$('logTitle').textContent='Watch log';
    }else lesson.stop();
    $('lesson').hidden=!active;$('reading').hidden=active;
    press($('watch'),active);
    $('watch').textContent=active?'On watch':'Take the watch';
    if(active)visitStep();
    else focus(current.id);
  }
  toggle('watch',()=>watchMode(!lesson.active));
  toggle('leave',()=>watchMode(false));
  toggle('issue',()=>{
    lesson.send();$('issue').textContent='Repeat order';
    independent=clock.wings[0].order!==clock.wings[1].order;
    $('rate').value=clock.rate===.25?'.25':'1';
    sliderSetup();refresh();watchFrame();
  });
  toggle('proceed',()=>{
    lesson.next();
    if(lesson.active)visitStep();else watchMode(false);
  });
  function cycle(k){const a=sets[tab];focus(a[(a.indexOf(current)+a.length+k)%a.length].id,true);}
  $('focus').onchange=e=>{focus(e.target.value,true);e.target.blur();};
  toggle('next',()=>cycle(1));toggle('prev',()=>cycle(-1));
  for(const n of tabs)n.onclick=()=>{if(lesson.active)watchMode(false);tab=n.dataset.view;focus();};
  for(const n of sides)n.onclick=()=>{side=+n.dataset.side;sets=stations(tank,side,selected);focus(current.id);};
  function showSection(){
    press($('section'),cut);press($('cycle'),showCycle);press($('frames'),frames);
    $('frames').hidden=tab!=='engine'||lesson.active;
    for(const e of view.plant.engines)e.front.visible=tab!=='engine'||frames;
    $('cycle').hidden=tab!=='engine'||!cut;
    $('section').textContent=tab==='turbine'?(cut?'Replace casing':'Lift casing'):'Cutaway';
    if(current.id==='bundle')$('section').textContent='Fit water boxes';
    if(current.id==='condense')$('section').textContent='Expose tubes';
    if(tab==='turbine')view.openRotor(cut);
    else view.plant.turbine.section(false);
    for(const e of view.plant.engines)e.section(cut&&tab==='engine',showCycle);
  }
  toggle('section',()=>{
    if(current.id==='bundle'||current.id==='condense'){focus(current.id==='bundle'?'condense':'bundle',true);return;}
    if(tab==='turbine'){focus(cut?'parsons':'blades',true);return;}
    cut=!cut;frames=!cut;showSection();
  });
  toggle('frames',()=>{frames=!frames;showSection();});
  toggle('cycle',()=>{showCycle=!showCycle;showSection();});
  toggle('labelsToggle',()=>{labels=!labels;press($('labelsToggle'),labels);});
  toggle('fit',()=>view.fit(true));
  toggle('hide',()=>document.body.classList.toggle('clean'));
  document.addEventListener('keydown',e=>{
    if(e.ctrlKey||e.altKey||e.metaKey||['SELECT','INPUT'].includes(e.target.tagName))return;
    if(lesson.active){
      if(e.key==='ArrowRight'&&lesson.done){$('proceed').click();return;}
      if(e.key.startsWith('Arrow'))return;
      if(e.key===' '&&e.target.tagName==='BUTTON')return;
    }
    const action={' ':'pause',h:'hide',home:'fit',',':'back','.':'step',arrowright:'next',arrowleft:'prev',c:'section'}[e.key.toLowerCase()];
    if(action&&!$(action).hidden){
      e.preventDefault();if(!e.repeat||action==='step'||action==='back')$(action).click();
    }
    if(e.key==='Escape')document.body.classList.remove('clean');
  });
  await stage(86,'Lighting the galleries…');
  if(params.get('view')==='watch')watchMode(true);
  else focus(params.get('part'));
  let prev=0,info=0;
  function tick(now){
    if(prev&&!document.hidden)clock.advance(Math.min((now-prev)/1000,.25));
    prev=now;
    watchFrame();view.render(now);sound.update();positionTags();
    if(now-info>90){refresh();info=now;}
    requestAnimationFrame(tick);
  }
  tick(performance.now());$('loader').hidden=true;
}
boot().catch(error=>{console.error(error);$('status').textContent=error.message;});
