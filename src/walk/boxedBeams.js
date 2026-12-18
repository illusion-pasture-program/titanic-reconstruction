import {inside} from '../ship/partitions.js';

// A finished casing in a ceiling grid. Section rows are drop below the
// soffit, half breadth and optional shade. A carried member ends at the
// actual moulded side of its bearer. Splitting both sections at the union
// of their knots allows a fillet to turn the corner even inside a cove.
export function mouldedEdge(section,z){
  if(z<=section[0][0])return section[0][1];
  for(let i=1;i<section.length;i++){
    const [a,u]=section[i-1],[c,v]=section[i];
    if(z<=c)return u+(z-a)*(v-u)/(c-a);
  }
  return section.at(-1)[1];
}
export function copedSection(profile,left=[],right=[]){
  const end=profile.at(-1)[0];
  const levels=[...new Set([...profile,...left,...right].map(q=>q[0]).filter(z=>z>=profile[0][0]&&z<=end))];
  return levels.sort((a,b)=>a-b).map(z=>[
    z,mouldedEdge(profile,z),left.length?mouldedEdge(left,z):0,right.length?mouldedEdge(right,z):0,
    profile.find(row=>z<=row[0])?.[2]??1
  ]);
}

// Draw only the three exposed faces. All four points are sampled on the
// local ceiling, so neither an athwartship crown nor sheer opens the joint.
function member(b,k,point,section,hollow=0,left=[],right=[]){
  let prior;
  const a=point(0,0,0,0),c=point(1,0,0,0),grain=c.map((v,i)=>v-a[i]);
  for(const [z,r,l,h,tone] of section){
    const edge=[-1,1].map(s=>[point(0,l,s*r,z),point(1,h,s*r,z)]);
    if(prior)for(let j=0;j<2;j++){
      const face=[...prior[j],edge[j][1],edge[j][0]];
      b.face(k,j?face.reverse():face,tone,null,null,grain);
    }
    prior=edge;
  }
  if(!hollow){
    b.face(k,[...prior[0],prior[1][1],prior[1][0]],.98,null,null,grain);
    return;
  }
  // Re-evaluate both bearing faces on the rising underside of the cove.
  const [drop,r]=section.at(-1);
  let last=prior[0];
  const steps=new Set(Array.from({length:12},(_,i)=>(i+1)/6-1));
  for(const [h] of [...left,...right])if(h>drop-hollow&&h<drop){
    const v=Math.sqrt(1-(drop-h)/hollow);
    steps.add(-v);steps.add(v);
  }
  for(const v of [...steps].sort((a,b)=>a-b)){
    const z=drop-hollow*(1-v*v);
    const next=[left,right].map((end,i)=>point(i,end.length?mouldedEdge(end,z):0,v*r,z));
    b.face(k,[...last,next[1],next[0]],.92+.055*v*v,null,null,grain);
    last=next;
  }
}

// Split a long casing at the returns. A straight chord across the
// entire house could miss a joint by the local curvature of the deck.
export function continuous(b,k,at,length,stations,major,cornice=[]){
  const cuts=[0,...stations.filter(x=>x>0&&x<length),length];
  for(let j=1;j<cuts.length;j++){
    const profile=copedSection(major,j===1?cornice:[],j===cuts.length-1?cornice:[]);
    member(b,k,(side,u,v,z)=>at(side?cuts[j]-u:cuts[j-1]+u,v,z),profile);
  }
}
export function carried(b,k,at,length,minor,left=[],right=[],hollow=0){
  member(b,k,(side,u,v,z)=>at(side?length-u:u,v,z),copedSection(minor,left,right),hollow,left,right);
}

// Local axes, with x along the through member. The room determines
// whether this is fore-and-aft (gym) or athwartships (private walks).
export function ceilingGrid(b,at,{length,width,longitudinals,transverses,major,minor,cornice=[],hollow=0,key='white'}){
  for(const y of longitudinals){
    continuous(b,key,(x,v,z)=>at(x,y+v,z),length,transverses,major,cornice);
  }
  const bays=[0,...longitudinals,width];
  for(let j=1;j<bays.length;j++)for(const x of transverses){
    carried(b,key,(u,v,z)=>at(x-v,bays[j-1]+u,z),bays[j]-bays[j-1],minor,
      j===1?cornice:major,j===bays.length-1?cornice:major,hollow);
  }
}

// Intersect the centreline with the actual room and subtract openings
// enlarged by the member's width. Both principal directions use the
// same clipping rules, including at steps in the room boundary.
export function ceilingSpans(r,holes,axis,station,margin){
  const along=axis==='X'?0:1,across=1-along;
  const cuts=[];
  for(let j=0;j<r.ring.length;j++){
    const p=r.ring[j],q=r.ring[(j+1)%r.ring.length];
    if((p[across]>station)===(q[across]>station))continue;
    const t=(station-p[across])/(q[across]-p[across]);
    cuts.push(p[along]+t*(q[along]-p[along]));
  }
  if(!cuts.length)return [];
  const point=u=>along===0?[u,station]:[station,u];
  const openings=[];
  for(const {a,b,lo,hi} of holes){
    const [l,h,u,v]=along===0?[a,b,lo,hi]:[lo,hi,a,b];
    if(station<=u-margin||station>=v+margin)continue;
    openings.push([l-.07,h+.07]);
    cuts.push(l-.07,h+.07);
  }
  cuts.sort((a,b)=>a-b);
  const sections=[];
  for(let i=1;i<cuts.length;i++){
    const a=cuts[i-1],b=cuts[i],t=(a+b)/2;
    if(b-a>.01&&inside(point(t),r.ring)&&!openings.some(([u,v])=>u<t&&t<v))sections.push([a,b]);
  }
  return sections;
}

// Carry a series of secondary members into the sides of the main
// casings, preserving the finish profile selected for each room.
export function panelCeiling(up,r,at,{major,minor,runners,ribs,holes=[],key,across=false,hollow=0}){
  const width=profile=>Math.max(...profile.map(p=>p[1]));
  const broad=width(major),narrow=width(minor);
  const point=(u,v,z)=>across?at(v,u,z):at(u,v,z);
  const bearings=[];
  for(const y of [...new Set(runners)].sort((a,b)=>a-b)){
    for(const [a,b] of ceilingSpans(r,holes,across?'Y':'X',y,broad)){
      continuous(up,key,(u,v,z)=>point(a+u,y+v,z),b-a,ribs.map(x=>x-a),major);
      bearings.push({a,b,y});
    }
  }
  for(const x of ribs){
    for(const [a,b] of ceilingSpans(r,holes,across?'X':'Y',x,narrow)){
      const joints=bearings.filter(q=>x>=q.a&&x<=q.b&&q.y>=a&&q.y<=b);
      const limits=[a,...joints.map(q=>q.y),b];
      for(let i=1;i<limits.length;i++){
        const l=limits[i-1],h=limits[i],left=i>1,right=i<limits.length-1;
        if(h-l<.01+(left?broad:0)+(right?broad:0))continue;
        carried(up,key,(u,v,z)=>point(x-v,l+u,z),h-l,minor,left?major:[],right?major:[],hollow);
      }
    }
  }
}
