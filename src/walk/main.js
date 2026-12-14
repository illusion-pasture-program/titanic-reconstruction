import {flights} from './flights.js';
import {windingPath} from './crewWindings.js';
import {walkEdge} from './reach.js';
import {loadNetwork,tours,itinerary} from './journey.js';
import {ladderView} from './rigging.js';
import {compileWalk,roomAt} from './assembly.js';
import {levels} from '../ship/envelope.js';
import {eyeHeight} from './navigation.js';
import {destinations,floorTitle,climbTitle} from './places.js';
import {createScene} from './scene.js';
import {directory,describeRoom,highlights} from './directory.js';
import {inventory,shipLog} from './shipLog.js';
import {openPlan} from './plan.js';
import {nearby} from './locator.js';
import {nearbyLift} from './lifts.js';
import {walkInput} from './walkInput.js';
import {reviewPins} from './pins.js';
import {flooding} from './floodWalk.js';

const $=id=>document.getElementById(id),el=$('ocean'),modal=$('modal'),host=$('content');
const add=(tag,label,parent=host)=>{
  const e=document.createElement(tag);e.textContent=label;parent.append(e);return e;
};
const button=(text,fn,parent)=>{const b=add('button',text,parent);b.onclick=fn;return b;};
const pressed=(e,on)=>e.setAttribute('aria-pressed',on);
let release,timer,input;
function notify(message){
  clearTimeout(timer);$('notice').textContent=message;
  timer=setTimeout(()=>$('notice').textContent='',2900);
}
function open(eyebrow,title,wide=false){
  input.release();
  release?.();release=null;
  $('eyebrow').textContent=eyebrow;$('title').textContent=title;
  modal.classList.toggle('wide',wide);host.replaceChildren();
  if(!modal.open)modal.showModal();
  input.refresh();modal.scrollTop=0;
}
modal.onclose=()=>{release?.();release=null;};
const frame=()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
async function stage(value,text){
  $('stage').textContent=text;$('loading').querySelector('progress').value=value;
  await frame();
}
const yawName=t=>['Bow','Port bow','Port','Port quarter','Stern','Starboard quarter','Starboard','Starboard bow'][((Math.round(t*4/Math.PI)%8)+8)%8];

async function boot(){
  const response=await fetch('./data/evidence/reconcile-spec.json');
  if(!response.ok)throw Error('Ship data unavailable ('+response.status+'). Reload to try again.');
  const spec=await response.json();
  const {model,nav,panels}=await compileWalk(spec,stage);
  const list=destinations(model,nav);
  const byId=id=>list.find(t=>t.id===id);
  await stage(60,'Building the hull, decks and stairs…');
  const view=createScene(el,model,panels);
  await stage(88,'Lighting the ship…');
  const params=new URLSearchParams(location.search);
  let locator=params.has('locator')?params.get('locator')!=='0':null;
  const drawNearby=nearby(model,panels,$('nearby'));
  $('localChart').onclick=()=>$('map').click();
  $('local').onclick=()=>{
    locator=!locator;
    pressed($('local'),locator);
    const url=new URL(location.href);
    url.searchParams.set('locator',locator?'1':'0');history.replaceState(null,'',url);
  };
  const vantage=$('vantage');
  if([...vantage.options].some(o=>o.value===params.get('view')))vantage.value=params.get('view');
  vantage.onchange=()=>{change('outside');vantage.blur();};
  let stop=byId(params.get('place'))??byId('boat'),p=stop.p,heading=stop.heading,pitch=stop.pitch;
  let climb=null,ride=null;
  let mode,eye=p.z+eyeHeight,prev=0,keys=new Set(),lastInfo=0,clean=false;
  const modes=['outside','dock','slice','walk'];
  for(const d of levels.slice().reverse())$('deck').add(new Option(floorTitle(d),d));
  $('deck').add(new Option('Crow’s nest','lookout'));
  const spiralStops=list.filter(t=>t.winder);
  const fidleyStops=list.filter(t=>t.fidley);
  const nearFidley=()=>fidleyStops.find(q=>p.d===q.d&&Math.abs(p.z-q.p.z)<.14&&Math.hypot(p.x-q.p.x,Math.max(0,p.y-q.p.y,(q.down?0:-.942)+q.p.y-p.y))<.541);
  const nearSpiral=()=>spiralStops.find(q=>p.d===q.d&&Math.abs(p.z-q.p.z)<.22&&Math.hypot(p.x-q.p.x,p.y-q.p.y)<.79);
  function position(){
    const ready=mode==='walk'&&!guide&&!climb&&!ride&&nearbyLift(model.lifts,p);
    $('lift').disabled=!!ride;
    $('lift').textContent=ride?'In transit':ready?'V · Ride lift':'Lifts';
    if(ride){
      $('overline').textContent=ride.bank.label+' lift';
      $('where').textContent=floorTitle(ride.at.d)+' → '+floorTitle(ride.to.d);
      $('position').textContent='Esc to return to the starting landing';
      $('room').hidden=true;
      return;
    }
    pressed($('lift'),!!ready);
    const aboard=mode!=='outside'&&mode!=='dock',info=p.kind==='floor'?null:flights(model).find(c=>c.name===p.id&&c.from===p.from&&c.to===p.to);
    const nest=p.id==='lookout',fidley=nearFidley();
    const entrance=byId('ladder').p,spiral=nearSpiral();
    $('ladder').hidden=mode!=='walk'||!!guide||!!climb||!(fidley||spiral||nest||p.d==='C'&&Math.hypot(p.x-entrance.x,p.y-entrance.y)<.57);
    $('ladder').textContent=fidley?'L · Trial to '+floorTitle(fidley.to):spiral?'L · Choose landing':nest?'L · Down to C':'L · Climb to lookout';
    $('overline').textContent=nest&&mode==='walk'?'Foremast   /   '+p.z.toFixed(1)+' m above keel':!aboard?'White Star Line  /  1912':info?floorTitle(info.from)+' → '+floorTitle(info.to):floorTitle(p.d);
    const room=mode==='walk'&&p.kind==='floor'?roomAt(model,p.d,p.x,p.y):null;
    $('room').hidden=!room;
    $('where').textContent=!aboard?'RMS Titanic':info?climbTitle(info,model):room?.name??stop?.name??(mode==='slice'?'Deck section':'On board');
    if(mode==='walk'&&$('where').textContent===$('overline').textContent)$('overline').textContent='Free walk';
    if(guide?.assist){
      const t=guide.trip.look(guide.time);
      $('where').textContent=t.via?.name??'Climbing';
      $('overline').textContent=t.z.toFixed(1)+' m above keel';
    }
    const bay=model.net.cells.find(c=>c.d===p.d&&c.x[0]<=p.x&&p.x<=c.x[1]);
    $('position').textContent=aboard?[bay?.bay,p.x.toFixed(1)+' m from AP',mode==='walk'?yawName(heading):'Drag to orbit'].filter(Boolean).join('   ·   '):
      '269 m overall   ·   11 levels   ·   Working reconstruction';
    if(mode==='outside'&&vantage.value){
      $('where').textContent=vantage.selectedOptions[0].text;
      $('position').textContent=({load:'Board of Trade   ·   34 ft 7 in load draught   ·   Position inferred',
        bowname:'18 in letters   ·   Located by the 1912 departure photograph',
        docking:'Poop deck   ·   Raised steering platform and access stair',
        sternname:'18 in name   ·   12 in home port   ·   Spacing inferred'})[vantage.value]??'RMS Titanic   ·   Drag to orbit';
    }
    if(mode==='dock'){
      $('where').textContent='Three screws';
      $('overline').textContent='Stern   /   Water hidden';
      $('position').textContent='17 ft centre   ·   23 ft 6 in wings   ·   Blade shapes inferred';
    }
    $('map').hidden=mode==='dock'||nest&&mode==='walk';
    $('deck').value=nest&&mode==='walk'?'lookout':p.d;
    $('down').disabled=p.d===levels[0];$('up').disabled=p.d===levels.at(-1);
  }
  function sync(){
    const url=new URL(location.href);
    url.search='';
    if(mode==='outside')url.searchParams.set(vantage.value?'view':'mode',vantage.value||'outside');
    if(mode==='dock')url.searchParams.set('mode','dock');
    else if(mode!=='outside'){
      url.searchParams.set('mode',mode);
      const atStop=stop&&(mode!=='walk'||p.id==='lookout'||p===stop.p&&heading===stop.heading&&pitch===stop.pitch);
      if(atStop)url.searchParams.set('place',stop.id);
      else{
        url.searchParams.set('deck',p.d);
        url.searchParams.set('at',[p.x,p.y,heading,pitch].map(v=>v.toFixed(3)).join(','));
      }
    }
    if(view.state.time)url.searchParams.set('light',String(view.state.time));
    flood.writeQuery(url);
    if(locator!=null)url.searchParams.set('locator',locator?'1':'0');
    history.replaceState(null,'',url);
  }
  const walkHelp='WASD move  ·  Mouse look  ·  F flag spot  ·  Shift+F pins  ·  Esc or right-click for menu';
  function change(next){
    if(!flood.whole)flood.stop();
    if(ride){view.lifts.move(ride.car,ride.at.z);ride=null;}
    stopTour(false);
    if(modal.open)modal.close();
    climb=null;mode=next;keys.clear();
    clean=false;document.body.classList.remove('clean');
    input.setWalk(mode==='walk');
    if(mode==='slice'&&p.id==='lookout'){stop=byId('ladder');p=stop.p;}
    $('help').textContent=mode==='walk'?walkHelp:
      'Drag to orbit  ·  Right drag to pan  ·  Scroll to zoom  ·  Q / A change deck  ·  H hide controls';
    if(mode==='dock')$('help').textContent='Drag to orbit  ·  Right drag to pan  ·  Scroll to zoom  ·  ? for sources';
    $('detail').hidden=!view.state.enhanced||mode==='outside';
    $('local').hidden=mode!=='walk';
    $('levelSelect').hidden=mode==='outside'||mode==='dock';
    for(const id of modes)pressed($(id),id===mode);
    for(const b of $('stops').children)pressed(b,stop?.id===b.dataset.id&&mode!=='outside');
    vantage.hidden=mode!=='outside';
    view.setMode(mode,p.d,p,vantage.value);eye=p.z+eyeHeight;
    if(mode==='walk')view.look(p,heading,pitch);
    position();sync();
  }
  function visit(t,kind='walk'){
    if(!t)return;
    stop=t;p=t.p;heading=t.heading;pitch=t.pitch;
    change(kind);
  }
  function jump(d,x,y,limit=.82,kind='walk'){
    const target=nav.nearest(d,x,y,limit);
    if(!target)return false;
    stop=null;p=target;change(kind);return true;
  }
  function liftLobby(bank,q,away=false){
    stop=null;p=q.p;heading=(bank.sign===1)!==away?Math.PI:0;pitch=-.075;
    if(away&&bank.id==='first')heading=p.y>0?Math.PI/2:-Math.PI/2;
    change('walk');
  }
  $('lift').onclick=()=>{
    if(ride||climb)return;
    const near=mode==='walk'&&!guide&&nearbyLift(model.lifts,p);
    open('Passenger elevators',near?near.bank.label+' · '+floorTitle(p.d):'Visit a lift lobby');
    function selectBank(){
      host.replaceChildren();$('title').textContent='Visit a lift lobby';
      for(const bank of model.lifts){
        add('h3',bank.label+(bank.n===3?' · Forward Grand Staircase':' · Second-class staircase'));
        const row=add('div','');row.className='mapbar';
        const car=bank.cars[Math.floor(bank.n/2)];
        for(const q of car.landings.slice().reverse())
          button(floorTitle(q.d),()=>liftLobby(bank,q),row);
      }
      add('p','Select a lobby, then press V at the gate to ride. The three first-class cars stop at A. The second-class car continues to the Boat deck.');
    }
    if(!near){selectBank();return;}
    const {bank,car,at}=near;
    add('p','Choose a destination. The gates open automatically. Press Escape during the ride to return to this landing.');
    const row=add('div','');row.className='mapbar';
    for(const q of car.landings.slice().reverse()){
      const b=button(floorTitle(q.d)+(q.trial?' *':''),()=>{
        modal.close();keys.clear();
        if(matchMedia('(prefers-reduced-motion: reduce)').matches){
          view.lifts.move(car,q.z);liftLobby(bank,q,true);return;
        }
        ride={bank,car,at,to:q,start:performance.now(),duration:1.6+Math.abs(at.z-q.z)*.35};
        input.play(false);
        view.lifts.move(car,at.z);position();
        notify('Going '+(q.z>at.z?'up':'down')+' to '+floorTitle(q.d));
      },row);
      b.disabled=q===at;pressed(b,q===at);
    }
    if(bank.n===1)add('p','* Intermediate calls are provisional. The inquiry gives the two endpoints. The 1911 description counts six stops on seven levels.');
    button('Other lift lobbies',selectBank,add('div',''));
  };
  function rideFrame(t){
    const {bank,car,at,to,start,duration}=ride;
    const time=(t-start)/1000,sign=bank.sign;
    const ease=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);};
    const u=ease((time-3.75)/duration),leave=time-3.75-duration;
    const z=at.z+(to.z-at.z)*u;
    const opening=ease(time/.82)-ease((time-2.86)/.83)+ease(leave/.84)-ease((leave-2.32)/.84);
    view.lifts.move(car,z,time<3.75?at:to,opening);
    const inside=bank.front-sign*1.21;
    const enter=ease((time-.82)/1.55),exit=ease((leave-.82)/1.5);
    const x=p.x+(inside-p.x)*enter+(to.p.x-inside)*exit;
    const y=p.y+(car.y-p.y)*ease(time/.78)+(to.p.y-car.y)*exit;
    const inward=sign>0?Math.PI:0;
    const delta=Math.atan2(Math.sin(inward-heading),Math.cos(inward-heading));
    const turn=bank.id==='first'?(to.p.y>0?1:-1)*Math.PI/2:0;
    const angle=heading+delta*ease(time/.78)+Math.PI*ease((time-2.04)/1.52)+turn*ease((leave-2.14)/1.06);
    view.look({x,y,d:u<.5?at.d:to.d},angle,pitch+(-.075-pitch)*ease(time/.78),z+eyeHeight+.03);
    if(leave>=3.2){ride=null;view.lifts.move(car,to.z);liftLobby(bank,to,true);}
  }
  function deck(d){
    if(!d)return;
    if(d==='lookout'){visit(byId(d));return;}
    if(!jump(d,p.x,p.y,3,mode==='walk'?'walk':'slice')){
      const place=byId('level-'+d);
      if(place)visit(place,'slice');
      notify('No deck at that position. Showing '+floorTitle(d)+' in section.');
    }
  }
  $('deck').onchange=()=>{deck($('deck').value);$('deck').blur();};
  $('down').onclick=()=>p.id==='lookout'?visit(byId('ladder')):deck(levels[levels.indexOf(p.d)-1]);
  $('up').onclick=()=>deck(levels[levels.indexOf(p.d)+1]);
  $('ladder').onclick=()=>{
    if(climb||mode!=='walk'||$('ladder').hidden)return;
    const fidley=nearFidley();
    if(fidley){
      const target=byId(fidley.fidley.id+(fidley.down?'':'-boat'));
      if(matchMedia('(prefers-reduced-motion: reduce)').matches){visit(target);return;}
      if(Math.hypot(p.x-fidley.p.x,p.y-fidley.p.y)>.002){
        if(!walkEdge(nav,p,fidley.p)){notify('Stand by the centre of the opening');return;}
      }
      journey(null,target,fidley);return;
    }
    const spiral=nearSpiral();
    if(spiral){
      if(!walkEdge(nav,p,spiral.p)){notify('Stand by the opening');return;}
      const r=spiral.winder;
      open('Firemen’s spiral   /   '+(r.s>0?'Port':'Starboard'),'Choose a landing');
      add('p','You are on '+floorTitle(p.d)+'. The stair is documented. The exits on E, F and G are inferred from the accommodation and ladderway evidence.');
      const row=add('div','');row.className='mapbar';
      for(const t of spiralStops.filter(q=>q.winder===r).sort((a,b)=>b.p.z-a.p.z)){
        if(t===spiral)continue;
        const reverse=t.p.z<p.z;
        const label=t.d==='tankTop'?'Firemen’s passage':floorTitle(t.d);
        button((reverse?'↓ ':'↑ ')+label,()=>{
          if(matchMedia('(prefers-reduced-motion: reduce)').matches){visit(t);return;}
          const path=reverse?windingPath(r,t.d,spiral.d):windingPath(r,spiral.d,t.d);
          journey(null,t,{p:spiral.p,via:{kind:'spiral',name:'Firemen’s spiral',route:{id:r.id,path},reverse}});
        },row);
      }
      return;
    }
    const down=p.id==='lookout';
    const target=byId(down?'ladder':'lookout');
    if(matchMedia('(prefers-reduced-motion: reduce)').matches){visit(target);return;}
    climb={down,target,start:performance.now()};
    input.release();input.play(false);
    keys.clear();$('ladder').hidden=true;
    $('where').textContent=down?'Descending to C deck':'Climbing to the lookout';
    $('help').textContent='Inside the foremast   ·   L to skip the climb';
  };
  $('reset').onclick=()=>stop?visit(stop,mode):change(mode);
  for(const id of modes)$(id).onclick=()=>{
    if(id==='walk'&&mode==='walk'){input.play();return;}
    change(id);
    if(id==='walk')input.play();
  };
  $('detail').onclick=()=>pressed($('detail'),view.quality());
  $('sun').onclick=()=>{$('sun').textContent=view.lighting(view.state.time+1);sync();};
  $('full').onclick=async()=>{
    try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen();}
    catch{notify('Use H to hide the controls.');}
  };
  let guide,loadingRoutes,planRequest=0,rate=1;
  function stopTour(reset=true){
    ++planRequest;
    if(!guide)return;
    guide=null;$('tourbar').hidden=true;input.refresh();
    $('help').textContent=walkHelp;
    if(reset){
      stop=null;
      if(p.id==='lookout')stop=byId('lookout');
      if(p.kind!=='floor'&&p.kind!=='landing')notify('Walking controls active');
      position();sync();
    }
  }
  function pauseTour(paused){
    if(!guide)return;
    guide.paused=paused;$('pause').textContent=paused?'Resume tour':'Pause tour';
  }
  $('pause').onclick=()=>{if(guide)pauseTour(!guide.paused);};
  $('leave').onclick=()=>stopTour();
  $('pace').onclick=()=>{
    rate=rate===1?2:rate===2?4:rate===4?.5:1;$('pace').textContent=rate+'×';
  };
  $('tours').onclick=()=>{
    open('Continuous walks   /   1912 reconstruction','Walk through Titanic');
    add('p','Choose a starting scene. The camera follows the floors and stairs. Press Space to pause, M to see the path or WASD to take over.');
    const g=add('div','');g.className='grid tourmenu';
    for(const item of tours){
      const [id,title,text,start]=item;
      const b=button('',()=>journey(item),g);
      b.dataset.tour=id;
      add('small',floorTitle(byId(start).d)+'   /   '+(item.length-3)+' stops',b);
      b.append(document.createTextNode(title));
      add('span',text,b);
    }
  };
  async function journey(item,target,direct){
    const from=item?byId(item[3]).p:p;
    const todo=item?item.slice(4).map(byId):[target];
    const request=++planRequest;
    open('On foot   /   '+floorTitle(from.d),item?.[1]??target.name);
    const progress=add('p','Checking passages and stair landings…');
    release=()=>{if(request===planRequest)planRequest++;};
    await frame();
    try{
      if(!direct)loadingRoutes??=loadNetwork(model,nav,list,d=>{
        if(progress.isConnected)progress.textContent='Rebuilding paths on '+floorTitle(d)+' for the current ship…';
      });
      const graph=await loadingRoutes;
      const legs=[];
      let start=from;
      for(const t of todo){
        if(request!==planRequest||!modal.open)return;
        progress.textContent='Checking the walk to '+t.name+'…';
        await frame();
        if(request!==planRequest||!modal.open)return;
        const route=direct?[{p:start},...((start===direct.p)?[]:[{p:direct.p}]),{p:t.p,via:direct.via??{kind:'fidley',
          route:direct.fidley,reverse:direct.down,name:'Fidley '+direct.fidley.room+' · trial'}}]:graph.search(start).path(t.p);
        if(!route){
          progress.textContent='No continuous route found to '+t.name+' from this position. A door, ladder or narrow passage may be missing. You can still inspect it directly.';
          const row=add('div','');row.className='mapbar';
          button('Go instantly',()=>visit(t),row);
          button('Choose another place',()=>$('destinations').click(),row);return;
        }
        legs.push({trip:itinerary(model,nav,route),target:t});start=t.p;
      }
      if(item)visit(byId(item[3]));else change('walk');
      stop=null;climb=null;
      guide={legs,item,index:0,time:item?-3.65:-1.1,...legs[0]};
      input.refresh();
      $('tourbar').hidden=false;
      pauseTour(matchMedia('(prefers-reduced-motion: reduce)').matches);
      describeLeg();position();
      if(item){
        const url=new URL(location.href);url.searchParams.set('tour',item[0]);history.replaceState(null,'',url);
      }
    }catch(error){
      if(request===planRequest)progress.textContent='Could not verify this walk. '+error.message;
      console.error(error);
    }
  }
  function describeLeg(){
    $('tourname').textContent='To '+(guide.target.fidley?floorTitle(guide.target.d):guide.target.name);
    $('tourstep').textContent=floorTitle(guide.target.d)+'   /   '+Math.round(guide.trip.metres)+' m';
    $('track').value=0;
    $('help').textContent='Space to pause  ·  WASD to take over  ·  N locator  ·  M route on plan  ·  Esc for menu';
  }
  function followTour(dt){
    const g=guide;
    if(!g.paused){
      g.time+=dt*rate;
      const {target,trip,index,time}=g;
      const f=trip.look(time),done=time>=trip.duration;
      if(flood.whole&&!flood.permits(f.p,p)){
        stopTour();notify('Route blocked by a shut watertight door.');
        view.look(p,heading,pitch,eye);return;
      }
      g.assist=f.via&&f.via.kind!=='stairs'&&!done;
      // A manual takeover on a special climb goes back to its entry.
      // Ordinary stair treads remain exactly under the user's feet.
      if(!g.assist)p=f.p;else p=trip.route[trip.route.findIndex(t=>t.via===f.via)-1].p;
      const blend=time< -1.1?0:1-Math.exp(-dt*rate*5);
      const turn=(done?target.heading:f.yaw)-heading;
      heading+=Math.atan2(Math.sin(turn),Math.cos(turn))*blend;
      pitch+=((done?target.pitch:f.pitch)-pitch)*blend;
      eye+=(f.z+eyeHeight-eye)*(1-Math.exp(-dt*rate*14));
      if(time>trip.duration+2.3){
        if(index+1===g.legs.length){visit(target);return;}
        Object.assign(g,g.legs[++g.index],{time:-.22});
        describeLeg();
      }else{
        const marker=g.item?(index+1)+' / '+g.legs.length+'   ·   ':'';
        const label=done?'Arrived':f.via?.name??floorTitle(f.p.d);
        $('tourstep').textContent=marker+label+(done?'':'  ·  '+Math.ceil(f.left)+' m');
        $('tourname').textContent=(done?'':'To ')+(target.fidley?floorTitle(target.d):target.name);
        $('track').value=trip.metres?1-f.left/trip.metres:1;
      }
    }
    const a=g.trip.look(g.time);
    view.look({...a.p,x:a.x,y:a.y},heading,pitch,eye);
  }
  function locate(focus=null,source=''){
    open('Registered plans',focus?.name??'Choose a point on deck',true);
    release=openPlan({model,panels,p,heading,host,jump,focus,source,visit,list,
      trail:guide?.trip.samples.filter(t=>t.at>=guide.time-.2).map(t=>t.p)});
  }
  $('room').onclick=()=>{
    const r=roomAt(model,p.d,p.x,p.y);
    if(!r)return;
    open(floorTitle(p.d)+'   /   '+r.status,r.name);
    const {leaves,unresolved}=model.houses[p.d].joinery;
    const here=t=>t.o.shared.includes(r.id);
    const doors=leaves.filter(here),conflicts=unresolved.filter(here);
    describeRoom({plan:model.houses[p.d],r,button,add,show:source=>locate(r,source)});
    if(doors.length||conflicts.length){
      add('h3','Doors');
      if(doors.length)add('p',doors.length+' proposed swing'+(doors.length===1?'':'s')+' with clearance. Hinge positions and finishes are inferred. Press O to hide the leaves while walking.');
      for(const t of conflicts)add('p','Open frame on the '+t.o.side+' side. The tested swings meet '+[...new Set(t.hits)].join(' or ')+'.');
    }
  };
  $('map').onclick=()=>locate(mode==='walk'&&p.kind==='floor'?roomAt(model,p.d,p.x,p.y):null);
  for(const t of highlights.map(byId).filter(Boolean)){
    const b=button(t.name,()=>visit(t),$('stops'));
    b.dataset.id=t.id;
  }
  $('destinations').onclick=()=>{
    open('Ship directory','All places');
    directory({list,visit,add,button,onFoot:t=>journey(null,t),from:stop?.name??floorTitle(p.d)});
  };
  let inventoryData;
  $('log').onclick=async()=>{
    open('Working assembly   /   '+model.receipt.revision,'Ship log',true);
    const url=new URL(location.href);
    url.searchParams.set('log','1');history.replaceState(null,'',url);
    release=()=>{
      const back=new URL(location.href);
      back.searchParams.delete('log');history.replaceState(null,'',back);
    };
    const wait=add('p','Checking fitted spaces and routes…');
    await frame();
    try{
      loadingRoutes??=loadNetwork(model,nav,list,d=>{wait.textContent='Checking '+floorTitle(d)+'…';});
      const graph=await loadingRoutes;
      if(!wait.isConnected||!modal.open)return;
      inventoryData??=inventory(model,list,graph);
      wait.remove();
      shipLog({data:inventoryData,model,add,button,visit,locate,initial:p.d});
    }catch(e){add('p','Unable to read the assembly. '+e.message);console.error(e);}
  };
  $('guide').onclick=()=>{
    open('Working assembly · '+model.receipt.revision,'Exploring Titanic');
    add('p','Click the ship once to look around with the mouse. W and S move forward and back. A and D sidestep. Hold Shift to hurry. Press Escape or right-click to pause and open the menu. Choose Resume to keep walking. If mouse capture is unavailable, drag to turn. N toggles the locator and V opens passenger lifts.');
    add('p','Tours follow continuous routes. All places offers instant visits or Walk there from your current position. Space pauses, M traces the current leg, and movement keys return control. Stopping during a ladder or winding stair returns to the entry. Routes can use inferred doors and crew spaces. They show geometric access, without historic access restrictions.');
    add('p','Doors open as you approach. O switches between swinging leaves and open frames. Zoom in on the model plan to see inferred hinge directions. An amber threshold marks a swing blocked by the current layout. Cabin numbers come from the room records.');
    add('p','Press F to freeze the view, click the detail to flag, then write a note. Shift+F opens saved pins. Select one to revisit it, copy a link or resolve it.');
    add('p','K opens the ship log with coverage, sources and unresolved items. P searches all places. I opens the room evidence. M opens the ship plan. Click a clear spot to go there. Page Up and Page Down switch decks. Q and A also switch decks while orbiting. Changing decks this way is a jump, independent of a walking connection.');
    add('p','Choose Foremast ladder on C, then press L to climb inside the mast. Press L at the lookout to return. The two profile drawings put the cage floor at about 35.6 m above the keel. The inquiry gives about 95 feet above water, roughly 3–4 m higher depending on draught.');
    add('p','At either firemen’s spiral press L to choose D, E, F, G or the passage below the holds. Six turns, 94 treads and trial landings follow the approved axes. The marked steps by L also support a trial from the starboard engineers’ alley on F up to E.');
    add('p','Search for Fidley to climb six trial escape ladders from E deck to Boat. L starts the climb at a marked opening. The E doors follow the 1911 plan. Upper exits and most ladder positions are inferred. The lower paths into the stokeholds remain unresolved.');
    add('h3','Stern and propulsion');
    add('p','The 1911 text illustrates Olympic’s four-bladed centre screw. The completed Titanic records support three blades on all three propellers. The hub heights allow clearance in the reconstructed hull. Section shape and finish remain interpretations.');
    const source=add('a','Chirnside · propeller evidence',add('p',''));
    source.href='https://markchirnside.co.uk/titanic-the-three-blade-centre-propeller-dossier/';source.target='_blank';source.rel='noopener';
    add('h3','What you are seeing');
    add('p','The approved deck envelope and accepted working stair trial share the same coordinates here. The fittings, finishes and lighting are interpretations. Missing walls can suggest routes that did not exist. A standing bulkhead stays solid until an opening is modeled.');
    add('p','The plan shows '+model.ports.filter(t=>!t.mirrored).length+' starboard openings in gold and a proposed port repeat in grey. The 1911 elevation predates completion. On C, the 1912 departure photograph revises the forward, first-class and second-class groups. Diameters, frame assignments and symmetry remain provisional. Some F marks differ in height by up to 39 cm.');
    const links=import.meta.env.PROD
      ? [['Source, instructions and local editors','https://github.com/illusion-pasture-program/titanic-reconstruction']]
      : [['Review the stairs','/access.html'],['Structural atlas','/bays.html?access=1'],['Master drawings','/alignment.html'],['Reconstruction','/index.html']];
    for(const [label,url] of links){
      const a=add('a',label,add('p',''));a.href=url;a.target='_blank';a.rel='noopener';
    }
  };
  function rotate(dx,dy){
    heading-=dx*.0033;pitch=Math.min(1.52,Math.max(-1.52,pitch-dy*.0033));
  }
  input=walkInput({
    canvas:el,controls:$('controls'),modal,resume:$('resume'),enter:$('enterWalk'),touchMenu:$('touchMenu'),
    reset:()=>keys.clear(),turn:rotate,automatic:()=>!!(ride||climb||guide),
    onPause:()=>{
      position();
      if(!guide&&!climb&&!ride)sync();
    }
  });
  const flood=flooding({model,panels,nav,view,open,add,button,notify,
    room:()=>mode==='walk'?roomAt(model,p.d,p.x,p.y):null,
    profile:()=>{vantage.value='profile';change('outside');},
    go:t=>{stop=null;p=t.p;heading=t.heading;pitch=t.pitch;change('walk');}
  });
  const pins=reviewPins({view,open,add,button,input,notify,
    snapshot(){
      position();
      const point=v=>[v.x,-v.z,v.y];
      return {
        place:((mode==='walk'||mode==='slice'?floorTitle(p.d)+' · ':'')+$('where').textContent).slice(0,300),
        view:{mode,deck:p.d,feet:[p.x,p.y,p.z],eye:point(view.camera.position),
          target:point(view.controls.target),heading,pitch,light:view.state.time,vantage:vantage.value,flood:flood.snapshot()}
      };
    },
    restore(v){
      flood.stop();
      const [x,y,z]=v.feet;
      stop=null;
      p=nav.next({x,y,z},x,y)??nav.nearest(v.deck,x,y)??byId('boat').p;
      heading=v.heading;pitch=v.pitch;vantage.value=v.vantage??'';
      $('sun').textContent=view.lighting(v.light);
      change(v.mode);
      const [a,b,c]=v.eye;
      if(mode==='walk'){
        eye=c;view.look({x:a,y:b,d:v.deck},heading,pitch,c);
      }else{
        const [i,j,k]=v.target;
        view.controls.enableDamping=false;
        view.controls.target.set(i,k,-j);view.camera.position.set(a,c,-b);
        view.controls.update();view.controls.enableDamping=true;
      }
      if(v.flood)flood.start(v.flood.key,{...v.flood,restore:true});
    }
  });
  document.onkeydown=e=>{
    if(e.altKey||e.metaKey||e.ctrlKey||modal.open||pins.active||e.target.tagName==='SELECT')return;
    const k=e.key.toLowerCase();
    if(k==='f'){
      e.preventDefault();
      if(!e.repeat)$(e.shiftKey?'pinList':'flagSpot').click();
      return;
    }
    if(mode==='walk'&&(k==='escape'||k==='h')){
      e.preventDefault();
      if(!e.repeat){
        if(ride&&k==='escape'&&!input.paused)change('walk');
        else input.toggle();
      }
      return;
    }
    if(ride)return;
    if(!e.repeat&&!climb&&(!input.paused||k==='b')&&flood.key(k)){e.preventDefault();return;}
    if(k==='v'&&!e.repeat){$('lift').click();return;}
    if(e.repeat)return;
    if(guide&&!input.paused){
      if(k===' '){e.preventDefault();pauseTour(!guide.paused);return;}
      if(['w','a','s','d'].includes(k)||k.startsWith('arrow'))stopTour();
    }
    if(k==='h'||k==='escape'&&clean){clean=!clean;document.body.classList.toggle('clean',clean);return;}
    if(k==='o'&&mode==='walk'){
      notify(view.doors.toggle()?'Doors open as you approach':'Open frames only');return;
    }
    if(k==='l'){
      if(climb)visit(climb.target);
      else if(!$('ladder').hidden)$('ladder').click();
      else notify('Find a fidley, firemen’s spiral or foremast ladder in All places.');
      return;
    }
    if(k==='i'&&!$('room').hidden){$('room').click();return;}
    if(k==='m'&&!$('map').hidden){$('map').click();return;}
    if(k==='n'&&mode==='walk'){$('local').click();return;}
    if(k==='k'){$('log').click();return;}
    if(k==='p'){e.preventDefault();$('destinations').click();return;}
    if(k==='pageup'||k==='q'&&mode!=='walk'){e.preventDefault();$('up').click();return;}
    if(k==='pagedown'||k==='a'&&mode!=='walk'){e.preventDefault();$('down').click();return;}
    if(input.paused||climb)return;
    if(k.startsWith('arrow'))e.preventDefault();
    keys.add(k);
  };
  document.onkeyup=e=>{keys.delete(e.key.toLowerCase());};
  const held=(...names)=>Number(names.some(k=>keys.has(k)));
  function tick(t){
    const elapsed=t-prev,dt=Math.min(.1,elapsed/1000);prev=t;
    if(input.paused||modal.open||pins.active){
      keys.clear();
      if(ride)ride.start+=elapsed;
      if(climb)climb.start+=elapsed;
    }else if(ride)rideFrame(t);
    else if(guide){
      followTour(dt);
      if(t-lastInfo>150){position();lastInfo=t;}
    }else if(climb){
      const j=Math.min(1,Math.max(0,(t-climb.start)/5800));
      const f=climb.down?1-j:j;
      const [x,y,z]=ladderView(model,f);
      const approach=Math.min(1,Math.min(f,1-f)*9);
      const yaw=.083+(Math.PI-.083)*Math.min(1,(1-f)*7.4);
      const tilt=approach*(climb.down?-.981:1.09)+(1-approach)*(f<.5?.165:-.461);
      view.look({x,y},yaw,tilt,z);
      if(j===1)visit(climb.target);
    }else if(mode==='walk'){
      const forward=held('w','arrowup')-held('s','arrowdown'),side=held('d')-held('a');
      heading+=dt*1.65*(held('arrowleft')-held('arrowright'));
      if(forward||side){
        const speed=(held('shift')?3.3:1.55)*dt/Math.hypot(forward,side);
        const co=Math.cos(heading),si=Math.sin(heading);
        const next=nav.move(p,(co*forward+si*side)*speed,(si*forward-co*side)*speed);
        if(flood.permits(next,p))p=next;
        else notify(flood.whole?'Watertight door shut · B for flooding sequence':'Press J to open the door.');
        if(stop&&Math.hypot(p.x-stop.p.x,p.y-stop.p.y)>4)stop=null;
      }
      eye+=(p.z+eyeHeight-eye)*(1-Math.exp(-dt*15));
      view.look(p,heading,pitch,eye);
      if(t-lastInfo>150){position();lastInfo=t;}
    }
    const show=mode==='walk'&&!ride&&!input.paused&&!!locator;
    if($('localChart').hidden===show){
      $('localChart').hidden=!show;
    }
    if(show&&!clean&&!modal.open){
      const at=guide?.assist?guide.trip.look(guide.time).p:p;
      drawNearby(t,at,heading,guide);
    }
    flood.advance(input.paused||modal.open||pins.active||document.hidden?0:dt,p);
    view.render(t/1000,pins.active,flood.surface);
    requestAnimationFrame(tick);
  }
  $('sun').textContent=view.lighting(Math.max(0,Math.floor(Number(params.get('light'))||0)));
  pressed($('local'),!!locator);
  const initial=params.get('mode')??(params.has('view')?'outside':'walk');
  const at=params.get('at')?.split(',').map(Number);
  if(at?.length===4&&at.every(Number.isFinite)&&levels.includes(params.get('deck'))){
    const point=nav.nearest(params.get('deck'),at[0],at[1]);
    if(point){stop=null;p=point;heading=at[2];pitch=at[3];}
  }
  change(modes.includes(initial)?initial:'outside');
  if(params.has('lift')){
    const bank=model.lifts.find(b=>b.id===params.get('lift'));
    const q=bank?.cars[Math.floor(bank.n/2)].landings.find(l=>l.d===(params.get('deck')??'D'));
    if(q)liftLobby(bank,q);
  }
  if(params.has('flood')&&!params.has('pin'))flood.start(params.get('flood'),{
    watch:params.get('watch'),inPlace:params.has('at')||params.has('place')||params.has('mode')||params.has('view'),
    seconds:params.get('seconds'),changes:params.get('doorTicks')?.split(',').map(Number)
  });
  tick(performance.now());$('loading').hidden=true;
  pins.load(params.get('pin'));
  const selected=tours.find(t=>t[0]===params.get('tour'));
  if(selected)journey(selected);
  else if(params.has('log'))$('log').click();
}
boot().catch(e=>{
  console.error(e);$('stage').textContent=e.message;
  $('loading').querySelector('h2').textContent='The ship could not load';
});
