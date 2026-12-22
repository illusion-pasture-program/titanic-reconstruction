import {berthCount} from '../ship/furniture.js';
import {levels} from '../ship/envelope.js';
import {floorTitle} from './places.js';
import {describeRoom} from './directory.js';
import {flights} from './flights.js';

const sum=(list,fn)=>list.reduce((n,t)=>n+fn(t),0);
const format=n=>n.toLocaleString('en-US');
const filters=[
  ['spaces','Spaces','Every space has a recorded use. Select one to see its evidence or visit it.'],
  ['isolated','Separate routes','Direct visits are available. No walk from the A deck Grand Staircase has been established.'],
  ['missing','Rooms short of berths','These layouts do not yet fit all the places read from the drawings.'],
  ['blocked','Door swings','Neither tested hinge gave enough clearance. These openings have no moving leaf.'],
  ['omitted','Rooms with omissions','The current layout omits these proposed fittings for clearance.']
];

// No stored totals or sign-off fields. Join the working assembly to the
// current routing index so stale geometry cannot appear as checked here.
export function inventory(model,list,graph){
  const routes=graph.search(list.find(t=>t.id==='grand-A').p);
  const targets=new Map(list.map(t=>[t.id,t]));
  const isolated=list.filter(t=>!routes.reaches(t.p));
  const rows=levels.slice().reverse().map(d=>{
    const plan=model.houses[d];
    const spaces=plan.rooms.map(room=>({room,stop:targets.get(room.id),title:room.name,
      summary:room.purpose,fit:room.berths?berthCount(room):0,asked:room.berths??0}));
    const index=new Map(spaces.map(t=>[t.room.id,t]));
    const omitted=new Map();
    for(const conflict of plan.outfit.conflicts){
      const id=conflict.path.split('/')[1];
      if(!omitted.has(id))omitted.set(id,[]);
      omitted.get(id).push(conflict);
    }
    return {d,plan,spaces,
      furniture:plan.outfit.items.length,fitted:spaces.filter(t=>t.room.furnishings?.length).length,
      places:sum(spaces,t=>t.asked),berths:sum(spaces,t=>t.fit),
      isolated:isolated.filter(t=>t.d===d).map(stop=>({room:stop.room,stop,title:stop.name,summary:stop.room?.purpose??stop.group})),
      missing:spaces.filter(t=>t.fit<t.asked).map(t=>({...t,summary:t.fit+' of '+t.asked+' sleeping places fitted'})),
      blocked:plan.joinery.unresolved.map(t=>({...index.get(t.id),summary:t.o.side+' · '+[...new Set(t.hits)].join(' / ')})),
      omitted:[...omitted].map(([id,conflicts])=>({...index.get(id),title:plan.ids.get(id)?.name??id,summary:conflicts.map(t=>t.mark?.kind??t.path.split('/').at(-1)).join(' · ')}))};
  });
  const total=fn=>sum(rows,fn);
  return {rows,isolated,reachable:list.length-isolated.length,places:list.length,
    spaces:total(q=>q.spaces.length),fitted:total(q=>q.fitted),items:total(q=>q.furniture),
    held:total(q=>q.plan.outfit.conflicts.length),asked:total(q=>q.places),fit:total(q=>q.berths),
    locks:total(q=>q.blocked.length),flightCount:sum(flights(model),t=>t.flights.length),
    omitted:total(q=>q.omitted.length),missing:total(q=>q.missing.length)};
}

export function shipLog({data,model,add,button,visit,locate,initial}){
  const stat=add('div','');stat.className='logStats';
  for(const [key,value] of [['Spaces with a purpose',format(data.spaces)],['With fittings',format(data.fitted)],
    ['Fitting groups',format(data.items)],['Berths fitted',format(data.fit)+' / '+format(data.asked)],
    ['Reachable from Grand A',format(data.reachable)+' / '+format(data.places)]]){
    const box=add('div','',stat);add('small',key,box);add('strong',value,box);
  }
  const log=add('div','');log.className='logView';
  const left=add('div','',log),right=add('div','',log);
  const tabs=add('div','',right);tabs.className='logTabs';
  const overview=add('div','',right);
  const table=add('div','',left);table.className='logTable';
  const list=add('div','',right);list.className='logList';
  const details=add('div','',right);details.className='logDetail';
  const info = add('details','',left);
  add('summary','What these counts mean',info);
  add('p','Spaces include rooms, open areas, machinery and stores. Fittings count groups such as a table with chairs. An equipped space can still lack details. Berths count only records with a specified capacity, including provisional alternatives. This is not a passenger manifest.',info);
  add('p',data.flightCount+' stair flights · '+format(model.ports.length)+' shell lights and box symbols · '+format(model.doors.leaves.length)+' moving door leaves. Port-side lights mostly mirror the starboard evidence. Hinges, finishes and assisted routes are provisional.',info);
  add('p','The walking test starts at the A deck Grand Staircase. It includes crew routes and ladder trials. '+format(data.held)+' proposed fittings were omitted across '+format(data.omitted)+' spaces. Figures are recomputed from this build.',info);
  const link=add('a','Read the reconstruction notes ↗',info);link.href='https://github.com/illusion-pasture-program/titanic-reconstruction/blob/main/docs/walk.md';link.target='_blank';
  let filter=filters[0],selected=data.rows.find(t=>t.d===initial)??data.rows[0];
  const controls=filters.map(t=>button(t[1],()=>{filter=t;render(true);},tabs));
  function render(refocus=false){
    const [key,,text]=filter;
    const count=q=>q[key].length;
    if(refocus&&count(selected)===0)selected=data.rows.find(q=>count(q)>0)??selected;
    for(const [i,b] of controls.entries()){
      b.setAttribute('aria-pressed',filters[i]===filter);
      b.textContent=filters[i][1]+'  '+format(sum(data.rows,q=>q[filters[i][0]].length));
    }
    table.replaceChildren();overview.replaceChildren();list.replaceChildren();details.replaceChildren();
    const header=add('div','',table);
    for(const k of ['Deck','Spaces','Equipped','Shown'])add('small',k,header);
    for(const q of data.rows){
      const row=button('',()=>{selected=q;render();},table);
      row.setAttribute('aria-pressed',q===selected);
      for(const v of [floorTitle(q.d).replace(' deck',''),q.spaces.length,q.fitted,count(q)||'–'])add('span',String(v),row);
    }
    add('p',text,overview);
    const selectedRows=selected[key];
    const h=add('div','',overview);h.className='logDeck';
    add('h3',floorTitle(selected.d)+' · '+selectedRows.length,h);
    const query=add('input','',h);query.type='search';query.placeholder='Filter this deck…';query.setAttribute('aria-label','Filter spaces on this deck');
    function show(t){
      list.hidden=true;h.hidden=true;
      details.hidden=false;details.replaceChildren();details.scrollTop=0;
      const row=add('div','',details);row.className='mapbar';
      button('← '+floorTitle(selected.d),()=>{details.hidden=true;list.hidden=false;h.hidden=false;},row);
      if(t.stop)button('Visit in 3D',()=>visit(t.stop),row).setAttribute('aria-pressed','true');
      add('h3',t.title,details);
      if(!t.room){add('p',t.summary,details);return;}
      add('small',t.room.status,details);
      if(key!=='spaces')add('p',t.summary,details);
      describeRoom({plan:selected.plan,r:t.room,add:(tag,v,parent)=>add(tag,v,parent??details),
        button,show:source=>locate(t.room,source)});
    }
    function results(){
      details.hidden=true;list.hidden=false;list.replaceChildren();
      const simplify=v=>v.toLowerCase().replace(/[\s-]/g,'');
      const hits=selectedRows.filter(t=>simplify([t.title,t.summary,t.room?.id].join(' ')).includes(simplify(query.value)));
      if(!hits.length)add('p','No matches on this deck.',list);
      for(const t of hits){
        const b=button('',()=>show(t),list);
        add('span',t.title,b);add('span',t.summary,b);
        add('span',t.stop?'Inspect →':'Plan →',b);
      }
    }
    query.oninput=results;results();list.scrollTop=0;
  }
  render();
}
