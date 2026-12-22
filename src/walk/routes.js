// Routing on the disposable two-way grid, with real approaches and
// separate edges for stairs. A failed search never grants a free jump.
import {windingPath} from './crewWindings.js';
import {traversals} from './traverse.js';
import {directions,base,cell,coords,deck,spacing,pass} from './routeGrid.js';
import {walkEdge} from './reach.js';
import {climbTitle} from './places.js';

export const distance=(p,q)=>Math.hypot(p.x-q.x,p.y-q.y,p.z-q.z);
// Exterior companionways can be steeper than the floor shortcut test.
function crosses(nav,p,q){
  return distance(nav.move(p,q.x-p.x,q.y-p.y,false),q)<.0001;
}
const weight=(a,b)=>Math.max(1,Math.round(distance(a,b)/spacing));
const add=(m,k,v)=>{if(!m.has(k))m.set(k,[]);m.get(k).push(v);};
export function network(model,nav,grid,list){
  const {mask,extra,cross}=grid;
  const links=new Map(),layers=new Map(),nodes=[],stairs=[],issues=[];
  const floorEnd=base+extra.length;
  extra.forEach(([id],k)=>add(layers,id,base+k));
  function point(n){
    if(n>=floorEnd)return nodes[n-floorEnd];
    const [id,k]=n<base?[n,0]:extra[n-base];
    const [i,j]=coords(id);
    return nav.supports(i*spacing,j*spacing,deck(id))[k];
  }
  function edge(a,b,cost=1,via=null){
    add(links,a,{to:b,cost,via});
    add(links,b,{to:a,cost,via:via&&{...via,reverse:true}});
  }
  for(const [a,b] of cross)edge(a,b);
  function anchor(p){
    nodes.push(p);return floorEnd+nodes.length-1;
  }
  function near(p){
    const targets=[];
    const push=(n,q=point(n))=>{
      if(pass(nav,p,q))targets.push({n,w:weight(p,q)});
    };
    if(p.id==='lookout')return [{n:lookout,w:1}];
    if(p.kind!=='floor'){
      for(const n of stairs){
        const q=point(n);
        if(distance(p,q)<7)push(n,q);
      }
      if(targets.length)return targets;
    }
    const x=Math.round(p.x/spacing),y=Math.round(p.y/spacing);
    for(let r=1;r<5;r++){
      for(let i=x-r;i<=x+r;i++)for(let j=y-r;j<=y+r;j++){
        if(r!==1&&i!==x-r&&i!==x+r&&j!==y-r&&j!==y+r)continue;
        const n=cell(p.d,i,j);
        if(mask[n])push(n);
        for(const s of layers.get(n)??[])push(s);
      }
      if(targets.length)break;
    }
    return targets;
  }
  function attach(p,label){
    const a=anchor(p),connections=near(p);
    for(const {n,w} of connections)edge(a,n,w);
    if(!connections.length)issues.push(label);
    return a;
  }
  const landings=[];
  for(const t of traversals(model,nav)){
    if(t.dir<0||!t.ok)continue;
    const label=t.id+' '+t.from+' → '+t.to+' / '+t.flight;
    const pins=[t.p,t.q].map(p=>{
      const n=p.kind==='landing'?anchor(p):attach(p,label);
      if(p.kind==='landing'){
        for(const other of landings){
          const q=point(other);
          if(q.id===p.id&&Math.abs(p.z-q.z)<.01&&pass(nav,p,q))edge(n,other,weight(p,q));
        }
        landings.push(n);
      }
      stairs.push(n);
      return n;
    });
    if(!crosses(nav,t.p,t.q)||!crosses(nav,t.q,t.p)){issues.push(label+' · reverse');continue;}
    edge(...pins,weight(t.p,t.q)+5,{kind:'stairs',name:climbTitle({name:t.id},model),id:t.id,from:t.from,to:t.to,flight:t.flight});
  }
  let lookout;
  for(const t of list){
    if(t.fidley&&!t.down){
      const q=list.find(q=>q.fidley===t.fidley&&q.down);
      // Assisted ladders carry a high cost. Prefer ordinary stairs.
      edge(attach(t.p,t.id),attach(q.p,q.id),810,{kind:'fidley',name:'Fidley '+t.fidley.room+' · trial',route:t.fidley});
    }
    if(t.winder&&!t.down&&t.spiral){
      const stops=list.filter(q=>q.winder===t.winder).sort((a,b)=>a.p.z-b.p.z);
      const pins=stops.map(t=>attach(t.p,t.id));
      for(const [i,l] of stops.entries())for(let j=i+1;j<stops.length;j++){
        const h=stops[j],path=windingPath(t.winder,l.d,h.d);
        edge(pins[i],pins[j],path.length*4,{kind:'spiral',name:'Firemen’s spiral',route:{path,id:t.winder.id}});
      }
    }
    if(t.id==='ladder'){
      lookout=anchor(list.find(s=>s.id==='lookout').p);
      edge(attach(t.p,t.id),lookout,400,{kind:'mast',name:'Foremast ladder'});
    }
  }
  const size=floorEnd+nodes.length;
  // Integer bucket queue. Costs are only search weights. We report the
  // actual metres of the final path including the inclined flights.
  const cost=new Uint16Array(size),back=new Int32Array(size);
  function search(p){
    const buckets=[];
    cost.fill(65535);
    function put(n,w,prev){
      if(w>=cost[n])return;
      cost[n]=w;back[n]=prev;
      (buckets[w]??=[]).push(n);
    }
    for(const {n,w} of near(p))put(n,w,-1);
    for(let i=1;i<buckets.length;i++){
      const bucket=buckets[i];
      if(!bucket)continue;
      for(const n of bucket){
        if(i!==cost[n])continue;
        const maskHere=mask[n];
        if(maskHere)for(let k=0;k<4;k++)if(maskHere&(1<<k))put(n+directions[k],i+1,n);
        const other=links.get(n);
        if(other)for(const t of other)put(t.to,i+t.cost,n);
      }
      buckets[i]=null;
    }
    function closest(q){
      let best=65535,end;
      for(const t of near(q)){
        const c=cost[t.n]+t.w;
        if(c<best){best=c;end=t.n;}
      }
      return end;
    }
    function path(q){
      const last=closest(q);
      if(last==null)return;
      const ids=[];
      for(let n=last;n!==-1;n=back[n])ids.push(n);
      ids.reverse();
      const route=[{p}];
      const emit=(q,via=null)=>{
        const prev=route.at(-1).p;
        if(distance(prev,q)<.00001)return;
        if(!via&&!walkEdge(nav,prev,q)||via?.kind==='stairs'&&!crosses(nav,prev,q))
          throw Error('Route no longer passes near '+prev.x.toFixed(2)+' m on '+prev.d);
        route.push({p:q,via});
      };
      let floor=[];
      function finish(){
        let a=0;
        while(a<floor.length){
          const start=route.at(-1).p;
          let i=a;
          // Try long straight runs first. Never smooth through a corner.
          for(let j=Math.min(floor.length-1,a+88);j>a;j-=Math.max(1,Math.floor((j-a)/9))){
            if(walkEdge(nav,start,floor[j])){i=j;break;}
          }
          emit(floor[i]);a=i+1;
        }
        floor=[];
      }
      for(let i=0;i<ids.length;i++){
        const t=point(ids[i]);
        const via=i&&links.get(ids[i-1])?.find(v=>v.to===ids[i])?.via;
        if(via){finish();emit(t,via);}
        else floor.push(t);
      }
      floor.push(q);finish();
      return route;
    }
    // Also expose the current shortest-path tree to the offline crowd
    // compiler. Copy the path before starting another search.
    function trace(n){
      if(cost[n]===65535)return;
      const ids=[];
      for(;n!==-1;n=back[n])ids.push(n);
      return ids;
    }
    return {path,trace,cost,reaches:q=>closest(q)!=null};
  }
  const traversal=(from,to)=>links.get(from)?.find(e=>e.to===to)?.via;
  return {search,issues,point,near,traversal};
}
