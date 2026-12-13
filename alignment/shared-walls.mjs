// A wall is identified by a sighting, ship axis and side. A traced line
// represents a single wall, even when its ink is a little off vertical.
export function lineAxis(o, ax, points) {
  if(o.anchor)return ax[o.anchor.axis];
  if(o.center && ax.includes('y'))return 'y';
  if(o.direction)return ax[o.direction==='h'?1:0];
  const span=[0,1].map(a=>{
    const values=points.map(p=>p[a]);
    return Math.max(...values)-Math.min(...values);
  });
  return ax[span[0]<span[1]?0:1];
}

export function validWalls(links, observations, plans, axes){
  if(!Array.isArray(links)||links.length>15000)return false;
  const byId=new Map(observations.map(o=>[o.id,o])),seen=new Set();
  return links.every(link=>{
    if(!link || !['x','y','z'].includes(link.axis))return false;
    const {a,b,axis}=link;
    const valid=ref=>{
      const o=byId.get(ref?.id);
      return o && axes(plans[o.deck]).includes(axis) &&
        (o.kind==='box'?['low','high'].includes(ref.side):
          o.kind==='line' && o.points.length>=2 && ref.side==='line');
    };
    if(!valid(a)||!valid(b)||byId.get(a.id).feature===byId.get(b.id).feature)return false;
    const key=axis+JSON.stringify([a,b].map(ref=>JSON.stringify([ref.id,ref.side])).sort());
    if(seen.has(key))return false;
    seen.add(key);
    return true;
  });
}

// Resolve connected walls in the same ship coordinates as the joint fit.
// Signs encode reflection across the centreline. Every connected component
// gets one coordinate, independent of link order. Conflicts stay inspectable.
export function applySharedWalls(links, live, variables, pairs) {
  if(!links.length)return [];
  const nodes=new Map();
  const key=(id,axis,side)=>JSON.stringify([id,axis,side]);
  function add(m,a,side,indices){
    const {o,ax,targets,smooth}=m;
    const fixed=o.anchor?.axis===a?o.anchor.value:o.center&&ax[a]==='y'?0:null;
    const position=indices.reduce((sum,i)=>sum+(targets[i][a]??smooth[i][a]),0)/indices.length;
    const node={id:o.id,axis:ax[a],side,m,a,indices,fixed,position,edges:[]};
    nodes.set(key(o.id,ax[a],side),node);
    return node;
  }
  function join(u,v,sign=1){
    if(!u||!v)return;
    u.edges.push([v,sign]);
    v.edges.push([u,sign]);
  }
  for(const m of live){
    if(m.walls){
      for(const [a,[low,high]] of m.walls.entries()){
        const l=add(m,a,'low',low),h=add(m,a,'high',high);
        if(m.o.sym && !m.side && a===m.yIdx)join(l,h,-1);
      }
    }else if(m.o.kind==='line' && m.pts.length>=2){
      const axis=lineAxis(m.o,m.ax,m.pts.map(p=>p.raw));
      add(m,m.ax.indexOf(axis),'line',m.pts.map((_,i)=>i));
    }
  }
  // Use the solver's actual memberships, including partial and single-wall ties.
  for(const {members} of variables){
    let first;
    for(const {meta:m,a,wName} of members){
      const v=nodes.get(key(m.o.id,m.ax[a],wName??'line'));
      if(v){join(first,v);first??=v;}
    }
  }
  for(const pair of pairs.values()){
    if(pair.length!==2)continue;
    const [m,n]=pair;
    if(m.o.deck!==n.o.deck || m.o.kind!==n.o.kind)continue;
    for(const axis of m.ax)for(const side of ['low','high','line']){
      const reflected=axis==='y';
      const opposite=reflected && side!=='line' ? (side==='low'?'high':'low') : side;
      join(nodes.get(key(m.o.id,axis,side)),nodes.get(key(n.o.id,axis,opposite)),reflected?-1:1);
    }
  }

  const refs=links.map(({axis,a,b})=>{
    const u=nodes.get(key(a.id,axis,a.side)),v=nodes.get(key(b.id,axis,b.side));
    if(u&&v)join(u,v);
    return [u,v];
  });
  const groups=[];
  for(const [root,other] of refs){
    if(!root||!other||root.group)continue;
    const group={members:[],issue:null};
    groups.push(group);
    const stack=[[root,1]];
    let weight=0,sum=0,known=null;
    while(stack.length){
      const [v,sign]=stack.pop();
      if(v.group){
        if(v.sign!==sign)group.issue='Incompatible reflection';
        continue;
      }
      v.group=group;v.sign=sign;
      group.members.push(v);
      const w=v.m.o.weight??1;
      sum+=sign*v.position*w;weight+=w;
      if(v.fixed!=null){
        const value=sign*v.fixed;
        if(known!=null && Math.abs(known-value)>1e-7)group.issue='Known coordinates disagree';
        known=value;
      }
      for(const [next,s] of v.edges)stack.push([next,sign*s]);
    }
    group.value=known??sum/weight;
  }
  const proposed=v=>v.group&&!v.group.issue?v.group.value*v.sign:v.position;
  // A bad choice of face should never turn a room inside out.
  let changed;
  do{
    changed=false;
    for(const lo of nodes.values()){
      if(lo.side!=='low')continue;
      const hi=nodes.get(key(lo.id,lo.axis,'high'));
      if(proposed(lo)<proposed(hi)-1e-7)continue;
      for(const v of [lo,hi])if(v.group&&!v.group.issue){
        v.group.issue='This link would collapse or reverse a box';changed=true;
      }
    }
  }while(changed);
  for(const group of groups)if(!group.issue)for(const v of group.members){
    v.m.shared??=new Set();
    for(const i of v.indices){
      v.m.targets[i][v.a]=proposed(v);
      v.m.shared.add(2*i+v.a);
    }
  }
  return refs.map(([u,v])=>{
    if(!u||!v)return {issue:'Sighting withheld, pending or facing a different direction',members:[]};
    const {issue,members}=u.group;
    return {issue, value:issue?null:proposed(u),
      members:members.map(({id,side,sign})=>({id,side,reflected:sign!==u.sign}))};
  });
}