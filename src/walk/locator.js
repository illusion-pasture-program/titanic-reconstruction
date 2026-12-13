import {flights} from './flights.js';
import {floorTitle} from './places.js';

// A compact, bow-right crop of the same cut floors as the full plan.
// Cache vector paths per deck. One metre always has the same scale.
export function nearby(model,panels,canvas){
  const ctx=canvas.getContext('2d'),cache=new Map();
  const steps=flights(model);
  function sheet(d){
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
    band('#325560','#8fb6b9',.123,path=>floor.edges.forEach(e=>path(e.points)));
    band('#071923','#579498',.098,path=>floor.holes.forEach(h=>path(h.outline)));
    band('#345964',null,0,path=>{
      for(const p of plan.platforms??[])path(p.ring);
      for(const p of model.engineStair.flats)if(p.d===d)path(p.ring);
    });
    band('#183643',null,0,path=>{
      for(const t of plan.outfit.items)path(t.ring);
      for(const q of plan.gear??[])path(q.ring);
    });
    band(null,'#c2d5d4',.116,path=>{
      for(const t of panels)if(t.d===d&&!t.door)path([t.a,t.b]);
      for(const w of plan.walls)if(w.opening?.type!=='door')path([w.p,w.q]);
    });
    band('#d0aa74','#473f37',.054,path=>{
      for(const c of steps)if(c.from===d||c.to===d)
        for(const f of c.flights)for(const t of f.treads)path(t.polygon);
      for(const f of plan.stairs??[])for(const t of f.treads)path(t.ring);
    });
    cache.set(d,groups);
    return groups;
  }
  let then=0;
  return (time,p,heading,guide)=>{
    if(time-then<55||!p||!model.houses[p.d])return;
    then=time;
    const {x,y,d}=p;
    const w=canvas.width,h=canvas.height,scale=w/26;
    ctx.setTransform(1,0,0,1,0,0);
    ctx.clearRect(0,0,w,h);
    ctx.setTransform(scale,0,0,-scale,w/2-scale*x,h/2+scale*y);
    ctx.lineJoin='round';ctx.lineCap='round';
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
      ctx.strokeStyle='#002931';ctx.lineWidth=.48;ctx.stroke();
      ctx.strokeStyle='#85ffdb';ctx.lineWidth=.263;ctx.stroke();
    }
    ctx.translate(x,y);ctx.rotate(heading);
    const beam=ctx.createRadialGradient(0,0,0,0,0,5.8);
    beam.addColorStop(0,'#ffd78787');beam.addColorStop(1,'#ffd78700');
    ctx.fillStyle=beam;ctx.beginPath();ctx.moveTo(0,0);ctx.arc(0,0,5.8,-.742,.742);ctx.fill();
    ctx.beginPath();ctx.moveTo(1.06,0);ctx.lineTo(-.58,.61);ctx.lineTo(-.32,0);ctx.lineTo(-.58,-.61);
    ctx.closePath();ctx.strokeStyle='#10232b';ctx.lineWidth=.32;ctx.stroke();
    ctx.fillStyle='#ffd085';ctx.fill();ctx.strokeStyle='white';ctx.lineWidth=.091;ctx.stroke();
    ctx.setTransform(1,0,0,1,0,0);
    ctx.fillStyle='#071920eb';ctx.fillRect(0,h-46,w,46);
    ctx.font='bold 22px Segoe UI';ctx.fillStyle='#fff5df';ctx.textAlign='left';
    ctx.fillText(floorTitle(d),20,h-15);
    ctx.fillStyle='#b7d4dc';ctx.textAlign='right';ctx.fillText('Port ↑     Bow →',w-20,h-15);
  };
}
