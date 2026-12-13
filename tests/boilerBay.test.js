import {test} from 'node:test';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {workspaceStore} from '../alignment/alignment-store.mjs';
import {reviewBay} from '../src/ship/deckBay.js';
import {boilerBay,boilerChecks,validBoilers} from '../src/ship/boilerBay.js';
import {slice} from '../src/ship/steppedBay.js';
import {halfBreadth,deckZ} from '../src/ship/hull.js';
import {bulkhead,tankTopZ} from '../src/ship/structures.js';

let state;
const root=fileURLToPath(new URL('../',import.meta.url));
await workspaceStore(root)({method:'GET'},{writeHead(){},end(v){state=JSON.parse(v);}});
const before=JSON.stringify(state);
const bay=boilerBay(reviewBay(state),state);
const {rows,boilers,geometry}=bay;
const close=(a,b,eps=1e-7)=>assert.ok(Math.abs(a-b)<eps,a+' vs '+b);
const area=ring=>Math.abs(ring.slice(1).reduce((sum,[x,y],i)=>sum+ring[i][0]*y-ring[i][1]*x,0)/2);

test('six boiler rooms feed three casings with two F edges pinned to the dividers',()=>{
  assert.deepEqual(rows.map(r=>r.cuts.length),[6,6,3,3,3]);
  assert.equal(boilerChecks.length,9);
  for(const r of rows)for(const c of r.cuts){
    const b=bay.fit.consensus[c.feature].perDeck[r.deck];
    close(c.h,b.halfBreadth);
    const trace=boilers.traces[c.n];
    if(r.deck==='F'&&c.part==='b'&&c.n!==3){
      close(c.x1,trace.forward);
      close(c.x1-b.x[1],c.n===2?.816:.980,.01);
    }else if(c.core){
      close(c.x1,trace.outside[r.deck][1]);close(c.x0,trace.outside[r.deck][0]);
      for(const k of [0,1]){
        const [e,d,t]=['E','D','C'].map(key=>trace.outside[key][k]);
        assert.ok((d-e)*(t-d)>=-1e-9);
      }
    }else close(c.x1,b.x[1]);
    if(!c.core)close(c.x0,b.x[0],c.shared ? .08 : 1e-7);
    if(c.part==='a')assert.ok(c.x1<c.divider);
    if(c.part==='b')assert.ok(c.x0>=c.divider);
  }
  assert.deepEqual(rows[1].cuts.filter(c=>c.shared).map(c=>c.x0),[bulkhead('J').x,bulkhead('E').x]);
  assert.equal(before,JSON.stringify(state));
});

test('deck area balances the cutouts and every side meets its shell',()=>{
  for(const [i,g] of geometry.entries()){
    for(const [x,y,z] of g.outer){
      close(deckZ(g.deck,x),z);close(halfBreadth(x,z),Math.abs(y));
    }
    for(const [x,y,z] of g.tank.flat())close(z,tankTopZ(x,y));
    const deck=g.plates.reduce((sum,t)=>sum+area([...t,t[0]]),0);
    close(deck+g.rings.reduce((sum,r)=>sum+area(r),0),area(g.outer));
    for(const c of rows[i].cuts){
      const transverse=slice(g.plates,0,(c.x0+c.x1)/2);
      assert.ok(transverse.length);
      for(const line of transverse)assert.ok(line.every(([y])=>Math.abs(y)>=c.h-1e-8));
    }
  }
  assert.ok(boilers.audit.minSide>2.5);
});

test('J has a square return and no casing adds a false diagonal to the head of a bulkhead',()=>{
  for(const g of geometry)for(const t of [...g.walls,...g.trunks]){
    const [a,b,c]=t;
    const u=b.map((x,i)=>x-a[i]),v=c.map((x,i)=>x-a[i]);
    assert.ok(Math.hypot(...u.map((x,i)=>x*v[(i+1)%3]-v[i]*u[(i+1)%3]))>1e-9);
  }
  const f=geometry[1];
  for(const group of boilers.groups){
    const x=boilers.station(group.ids[1],'F');
    const top=rows[2].cuts.find(c=>c.n===group.n);
    assert.ok(top.x0<x&&x<top.x1);
    const lines=slice(f.walls,1,0);
    const touches=([u])=>Math.abs(u-x)<1e-6;
    assert.ok(!lines.some(([a,b])=>(touches(a)||touches(b))&&Math.abs(a[1]-b[1])>.01));
    assert.ok(!f.walls.some(t=>t.every(p=>p[0]===x)));
    if(group.n===3){
      const a=rows[1].cuts[0].x1;
      const wall=lines.filter(seg=>seg.every(([u])=>Math.abs(u-a)<1e-6));
      close(wall.reduce((sum,[p,q])=>sum+Math.abs(q[1]-p[1]),0),deckZ('E',a)-deckZ('F',a));
      const cap=lines.filter(seg=>seg.every(([u,z])=>u>=a&&u<=x&&Math.abs(z-deckZ('E',u))<.005));
      close(cap.reduce((sum,[p,q])=>sum+Math.abs(q[0]-p[0]),0),x-a);
    }
  }
});

test('bulkheads change station at F and stop at their documented heights',()=>{
  assert.deepEqual(geometry.map(g=>g.ribs.length),[7,7,7,1,0]);
  for(const [id,i,offset] of [['G',3,-.84],['F',4,.65]]){
    close(geometry[1].ribs[i][0][0],bulkhead(id).x);
    close(geometry[2].ribs[i][0][0],bulkhead(id).x+offset);
    close(geometry[2].ribs[i][0][2],deckZ('E',bulkhead(id).x+offset));
  }
});

test('boiler draft changes are scoped to a pair and rebuild the connecting walls',()=>{
  assert.ok(!validBoilers({F:{'3b.left':.2}}));
  assert.ok(!validBoilers({C:{'1u.width':.7}}));
  assert.ok(!validBoilers({G:{'1u.right':.2}}));
  assert.ok(validBoilers({C:{'2u.width':.3}}));
  const r=rows[4];
  const affected=boilers.affected(r).filter(c=>c.depends.includes('2u.width'));
  assert.deepEqual(affected.map(c=>c.id),['2.F','2.D']);
  boilers.apply(r,{'2u.width':.3});
  assert.notDeepEqual(bay.geometry[3].walls,geometry[3].walls);
  assert.deepEqual(bay.geometry[4].rings[0],geometry[4].rings[0]);
  boilers.apply(r,{});
  assert.deepEqual(bay.geometry[4].rings,geometry[4].rings);
  assert.equal(before,JSON.stringify(state));
});


test('NARA bends reach the actual 3D section, including the short foot on Plate VI',()=>{
  const lines=geometry.slice(1,4).flatMap(g=>slice(g.walls,1,0));
  function gap([x,z]){
    return Math.min(...lines.map(([[a,b],[c,d]])=>{
      const t=Math.max(0,Math.min(1,((x-a)*(c-a)+(z-b)*(d-b))/((c-a)**2+(d-b)**2||1)));
      return Math.hypot(a+t*(c-a)-x,b+t*(d-b)-z);
    }));
  }
  for(const [n,trace] of Object.entries(boilers.traces)){
    for(const curve of trace.boundaries){
      for(const [x,z] of curve){
        if(z<deckZ('F',x)+.5||z>deckZ('C',x)-.15)continue;
        assert.ok(gap([x,z])<.05,'No. '+n+' at '+x+' missed by '+gap([x,z]));
      }
    }
  }
  const x=rows[1].cuts[1].x1;
  close(gap([x,deckZ('F',x)+.47]),0);
});

test('all nine upper outlines distinguish fan trunks and ink-registered inner partitions',()=>{
  for(const r of rows.slice(2)){
    const mesh=bay.fit.reconciliation[r.deck];
    assert.ok(mesh.minDet>.15);
    assert.ok(Math.max(...Object.values(mesh.residuals))<.003);
    for(const {core:[a,b],x0,x1,n} of r.cuts){
      assert.ok(x0<a&&a<b&&b<x1);
      const trace=boilers.traces[n];
      if(r.deck==='C'){
        const key='uptake '+n;
        assert.deepEqual([a,b],bay.fit.consensus[key+', casing proper'].perDeck.C.x);
        assert.deepEqual([x0,x1],bay.fit.consensus[key].perDeck.C.x);
        assert.equal(trace.guides.length,n===3?4:5);
        close(a,trace.measured.C[0],.1);
        close(b,trace.measured.C[1],.1);
      }
    }
  }
  for(const g of geometry.slice(2,4))assert.ok(g.trunks.length);
});

test('registration preserves the direction of every NARA mesh triangle',()=>{
  const {cols,rows,offsets:o,dx,dy}=bay.fit.reconciliation.profile;
  let min=Infinity;
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++)for(const s of [1,-1]){
    const a=2*(i+j*(cols+1)+(s>0?0:cols+2)),x=a+s*2,y=a+s*2*(cols+1);
    min=Math.min(min,((s*dx+o[x]-o[a])*(s*dy+o[y+1]-o[a+1])-(o[y]-o[a])*(o[x+1]-o[a+1]))/dx/dy);
  }
  assert.ok(min>.15);
});

test('the bunker roof steps at upper G and the lower divider meets the low landing',()=>{
  const [g,f,e]=geometry;
  const roof=f.roof;
  const {x0,x1,h,z,pivot,step,high,low}=roof;
  close(step,boilers.station('G','F'));
  close(pivot,boilers.station('G','G'));
  close(pivot-step,.84);
  close(high-low,14/30);
  close(z(pivot),low);
  close(z(x0),high);close(z(x1),low);
  for(const y of [0,-h+.01,h-.01]){
    const deck=slice(f.plates,1,y).filter(line=>line.every(([x])=>x>=x0&&x<=x1));
    close(deck.reduce((sum,[a,b])=>sum+Math.abs(a[0]-b[0]),0),x1-x0);
    let rise=0;
    for(const [[a,u],[b,v]] of deck){
      if(Math.abs(a-b)<1e-7){close(a,step);rise+=Math.abs(u-v);}
      else{close(u,v);close(u,(a+b)/2<step?high:low);}
    }
    close(rise,14/30);
    const shoulders=slice(g.walls,1,y);
    for(const x of [x0,x1]){
      assert.ok(shoulders.flat().some(([u,v])=>Math.abs(x-u)<1e-6&&Math.abs(z(x)-v)<1e-6));
    }
    for(const [part,x,extreme,value] of [[e,step,Math.min,high],[f,pivot,Math.max,low]]){
      const end=slice(part.ends,1,y).flat().filter(([u])=>Math.abs(u-x)<1e-6);
      close(extreme(...end.map(p=>p[1])),value);
    }
  }
  const row=rows[1];
  boilers.apply(row,{'2a.right':.3,'2b.left':-.2});
  close(bay.geometry[1].roof.x0,x0+.3);
  close(bay.geometry[1].roof.x1,x1-.2);
  boilers.apply(row,{});
});
