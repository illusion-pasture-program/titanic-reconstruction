import {bunkSize,suiteTypes,upperBerth} from './suiteBedrooms.js';
import {gymSizes} from './gymnasium.js';
import {periodRooms,periodPiece} from './periodRooms.js';
import {postSizes} from './postOffice.js';
import {rackPlan} from './racks.js';
import {thirdSizes} from './thirdSaloon.js';
import {spaSizes} from './baths.js';
import {storeSizes} from './lowerStores.js';
import {lengths} from './secondSaloon.js';
import {banquetSizes} from './tableService.js';
import {fitArrangement} from './arrangement.js';
import {LayoutConflict} from './relativeLayout.js';
import {inside,axisPoint,edges} from './partitions.js';
import {rectangle} from './paperRegions.js';

// Fixed envelopes of reconstructed pieces, metres. An entry may represent
// an assembly (a writing desk with its chair). Long direction is X, front
// points toward +Y. The envelope stays a child of the room even when the
// choice of wall changes. These sizes are design estimates, not scan ties.
export const sizes={
  deckFan:[1.19,1.816,4.054],
  stowedChair:[.568,.691,1.065],deckSettee:[2.415,.633,.97],boatWinch:[1.225,1.813,1.287],
  controller:[1.363,.938,1.548],feeder:[.517,.427,2.147],
  cable:[1.231,.807,.674],strongbox:[.831,.677,1.446],bottles:[1.48,.518,1.846],
  ...spaSizes,...postSizes,
  ...storeSizes,
  ...thirdSizes,...banquetSizes,...lengths,swivel:[.46,.444,.922],fluted:[.32,.32,2.1],host:[.472,.456,.918],piano:[1.446,1.653,.997],
  range10:[24*.3048,1.842,2.367],range9:[24*.3048,1.842,2.367],
  grill:[1.442,.812,1.527],roaster:[1.619,.87,1.663],boilerPot:[.948,.934,1.449],
  basket:[.849,.683,.737],block:[1.45,.78,.824],worktop:[2.364,.802,.966],sink:[1.774,.84,1.311],fuel:[1.337,1.221,1.127],
  dynamo:[1.887,1.252,1.522],oven:[1.622,1.216,1.968],
  staffTable:[2.31,.742,.8],cover2:[.794,.548,1.245],cover3:[.625,.625,1.245],cover4:[.896,.896,1.245],
  round:[1.272,1.272,.812],cover5:[.906,.906,1.245],cover6:[.948,.948,1.245],square4:[1.24,.932,1.245],rose:[.513,.517,.929],
  carmine:[.582,.553,.936],silk:[1.512,.611,1.031],buffet:[1.562,.606,2.296],
  pier:[.365,.365,2.055],posy:[.334,.334,1.346],morocco:[.621,.582,.935],settle:[1.923,.611,.992],cafe:[.878,.846,.786],
  palmChair:[.553,.514,.812],palmSofa:[1.47,.59,.98],palmTea:[.595,.595,.842],
  parlourHearth:[2.38,.618,2.5],parlourTable:[1.295,1.295,.828],shieldChair:[.582,.553,.936],
  cafeRound:[.921,.921,.786],wickerSide:[.48,.492,.927],wickerArm:[.592,.535,.927],
  cafeStand:[1.77,.691,1.108],promTable:[1.12,.737,.773],recliner:[.615,1.457,.971],
  saloon:[.594,.588,.91],sofaBerth:[1.945,.695,.98],sofa:[1.47,.59,.98],cane:[.486,.476,.935],tea:[.595,.595,.842],
  cards:[.68,.68,.784],oval:[1.28,.825,.79],low:[.918,.46,.71],
  hearth:[2.38,.618,2.5],books:[1.51,.413,2.27],writing:[1.51,.685,1.132],
  cot:[6*.3048,2*.3048,1.97],steerage:[1.905,.62,1.97],singleRack:[1.905,.62,.921],
  bedstead:[1.97,4*.3048,1.08],bed:[1.97,.84,1.08],bunk:bunkSize,berth:[1.94,.72,1.06],
  wardrobe:[.79,.52,1.98],wash:[.65,.48,1.65],desk:[1.32,.97,1.19],
  cabinet:[1.09,.51,1.17],settee:[1.73,.71,.98],armchair:[.7,.7,.98],
  table:[.71,.65,.84],dining:[2.34,1.88,1.02],mess:[2.68,1.78,.92],
  dresser:[.94,.326,1.638],
  wc:[.48,.74,.88],bath:[1.62,.66,.74],pantry:[1.24,.55,1.94],
  chart:[1.59,.85,1.24],apparatus:[1.33,.7,1.79],
  ...gymSizes,...suiteTypes,plant:[.64,.64,1.63],tank:[1.92,1.47,2],
  ventilator:[1.54,1.43,1.79],shelves:[1.24,.5,1.81],deckchairs:[1.88,.66,1.46]
};
const rad=Math.PI/2;
const insideBox=(x,y,t,e=0)=>x>t.a-e&&x<t.b+e&&y>t.lo-e&&y<t.hi+e;
export const overlaps=(p,q,gap=.025)=>p.a<q.b+gap&&p.b>q.a-gap&&p.lo<q.hi+gap&&p.hi>q.lo-gap;
const at=(x,y,w,h)=>({x,y,w,h,a:x-w/2,b:x+w/2,lo:y-h/2,hi:y+h/2});
const sides=['starboard','fore','port','aft'];
export function furnitureBox(room,kind,rule={}){
  const spec=sizes[kind];
  if(!spec)throw Error('Missing furniture dimensions for '+kind);
  const [length,breadth,height]=spec;
  // Use the main rectangle of a cabin with a narrow extension for
  // placement. Collision and reachability still use the entire outline.
  if(room.layout)room={...room,...room.layout,w:room.layout.b-room.layout.a,h:room.layout.hi-room.layout.lo};
  const i=rule.side?sides.indexOf(rule.side):rule.turn??0;
  if(!Number.isInteger(i)||i<0||i>3)throw Error('Invalid furniture orientation');
  const w=i%2?breadth:length,h=i%2?length:breadth;
  const inset=rule.inset??.09;
  let x=room.a+(rule.u??.5)*room.w,y=room.lo+(rule.v??.5)*room.h;
  if(rule.side){
    const f=rule.fraction??.5;
    x=room.a+inset+w/2+(room.w-2*inset-w)*(i%2?i===1?1:0:f);
    y=room.lo+inset+h/2+(room.h-2*inset-h)*(i%2?f:i===2?1:0);
  }
  const box=at(x,y,w,h);
  return {...box,height,length,breadth,kind,parent:room.id,angle:i*rad,d:room.d,
    ring:rectangle(box),rule,status:'inferred'};
}

function* suggestions(r,req){
  if(req.fixed){yield req.fixed;return;}
  const s=req.side,order=s?[s,...sides.filter(k=>k!==s)]:sides;
  for(const f of req.fractions??[0,1,.5,.25,.75]){
    for(const side of order)yield {side,fraction:f,inset:req.inset};
  }
}

// A clear threshold alone is insufficient. In a room with multiple doors
// require a continuous path of full body width between all the approach
// points. The grid models a square and is conservative at outside corners.
function connected(r,items,approaches){
  if(approaches.length<2)return true;
  const xs=new Set(),ys=new Set(),pad=.281;
  for(const g of approaches){xs.add(g[0]);ys.add(g[1]);}
  for(const q of items){
    xs.add(q.a-pad);xs.add(q.b+pad);ys.add(q.lo-pad);ys.add(q.hi+pad);
  }
  const sorted=s=>[...s].sort((a,b)=>a-b);
  const u=sorted(xs),v=sorted(ys),k=u.length;
  const targets=approaches.map(([x,y])=>v.indexOf(y)*k+u.indexOf(x));
  const seen=new Set([targets[0]]),todo=[targets[0]];
  while(todo.length){
    const i=todo.pop(),a=i%k,b=Math.floor(i/k);
    for(const [x,y] of [[a-1,b],[a+1,b],[a,b-1],[a,b+1]]){
      if(x<0||x>=k||y<0||y>=v.length)continue;
      const j=y*k+x;
      if(seen.has(j)||!insideBox(u[x],v[y],r,-.211))continue;
      const edge=at((u[x]+u[a])/2,(v[y]+v[b])/2,Math.abs(u[x]-u[a]),Math.abs(v[y]-v[b]));
      if(items.some(t=>overlaps(t,edge,.27)))continue;
      seen.add(j);todo.push(j);
    }
  }
  return targets.every(i=>seen.has(i));
}

export function furnishing(r,openings,requests,{avoid=[],clearance=r.rise??2.3,strict=false}={}){
  const doors=[],windows=[...(r.shellGlass??[])],approach=[],items=[],conflicts=[];
  const rect=r.ring.length===4&&r.ring.every(([x,y])=>(x===r.a||x===r.b)&&(y===r.hi||y===r.lo));
  // A recessed entrance can lie inside a room's bounding box. The
  // connecting path and the furniture must both respect the return.
  const walls=[];
  if(!rect)for(const [[a,b],[x,y]] of edges(r.ring)){
    if(a===x&&a!==r.a&&a!==r.b||b===y&&b!==r.lo&&b!==r.hi)
      walls.push(at((x+a)/2,(y+b)/2,Math.abs(x-a),Math.abs(y-b)));
  }
  const barriers=walls.concat(avoid);
  for(const o of openings){
    if(!o.axis)continue;
    const [x,y]=axisPoint(o.axis,o.centre,o.k);
    if(!insideBox(x,y,r,.1))continue;
    const xRun=o.axis==='X';
    if(o.type==='door'){
      const w=Math.max(.44,o.width-.1);
      doors.push(at(x,y,xRun?w:1.17,xRun?1.17:w));
      if(!rect){
        for(const s of [1,-1]){
          const point=xRun?[x,y+s*.34]:[x+s*.34,y];
          if(inside(point,r.ring))approach.push(point);
        }
        continue;
      }
      const sense=o.owner.parent===r.id?-1:1;
      const a=xRun?x:x+Math.sign((sense<0?o.owner.x:r.x)-x)*.34*sense;
      const b=xRun?y+Math.sign((sense<0?o.owner.y:r.y)-y)*.34*sense:y;
      if(insideBox(a,b,r,-.205))approach.push([a,b]);
    }else windows.push({...at(x,y,xRun?o.width:.31,xRun?.31:o.width),sill:o.sill});
  }
  const reason=(q,checkRoute=true)=>{
    if(q.a<r.a+.05||q.b>r.b-.05)return ['X','Outside room'];
    if(q.lo<r.lo+.05||q.hi>r.hi-.05)return ['Y','Outside room'];
    if(q.height+.12>clearance)return ['Z','Above ceiling'];
    if(!rect&&!q.ring.every(p=>inside(p,r.ring)))return ['XY','Outside outline'];
    if(barriers.some(p=>overlaps(q,p,.075)))return ['XY','Protected structure'];
    if(items.some(p=>overlaps(q,p)))return ['XY','Another fitting'];
    if(doors.some(p=>overlaps(q,p)))return ['XY','Door approach'];
    if(windows.some(p=>p.sill+.08<q.height&&overlaps(q,p)))return ['XY','Covers glass'];
    const fixed=[...items,q],points=approach.slice();
    if(r.w*r.h<42){
      for(const piece of fixed){
        if(['plant','ventilator','tank','table','deckchairs'].includes(piece.kind))continue;
        const x=piece.x-Math.sin(piece.angle)*(piece.breadth/2+.28);
        const y=piece.y+Math.cos(piece.angle)*(piece.breadth/2+.28);
        if(!insideBox(x,y,r,-.212)||fixed.some(t=>insideBox(x,y,t,.27))||barriers.some(t=>insideBox(x,y,t,.21)))
          return ['XY','No approach to '+piece.kind];
        points.push([x,y]);
      }
    }
    if(checkRoute&&!connected(r,[...fixed,...barriers],points))return ['XY','Through passage'];
    return null;
  };
  const options=requests.map((v,i)=>{
    const req=typeof v==='string'?{kind:v}:v;
    const path=r.d+'/'+r.id+'/'+req.kind+'-'+(i+1);
    return {req,path,choices:Array.from(suggestions(r,req),rule=>({...furnitureBox(r,req.kind,rule),id:path}))};
  });
  // Keep the order significant. For a small cabin, try a second
  // arrangement before omitting its writing desk or a washstand.
  let best=[],budget=r.d==='boat'&&requests.length<=4?380:requests.length*23;
  function search(i){
    if(items.length>best.length)best=items.slice();
    if(i>=options.length||budget<=0||best.length===options.length)return;
    for(const q of options[i].choices){
      if(--budget<0)return;
      if(reason(q))continue;
      items.push(q);
      search(i+1);
      items.pop();
      if(best.length===options.length)return;
    }
  }
  search(0);
  items.push(...best);
  for(let i=best.length;i<options.length;i++){
    const {req,path,choices}=options[i];
    let conflict;
    for(const q of choices){
      conflict=reason(q);
      if(!conflict){items.push(q);break;}
    }
    if(conflict){
      const [axis,why]=conflict;
      conflicts.push({path,axis,reason:why});
    }
  }
  // Keep all requests already satisfied. In an incomplete cabin the
  // longest pieces can exhaust the short ordered trial before a wash
  // stand ever moves. Branch on the most constrained remaining item,
  // keeping only proposals that can still serve every fitting front.
  if(conflicts.length&&/stateroom/.test(r.purpose)&&r.w*r.h<42&&options.length<=7){
    const saved=items.splice(0);
    const used=new Set(saved.map(q=>q.id));
    const candidates=options.map(o=>{
      const before=saved.find(t=>t.id===o.path);
      const pool=o.choices.slice();
      if(!o.req.fixed&&!o.req.fractions){
        for(const rule of suggestions(r,{...o.req,fractions:[.125,.375,.625,.875]}))
          pool.push({...furnitureBox(r,o.req.kind,rule),id:o.path});
      }
      const choices=pool.filter(q=>!reason(q,false));
      if(before)choices.sort((a,b)=>Number(b===before)-Number(a===before));
      return {...o,choices};
    });
    const mandatory=candidates.filter(o=>used.has(o.path));
    const possible=candidates.filter(o=>!used.has(o.path)&&o.choices.length);
    // Reject new placements across either jamb even when the closed
    // panel and the centre of the doorway would have enough room.
    const safe=q=>!doors.some(p=>overlaps(q,p,.151));
    const front=q=>[q.x-Math.sin(q.angle)*(q.breadth/2+.28),q.y+Math.cos(q.angle)*(q.breadth/2+.28)];
    const fits=(q,p)=>!overlaps(q,p)&&!insideBox(...front(p),q,.27)&&!insideBox(...front(q),p,.27);
    function arrange(work){
      if(--budget<0)return false;
      work.sort((a,b)=>a.length-b.length);
      const [first,...tail]=work;
      for(const q of first){
        if(!tail.length){
          if(--budget<0)return false;
          if(reason(q))continue;
          items.push(q);return true;
        }
        const next=[];
        for(const set of tail){
          const kept=set.filter(p=>fits(q,p));
          if(!kept.length)break;
          next.push(kept);
        }
        if(next.length!==tail.length)continue;
        items.push(q);
        if(arrange(next))return true;
        items.pop();
        if(budget<=0)return false;
      }
      return false;
    }
    for(const opt of possible){
      budget=185;
      const attempt=mandatory.concat(opt).map(o=>o.choices.filter(safe));
      if(attempt.every(set=>set.length)&&arrange(attempt)){
        saved.splice(0,saved.length,...items);
        mandatory.push(opt);
        conflicts.splice(conflicts.findIndex(t=>t.path===opt.path),1);
        items.length=0;
      }
    }
    for(const o of options){
      const q=saved.find(t=>t.id===o.path);
      if(q)items.push(q);
    }
    for(const c of conflicts.slice()){
      const o=candidates.find(o=>o.path===c.path);
      const q=o.choices.find(q=>safe(q)&&!reason(q));
      if(q){
        items.push(q);conflicts.splice(conflicts.indexOf(c),1);
      }else if(o.choices.length)[c.axis,c.reason]=reason(o.choices.at(-1))??['XY','Door swing allowance'];
    }
  }
  for(const c of conflicts)if(strict||options.find(o=>o.path===c.path).req.required)
    throw new LayoutConflict(c.path,c.axis,c.reason);
  return {items,conflicts};
}

const atPoint=(kind,u,v,turn=0)=>({kind,fixed:{u,v,turn}});
const nearWall=(kind,side,fractions)=>({kind,side,fractions});
const sleeping=['bed','wash','wardrobe','desk'];
const social=[nearWall('settee','aft'),nearWall('settee','fore'),'table','armchair','armchair'];
const boatContents={
  'boat-captain-bedroom':['bed','wash','wardrobe','cabinet'],
  'boat-captain-sitting':[nearWall('desk','fore',[.5,0]),nearWall('settee','port',[.55,1]),'armchair','table','cabinet','plant'],
  'boat-captain-bathroom':['bath','wash','wc'],
  'boat-officers-smoking':social,'engineers-smoking':social,
  'boat-wireless-bedroom':['bunk','wash','wardrobe'],
  'boat-stewards-room':['bunk','wash','wardrobe'],
  'boat-navigating-room':['chart','cabinet'],
  'boat-chart':['chart','desk','shelves'],
  'boat-pilot':['berth','cabinet'],
  'boat-officers-lavatory':['wash','wash'],
  'boat-officers-bath':[nearWall('bath','starboard')],
  'officers-mess':[atPoint('mess',.61,.5),'cabinet'],
  'after-tank':['tank'],'port-tank':['tank','tank','tank'],
  'fan-flat':['ventilator'],'fan-forward':['ventilator','ventilator'],
  'deck-store':['deckchairs'],'deck-chairs':['deckchairs'],'games-store':['shelves','shelves']
};
export function contents(r){
  if(r.contents)return r.contents;
  if(r.d==='boat'&&boatContents[r.id])return boatContents[r.id];
  switch(r.purpose){
    case 'officer’s sleeping cabin':return r.w<1.65?['berth','wash']:sleeping;
    case 'unnumbered stateroom':return ['berth','wash','wardrobe'];
    case 'water closet':return ['wc'];
    case 'bathroom':return ['bath','wash'];
    case 'pantry':return ['pantry','cabinet'];
    default:return [];
  }
}

const capacity={bed:1,berth:1,bedstead:1,sofaBerth:1,bunk:2,cot:2,steerage:2,singleRack:1};
export function berthCount(r){
  return (r.furnishings??[]).reduce((n,q)=>n+(capacity[q.kind]??0),0);
}
export function outfit(plan,clearance){
  periodRooms(plan);
  const items=[],conflicts=[];
  for(const r of plan.rooms){
    if(r.racks){
      const count=rackPlan(r,plan,sizes);
      if(count<r.racks)conflicts.push({path:r.d+'/'+r.id+'/steerage',axis:'XY',reason:'No full aisle for '+(r.racks-count)+' racks'});
    }
    const requests=contents(r);
    if(!requests.length&&!r.arrangement)continue;
    const options={avoid:r.avoid,clearance:clearance?.(r)};
    const fit=r.arrangement?fitArrangement(r,plan,r.fittingSizes?{...sizes,...r.fittingSizes}:sizes,options.clearance):furnishing(r,plan.openings,requests,options);
    r.furnishings=fit.items;
    for(const q of fit.items)if(q.kind==='bunk'){
      const upper=upperBerth(r,q,plan.openings);
      if(upper)q.upper=upper;
    }
    if(r.period)for(const q of fit.items)q.periodPiece=periodPiece(r,q);
    items.push(...fit.items);conflicts.push(...fit.conflicts);
  }
  return {items,conflicts};
}
