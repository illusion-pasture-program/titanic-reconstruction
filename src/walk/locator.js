import {paperMap} from './paperMap.js';
import {flights} from './flights.js';

// A compact, bow-right crop of the same cut floors as the full plan.
// Cache vector paths per deck. One metre always has the same scale.
export function nearby(model,panels,canvas,clock){
  const cache=new Map();
  const steps=flights(model);
  function sheet(d){
    if(d==='lookout')d='B';
    if(cache.has(d))return cache.get(d);
    const plan=model.houses[d],floor=model.ship.floors.find(f=>f.d===d);
    const groups=[];
    function band(fill,stroke,width,draw){
      const shape=new Path2D();
      draw(p=>{
        if(!p?.length)return;
        shape.moveTo(p[0][0],p[0][1]);
        for(let i=1;i<p.length;i++)shape.lineTo(p[i][0],p[i][1]);
        if(fill)shape.closePath();
      });
      groups.push({shape,fill,stroke,width});
    }
    band('#f4e6c1','#654527',.19,path=>floor.edges.forEach(e=>path(e.points)));
    band('#acb9a7','#6c5438',.12,path=>floor.holes.forEach(h=>path(h.outline)));
    band('#eacb8d',null,0,path=>{
      for(const p of plan.platforms??[])path(p.ring);
      for(const p of model.engineStair.flats)if(p.d===d)path(p.ring);
    });
    band('#c9ac79',null,0,path=>{
      for(const t of plan.outfit.items)path(t.ring);
      for(const q of plan.gear??[])path(q.ring);
    });
    band(null,'#503720',.17,path=>{
      for(const t of panels)if(t.d===d&&!t.door)path([t.a,t.b]);
      for(const w of plan.walls)if(w.opening?.type!=='door')path([w.p,w.q]);
    });
    band('#ca8953','#582f16',.074,path=>{
      for(const c of steps)if(c.from===d||c.to===d)
        for(const f of c.flights)for(const t of f.treads)path(t.polygon);
      for(const f of plan.stairs??[])for(const t of f.treads)path(t.ring);
    });
    if(d==='boat')band('#d9b678','#573816',.11,path=>{
      for(const boat of model.boats)path(boat.ring);
    });
    cache.set(d,groups);
    return groups;
  }
  function chart(ctx,{d},guide){
    if(!model.houses[d]&&d!=='lookout')return;
    for(const {shape,fill,stroke,width} of sheet(d)){
      if(fill){ctx.fillStyle=fill;ctx.fill(shape);}
      if(stroke){ctx.lineWidth=width;ctx.strokeStyle=stroke;ctx.stroke(shape);}
    }
    if(guide){
      ctx.beginPath();let on=false;
      for(const q of guide.trip.samples){
        if(q.at<guide.time-.15||q.p.d!==d){on=false;continue;}
        if(on)ctx.lineTo(q.p.x,q.p.y);
        else ctx.moveTo(q.p.x,q.p.y);
        on=true;
      }
      ctx.strokeStyle='#f9e5ad';ctx.lineWidth=.48;ctx.stroke();
      ctx.strokeStyle='#10696a';ctx.lineWidth=.263;ctx.stroke();
    }
  }
  return Object.assign(paperMap(canvas,clock,chart),{chart});
}
