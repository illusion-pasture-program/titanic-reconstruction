import {berthCount} from '../ship/furniture.js';
import {furnishedFirst} from './stateroom.js';
import {floorTitle} from './places.js';
import {levels} from '../ship/envelope.js';

export const highlights=['grand-A','bridge','boat','dome','a-lounge','b-restaurant','b-cafe','cabin-b-51','bow','stern'];
const tour=[
  'bridge','boat','dome','gymnasium','boat-marconi','boat-silent','boat-wireless-bedroom','boat-captain-sitting','grand-A','a-lounge','a-reading',
  'a-smoke','a-palm-port','cabin-a-36','b-restaurant','b-cafe','b-reception','cabin-b-51',
  'b-starboard-private-promenade-by-b51-b53-b55','cabin-b-54','b-second-smoke','c-library','c-purser-s-office','c-enquiry-office','cabin-c-55','cabin-c-57','c-3general','d-reception','d-dining','cabin-d-20','d-galley','d-second','d-hospital-iso','d2-p-wing2','d3-saloon','d3-promenade','d-watch-p','scotland-road','f-swimming','f-turkish-cooling','f-third-dining-forward','gallery','g-squash','g-post-office','orlop-switchboard','electrical-engine-room','turbine-engine-room','reciprocating-engine-room','boiler-room-2','boiler-room-6','tank-firemen-tunnel','fire-spiral-port-D','fidley-1','cargo-3','foremast','bow','ladder','lookout','stern','docking'
];
const named=new Set(tour);
const normalize=t=>String(t).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'');
export function findPlaces(list,search='',d='',type=''){
  const terms=search.trim().split(/\s+/).map(normalize).filter(Boolean);
  const hits=list.filter(t=>{
    if(d&&t.d!==d&&t.to!==d)return false;
    if(type==='highlights'&&!named.has(t.id))return false;
    if(type==='cabins'&&!t.room?.berths)return false;
    if(type==='rooms'&&!t.room)return false;
    if(type==='stairs'&&!t.climb&&!t.spiral&&!t.winder&&!t.fidley)return false;
    if(type==='deck'&&(t.spiral||t.winder||t.fidley||t.climb||t.room))return false;
    const text=normalize([t.name,t.id,t.room?.purpose,floorTitle(t.d),t.group].join(' '));
    return terms.every(k=>text.includes(k));
  });
  const score=t=>{
    if(terms.join('')===normalize(t.name.replace(/^Cabin /,'')))return -9;
    if(terms.join('')===normalize(t.name))return -8;
    if(terms.length&&normalize(t.name.replace(/^Cabin /,'')).startsWith(terms.join('')))return -7;
    if(named.has(t.id))return 1+tour.indexOf(t.id);
    return 100;
  };
  return hits.sort((a,b)=>score(a)-score(b));
}

export function directory({list,visit,add,button,onFoot,from}){
  let walk=false;
  const select=t=>walk?onFoot(t):visit(t);
  if(onFoot){
    const row=add('div','');row.className='travel';
    const instant=button('Go instantly',()=>toggle(false),row);
    const follow=button('Walk there',()=>toggle(true),row);
    const desc=add('span','',row);
    function toggle(on){
      walk=on;
      instant.setAttribute('aria-pressed',!on);follow.setAttribute('aria-pressed',on);
      desc.textContent=on?'Starting from '+from+' · continuous routes only':'Choose how to reach a place';
    }
    toggle(false);
  }
  const top=add('div','');top.className='filters';
  const search=add('input','',top);
  search.type='search';search.placeholder='Search B51, restaurant, stair…';
  search.setAttribute('aria-label','Search places');
  const level=add('select','',top),kind=add('select','',top);
  level.setAttribute('aria-label','Filter deck');kind.setAttribute('aria-label','Filter kind');
  level.add(new Option('All decks',''));
  for(const d of levels.slice().reverse())level.add(new Option(floorTitle(d),d));
  for(const [id,title] of [['','All places'],['highlights','Highlights'],['cabins','Cabins'],['stairs','Stairs'],['rooms','All rooms'],['deck','On deck']])
    kind.add(new Option(title,id));
  const count=add('div','');count.className='placeTotal';count.setAttribute('role','status');
  const results=add('div','');results.className='directory';
  let hits=[];
  const render=()=>{
    hits=findPlaces(list,search.value,level.value,kind.value);
    count.textContent=hits.length===1?'1 destination':hits.length+' destinations';
    const sections=new Map(),matches=!!search.value.trim();
    for(const t of hits){
      const title=matches?'Matches':named.has(t.id)?'Highlights':t.group;
      if(!sections.has(title))sections.set(title,[]);
      sections.get(title).push(t);
    }
    results.replaceChildren();results.scrollTop=0;
    for(const [group,entries] of sections){
      const block=add('section','',results);
      add('h3',group,block);
      const g=add('div','',block);g.className='grid';
      for(const t of entries){
        const b=button(t.name,()=>select(t),g);
        const side=Math.abs(t.room?.y??t.p.y)<.2?'Centre':(t.room?.y??t.p.y)>0?'Port':'Starboard';
        add('span',floorTitle(t.d)+(t.to?' → '+floorTitle(t.to):'')+' · '+side,b);
      }
    }
    if(!hits.length)add('p','No places match. Try another deck or a shorter search.',results);
  };
  level.onchange=kind.onchange=search.oninput=render;
  search.onkeydown=e=>{if(e.key==='Enter'&&hits.length)select(hits[0]);};
  render();search.focus();
}

const label={
  ironPost:'Iron stanchion',spindle:'Spindle chair',refectory9:'Long table for 18',refectory11:'Long table for 22',
  singleRack:'Single tubular berth',cot:'Six-foot bunk pair',sofaBerth:'Sofa berth',steerage:'Tubular bunk pair',pair:'Table for two',trio:'Table for three',four:'Small four-seat table',fourCross:'Square table for four',
  fourEnd:'Four-seat table',five:'Table for five',fiveEnd:'Five-seat table',six:'Table for six',sixSide:'Six-seat table',
  eight:'Table for eight',ring8:'Round table for eight',oval10:'Oval table for ten',oval12:'Oval table for twelve',
  range9:'Range with nine ovens',range10:'Range with ten ovens',boilerPot:'Cooking boiler',block:'Chopping block',
  service5:'Ten-place table',service6:'Twelve-place table',serviceHead:'Thirteen-place table',service7:'Fourteen-place table',
  service8:'Sixteen-place table',service10:'Twenty-place table',swivel:'Revolving chair',worktop:'Serving table',
  bathScreens:'Folding privacy screens',divan:'Bolstered couch',sling:'Canvas chair',damascus:'Damascus table',
  toiletTable:'Dressing table',salonChair:'Armchair',suiteSideChair:'Side chair',suiteSofa:'Settee',suiteBench:'Upholstered bench',salonStand:'Lamp table',
  host:'Dining chair',fluted:'Fluted column',
  saloon:'Upholstered chair',cane:'Cane chair',low:'Low table',round:'Round table',posy:'Flower stand',
  tea:'Tea table',settle:'Timber bench',silk:'Settee',cafe:'Café table',rose:'Dining chair',
  carmine:'Carmine chair',morocco:'Green leather chair',cards:'Card table',bunk:'Bunk pair',pullman:'Bed and folded Pullman upper',
  cover2:'Two-seat table',cover3:'Three-seat table',cover4:'Four-seat table',cover5:'Five-seat table',
  cover6:'Six-seat table',square4:'Rectangular table',wash:'Washstand',pier:'Column',wc:'WC',
  writing:'Writing desk',hearth:'Fireplace',pantry:'Pantry cabinet',books:'Bookcase'
};
export function describeRoom({plan,r,button,add,show}){
  const openings=plan.openings.filter(o=>o.shared?.includes(r.id));
  const doors=openings.filter(q=>q.type==='door');
  const change=plan.comparisons?.find(q=>q.id===r.id);
  const info=add('div','');info.className='facts';
  for(const [k,v] of [['Use',r.purpose],['Overall',r.w.toFixed(2)+' × '+r.h.toFixed(2)+' m'],['Berths',r.berths],
    ['Openings',r.zone?null:doors.length+' doors · '+(openings.length-doors.length)+' windows']]){
    if(!v)continue;
    const cell=add('div','',info);add('small',k,cell);add('div',String(v),cell);
  }
  if(r.berths&&r.furnishings){
    const fitted=berthCount(r);
    if(fitted!==r.berths)add('p',fitted+' of '+r.berths+' sleeping places fit the current room. Remaining berths unresolved.');
  }
  if(r.note)add('p',r.note);
  const row=add('div','');row.className='mapbar';
  button('Locate on plan',()=>show(''),row);
  if(['turbine-engine-room','reciprocating-engine-room'].includes(r.id))button('Plate VIII · engines',()=>show('plant'),row);
  if(['boiler-room-1','boiler-room-2'].includes(r.id))button('Plate VI · boilers',()=>show('br12'),row);
  if(r.d==='B'&&r.x>61.5&&r.x<202)
    button('1912 furnished plan',()=>show(r.x<139?'aft':'fore'),row);
  if(r.id==='d-dining'||r.id==='d-reception')
    button('Fig. 76 · setting plan',()=>show('fig76'),row);
  if(['boat','A','B','C'].includes(r.d))
    button('NARA',()=>show('nara-'+r.d.toLowerCase()),row);
  button('1911',()=>show(r.d),row);
  if(r.furnishings?.length){
    add('h3','Proposed furnishings');
    const items=new Map();
    for(const q of r.furnishings){
      const key=q.upper?'pullman':q.kind;
      items.set(key,(items.get(key)??0)+1);
    }
    const table=add('div','');table.className='pieces';
    for(const [k,n] of items){
      const text=label[k]??k[0].toUpperCase()+k.slice(1);
      add('span',(n>1?n+' × ':'')+text,table);
    }
    const refs=[...new Set((r.arrangement??[]).map(t=>t.source))];
    if(refs.length)add('p',refs.join(' · '));
  }
  add('h3','Evidence and limits');
  if(r.source)add('p',r.source);
  if(furnishedFirst(r)){
    add('p','The Shipbuilder, 1911. The single and three-berth illustrations inform the pale wall panels, spindles and bedding. These are shared examples. The individual cabin finish and colours are inferred.');
    if(r.furnishings?.some(q=>q.upper))
      add('p','White Star plan and the A-37 photographs. The second berth is folded up against the partition. Its full sleeping capacity is retained.');
    const row=add('div','');row.className='mapbar';
    for(const n of [108,109]){
      const a=add('a','Fig. '+n+' ↗',row);
      a.href='./evidence/magazine/figures/p0289_fig_'+n+'.jpg';a.target='_blank';
    }
  }
  if(plan.drive&&r.id.includes('engine-room')){
    for(const t of plan.drive.comparisons.filter(t=>t.gear.x>=r.a&&t.gear.x<=r.b)){
      const [x,y]=t.errors;
      add('p',t.gear.id+' · Plate V centre differs from VIII by '+Math.round(Math.abs(x)*100)+' cm along the ship and '+Math.round(Math.abs(y)*100)+' cm across.');
    }
  }
  if(r.sidelights?.length){
    const row=r.sidelights,photos=row.some(t=>t.photoU!=null);
    const remark=r.d==='E'&&row.some(t=>t.id.startsWith('E-light-'))&&!photos?'White Star Line passenger plan.':r.banks&&photos?'Starboard groups checked in the 1912 photo. Port repetition inferred.':r.shellSide>0?'Port arrangement inferred.':photos?'Starboard group checked against Stuart’s 1912 photograph.':'From the 1911 elevation.';
    add('p',row.length+' shell opening'+(row.length===1?'':'s')+' · '+remark);
    const errors=row.filter(t=>t.comparison&&!t.comparison.control).map(t=>Math.abs(t.comparison.delta));
    if(errors.length)add('p','Largest difference from photo projection · '+Math.round(Math.max(...errors)*100)+' cm. Position within the room is inferred.');
  }
  if(change){
    const largest=change.axis.findIndex(t=>Math.abs(t)===change.max);
    const msg=['aft','forward','starboard','port'][largest];
    add('p','Largest change from the earlier outline · '+Math.round(change.max*100)+' cm at the '+msg+' edge. This compares overall extents. Use Earlier trace on the source sheet to inspect the outline.');
  }
  const omitted=plan.outfit?.conflicts.filter(t=>t.path.split('/')[1]===r.id)??[];
  if(omitted.length)add('p','Omitted for clearance · '+omitted.map(t=>label[t.mark?.kind]??t.path.split('/').at(-1).split('-')[0]).join(', '));
  const n=doors.filter(t=>t.status!=='symbol').length;
  if(doors.length)add('p',(doors.length-n)+' of '+doors.length+' door openings follow drawing symbols. Other openings, finishes and furniture details are interpretations.');
}
