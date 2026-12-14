// Local inertial shallow water on a staggered grid. SI units throughout.
// Cells store depth above the finished deck. An edge carries discharge
// (m²/s per metre of edge), including momentum from the previous step.
// Exchange is simultaneous. A donor can never spend more than it holds.
const g=9.81;
export function openingFlow(up,down,sill,top){
  // Integrate the submerged and free jet portions separately over the
  // opening. The same expression covers a thin gap under a shut leaf.
  if(up<down)return -openingFlow(down,up,sill,top);
  const lower=Math.max(sill,down),upper=Math.min(top,up);
  if(upper<=sill)return 0;
  const drowned=Math.max(0,Math.min(down,upper)-sill)*Math.sqrt(up-down);
  const free=upper>lower?2/3*((up-lower)**1.5-(up-upper)**1.5):0;
  return .62*Math.sqrt(2*g)*(drowned+free);
}

export function floodFlow(grid,gravity=null){
  const {cells,edges,head,dt}=grid,n=cells.length,m=edges.length;
  const column=k=>Float64Array.from(cells,t=>t[k]);
  const bed=column('bed'),area=column('area');
  const offset=new Float64Array(n);
  const depth=new Float64Array(n),out=new Float64Array(n),level=new Float64Array(n);
  const from=Int32Array.from(edges,e=>e.a),to=Int32Array.from(edges,e=>e.b);
  const width=Float64Array.from(edges,e=>e.width),dist=Float64Array.from(edges,e=>e.distance);
  const stable=Float64Array.from(edges,e=>.24*e.distance*Math.min(e.distance,
    area[e.b]/e.width,e.a?area[e.a]/e.width:Infinity)/(g*dt*dt));
  const drag=Float64Array.from(edges,e=>e.drag);
  const capacity=Float64Array.from(edges,e=>e.gate?
    1/((e.a?1/area[e.a]:0)+1/area[e.b])/(dt*e.width):0);
  const q=new Float64Array(m),transfer=new Float64Array(m);
  const energy=new Float32Array(n);
  let tick=0,admitted=0,rate=0,closed=false;
  function step(){
    const source=head(++tick*dt);
    out.fill(0);level[0]=source;
    if(gravity){
      // Hydraulic elevations in a common gravity frame at the inlet.
      // Mesh vertices and stored depths stay in ship coordinates.
      const {x,y,sx,sy}=gravity(tick*dt);
      for(let i=1;i<n;i++){
        const c=cells[i];
        offset[i]=sx*(c.x-x)+sy*(c.y-y);
        bed[i]=c.bed-offset[i];
      }
    }
    for(let i=1;i<n;i++)level[i]=bed[i]+depth[i];
    for(let k=0;k<m;k++){
      const i=from[k],j=to[k],a=level[i],b=level[j];
      if(depth[i]===0&&depth[j]===0&&i!==0){q[k]=transfer[k]=0;continue;}
      let f;
      const gate=edges[k].gate;
      if(gate){
        const isShut=closed&&gate.control;
        const s=i?(offset[i]+offset[j])*.5:offset[j];
        f=openingFlow(a,b,gate.sill-s,(isShut?gate.gap:gate.top)-s);
        // Never reverse the pressure difference across a sill in one
        // exchange, particularly when an almost-full room equilibrates.
        if(Math.abs(f)>Math.abs(a-b)*capacity[k])f=(a-b)*capacity[k];
      }else{
        const h=Math.max(a,b)-Math.max(bed[i],bed[j]);
        if(h<=0){q[k]=transfer[k]=0;continue;}
        // Local inertia with quadratic drag. Limit wave celerity in
        // narrow cells, without limiting the static depth they hold.
        const hEff=Math.min(h,stable[k]);
        f=(q[k]+g*dt*hEff*(a-b)/dist[k])/
          (1+dt*(.47+drag[k]*Math.abs(q[k])/(.001+h*h)));
        const cap=h*Math.min(3.8,2*Math.sqrt(g*h));
        f=Math.max(-cap,Math.min(cap,f));
      }
      q[k]=f;
      const vol=f*width[k]*dt;
      transfer[k]=vol;
      if(vol>0)out[i]+=vol;else out[j]-=vol;
    }
    out[0]=1;
    for(let i=1;i<n;i++){
      out[i]=out[i]>0?Math.min(1,depth[i]*area[i]/out[i]):1;
      energy[i]*=.94;
    }
    rate=0;
    for(let k=0;k<m;k++){
      if(!transfer[k])continue;
      const i=from[k],j=to[k],scale=out[transfer[k]>0?i:j];
      const v=transfer[k]*scale;
      q[k]*=scale;
      if(i===0){admitted+=v;rate+=v/dt;}
      else depth[i]-=v/area[i];
      depth[j]+=v/area[j];
      const speed=Math.min(3,Math.abs(q[k])/(.02+Math.max(depth[i],depth[j])));
      energy[i]=Math.max(energy[i],speed);energy[j]=Math.max(energy[j],speed);
    }
    for(let i=1;i<n;i++)if(depth[i]<0)depth[i]=0;
  }
  function reset(){
    tick=admitted=rate=0;
    depth.fill(0);q.fill(0);energy.fill(0);
  }
  function volume(room){
    let v=0;
    for(let i=1;i<n;i++)if(!room||cells[i].room===room)v+=area[i]*depth[i];
    return v;
  }
  return {depth,energy,q,step,reset,volume,
    get seconds(){return tick*dt;},get source(){return head(tick*dt);},
    get admitted(){return admitted;},get rate(){return rate;},
    get closed(){return closed;},set closed(on){closed=on;}};
}
