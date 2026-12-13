// Search support on one level. Every graph edge, including entry and exit,
// is marched by the actual walking integrator (no wall sliding). A failed
// search at this resolution is a lead, not a proof of inaccessibility.
export function walkEdge(nav,p,q){
  if(!q||!p||Math.abs(p.z-q.z)>Math.hypot(p.x-q.x,p.y-q.y)+.265)return false;
  const t=nav.move(p,q.x-p.x,q.y-p.y,false);
  return Math.abs(t.z-q.z)<.01&&Math.hypot(t.x-q.x,t.y-q.y)<.004;
}

export function reach(nav,d,spacing=.28){
  const points=new Map(),visited=new Map();
  const key=(i,j)=>i*10000+j;
  const step=x=>Math.round(x/spacing);
  const dirs=[[1,0],[-1,0],[0,1],[0,-1]];
  function get(i,j){
    const id=key(i,j);
    if(!points.has(id)){
      const hits=nav.supports(i*spacing,j*spacing,d).filter(p=>!nav.reason(p));
      points.set(id,hits.map((p,k)=>({id:k?id+'/'+k:id,i,j,p})));
    }
    return points.get(id);
  }
  function near(p){
    const x=step(p.x),y=step(p.y),local=[];
    for(let a=x-1;a<=x+1;a++)for(let b=y-1;b<=y+1;b++){
      for(const q of get(a,b))if(walkEdge(nav,q.p,p)&&walkEdge(nav,p,q.p))local.push(q);
    }
    return local;
  }
  function flood(p,label){
    const todo=near(p).filter(q=>!visited.has(q.id));
    for(const q of todo)visited.set(q.id,{label,back:{p}});
    while(todo.length){
      const q=todo.pop();
      for(const [a,b] of dirs){
        const x=q.i+a,y=q.j+b;
        for(const next of get(x,y)){
          if(visited.has(next.id)||!walkEdge(nav,q.p,next.p)||!walkEdge(nav,next.p,q.p))continue;
          visited.set(next.id,{label,back:q});
          todo.push(next);
        }
      }
    }
  }
  const label=p=>near(p).map(q=>visited.get(q.id)?.label).find(t=>t!=null);
  return {label,flood,visited,near};
}
