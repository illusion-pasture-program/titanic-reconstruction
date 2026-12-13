import {doorApproach,intersects} from './arrangement.js';
import {inside,edges} from './partitions.js';
import {rectangle} from './paperRegions.js';
import {design} from './endFurniture.js';
import {LayoutConflict} from './relativeLayout.js';

// The numerals are berth counts. Nothing in a numeral specifies which
// way a bunk faced. Try full-size, two-high tubular racks in opposing
// rows. Keep an aisle at each ladder and a connecting cross aisle.
const rect=(x,y,w,h)=>({a:x-w/2,b:x+w/2,lo:y-h/2,hi:y+h/2});
function inPlan(r,t,segment){
  const box=rect(t.x,t.y,t.w+.12,t.h+.12);
  if(box.a<r.a||box.b>r.b||box.lo<r.lo||box.hi>r.hi)return false;
  const points=rectangle(box);
  if(!points.every(q=>inside(q,r.ring)))return false;
  if(segment.some(([x,y])=>x>box.a&&x<box.b&&y>box.lo&&y<box.hi))return false;
  return true;
}

// In a recessed room a nominally clear aisle can end at a stair wall.
// Flood the free rectangles formed by the rack and wall coordinates,
// keeping a body's radius at both sides. Retain only front-accessible rows.
function connectedRows(r,rows,doors){
  if(!rows.length||!doors.length)return [];
  const blocked=rows.map(t=>rect(t.x,t.y,t.w,t.h));
  const ring=r.ring;
  for(const [a,b] of edges(ring)){
    const w=Math.abs(a[0]-b[0]),h=Math.abs(a[1]-b[1]);
    if(w*h>.0001)continue;
    blocked.push(rect((a[0]+b[0])/2,(a[1]+b[1])/2,w+.044,h+.044));
  }
  const divide=(k,l,low,high)=>{
    const all=new Set([low,high]);
    for(const p of blocked){
      for(const v of [p[k]-.184,p[l]+.184])if(v>low&&v<high)all.add(v);
    }
    return [...all].sort((a,b)=>a-b);
  };
  const xs=divide('a','b',r.a,r.b),ys=divide('lo','hi',r.lo,r.hi);
  const nx=xs.length-1,ny=ys.length-1;
  const open=new Uint8Array(nx*ny),todo=[];
  const key=(x,y)=>x+nx*y;
  const push=(i,j)=>{
    if(i<0||j<0||i>=nx||j>=ny)return;
    const k=key(i,j);
    if(open[k])return;
    const x=(xs[i]+xs[i+1])/2,y=(ys[j]+ys[j+1])/2;
    if(blocked.some(t=>x>t.a-.184&&x<t.b+.184&&y>t.lo-.184&&y<t.hi+.184)||!inside([x,y],ring))open[k]=1;
    else{open[k]=2;todo.push(k);}
  };
  const locate=(arr,v)=>arr.findIndex(x=>x>v)-1;
  for(const o of doors){
    for(const sign of [-1,1]){
      const x=o.axis==='Y'?o.k+sign*.31:o.centre,y=o.axis==='Y'?o.centre:o.k+sign*.31;
      push(locate(xs,x),locate(ys,y));
    }
  }
  while(todo.length){
    const k=todo.pop(),i=k%nx,j=Math.floor(k/nx);
    push(i-1,j);push(i+1,j);push(i,j-1);push(i,j+1);
  }
  return rows.filter(t=>{
    const a=t.turn*Math.PI/2;
    const i=locate(xs,t.x-.523*Math.sin(a)),j=locate(ys,t.y+.523*Math.cos(a));
    return i>=0&&j>=0&&open[key(i,j)]===2;
  });
}
function offerRows(r,doors,size){
  const [length,depth]=size,step=length+.039;
  const target=r.racks;
  const blocked=doors.map(t=>doorApproach(t,.688));
  const extra=(r.avoid??[]).map(t=>({...t,ring:t.ring??rectangle(t)}));
  const segment=edges(r.ring).flatMap(([a,b])=>{
    const n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/.1);
    return Array.from({length:n},(_,j)=>[a[0]+(b[0]-a[0])*j/n,a[1]+(b[1]-a[1])*j/n]);
  });
  let best=[],bestCost=Infinity;
  for(const axis of [true,false]){
    const w=axis?r.w:r.h,h=axis?r.h:r.w;
    for(let n=Math.min(Math.floor(w/depth),target);n>=1;n--){
      const pairs=Math.ceil(n/2),minWidth=n*depth+(pairs-1)*.035;
      const aisle=Math.min(.73,(w-.16-minWidth)/pairs);
      if(aisle<.416)continue;
      const slack=w-minWidth-aisle*pairs-.16;
      const count=Math.floor((h-.562)/step);
      if(n*count<best.length||!count)continue;
      for(const flip of [1,-1])for(const u of slack>.08?[.5,0,1]:[.5]){
        const centers=[];
        let x=.08+slack*u;
        for(let i=0;i<n;i++){
          const f=i%2===0?1:-1;
          centers.push([flip===1?x+depth/2:w-x-depth/2,f*flip]);
          x+=depth+(f===1?aisle:.035);
        }
        const spare=h-count*step;
        const passages=Array.from({length:count+1},(_,i)=>i);
        for(const gap of passages){
          const row=[];
          for(let j=0;j<count;j++)for(const [x,f] of centers){
            const y=j*step+step/2+.064+(j>=gap?spare-.128:0);
            const q={x:r.a+(axis?x:y),y:r.lo+(axis?y:x),
              w:axis?depth:length,h:axis?length:depth,turn:axis?-f:f>0?0:2};
            if(!inPlan(r,q,segment))continue;
            const box=rect(q.x,q.y,q.w,q.h);
            if(r.shellGlass?.some(t=>box.a<t.b&&box.b>t.a&&box.lo<t.hi&&box.hi>t.lo))continue;
            const v={...box,ring:rectangle(box)};
            if(blocked.some(t=>intersects(t,v))||extra.some(t=>intersects(t,v)))continue;
            // Keep the whole access side inside the room, including
            // at the tapered bow and the notches surrounding stairs.
            const sign=.5*depth+.216;
            const side={x:q.x+(axis?f*sign:0),y:q.y+(axis?0:f*sign),w:axis?.295:1.62,h:axis?1.62:.295};
            if(!inPlan(r,side,segment))continue;
            row.push(q);
          }
          const cost=-aisle+.03*Math.abs(.5-u)+(gap===0||gap===count?0:.06);
          if(row.length>best.length||row.length===best.length&&cost<bestCost){
            const available=connectedRows(r,row,doors);
            if(available.length>best.length||available.length===best.length&&cost<bestCost){best=available;bestCost=cost;}
          }
        }
      }
      if(best.length>=target)break;
    }
  }
  return best.slice(0,target);
}

export function rackPlan(r,plan,sizes){
  if(!Number.isInteger(r.racks)||r.racks<1)throw new LayoutConflict(r.id,'XY','Invalid number of racks');
  const doors=plan.openings.filter(t=>t.shared?.includes(r.id)&&t.type==='door');
  const positions=offerRows(r,doors,sizes.steerage);
  r.arrangement=[];
  const place=design(r,'Inferred from printed capacity and door');
  for(const [i,q] of positions.entries()){
    const single=r.berths===2*i+1;
    place(single?'singleRack':'steerage',q.x-r.a,q.y-r.lo,q.turn,0);
  }
  return positions.length;
}
