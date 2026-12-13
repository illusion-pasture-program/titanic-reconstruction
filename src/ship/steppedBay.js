import {deckZ,halfBreadth} from './hull.js';
import {tankTopZ,tankTopKnuckle,tankTopHalfBreadth} from './structures.js';

const sorted=values=>[...new Set(values)].sort((a,b)=>a-b);
const quad=(list,a,b,c,d)=>list.push([a,b,c],[a,c,d]);
const pairs=a=>a.slice(1).map((v,i)=>[a[i],v]);
const point=(deck,x,y)=>[x,y,deckZ(deck,x)];
const edge=(deck,x,s)=>point(deck,x,s*halfBreadth(x,deckZ(deck,x)));
const between=(a,b,n)=>Array.from({length:n+1},(_,i)=>i===n?b:a+(b-a)*i/n);

// One deck cut, optionally leaving a corner of plating in the opening.
export function outline(r){
  const {x0:a,x1:b,y0:c,y1:d,corner:k}=r;
  return [[a,c],[b,c],...(k?.end==='forward'?[[b,k.y],[k.x,k.y],[k.x,d]]:[[b,d]]),
    ...(k?.end==='aft'?[[k.x,d],[k.x,k.y],[a,k.y]]:[[a,d]]),[a,c]];
}
export function openAt(r,x,y){
  const k=r.corner;
  return x>=r.x0&&x<=r.x1&&y>=r.y0&&y<=r.y1&&
    !(k&&y>k.y&&(k.end==='aft'?x<k.x:x>k.x));
}

// A platform inside a casing reduces the clear opening without relocating
// the enclosing wall. The overlap belongs to the platform alone.
export function insideCasing(r,x,y){
  return openAt(r,x,y)||!!(r.platformEnd&&x>=r.x1&&x<=r.platformEnd&&y>=r.y0&&y<=r.y1);
}

function bottom(x){
  const h=tankTopHalfBreadth(x),k=tankTopKnuckle(x);
  return [-h,-k,k,h].map(y=>[x,y,tankTopZ(x,y)]);
}

// All intersections at the same x use the same shell samples. Include the
// turn of the inner bottom and close the end plates down to both wings.
function frame(x,low,high){
  const base=low?[-1,1].map(s=>edge(low,x,s)):bottom(x);
  const top=deckZ(high,x);
  const sides=[-1,1].map((s,i)=>{
    const p=i?base.at(-1):base[0];
    return between(p[2],top,low?12:28).map(z=>[x,s*halfBreadth(x,z),z]);
  });
  return {base,sides};
}
export function skin(xs,low,high){
  const hull=[],ends=[],tank=[],ribs=[];
  const frames=xs.map(x=>frame(x,low,high));
  for(const [a,b] of pairs(frames)){
    if(!low)for(let j=1;j<a.base.length;j++)
      quad(tank,a.base[j-1],a.base[j],b.base[j],b.base[j-1]);
    for(let s=0;s<2;s++){
      const l=a.sides[s],r=b.sides[s];
      if(l.length!==r.length)throw Error('Inconsistent shell stations');
      for(let j=1;j<l.length;j++)quad(hull,l[j-1],l[j],r[j],r[j-1]);
    }
  }
  for(const f of [frames[0],frames.at(-1)]){
    const [l,r]=f.sides;
    ribs.push([...l].reverse().concat(f.base.slice(1,-1),r));
    for(let j=1;j<l.length;j++)quad(ends,l[j-1],l[j],r[j],r[j-1]);
    if(!low)quad(ends,...f.base);
  }
  return {hull,ends,tank,ribs};
}

// Between decks the proposed vertical enclosure surrounds the union of
// both casing footprints. Differences become ledges at the decks. Only exposed cell
// edges generate walls. A wall on an end bulkhead is already in the skin.
export function steppedBay(rows,breaks=[]){
  const [aft,forward]=rows[0].ends;
  const corners=rows.flatMap(outline);
  const limits=sorted([aft,forward,...breaks,...rows.flatMap(r=>r.platformEnd?[r.platformEnd]:[]),...corners.map(p=>p[0])]);
  const xs=[aft,...pairs(limits).flatMap(([a,b])=>between(a,b,Math.ceil((b-a)/.35)).slice(1))];
  const ys=sorted(corners.map(p=>p[1]));
  const X=pairs(xs),Y=pairs(ys);
  return rows.map((r,i)=>{
    const {deck}=r,next=rows[i+1];
    const plates=[],walls=[],risers=[],platform=[];
    const shell=skin(xs,rows[i-1]?.deck,deck);
    const outer=[...xs.map(x=>edge(deck,x,-1)),...xs.slice().reverse().map(x=>edge(deck,x,1)),edge(deck,aft,-1)];
    const opening=outline(r).flatMap(([x,y],k,ring)=>{
      const prev=ring[k-1];
      if(!prev||prev[0]===x)return [point(deck,x,y)];
      const dir=Math.sign(x-prev[0]);
      return xs.filter(t=>dir*(t-prev[0])>0&&dir*(x-t)>=0).sort((a,b)=>dir*(a-b)).map(t=>point(deck,t,y));
    });
    const voids=X.map(([a,b])=>Y.map(([c,d])=>openAt(r,(a+b)/2,(c+d)/2)));
    const casing=X.map(([a,b])=>Y.map(([c,d])=>insideCasing(r,(a+b)/2,(c+d)/2)));
    const well=next&&X.map(([a,b],u)=>Y.map(([c,d],v)=>casing[u][v]||insideCasing(next,(a+b)/2,(c+d)/2)));
    let area=0;
    for(const [u,[a,b]] of X.entries()){
      const floor=(x,y)=>point(deck,x,y);
      for(const s of [-1,1]){
        const y=s<0?ys[0]:ys.at(-1);
        const p=edge(deck,a,s),q=edge(deck,b,s);
        if(Math.min(s*p[1],s*q[1])<=s*y)throw Error('Opening crosses the hull on '+deck);
        quad(plates,p,q,floor(b,y),floor(a,y));
      }
      for(const [v,[c,d]] of Y.entries()){
        if(voids[u][v])area+=(b-a)*(d-c);
        else quad(casing[u][v]?platform:plates,floor(a,c),floor(b,c),floor(b,d),floor(a,d));
        if(!next||!well[u][v])continue;
        function face(x,y,X,Y){
          if(x===X&&(x===aft||x===forward))return;
          const p=floor(x,y),q=floor(X,Y),s=point(next.deck,x,y),t=point(next.deck,X,Y);
          quad(walls,p,q,t,s);
          risers.push([p,q],[s,t]);
        }
        if(!well[u-1]?.[v])face(a,c,a,d);
        if(!well[u+1]?.[v])face(b,c,b,d);
        if(!well[u][v-1])face(a,c,b,c);
        if(!well[u][v+1])face(a,d,b,d);
      }
    }
    r.area=area;
    const platformRim=platform.length?outline({...r,x0:r.x1,x1:r.platformEnd,corner:null})
      .map(([x,y])=>point(deck,x,y)):[];
    return {deck,opening,outer,plates,platform,platformRim,walls,risers,...shell};
  });
}

// Intersect the displayed triangles, including the sloping tank wings.
// Return coordinates in the plane (longitudinal or transverse).
export function slice(triangles,axis,station){
  const segments=[];
  for(const t of triangles){
    const points=[];
    for(let i=0;i<3;i++){
      const a=t[i],b=t[(i+1)%3];
      if((a[axis]<=station)===(b[axis]<=station))continue;
      const f=(station-a[axis])/(b[axis]-a[axis]);
      points.push([1-axis,2].map(k=>a[k]+f*(b[k]-a[k])));
    }
    if(points.length===2)segments.push(points);
  }
  return segments;
}
