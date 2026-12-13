import {ShapeUtils,Vector2} from 'three';
import {tankTopZ,bulkhead} from './structures.js';
import {deckZ} from './hull.js';

// Native Plate VI pixels. X uses shared K, J and boiler faces read on
// both views. No pixels are read from the resampled working JPGs.
export const plateChecks=[
  ['banks','Plan','Boiler banks','Keep five short shells in room 1 and five longer shells in room 2, with each middle boiler on the centreline?'],
  ['seats','Elevation','Tank top','Do the barrel heights and the inferred saddle seats fit the tank top?'],
  ['single','Elevation','Room 1','Do the five separate legs turn inward from the forward ends of the short boilers as in Fig. 46?'],
  ['double','Plan','Room 2','Does each long boiler have the right uptake at both ends, with space between neighboring legs?'],
  ['merge','Figure 46','Common uptake','Do all three fans enter the common uptake correctly, leaving the passage underneath clear?'],
  ['collar','Plan','Casing fit','Keep the oval outlet inside the rectangular trunk at C? The blue frame is the casing from Review 04.']
].map(([id,view,label,question])=>({id,view,label,question}));

const lerp=(x,y,t)=>x+t*(y-x);
function lookup(table,x){
  let i=1;
  while(i<table.length-1&&table[i][0]<x)i++;
  const [u,a]=table[i-1],[v,b]=table[i];
  return lerp(a,b,(x-u)/(v-u));
}
function scale(table){
  const inverse=table.map(([a,b])=>[b,a]).sort((a,b)=>a[0]-b[0]);
  return {read:x=>lookup(table,x),pixel:x=>lookup(inverse,x)};
}
export function plateAxes(bay){
  const [k]=bay.boilers.groups[0].limits,j=bulkhead('J').x;
  const faces=[[5510,628,k],[5691,796],[6257,1373],[7256,2376,j],[8116,3243],[9112,4250]];
  const x=faces.map(([p,e,known])=>known??j+((p-7256)/158.6+(e-2376)/159.2)/2);
  const plan=scale(faces.map(([p],i)=>[p,x[i]])),elev=scale(faces.map(([,e],i)=>[e,x[i]]));
  const y=scale([[2800,0],[4386,-10]]);
  const z=scale([[2020,deckZ('C',j)],[2536,deckZ('D',j)],[2974,deckZ('E',j)],
    [3393,deckZ('F',j)],[3784,deckZ('G',j)],[4930,tankTopZ(j)]]);
  return {x,plan,elev,y,z,
    pixel:([a,b,c],profile)=>profile?[elev.pixel(a),z.pixel(c)]:[plan.pixel(a),y.pixel(b)],
    world:([u,v],profile)=>profile?[elev.read(u),0,z.read(v)]:[plan.read(u),y.read(v),0]};
}
const quad=(out,a,b,c,d)=>out.push([a,b,c],[a,c,d]);
const bridge=(out,a,b)=>{
  for(let k=0;k<a.length;k++)quad(out,a[k],a[(k+1)%a.length],b[(k+1)%a.length],b[k]);
};

// The native drawing locates the banks and uptake envelopes. Fig. 46
// supplies the evidence for separating each fan into individual legs.
export function plateVI(bay,state){
  const axes=plateAxes(bay),{x,y,z,elev,plan}=axes;
  const outline=d=>state.observations.find(o=>o.deck===d&&o.feature==='outline 1'&&!o.hold)?.points;
  const E=outline('boilerElev'),P=outline('boilerPlan');
  if(E?.length!==52||P?.length!==95)throw Error('Recheck Plate VI outline landmarks.');
  const radius=(1506-723)/(2*158.6),pitch=((4095+4873)-(723+1506))/(8*158.6);
  const bottom=z.read(4811),axis=bottom+radius;
  const banks=[
    {room:1,l:x[1],r:x[2],seats:[914,1200],outlets:[0]},
    {room:2,l:x[4],r:x[5],seats:[3418,3708,4002,4170],outlets:[1,2]}
  ];
  const shells=banks.flatMap(bank=>[-2,-1,0,1,2].map(k=>{
    const cy=k*pitch;
    const feet=bank.seats.map(u=>{
      const a=elev.read(u);
      return {x:a,z:tankTopZ(a,cy)};
    });
    return {...bank,cy,axis,radius,feet};
  }));
  // Average the two traced sides at each distance from the centreline.
  const range=(a,b)=>P.slice(a,b+1).map(([u,v])=>[Math.abs(y.read(v)),plan.read(u)]).sort(([a],[b])=>a-b);
  const edges=[
    [[range(85,89),range(80,84)],[range(90,94).concat(range(0,0)).sort(([a],[b])=>a-b),range(73,79)]],
    [[range(1,5),range(65,72)],[range(6,10),range(60,64)]],
    [[range(11,17),range(47,59)],[range(18,35),range(36,46)]]
  ];
  const sample=(points,h)=>lookup(points,Math.min(points.at(-1)[0],Math.max(points[0][0],h)));
  const bounds=(i,h)=>edges[i].map(pair=>(sample(pair[0],h)+sample(pair[1],h))/2);
  const half=([a,b])=>(Math.abs(y.read(P[a][1]))+Math.abs(y.read(P[b][1])))/2;
  const box=half([0,73]),foot=z.read(4256),top=z.read(2536);
  const landmark=i=>[elev.read(E[i][0]),z.read(E[i][1])];
  const bases=[[x[2],elev.read(E[14][0])],[elev.read(E[30][0]),x[4]],[x[5],elev.read(E[42][0])]];

  // Fig. 46 shows daylight between the separate legs of a fan. Plate VI
  // traces their combined envelope. Pair the outer plan edge at |y| with
  // the two heights on the elevation, starting above the rounded heels.
  // These correspondences and the spacing inside the outline are inferred.
  const rises=[
    [[10.5,7.58,7.35],[10,7.86,7.59],[9.5,8.17,7.88],[9,8.49,8.18],
      [8,9.10,8.81],[6,10.35,10.06],[4,11.62,11.28],[box,landmark(2)[1],12.54]],
    [[10.5,7.36,7.55],[10,7.61,7.82],[9.5,7.87,8.08],[9,8.14,8.34],
      [8,8.68,8.88],[6,9.77,9.98],[4,10.86,11.1],[box,11.8,12.16]],
    [[10.5,7.34,7.61],[10,7.44,7.93],[9.5,7.56,8.22],[9,7.87,8.57],
      [8,8.48,9.28],[6,9.74,10.83],[4,11.05,12.47],[box,12.19,13.58]]
  ];
  const branches=bases.map(([l,r],i)=>{
    const h=half([[89,80],[5,65],[17,47]][i]);
    const item={name:['single','after','forward'][i],l,r,h,faces:[],runs:[],edges:[]};
    // Rows are [outer half-beam, left x,z, right x,z]. Keep the heel
    // against the boiler face until the sheet can turn over its crown.
    const stations=[[h,l,foot,r,foot],[h,l,6.36,r,6.36]];
    const [startL,startR]=bounds(i,10.5);
    const [,zl,zr]=rises[i][0];
    for(let j=1;j<8;j++){
      const t=j/8;
      const u=t*(1.24-.24*t);
      stations.push([lerp(h,10.5,t*t*(1.65-.65*t)),lerp(l,startL,t*t),lerp(6.36,zl,u),
        lerp(r,startR,t*t),lerp(6.36,zr,u)]);
    }
    for(const [width,a,b] of rises[i]){
      const [xl,xr]=bounds(i,width);
      stations.push([width,xl,a,xr,b]);
    }
    for(let k=-2;k<=2;k++){
      const rings=stations.map(([width,xl,a,xr,b])=>{
        // At the feet the centres coincide with the boiler axes. Leave
        // a thin web between adjacent openings at the common collector.
        const t=(width-box)/(h-box);
        const spacing=lerp(box/2.46,pitch,t)+.32*t*(1-t),half=width-2*spacing;
        const y0=k*spacing-half,y1=k*spacing+half;
        return [[xl,y0,a],[xr,y0,b],[xr,y1,b],[xl,y1,a]];
      });
      const panels=[[],[],[],[]],base=[];
      quad(base,...rings[0].slice().reverse());
      // Use the same diagonal on both walls of the swept section.
      // Opposite diagonals can fold twisted panels into the next leg.
      for(let j=1;j<rings.length;j++){
        const a=rings[j-1],b=rings[j];
        quad(panels[0],a[0],a[1],b[1],b[0]);
        quad(panels[1],a[1],a[2],b[2],b[1]);
        quad(panels[2],a[3],b[3],b[2],a[2]);
        quad(panels[3],a[3],a[0],b[0],b[3]);
      }
      const faces=[...base,...panels.flat()];
      item.faces.push(...faces);
      item.runs.push({k,rings,faces,base,panels});
      item.edges.push([...rings[0],rings[0][0]]);
      for(let j=0;j<4;j++)item.edges.push(rings.map(r=>r[j]));
    }
    return item;
  });

  // Each fan meets an inclined edge of the collector section. Connect
  // just the strips BETWEEN the five openings, leaving all mouths open.
  const crown={name:'crown',faces:[],edges:[]};
  const s={l:landmark(0)[0],r:landmark(51)[0]};
  const lips=branches.map(b=>b.runs.map(run=>run.rings.at(-1)));
  const port=i=>lips[i][0].slice(0,2).map(([x,,z])=>[x,z]);
  const outlineXZ=[[s.l,top],landmark(1),...port(0),landmark(25),landmark(26),
    ...port(1),landmark(36),...port(2),landmark(50),[s.r,top]];
  const triangles=ShapeUtils.triangulateShape(outlineXZ.map(p=>new Vector2(...p)),[]);
  const side=sign=>outlineXZ.map(([x,z])=>[x,sign*box,z]);
  for(const sign of [-1,1]){
    const vertices=side(sign);
    for(const tri of triangles)crown.faces.push((sign>0?tri.slice().reverse():tri).map(k=>vertices[k]));
    crown.edges.push(vertices);
  }
  const left=side(-1),right=side(1);
  const seams=left.map((v,j)=>[v,right[j]]);
  const openings=[2,6,9];
  for(const [i,row] of lips.entries()){
    const start=openings[i];
    seams[start]=row.flatMap(r=>[r[0],r[3]]);
    seams[start+1]=row.flatMap(r=>[r[1],r[2]]);
    for(let j=1;j<row.length;j++){
      const a=row[j-1],b=row[j];
      quad(crown.faces,a[3],b[0],b[1],a[2]);
    }
  }
  for(let i=0;i<left.length-1;i++){
    if(openings.includes(i))continue;
    const loop=[...seams[i],...seams[i+1].slice().reverse()];
    if(loop.length===4){quad(crown.faces,...loop);continue;}
    // Split adjoining plates at the same vertices as the five mouths.
    const mid=left[i].map((x,j)=>(x+right[i+1][j])/2);
    loop.forEach((p,j)=>crown.faces.push([mid,p,loop[(j+1)%loop.length]]));
  }
  crown.outline=outlineXZ;
  branches.push(crown);
  // Plate VI shows the transition to an oval in plan. Its intermediate
  // sections are inferred. Stop at the C deck casing intersection.
  const rim=[right.at(-1),right[0],left[0],left.at(-1)];
  const collar={name:'collar',faces:[],rings:[rim]};
  const cx=(s.l+s.r)/2,rx=(s.r-s.l)/2;
  const lid=deckZ('C',cx);
  for(const [height,t] of [[top+.28,0],[lid-.25,1],[lid,1]]){
    const points=Array.from({length:64},(_,i)=>{
      const theta=(8+i)*Math.PI/32,c=Math.cos(theta),v=Math.sin(theta),q=Math.max(Math.abs(c),Math.abs(v));
      return [cx+rx*lerp(c/q,c,t),box*lerp(v/q,v,t),height+(height===lid?deckZ('C',cx+rx*c)-lid:0)];
    });
    if(t===0){
      // Share the four unsplit crown edges. Fan each into 16 segments
      // on the next ring so the transition has no hanging vertices.
      for(let j=0;j<4;j++){
        const a=rim[j],b=rim[(j+1)%4];
        collar.faces.push([a,b,points[(16*j+8)%64]]);
        for(let k=0;k<16;k++){
          const i=16*j+k;
          collar.faces.push([k<8?a:b,points[(i+1)%64],points[i]]);
        }
      }
    }else bridge(collar.faces,collar.rings.at(-1),points);
    collar.rings.push(points);
  }
  const ducts=[...branches,collar];
  const clearances=[];
  for(const row of bay.rows){
    const cuts=row.cuts.filter(c=>c.n===3);
    const points=[];
    for(const part of ducts)for(const tri of part.faces)for(let i=0;i<3;i++){
      const a=tri[i],b=tri[(i+1)%3],d=p=>p[2]-deckZ(row.deck,p[0]);
      if(Math.abs(d(a))<1e-7)points.push(a);
      if((d(a)<0)===(d(b)<0))continue;
      const t=d(a)/(d(a)-d(b));
      points.push(a.map((x,j)=>lerp(x,b[j],t)));
    }
    const gap=([x,y])=>Math.max(...cuts.map(c=>{
      const [l,r]=c.core??[c.x0,c.x1];
      return Math.min(x-l,r-x,c.h-Math.abs(y));
    }));
    clearances.push({deck:row.deck,count:points.length,min:Math.min(...points.map(gap))});
  }
  return {axes,banks,shells,ducts,branches,collar,clearances,foot,top,lid,box,pitch,radius,axis};
}
