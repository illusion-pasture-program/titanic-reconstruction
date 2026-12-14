import {damageCases,hydroHull,simulateShip,line,mid,rho} from '../ship/floodHydro.js';
import {floodGrid} from './floodGrid.js';
import {shipFlow} from './shipFlow.js';
import {clearFraction,dropTime,floodLayout,reliefTime} from '../ship/floodDoors.js';
import {doorView} from './watertight.js';

const $=id=>document.getElementById(id);
const clock=t=>[Math.floor(t/3600),Math.floor(t/60)%60,Math.floor(t)%60].map(n=>String(n).padStart(2,'0')).join(':');
const tonnes=v=>Math.round(v*rho).toLocaleString('en-US')+' t';
const angle=(s,positive,negative)=>Math.abs(s)<.000087?'Level':
  (Math.atan(Math.abs(s))*180/Math.PI).toFixed(2)+'° '+(s>0?positive:negative);
const hulls=new WeakMap();

export function shipTrial({model,panels,nav,view,key,open,button,add,seek,roomView,room,go}){
  const hull=hulls.get(model)??hydroHull({layout:floodLayout(model,panels)});
  hulls.set(model,hull);
  const run=simulateShip(hull,key),grid=floodGrid(model,'mail');
  const {mail,cabin,sim,update,surface,permits}=shipFlow(model,view,hull,run,grid);
  const stops=[['g-forward-CB-16','G · Third class berth'],['f-third-forward-no2-starboard-outer-middle','F · Third class cabin'],
    ['cabin-d-7','D · Cabin D-7'],['c-lamp-keeper','C · Lamp trimmer and storekeeper']];
  function find(id){
    if(!id||id==='mail'||grid.rooms.some(r=>r.id===id))return mail;
    return cabin(Object.values(model.houses).find(p=>p.ids.has(id))?.ids.get(id));
  }
  const name=damageCases[key].title;
  const slider=$('waterSeek'),strip=$('waterBays');
  slider.max=run.end;strip.replaceChildren();
  const bars=hull.bays.map(b=>{
    const el=add('i','',strip);
    el.style.flexGrow=b.x1-b.x0;
    return el;
  });
  const mass=(f,i)=>f.volumes[i*2]+f.volumes[i*2+1];
  const capacity=i=>hull.zones[i*2].cap+hull.zones[i*2+1].cap;
  function jump(id,time){
    if(id?.startsWith('gate-')){
      const [,ref,side]=id.split('-');
      const gate=run.gates.find(g=>g.vertical&&g.ref===ref);
      const target=gate&&doorView(nav,gate,side==='aft'?-1:1);
      if(target){seek(time??0,1);go(target);}
      return;
    }
    const patch=find(id);
    if(!patch)return;
    seek(time??Math.max(0,patch.arrival-4),1);
    roomView(patch.grid);
  }
  function options(){
    button('Watch doors close',()=>jump('gate-E'));
    const here=room();
    if(here&&find(here.id))button('Watch this room flood',()=>jump(here.id)).className='endFlood';
    if(mail){
      button('Mail stair · now',()=>jump('mail',sim.seconds));
      button('Mail stair · first spill',()=>jump('mail'));
    }
  }
  function sequence(){
    open('Whole ship   /   '+name,'Flooding sequence');
    add('p','Times run from impact. Watch a door at 1× or jump to a calculated spill. The bridge release takes 25–30 seconds to close the lower doors. The model uses 27.5 seconds.');
    if(key==='ship')add('p','Crew reopened the route to boiler room 4 and the aft tunnels. The order of work follows testimony. Individual winding times, hand closures and later float releases are estimates.');
    const rows=add('div','');rows.className='shipEvents';
    function entry(t,title,action){
      const b=button('',action??(()=>{seek(t);$('modal').close();}),rows);
      add('b',clock(t),b);add('span',title,b);
      if(t<=sim.seconds)b.className='elapsed';
    }
    entry(0,'Damage on the starboard side · '+run.holes.map(o=>o.zone.b.name).join(', '));
    const events=run.events.slice();
    events.push({time:0,text:'12 tank-top doors descend · Watch from boiler room 6',action:()=>jump('gate-E')},
      {time:0,text:'Same door from boiler room 5 · Watch the water come through',action:()=>jump('gate-E-aft')},
      {time:dropTime,text:'Lower doors seated at 27.5 s · Watch at E',action:()=>jump('gate-E',dropTime)});
    if(key==='ship'){
      events.push({time:900,text:'Hand closures on E and F · estimated start'},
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
    add('p','The damage distribution, flow restrictions and starting stability are estimates. The clock is a simulation result. Large angles, structural failure and breakup are outside this model.');
  }
  let prev;
  function advance(dt,p){
    if(dt)sim.seek(sim.seconds+dt);
    const depth=update(p),f=sim.pose;
    const walking=view.state.mode==='walk';
    $('waterDepth').textContent=tonnes(f.v)+' aboard';
    const door=walking&&run.gates.find(g=>p.d===g.d&&Math.abs(p.x-g.x)<4&&Math.abs(p.y-g.y)<1.25);
    const gap=door&&clearFraction(door,sim.seconds);
    const status=door?'WT '+door.ref+' · '+(gap===0?'shut':gap===1?'open':Math.round(100*gap)+'% open')+' · ':'';
    $('waterRate').textContent=walking?status+Math.round(depth*100)+' cm at feet':
      view.state.mode==='slice'?'Wet floor map':(f.rate*rho).toFixed(1)+' t/s';
    $('waterProfile').hidden=view.state.mode==='outside';
    $('waterJump').hidden=!mail;
    if(prev===f)return;
    prev=f;
    if(document.activeElement!==slider)slider.value=sim.seconds;
    slider.setAttribute('aria-valuetext',clock(f.time));
    $('waterTime').textContent=clock(f.time);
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
  return {key,whole:true,grid,sim,surface,advance,sequence,jump,options,permits,end:run.end,name,hasMail:!!mail};
}
