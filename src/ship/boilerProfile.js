import {metres} from '../../alignment/network.mjs';
import {registerSheet,meshMap} from '../../alignment/registration.mjs';
import {deckZ} from './hull.js';

// Readings in pixels of the working scans, aft to forward. The solid
// partitions beside the words BOILER CASING, inside the fan trunks.
// The enclosing control boxes are kept intact as the outside limits.
const ink={
  C:[[3585,3894],[4666,4964],[5729,6030]],
  D:[[3590,3912],[4651,4967],[5725,6037]],
  E:[[3593,3996],[4564,5034],[5660,6073]]
};

// NARA centre section. A run is ordered from low to high. Corners and
// tangent changes are actual stations, not one loft per pair of decks.
// The lower boundaries of the coal bunkers and the two branches of
// the smoke passage are different lines on the print.
export const readings={
  3:{
    levels:[1884,1814,1736,1655,1561],
    coal:[[[3647,1884],[3670,1830],[3672,1814]],[[3841,1884],[3800,1814]]],
    casing:[[[3557,1814],[3576,1760],[3586,1730],[3586,1561]],
      [[4090,1814],[4076,1808],[3986,1730],[3917,1670],[3900,1655],[3890,1640],[3886,1627],[3886,1561]]],
    trunk:[[[3535,1736],[3535,1655],[3535,1561]],[[4064,1736],[3955,1630],[3955,1561]]],
  },
  2:{
    levels:[1896,1824,1734,1659,1558],
    // The two top strokes are at v=1814 and 1828 on opposite sides of G.
    // The riser aligns with the upper part of G at u=4800.
    roof:[[4800,1814],[4800,1828]],
    coal:[[[4729,1896],[4739,1814]],[[4909,1896],[4881,1847],[4881,1828]]],
    casing:[[[4496,1814],[4496,1805],[4560,1730],[4641,1640],[4652,1625],[4658,1610],[4660,1595],[4660,1558]],
      [[5148,1824],[5138,1818],[5046,1730],[4980,1670],[4968,1655],[4964,1640],[4964,1636],[4964,1558]]],
    trunk:[[[4489,1739],[4593,1615],[4593,1558]],[[5112,1733],[5015,1649],[5015,1558]]],
  },
  1:{
    levels:[1890,1810,1730,1650,1549],
    coal:[[[5785,1890],[5814,1824]],[[5940,1890],[5919,1810]]],
    casing:[[[5536,1827],[5646,1730],[5714,1670],[5730,1656],[5736,1643],[5739,1625],[5739,1549]],
      [[6169,1807],[6085,1730],[6040,1685],[6033,1670],[6033,1660],[6033,1549]]],
    trunk:[[[5565,1737],[5667,1621],[5667,1549]],[[6150,1730],[6093,1644],[6093,1549]]],
  }
};

// Keep the approved station and height mapping through the bunker step.
function read(fit,n,state){
  const src=readings[n];
  const station=([u,v])=>meshMap(fit.reconciliation.profile,u/30-12,72-v/30);
  const xAt=p=>station(p)[0];
  const inner={},measured={};
  const boundaries=src.casing.map(line=>line.map(station));
  // A straight run of ink through C has one station, even where the
  // background registration field has some local drift.
  for(const [j,line] of src.casing.entries()){
    const x=fit.consensus['uptake '+n+', casing proper'].perDeck.C.x[j];
    line.forEach(([u],k)=>{if(u===line.at(-1)[0])boundaries[j][k][0]=x;});
  }
  for(const d of Object.keys(ink)){
    measured[d]=ink[d][3-n].map(u=>meshMap(fit.reconciliation[d],u/30-12,0)[0]);
    inner[d]=boundaries.map(curve=>{
      const t=curve.map(([x,z])=>[z-deckZ(d,x),x]);
      return sample(t,Math.min(t.at(-1)[0],Math.max(t[0][0],0)));
    });
  }
  // The two outlines describe the uptake in section, not its breadth.
  const guides=state.observations.filter(o=>o.deck==='profile'&&!o.hold&&!o.pendingMirror&&
    (o.feature.startsWith('flue, uptake '+n+', leg ')||o.feature==='flue trunk, uptake '+n))
    .map(o=>{
      const points=o.points.map(p=>meshMap(fit.reconciliation.profile,...metres(state.plans.profile,p)));
      return o.kind==='box'?[...points,points[0]]:points;
    });
  const outside={C:[],D:[],E:[]},knees=[];
  // Intersect the traced outer wall with D, binding the upright portion
  // to one station. Carry the turn itself into the triangle mesh.
  for(const [j,line] of src.trunk.entries()){
    const [e]=station(line[0]),[,z]=station(line[1]);
    const c=fit.consensus['uptake '+n].perDeck.C.x[j];
    const t=Math.min(1,(deckZ('D',c)-deckZ('E',e))/(z-deckZ('E',e)));
    outside.C.push(c);
    outside.D.push(mix(e,c,t));
    outside.E.push(e);
    knees.push(z);
  }
  // Plate VI gives No. 3 a short vertical foot above F. The two
  // remaining forward shoulders meet F farther forward on NARA.
  const forward=boundaries[1][0][0];
  return {src,xAt,inner,measured,guides,boundaries,outside,forward,knees,roofTop:src.roof&&station(src.roof[0])[1]};
}

export function boilerRegistration(engine,state){
  const grids={...engine.fit.reconciliation};
  const fit={...engine.fit,reconciliation:grids};
  const traces=Object.fromEntries([3,2,1].map(n=>[n,read(fit,n,state)]));
  for(const d of [...Object.keys(ink),'F']){
    const base=grids[d],pins=[];
    for(const n of [3,2,1]){
      if(d==='F'){
        if(n!==3)for(let y=-6;y<=6;y+=.5){
          const u=n===2?5121:6134;
          pins.push({id:'forward-'+n,point:[u/30-12,y],axis:0,weight:1,target:traces[n].forward});
        }
        continue;
      }
      const bounds=fit.consensus['uptake '+n].perDeck[d];
      for(const j of [0,1])for(let y=-3;y<=3;y+=.5){
        const id=n+'-'+j;
        pins.push({id,point:[ink[d][3-n][j]/30-12,y],axis:0,weight:1,target:traces[n].inner[d][j]});
        // Keep the outside face on the existing registered plan.
        const x=bounds.x[j];
        let u=x;
        for(let k=0;k<8;k++)u+=x-meshMap(base,u,y)[0];
        pins.push({id:'end-'+id,point:[u,y],axis:0,weight:1,target:traces[n].outside[d][j]});
      }
    }
    grids[d]=registerSheet(state.plans[d],(x,y)=>meshMap(base,x,y),pins);
    if(!grids[d].minDet)throw Error('Check boiler plan registration at '+d);
  }
  return {traces,fit};
}

const mix=(a,b,t)=>a+(b-a)*t;
const at=(d,x,y)=>[x,y,deckZ(d,x)];
function quad(arr,a,b,c,d){
  if(a.some((v,i)=>v!==b[i]))arr.push([a,b,c]);
  if(c.some((v,i)=>v!==d[i]))arr.push([a,c,d]);
}

// Hold the plan intersections, interpolate the *departure* of the traced
// profile from its chord between them. Flat runs stay flat at the throat.
// The residual at each deck remains available for checking against the scan.
function bend(trace,curve,i,a,b,hi=trace.src.levels[i+1]){
  const lo=trace.src.levels[i];
  const points=curve.map(p=>[trace.xAt(p),p[1]]);
  function xAt(v){
    const j=points.findIndex(p=>p[1]<=v);
    if(j<=0)return points[j<0?points.length-1:0][0];
    const [x,y]=points[j-1],[X,Y]=points[j];
    return mix(x,X,(v-y)/(Y-y));
  }
  const low=xAt(lo),high=xAt(hi);
  const knots=points.filter(([,v])=>v<lo&&v>hi).map(([x,v])=>{
    const t=(lo-v)/(lo-hi);
    return [t,x+mix(a-low,b-high,t)];
  });
  return [[0,a],...knots,[1,b]];
}

function sample(path,t){
  const j=path.findIndex(p=>p[0]>=t);
  if(j===0)return path[0][1];
  const [a,x]=path[j-1],[b,y]=path[j];
  return mix(x,y,(t-a)/(b-a));
}

// NARA shows a vertical return at the upper station of G. The lower
// bulkhead meets the low landing farther forward, not at the riser.
export function bunkerRoof(rows,traces){
  const [aft,fore]=rows.find(r=>r.deck==='F').cuts.filter(c=>c.n===2);
  const x0=aft.x1,x1=fore.x0,h=Math.min(aft.h,fore.h);
  const step=aft.divider;
  const pivot=rows.find(r=>r.deck==='G').cuts.find(c=>c.n===2).divider;
  const {src,roofTop:high}=traces[2];
  const drop=(src.roof[1][1]-src.roof[0][1])/30,low=high-drop;
  if(!(x0<step&&step<pivot&&pivot<x1))throw Error('Check both bulkhead G stations against the roof');
  return {x0,x1,h,high,low,drop,step,pivot,z:x=>x<step?high:low};
}

// Clip only the centre of the divider. Its wings still meet the normal
// F deck height. The offset can span more than one band of shell mesh.
export function dividerEnds(out,faces,roof,above){
  const {h,high,low}=roof;
  for(let i=0;i<faces.length;i+=2){
    const [a,b,c]=faces[i],d=faces[i+1][2];
    const z0=above?Math.max(high,a[2]):a[2],z1=above?b[2]:Math.min(low,b[2]);
    if(z0===a[2]&&z1===b[2]){out.push(faces[i],faces[i+1]);continue;}
    const edge=(y,z)=>[a[0],y,z];
    quad(out,a,b,edge(-h,b[2]),edge(-h,a[2]));
    quad(out,edge(h,a[2]),edge(h,b[2]),c,d);
    if(z0<z1)quad(out,edge(-h,z0),edge(-h,z1),edge(h,z1),edge(h,z0));
  }
}

// Join each shoulder to its own landing inside the two side decks.
function meetRoof(out,bottom,top,roof){
  const width=bottom[1],other=top[1],x=top[0];
  const pt=(p,y)=>[p[0],y,p[2]];
  const h=roof.h;
  const join=y=>[x,y,roof.z(x)];
  const onEdge=y=>pt(bottom,y*width/other);
  quad(out,onEdge(-h),onEdge(h),join(h),join(-h));
  for(const sign of [-1,1]){
    const r=sign*h,end=sign*other;
    if(h<other)quad(out,onEdge(r),onEdge(end),pt(top,end),pt(top,r));
    out.push([onEdge(r),pt(top,r),join(r)]);
  }
}

export function profileWalls(g,upper,lowerCuts,upperCuts,trace,roof){
  const d=g.deck,src=trace.src;
  const point=(x,y,t)=>[x,y,mix(deckZ(d,x),deckZ(upper,x),t)];
  function panel(out,p,h0,h1,cap){
    for(let k=1;k<p.length;k++){
      const [t,x]=p[k-1],[u,X]=p[k],h=mix(h0,h1,t),H=mix(h0,h1,u);
      if(cap&&u===1)meetRoof(out,point(x,h,t),point(X,H,u),cap);
      else quad(out,point(x,-h,t),point(x,h,t),point(X,H,u),point(X,-H,u));
      for(const sign of [-1,1])g.risers.push([point(x,sign*h,t),point(X,sign*H,u)]);
    }
  }
  if(d==='G'){
    // The NARA section cuts the coal bunkers. Their shoulders are visible
    // here. No wall is drawn across either boiler at the outboard end.
    for(const [j,a] of lowerCuts.entries()){
      const b=upperCuts[j],key=j?'x0':'x1';
      const end=trace.xAt(src.coal[j].at(-1));
      const x=roof?b[key]:j?Math.max(b.x0,end):Math.min(b.x1,end);
      const curve=bend(trace,src.coal[j],0,a[key],x,roof?src.coal[j].at(-1)[1]:undefined);
      // Fig. 14 has sloping bunker sides ending under the intact F
      // ledge. The midship run takes about one third of the difference
      // in breadth. Applying that fraction in other bays is inferred.
      const h=mix(a.h,b.h,1/3);
      panel(g.walls,curve,a.h,h,roof);
      const outside=j?a.x1:a.x0;
      for(const sign of [-1,1]){
        for(let k=1;k<curve.length;k++){
          const edge=([t,X])=>[outside,X].map(u=>point(u,sign*mix(a.h,h,t),t));
          const [p,q]=edge(curve[k-1]),[r,v]=edge(curve[k]);
          quad(g.walls,p,q,v,r);
        }
      }
      // Where the bunker roof continues inside the F plan box, close
      // only that strip. The intervening passage already has a deck.
      if(x!==b[key]){
        quad(g.walls,at('F',x,-b.h),at('F',x,b.h),at('F',b[key],b.h),at('F',b[key],-b.h));
        g.risers.push([at('F',x,-b.h),at('F',x,b.h)]);
      }
    }
    return;
  }
  const a=lowerCuts[0],b=upperCuts[0],end=lowerCuts.at(-1);
  const left=d==='F'?a.x0:a.core[0],right=d==='F'?end.x1:a.core[1];
  const pairs=[[left,b.core[0]],[right,b.core[1]]];
  const wide=d==='F';
  const paths=pairs.map(([x,X],j)=>{
    const curve=trace.boundaries[j].map(([u,z])=>[(z-deckZ(d,u))/(deckZ(upper,u)-deckZ(d,u)),u]);
    // Draft edits follow the same curve, tapering to the next fixed edge.
    const changes=[wide?0:x-trace.inner[d][j],X-trace.inner[upper][j]];
    const inside=curve.filter(([t],k)=>k>0&&k<curve.length-1&&t>.025&&t<.975).map(([t,v])=>[t,v+mix(...changes,t)]);
    if(wide&&j===1&&a.n===3){
      // Plate VI, x 2686, v 2280 to 2233, at 100 px/m.
      inside.splice(0,inside.length,[.47/(deckZ('E',x)-deckZ('F',x)),x]);
    }
    return [[0,x],...inside,[1,X]];
  });
  const h0=wide?a.h:b.h,h1=wide?end.h:b.h;
  for(const [j,p] of paths.entries()){
    const h=j?h1:h0;
    panel(g.walls,p,wide?h:a.h,h);
  }
  if(wide&&a.n===3){
    // Plate VI and NARA both show a rectangular return at J. Its top
    // is level with E. Bulkhead J itself is already part of the hull.
    const x=a.x1,X=a.divider,h=Math.min(a.h,b.h);
    panel(g.walls,[[0,x],[1,x]],a.h,a.h);
    quad(g.walls,at('E',x,-h),at('E',x,h),at('E',X,h),at('E',X,-h));
    g.risers.push([at('E',x,-h),at('E',x,h)]);
  }
  // Fig. 14 shows vertical sides under the E ledge. The two sides can
  // have different widths at F (rooms 5 and 6). Keep their shared step.
  const times=ps=>[...new Set(ps.flatMap(p=>p.map(([t])=>t)))].sort((a,b)=>a-b);
  function sides(ps,y,Y,faces){
    const ts=times(ps);
    for(const s of [-1,1])for(let k=1;k<ts.length;k++){
      const edge=t=>ps.map(p=>point(sample(p,t),s*mix(y,Y,t),t));
      const [p,q]=edge(ts[k-1]),[r,v]=edge(ts[k]);
      quad(faces,p,q,v,r);
    }
  }
  if(wide){
    const seam=[[0,a.divider],[1,a.divider]];
    sides([paths[0],seam],a.h,a.h,g.walls);
    sides([seam,paths[1]],end.h,end.h,g.walls);
    // The existing watertight bulkhead closes the transverse step.
    return;
  }
  sides(paths,a.h,b.h,g.walls);
  for(const [j,key] of ['x0','x1'].entries()){
    const x=a[key],X=b[key];
    const p=[[0,x],[1,X]];
    const knee=trace.knees[j];
    const t=(knee-deckZ(d,X))/(deckZ(upper,X)-deckZ(d,X));
    if(t>0&&t<1)p.splice(1,0,[t,X]);
    panel(g.trunks,p,a.h,b.h);
    sides([paths[j],p],a.h,b.h,g.trunks);
  }
}
