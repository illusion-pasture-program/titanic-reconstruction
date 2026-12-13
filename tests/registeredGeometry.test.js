import test from 'node:test';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {validWalls} from '../alignment/shared-walls.mjs';
import {solve, axes, metres, scan, reconciledMapping} from '../alignment/network.mjs';
import {workspaceStore} from '../alignment/alignment-store.mjs';
import {invert} from '../src/planWarp.js';
import {bulkhead,bulkheadX,levelZ} from '../src/ship/structures.js';

const plan={plane:'deck',x0:0,x1:60,yTop:12,height:240,pxPerM:10,toScan:[1,0,0,0,1,0]};
const sheets={A:plan,B:plan,C:plan,D:plan};
function mark(deck,kind,pts,properties={}){
  return {id:deck,deck,feature:'arbitrary new trace',kind,points:pts.map(p=>scan(plan,p)),tie:true,weight:1,...properties};
}
const box=(d,x,w,h,properties)=>mark(d,'box',[[x,h],[x+w,h],[x+w,-h],[x,-h]],properties);
const near=(a,b,tol=1e-7)=>assert.ok(Math.abs(a-b)<tol,`${a} differs from ${b}`);

test('a partial wall tie cannot change the opposite wall, add a solid level or bind a withheld reading',()=>{
  const input=[box('A',12,3,2,{sym:true}),box('B',12.1,3.1,2.1),box('C',12.1,8,5,{tieAxis:'x',side:'low'}),box('D',11,9,3,{hold:true})];
  const before=JSON.stringify(input);
  const {geometry:g,consensus}=solve(sheets,input);
  assert.equal(JSON.stringify(input),before);
  assert.deepEqual(g.A,g.B);
  near(g.A[0][0],g.C[0][0]);
  assert.ok(g.C[1][0]-g.A[1][0]>3);
  const c=consensus[input[0].feature];
  near(c.x[1],g.A[1][0]);
  assert.deepEqual(c.footprintDecks,['A','B']);
  assert.equal(g.D,undefined);
});

test('paired circles share a radius and mirrored centres without using a feature-name catalogue',()=>{
  const input=['A','B'].flatMap((d,i)=>[1,-1].map(sign=>{
    const x=14+i*.2,y=sign*(3+i*.1);
    return mark(d,'circle',[[x,y],[x+.7+sign*.1,y]],{id:d+sign,pair:d});
  }));
  const {geometry:g}=solve(sheets,input);
  for(const i of [0,1]){
    near(g.A1[i][0],g['B-1'][i][0]);
    near(g.A1[i][1],-g['B-1'][i][1]);
  }
  const pending=solve(sheets,[{...input[0],pendingMirror:true}]);
  assert.equal(Object.keys(pending.geometry).length,0);
});

test('conflicting ink remains measurable and does not invert any triangle',()=>{
  const input=[8,13].map((value,i)=>mark('A','line',[[10,5],[10,-5]],{id:String(i),tie:false,anchor:{axis:0,value}}));
  const {geometry,reconciliation:{A:grid}}=solve({A:plan},input);
  assert.ok(grid.minDet>0);
  assert.ok(Math.max(...Object.values(grid.residuals))>=2.49);
  near(geometry[0][0][0],8);near(geometry[1][0][0],13);
});

test('workspace uses the same geometry across all tied levels and documented bulkhead stations',async()=>{
  const root=fileURLToPath(new URL('../',import.meta.url));
  let state;
  await workspaceStore(root)({method:'GET'},{writeHead(){},end(v){state=JSON.parse(v);}});
  const {plans,observations,sharedWalls}=state;
  const fit=solve(plans,observations,sharedWalls);
  for(const [d,grid] of Object.entries(fit.reconciliation))assert.ok(grid.minDet>0,d);
  for(const c of Object.values(fit.consensus)){
    if(c.footprintDecks.length<2 || !['box','circle'].includes(c.kind))continue;
    for(const d of c.footprintDecks){
      const r=c.perDeck[d];
      if(c.kind==='circle'){
        for(const k of ['x','y','radius'])near(c[k],r[k]);
      }else{
        for(const k of ['x','y'])for(const i of [0,1])near(c[k][i],r[k][i]);
      }
    }
  }
  for(const o of observations){
    if(o.hold||o.pendingMirror)continue;
    const p=plans[o.deck],map=reconciledMapping(p,fit.fields[o.deck],fit.reconciliation[o.deck]);
    for(const s of o.points){
      const v=metres(p,s),w=invert({map},...map(...v));
      near(v[0],w[0],1e-5);near(v[1],w[1],1e-5);
    }
    if(o.anchor && p.plane==='deck' && /^bulkhead [A-P]$/.test(o.feature)){
      const b=bulkhead(o.feature.slice(-1)),level=o.deck==='lowerOrlop'?'lower orlop':o.deck;
      const x=bulkheadX(b,levelZ(level,b.x));
      for(const v of fit.geometry[o.id])near(v[0],x);
    }
  }
});

const join=(a,side,b,other='line',axis='x')=>({axis,a:{id:a,side},b:{id:b,side:other}});
const station=(id,x)=>mark('A','line',[[x,8],[x,-8]],{id,feature:id,tie:false,anchor:{axis:0,value:x}});

test('a fixed station reaches a box through another box and crosses only tied walls',()=>{
  const input=[box('A',12,3,2),box('B',12.2,3,2.1),
    box('C',12.2,7,3,{tieAxis:'x',side:'low'}),box('D',11,7,4,{tie:false,rect:true}),
    box('A',15.1,2,1,{id:'room',feature:'another space',tie:false,rect:true}),station('frame',15.25)];
  const links=[join('A','high','room','low'),join('room','low','frame')];
  const original=JSON.stringify(input);
  assert.ok(validWalls(links,input,sheets,axes));
  assert.ok(!validWalls([...links,join('frame','line','room','low')],input,sheets,axes));
  assert.ok(!validWalls([join('A','low','missing')],input,sheets,axes));
  assert.ok(!validWalls([join('A','high','frame','line','z')],input,sheets,axes));
  for(const order of [links,[...links].reverse()]){
    const f=solve(sheets,input,order);
    assert.ok(f.wallResults.every(w=>!w.issue));
    near(f.geometry.A[1][0],15.25);
    near(f.geometry.B[2][0],15.25);
    near(f.geometry.room[3][0],15.25);
    near(f.consensus[input[0].feature].x[1],15.25);
    assert.ok(f.geometry.C[1][0]>18 && f.geometry.D[1][0]>17);
  }
  assert.equal(JSON.stringify(input),original);
});

test('free walls meet by confidence, withhold suspends a link and unlink restores independent geometry',()=>{
  const input=[box('A',12,3,2,{tie:false}),box('B',15.4,2,1,{feature:'adjacent',tie:false,weight:4})];
  const links=[join('A','high','B','low')];
  const f=solve(sheets,input,links);
  near(f.geometry.A[1][0],15.32);
  near(f.geometry.B[0][0],15.32);
  near(solve(sheets,input).geometry.A[1][0],15);
  for(const prop of ['hold','pendingMirror']){
    const held=solve(sheets,[input[0],{...input[1],[prop]:true}],links);
    assert.ok(held.wallResults[0].issue);
    near(held.geometry.A[1][0],15);
  }
});

test('a section anchor can constrain a symmetric deck wall on the shared physical axis',()=>{
  const section={...plan,plane:'section'};
  const input=[box('A',14,4,2,{tie:false,rect:true,sym:true}),{...station('limit',2.2),deck:'S'}];
  const f=solve({A:plan,S:section},input,[join('A','high','limit','line','y')]);
  near(f.geometry.A[0][1],2.2);
  near(f.geometry.A[2][1],-2.2);
  near(f.geometry.limit[0][0],2.2);
});

test('contradictory known stations and reversed walls stay visible as issues',()=>{
  const input=[box('A',12,3,2,{tie:false}),station('one',16),station('two',15.3)];
  const f=solve(sheets,input,[join('A','high','one'),join('A','high','two')]);
  assert.ok(f.wallResults.every(r=>r.issue));
  near(f.geometry.one[0][0],16);
  near(f.geometry.two[0][0],15.3);
  assert.ok(solve(sheets,input,[join('A','low','one')]).wallResults[0].issue);
});
