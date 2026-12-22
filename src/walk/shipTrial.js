import {signals,launchMinutes} from '../ship/evacuation.js';
import {shipTime,milestones} from '../ship/sinkingTimeline.js';
import {morning} from './voyageTime.js';
import {outage} from '../ship/fireWatch.js';
import {damageCases,line,mid,rho} from '../ship/floodHydro.js';
import {floodGrid} from './floodGrid.js';
import {shipWater} from './shipWater.js';
import {inspectWater} from './waterInspector.js';
import {clearFraction,dropTime,reliefTime} from '../ship/floodDoors.js';
import {doorView} from './watertight.js';

const $=id=>document.getElementById(id);
const elapsed=t=>[Math.floor(t/3600),Math.floor(t/60)%60,Math.floor(t)%60].map(n=>String(n).padStart(2,'0')).join(':');
const tonnes=v=>Math.round(v*rho).toLocaleString('en-US')+' t';
const angle=(s,positive,negative)=>Math.abs(s)<.000087?'Level':
  (Math.atan(Math.abs(s))*180/Math.PI).toFixed(2)+'° '+(s>0?positive:negative);


export function shipTrial({model,nav,view,key,open,button,add,seek,roomView,room,go,calculation,vantage}){
  const clock=calculation.run.historical?shipTime:elapsed;
  const {hull,map,run}=calculation,grid=floodGrid(model,'mail');
  const {mail,cabin,sim,field,update,surface,permits,sound}=shipWater(model,view,map,run,grid,calculation.company);
  surface.collision=key==='ship';
  surface.company=calculation.company;
  let current,nearby;
  function opposite(){
    if(!nearby)return;
    const side=current.x<nearby.x?1:-1;
    const to=doorView(nav,nearby,side);
    if(!to||side*(to.p.x-nearby.x)<=0)return;
    seek(sim.seconds,1);go(to);
  }
  $('waterOther').onclick=opposite;
  const inspect=()=>inspectWater({map,run,sim,field,current,open,button,add,seek,clock,nav,go,view});
  $('waterTrace').onclick=inspect;
  $('waterAudio').textContent='Sound off';
  $('waterAudio').onclick=()=>$('waterAudio').textContent=sound.toggle()?'Sound on':'Sound off';
  const stops=[['g-forward-CB-16','G · Third class berth'],['f-third-forward-no2-starboard-outer-middle','F · Third class cabin'],
    ['cabin-d-7','D · Cabin D-7'],['c-lamp-keeper','C · Lamp trimmer and storekeeper']];
  function find(id){
    if(!id||id==='mail'||grid.rooms.some(r=>r.id===id))return mail;
    return cabin(Object.values(model.houses).find(p=>p.ids.has(id))?.ids.get(id));
  }
  const trial=Number.isFinite(run.isolateAt);
  const name=trial?'Power trial':run.historical?'Ship time':damageCases[key].title;
  const slider=$('waterSeek'),strip=$('waterBays');
  slider.min=run.historical?-300:0;
  slider.max=run.end;strip.replaceChildren();
  const bars=hull.bays.map(b=>{
    const el=add('i','',strip);
    el.style.flexGrow=b.x1-b.x0;
    return el;
  });
  const mass=(f,i)=>f.volumes[i*2]+f.volumes[i*2+1];
  const capacities=hull.bays.map(b=>map.cells.reduce((n,c)=>n+((c.zone>>1)===b.i?c.cap:0),0));
  const capacity=i=>capacities[i];
  function jump(id,time){
    if((id==='boarding'||id==='boarding-port')&&surface.company&&key==='ship'){
      const boat=id==='boarding'?7:6;
      view.people.enabled=true;
      seek(time??launchMinutes[boat]*60-181,1);
      vantage(id);
      $('modal').close();
      return true;
    }
    if(id?.startsWith('gate-')){
      const [,ref,side]=id.split('-');
      const gate=run.gates.find(g=>g.vertical&&g.ref===ref);
      const target=gate&&doorView(nav,gate,side==='aft'?-1:1);
      if(target){seek(time??0,1);go(target);}
      return !!target;
    }
    const patch=find(id);
    if(!patch)return false;
    seek(time??Math.max(0,patch.arrival-4),1);
    roomView(patch.grid);return true;
  }
  function roll(){
    const {company}=surface,t=sim.seconds;
    const {counts,decks}=company.census(t);
    open('Ship’s company   /   '+clock(t),'Population · '+company.people.length.toLocaleString('en-US'));
    add('p','1,317 passengers and 890 crew. The counts below follow the replay clock. Movements are reconstructed.');
    const labels={carried:'Carried by an adult',quarters:'In quarters',crew:'At crew stations',walking:'Under way',waiting:'Assembled',
      blocked:'Route blocked',handling:'At the davits',embarked:'In boats',unresolved:'Last position submerged'};
    for(const [k,label] of Object.entries(labels))if(counts[k])add('p',label+' · '+counts[k]);
    add('p','Last known deck aboard · '+Object.entries(decks).map(([d,n])=>
      (d==='tankTop'?'Tank top':d==='boat'?'Boat deck':d)+' '+n).join('   /   '));
    const o=company.outcomes;
    add('p','Roster outcomes · '+(o.launch+o.raft+o.pickup)+' survived · '+o.lost.toLocaleString('en-US')+' lost');
    add('p',o.launch+' assigned to the 18 launches ('+o.estimated+' estimated), '+o.raft+
      ' to collapsibles A and B, and '+o.pickup+' to water pickups. Later rescues extend beyond this replay.');
    button('Check lifeboat assignments',()=>{
      open('Ship’s population   /   '+clock(t),'Lifeboats');
      add('p','People in each boat at this time, followed by its planned load. Estimates fill gaps in the records. A rescue report can refer to a later transfer.');
      for(const [id,seats] of company.boats){
        const planned=company.people.filter(p=>p.boat===id);
        const aboard=seats.filter(s=>s.board<=t).length;
        const inferred=planned.filter(p=>p.evidence.startsWith('estimated')).length;
        add('p','Boat '+id+' · '+aboard+' / '+planned.length+' · '+inferred+' estimated · away '+clock(launchMinutes[id]*60));
      }
      add('p','Missed boarding in this run · '+o.missed);
      button('Back to population',roll);
    });
    const visit=(d,x,y,heading,at)=>{
      const p=nav.nearest(d,x,y);
      if(!p)return;
      view.people.enabled=true;seek(at,1);go({p,heading,pitch:-.16});$('modal').close();
    };
    button('Boiler room 6 · before impact',()=>{
      const r=model.houses.tankTop.ids.get('boiler-room-6');
      visit(r.d,r.b-.7,r.y-4,Math.PI,-60);
    });
    boardingViews();
    button('Port promenade · 01:40',()=>visit('A',178.08,10.23,3.25,7200));
  }
  function boardingViews(){
    if(surface.company){
      button('Watch boarding · No. 7',()=>jump('boarding'));
      button('Watch boarding · No. 6 · Port',()=>jump('boarding-port'));
    }
    button('Join the lowering party · No. 7',join);
  }
  function join(){
    view.people.enabled=true;
    seek(launchMinutes[7]*60-108,1);vantage('muster');$('modal').close();
  }
  function options(){
    if(surface.company)button('Ship’s population',roll);
    button('Trace water & check barriers',inspect);
    if(nearby)button('Other side of '+nearby.ref+' · same time',opposite);
    button('Watch doors close',()=>jump('gate-E'));
    if(key==='ship')boardingViews();
    const here=room();
    if(here&&find(here.id))button('Watch this room flood',()=>jump(here.id)).className='endFlood';
    if(mail){
      button('Mail stair · now',()=>jump('mail',sim.seconds));
      button('Mail stair · first spill',()=>jump('mail'));
    }
  }
  function sequence(){
    open('Whole ship   /   '+name,'Flooding sequence');
    if(run.historical)add('p','The replay begins at 23:35, five minutes before impact, and ends at structural failure at 02:18. Entries marked “Account” are approximate historical checkpoints. Floodwater, buoyancy and moments determine the draft, trim and list. Damage, permeability and leakage through submerged openings are estimates. Playback stops before breakup.');
    add('p','Watch a door at 1× or jump to a calculated spill. The bridge release takes 25–30 seconds to close the lower doors. The model uses 27.5 seconds.');
    if(key==='ship')add('p','Crew reopened the route to boiler room 4 and the aft tunnels. The order of work follows testimony. Individual winding times, hand closures and later float releases are estimates.');
    const s=sim.pose.systems;
    if(s){
      add('h3','Engine room · '+clock(sim.seconds));
      add('p',Math.round(s.pressure)+' psi at the steam header · '+Math.round(s.mainKW)+' kW main and '+
        Math.round(s.emergencyKW)+' kW reserve available · '+Math.round(100*s.fan)+'% ventilation · '+
        Math.round(s.pumped*rho)+' t pumped overboard. These are estimates. Trace water for local air and hull loads.');
    }
    const rows=add('div','');rows.className='shipEvents';
    function entry(t,title,action){
      const b=button('',action??(()=>{seek(t);$('modal').close();}),rows);
      add('b',clock(t),b);add('span',title,b);
      if(t<=sim.seconds)b.className='elapsed';
    }
    function look(viewpoint,t){
      seek(t,1);vantage(viewpoint);$('modal').close();
    }
    if(run.historical)entry(-300,'Before impact · steaming ahead at 23:35',()=>look('launch',-300));
    entry(0,'Damage on the starboard side · '+run.holes.map(o=>o.zone.b.name).join(', '));
    const events=run.events.slice();
    if(trial)events.push({time:run.isolateAt,text:'What if · Main generators isolated, reserve only'});
    if(run.historical)for(const [minute,label] of milestones)
      events.push({time:minute*60,text:'Account · '+label});
    events.push({time:0,text:'12 tank-top doors descend · Watch from boiler room 6',action:()=>jump('gate-E')},
      {time:0,text:'Same door from boiler room 5 · Check the closed side',action:()=>jump('gate-E-aft')},
      {time:dropTime,text:'Lower doors seated at 27.5 s · Watch at E',action:()=>jump('gate-E',dropTime)});
    if(key==='ship'){
      events.push({time:signals[0],text:'Watch the first white-star distress signal · estimated',action:()=>look('signals',signals[0])},
        {time:launchMinutes[7]*60-108,text:'At the falls of No. 7 · illustrative figures',action:()=>look('muster',launchMinutes[7]*60-108)},
        {time:launchMinutes[7]*60-96,text:'Watch No. 7 lower to the sea',action:()=>look('boats',launchMinutes[7]*60-96)},
        ...Object.entries(launchMinutes).map(([id,m])=>({time:m*60,text:'Boat '+id+' afloat · approximate inquiry time'})));
      events.push({time:outage.start,text:'No. 5 · Lights out for ten minutes (estimated start)'},
        {time:outage.end,text:'No. 5 · Lights return and firemen draw fires (estimated start)'},
        {time:900,text:'Hand closures on E and F · estimated start'},
        {time:1200,text:'Forward F deck doors · estimated start'},
        {time:reliefTime,text:'Tunnel O · partial lift to release greaser (estimated time)',action:()=>jump('gate-O',reliefTime)});
      for(const g of run.gates)if(g.lift!=null)events.push({time:g.lift,
        text:'Crew wind up '+g.ref+' · Watch inside (estimated time)',action:()=>jump('gate-'+g.ref,g.lift)});
    }
    if(mail)events.push({time:mail.arrival,text:'G · Mail stair · Watch inside',action:()=>jump('mail')});
    for(const [id,label] of stops){
      const patch=find(id);
      if(patch)events.push({time:patch.arrival,text:label+' · Watch inside',action:()=>jump(id)});
    }
    for(const e of events.sort((a,b)=>a.time-b.time))if(e.time<=run.end){
      const g=run.gates.find(g=>g.trip===e.time);
      entry(e.time,e.text,e.action??(g?()=>jump('gate-'+g.ref,e.time):undefined));
    }
    entry(run.end,run.reason+' · end of calculation');
    add('h3','Compartment loads at '+clock(sim.seconds));
    const table=add('table','');table.className='shipLoads';
    const heading=add('tr','',table);
    for(const label of ['Stern to bow','Starboard','Port','Filled'])add('th',label,heading);
    for(const b of hull.bays){
      const i=b.i,v=mass(sim.pose,i),row=add('tr','',table);
      for(const text of [b.name,tonnes(sim.pose.volumes[2*i]),tonnes(sim.pose.volumes[2*i+1]),(100*v/capacity(i)).toFixed(1)+'%'])add('td',text,row);
    }
    add('p','Damage areas, flow restrictions and initial stability are estimates. Compartment totals include wash above the shell. The carried load excludes open sea above the rim.');
  }
  let prev;
  function advance(dt,p,time){
    if(dt)sim.seek(sim.seconds+dt,true);
    current=p;
    const depth=update(p,dt>0||surface.idleSeconds>0&&!document.hidden,time),f=sim.pose;
    const walking=view.state.mode==='walk';
    $('waterDepth').textContent=tonnes(f.carried)+' aboard';
    const door=walking&&run.gates.find(g=>p.d===g.d&&Math.abs(p.x-g.x)<4&&Math.abs(p.y-g.y)<1.25);
    nearby=door;
    $('waterOther').hidden=!door;
    const gap=door&&clearFraction(door,sim.seconds);
    const status=door?'WT '+door.ref+' · '+(gap===0?'shut':gap===1?'open':Math.round(100*gap)+'% open')+' · ':'';
    $('waterRate').textContent=walking?status+Math.round(depth*100)+' cm at feet':
      view.state.mode==='slice'?'Wet floor map':(f.rate*rho).toFixed(1)+' t/s';
    $('waterProfile').hidden=view.state.mode==='outside';
    $('waterJump').hidden=!mail||!!door;
    if(prev===f)return;
    prev=f;
    if(document.activeElement!==slider)slider.value=sim.seconds;
    const daylight=view.state.morningWalk&&f.time<0;
    const stamp=daylight?'Sunday morning · ship time':run.historical?clock(f.time)+' ship time · '+elapsed(Math.abs(f.time))+(f.time<0?' before impact':' after impact'):clock(f.time);
    slider.setAttribute('aria-valuetext',stamp);
    slider.title=$('waterTime').title=stamp;
    $('waterTime').textContent=daylight?shipTime(morning):clock(f.time);
    const aft=line(f,0,0);
    $('waterDraft').textContent=(aft<0?'Aft keel clear '+(-aft).toFixed(2)+' m':'Draft   '+aft.toFixed(2)+' m aft')+
      '   ·   '+line(f,2*mid,0).toFixed(2)+' m fwd';
    $('waterTrim').textContent='Trim   '+angle(f.sx,'bow down','stern down');
    $('waterList').textContent='List   '+angle(f.sy,'port','stbd');
    const event=run.events.findLast(e=>e.time<=sim.seconds);
    $('waterEvents').textContent=sim.seconds>=run.end?run.reason+' ↗':event?'Sequence · '+event.text+' ↗':'Sequence ↗';
    for(const b of hull.bays){
      const el=bars[b.i],v=mass(f,b.i);
      el.title=b.name+' · '+tonnes(v);
      el.style.setProperty('--fill',(v?Math.max(6,100*v/capacity(b.i)):0)+'%');
    }
  }
  return {key,isolateAt:run.isolateAt,inspect,opposite,whole:true,grid,sim,surface,advance,sequence,jump,options,permits,end:run.end,name,hasMail:!!mail};
}
