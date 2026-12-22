import {departure,morning,openingView,rates} from './voyageTime.js';
import {warning,orders} from '../ship/manoeuvre.js';
import {shipTime as shipClock} from '../ship/sinkingTimeline.js';
import {launchMinutes} from '../ship/evacuation.js';
import {morningTour,morningViews} from './morningViews.js';
export {shipClock};

export function mountVoyage(game){
  const root=document.createElement('div');
  root.id='voyage';
  root.innerHTML=`
  <div id="embark">
    <div class="titleplate">
      <div class="ornament"><i></i><svg width="54" height="29" viewBox="0 0 54 29" aria-hidden="true"><path fill="currentColor" d="M27 0l3.3 10h10.5l-8.5 6.2 3.2 10L27 20l-8.5 6.2 3.2-10-8.5-6.2h10.5Z"/><path stroke="currentColor" fill="none" d="M14 24 1 14l12-9M40 24l13-10-12-9"/></svg><i></i></div>
      <h1>R.M.S. Titanic</h1>
      <div class="date">North Atlantic <span>◆</span> 14 April 1912</div>
    </div>
    <div class="embark-actions">
      <div class="date" id="openingTime"></div>
      <div><button class="gold" id="sail">Start the Sinking</button><button id="explore">Explore Titanic</button></div>
      <p id="openingHint">Begin in real time before the iceberg comes into view</p>
    </div>
  </div>
  <div id="helm" hidden>
    <div class="instruments">
      <div class="chronometer"><time></time><span id="voyageSpot"></span></div>
      <button class="gold" id="beginHere">Start the Sinking</button>
      <button id="playTime" title="Pause or resume the sinking (Space)"></button>
      <select id="speedTime" title="Time speed ([ and ])" aria-label="Time speed"></select>
      <button id="timeline">Timeline</button>
      <select id="lens" title="Camera" aria-label="Camera"><option value="film">Cinematic</option><option value="orbit">Exterior</option><option value="walk">Walk</option><option value="free">Free camera</option></select>
      <button id="goPlaces">Places</button>
      <button id="deckPlan" title="Deck plan (M)">Map</button>
      <button id="more" aria-label="Settings and controls" title="Settings and controls">☰</button>
    </div>
    <div id="hintLine" role="status"></div>
  </div>
  <button id="recall" aria-label="Show controls" hidden>☰</button>
  <dialog id="sailPanel"><div class="panelHead"><h2></h2><button aria-label="Close">×</button></div><div id="sailContent"></div></dialog>`;
  document.body.append(root);
  const get=id=>root.querySelector('#'+id);
  const initial=get('embark'),helm=get('helm'),panel=get('sailPanel'),content=get('sailContent');
  const clock=root.querySelector('time'),speed=get('speedTime'),lens=get('lens'),hint=get('hintLine');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const sunday=morningTour(game,root,reduced);
  let phase='title',camera='film',lastInteraction=0,manualHide=false,audio=false;
  const menuOpen=()=>panel.open||game.blocked();
  const live=()=>phase==='replay';
  const show=()=>{
    manualHide=false;lastInteraction=performance.now();
    if(phase!=='title')helm.hidden=false;
    get('recall').hidden=true;
  };
  const hide=()=>{manualHide=true;helm.hidden=true;};
  function hints(){
    hint.textContent=camera==='walk'?'WASD to walk   ·   Click to look   ·   Right-click for controls':
      camera==='free'?'WASD to fly   ·   Q / E down and up   ·   Drag to look':
      camera==='film'?'Drag to take the camera   ·   Right-click for controls':'Drag to orbit   ·   Scroll to zoom   ·   Right-click for controls';
  }
  function draw(){
    const running=live();
    get('beginHere').hidden=running;
    speed.hidden=get('playTime').hidden=get('timeline').hidden=!running;
    speed.value=String(game.rate());
    get('playTime').textContent=game.time()>=game.end?'Restart':game.paused()?'Resume':'Pause';
    lens.value=camera;
    hints();
  }
  function changeCamera(next){
    game.release();
    game.camera(next);
    camera=next;draw();show();
  }
  function start(keep){
    sunday.end();
    phase='replay';
    game.daylight(false);
    game.playFrom(departure);
    if(!keep)changeCamera(reduced?'orbit':'film');
    draw();show();
  }
  function explore(){
    phase='explore';
    game.seek(departure,1);
    game.daylight(true);
    changeCamera('walk');
  }
  function enter(replay){
    initial.hidden=true;
    document.body.classList.remove('boardingTitle');
    game.uncover();
    audio=game.audio(true);
    if(replay)start(false);
    else explore();
    game.canvas.focus({preventScroll:true});
  }
  const preview=t=>get('openingTime').textContent=shipClock(t).slice(0,5)+'  ·  Ship time';
  preview(departure);
  for(const [id,label] of [['sail','Begin in real time before the iceberg comes into view'],['explore','Walk the decks in the morning sun']]){
    const b=get(id);
    b.onpointerenter=b.onfocus=()=>{
      preview(id==='explore'?morning:departure);
      get('openingHint').textContent=label;
    };
    b.onclick=()=>enter(id==='sail');
  }
  get('beginHere').onclick=()=>start(true);
  for(const r of rates)speed.add(new Option(r+'×',String(r)));
  speed.onchange=()=>{game.speed(Number(speed.value));speed.blur();show();};
  lens.onchange=()=>{changeCamera(lens.value);lens.blur();};
  const pause=()=>{
    if(game.time()>=game.end)start(false);
    else game.toggle();
    draw();show();
  };
  get('playTime').onclick=pause;
  const close=()=>panel.close();
  panel.querySelector('button').onclick=close;
  panel.onclose=()=>{show();game.canvas.focus({preventScroll:true});};
  function open(title){
    game.release();content.replaceChildren();
    panel.querySelector('h2').textContent=title;
    if(!panel.open)panel.showModal();
  }
  function make(tag,label,parent=content){
    const elem=document.createElement(tag);elem.textContent=label;parent.append(elem);return elem;
  }
  function action(label,fun,parent){
    const b=make('button',label,parent);
    b.onclick=()=>{close();fun();show();};
    return b;
  }
  const visit=id=>{
    sunday.end();
    const next=game.visit(id);
    if(!next)return;
    camera=next;draw();show();
  };
  function watchMorning(id){
    if(live()||!game.morningAt)return;
    if(id!=='tour'&&!morningViews.some(s=>s.id===id))return;
    if(phase==='title'){
      initial.hidden=true;
      document.body.classList.remove('boardingTitle');
      game.uncover();
      explore();
    }
    game.release();
    sunday.play(id);
    hide();
  }
  function sundayList(){
    open('Sunday morning');
    make('p','See the ship at 9.30 a.m. These scenes use the live crowd. Walk or click at any time to take over.');
    action('Watch all '+morningViews.length+' scenes',()=>watchMorning('tour')).className='gold';
    const grid=make('div','');grid.className='portList';
    for(const s of morningViews)action(s.title,()=>watchMorning(s.id),grid);
  }
  function places(){
    open('Explore Titanic');
    if(phase==='explore'&&game.morningAt)action('Sunday morning  ·  Life aboard  ›',sundayList).className='gold';
    const grid=make('div','');grid.className='portList';
    for(const [id,name] of game.places)action(name,()=>visit(id),grid);
    if(game.directory)action('All places & walking routes  ›',game.directory);
  }
  get('goPlaces').onclick=places;
  get('deckPlan').onclick=()=>{game.release();game.map();};
  function timeline(){
    if(!live())return;
    open('Ship time');
    const range=make('input','');
    range.type='range';range.min=String(Math.ceil(departure));range.max=String(game.end);range.value=String(game.time());
    range.setAttribute('aria-label','Ship time');
    const stamp=make('output',shipClock(game.time()));
    const choose=t=>{
      game.seek(t);
      draw();
    };
    range.oninput=()=>{stamp.textContent=shipClock(+range.value);choose(+range.value);};
    const view=make('select','');view.setAttribute('aria-label','View at selected time');
    view.add(new Option('Stay here',''));
    for(const [id,name] of game.places)view.add(new Option(name,id));
    const events=[[departure,'Approach'],[warning-3,'Before the bells'],[0,'Collision'],[3,'Ice on deck'],
      [orders.at(-2)[0],'Slow ahead'],[orders.at(-1)[0],'Final stop order'],[1200,'Midnight'],
      [launchMinutes[7]*60,'First lifeboat away'],[7500,'Forward well deck awash'],[9420,'Bridge awash'],[game.end,'Structural failure']];
    for(const [t,name] of events){
      const b=action(name,()=>{choose(t);if(view.value)visit(view.value);});
      b.className='timeMark';make('time',shipClock(t),b);
    }
    action('Restart sinking',()=>start(false));
  }
  get('timeline').onclick=timeline;
  function settings(){
    open('On board');
    action(audio?'Turn sound off':'Turn sound on',()=>audio=game.audio(!audio));
    action('Toggle map and clock   ·   N',game.watch);
    action('Reset camera',()=>changeCamera('orbit'));
    if(live()){
      action('Restart sinking',()=>start(false));
      action('Return to the intact ship',explore);
    }
    if(game.extra)for(const [label,fn] of game.extra)action(label,fn);
    action('Full screen',()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen());
    make('p','Right-click or Esc for controls. M opens the plan. V switches views. Space pauses or resumes playback. Use [ and ] to change speed. F3 opens the inspector.');
  }
  get('more').onclick=settings;
  function takeOver(){
    if(camera==='film'&&phase!=='title'){
      camera='orbit';game.detach();draw();
    }
  }
  const canvas=game.canvas;
  canvas.addEventListener('pointerdown',e=>{
    if(root.hidden||menuOpen()||phase==='title')return;
    sunday.end();
    if(e.button!==2){takeOver();hide();}
  },true);
  canvas.addEventListener('wheel',()=>{if(!root.hidden)takeOver();},{passive:true});
  const reveal=()=>{sunday.end();game.release();show();draw();};
  get('recall').onclick=reveal;
  canvas.addEventListener('mousedown',e=>{
    if(root.hidden||phase==='title'||menuOpen()||e.button!==2)return;
    e.preventDefault();e.stopImmediatePropagation();reveal();
  },true);
  canvas.addEventListener('contextmenu',e=>{
    if(!root.hidden){e.preventDefault();e.stopPropagation();}
  });
  helm.addEventListener('pointermove',show);
  helm.addEventListener('focusin',show);
  helm.addEventListener('click',e=>{if(e.target.tagName==='BUTTON')e.target.blur();});
  document.addEventListener('keydown',e=>{
    if(e.altKey||e.ctrlKey||e.metaKey||menuOpen())return;
    const k=e.key.toLowerCase();
    if(phase==='title'){if(e.target===document.body)e.preventDefault();e.stopPropagation();return;}
    if(!e.repeat)sunday.end();
    if(k==='f3'){
      if(!e.repeat){
        const entering=!root.hidden;
        if(entering)root.hidden=true;
        if(game.inspector(entering)&&!entering){root.hidden=false;reveal();}
      }
      e.preventDefault();e.stopImmediatePropagation();return;
    }
    if(root.hidden||e.target.matches('input,select,textarea')||e.target.matches('button')&&[' ','enter'].includes(k))return;
    if(['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright'].includes(k)){
      if(camera==='film'||camera==='orbit')changeCamera('walk');
      hide();return;
    }
    const commands={
      escape:reveal,h:()=>helm.hidden?reveal():hide(),
      b:()=>live()?timeline():reveal(),m:game.map,n:game.watch,p:places,
      v:()=>changeCamera(camera==='walk'?'orbit':'walk'),
      ' ':()=>{if(!game.pauseTour()){if(live())pause();else reveal();}},
      '[':()=>adjust(-1),']':()=>adjust(1),t:()=>adjust(1),
      r:settings,'?':settings
    };
    if(!Object.hasOwn(commands,k))return;
    e.preventDefault();e.stopImmediatePropagation();
    if(!e.repeat)commands[k]();
  },true);
  function adjust(delta){
    if(!live())return;
    game.speed(rates[Math.min(rates.length-1,Math.max(0,rates.indexOf(game.rate())+delta))]);
    draw();show();
  }
  return {
    get title(){return phase==='title';},
    get exploring(){return phase==='explore';},
    get panel(){return panel.open;},
    get free(){return camera==='free'&&!root.hidden;},
    get inspecting(){return root.hidden;},
    reveal,watchMorning,
    sync(mode){if(mode!==camera){camera=mode;draw();show();}},
    update(now,aspect){
      if(root.hidden)return;
      if(sunday.active){
        if(menuOpen()||camera!=='walk')sunday.end();
        else sunday.update();
        if(sunday.active){hide();return;}
      }
      const t=live()?game.time():phase==='explore'?morning:departure;
      if(camera==='film')game.compose(openingView(t,aspect));
      if(phase==='title')return;
      if(live()&&t>=game.end&&get('playTime').textContent!=='Restart'){draw();show();}
      const quiet=now-lastInteraction>5000&&!helm.matches(':focus-within');
      const blocked=menuOpen(),conceal=manualHide||quiet||blocked;
      if(helm.hidden!==conceal)helm.hidden=conceal;
      const recall=get('recall'),hideRecall=!conceal||blocked;
      if(recall.hidden!==hideRecall)recall.hidden=hideRecall;
      if(!helm.hidden){
        const time=shipClock(t),spot=get('voyageSpot'),place=game.location();
        if(clock.textContent!==time)clock.textContent=time;
        if(spot.textContent!==place)spot.textContent=place;
      }
    }
  };
}
