import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {junctionChecks,junctionSources} from '../src/review/stairJunctions.js';
import {junctionSource} from '../alignment/junction-source.mjs';
import {fitCrossFlight,treadReading,roofSection} from '../alignment/published-edges.mjs';
import {toPaper} from '../src/review/deckStairGuide.js';
import {junctionReport} from '../src/review/junctionView.js';
import report from '../data/evidence/stair-junctions.json' with {type:'json'};

const near=(a,b,tol=1e-6)=>assert.ok(Math.abs(a-b)<tol,a+' vs '+b);
test('F cross flight uses local tread width on the moving landing axis and preserves its rise',()=>{
  const landing=[[1,1.285],[2.83,1.285],[2.83,3],[1,3]];
  const treads=Array.from({length:7},(_,i)=>({z:10+i*.17}));
  const row={id:'grand.F',landing,flights:[{name:'Cross flight',first:true,count:7,treads},{name:'Port return'}]};
  const a=fitCrossFlight(row),f=a.flights[0];
  near(treadReading.width,1.763,.002);
  near(f.start[0],1.915);
  near(f.start[1],-1.804,.002);
  near(f.finish[1],1.285);
  assert.equal(a.flights[1],row.flights[1]);
  assert.equal(a.landing,landing);
  assert.deepEqual(f.treads.map(t=>t.z),treads.map(t=>t.z));
  f.treads.forEach(({front,back},i)=>{
    near(front[1][0]-front[0][0],treadReading.width);
    if(i)assert.deepEqual(front,f.treads[i-1].back);
    assert.ok(back[0][1]>front[0][1]);
  });
  const moved=fitCrossFlight({...row,landing:landing.map(([x,y])=>[x+5,y])});
  near(moved.flights[0].start[0],f.start[0]+5);
  const reverse=fitCrossFlight({...row,flights:[{...row.flights[0],first:false}]}).flights[0];
  assert.deepEqual(reverse.start,f.finish);
  assert.deepEqual(reverse.finish,f.start);
  assert.throws(()=>fitCrossFlight(row,{...treadReading,width:1.9}),/X outside/);
  assert.throws(()=>fitCrossFlight(row,{...treadReading,footY:1.4}),/Y outside/);
});

test('bunker sections move with the parent wall and floor without inferring breadth',()=>{
  for(const id of ['G','E']){
    const a=roofSection(id),b=roofSection(id,{station:a.x+2,high:a.high+1,floor:a.low-2});
    assert.equal(a.breadth,null);
    assert.ok(a.high-a.low>.4&&a.high-a.low<.5);
    a.path.forEach(([x,z],i)=>{
      near(b.path[i][0],x+2);
      near(b.path[i][1],z+1);
    });
    assert.throws(()=>roofSection(id,{floor:a.high}),/Z outside/);
  }
});

test('junction checks resolve to native ink with reversible plan projections',()=>{
  assert.equal(junctionSource(process.cwd()).revision,report.revision);
  assert.equal(new Set(junctionChecks.map(q=>q.id)).size,12);
  for(let g=0;g<4;g++)assert.equal(junctionChecks.filter(q=>q.group===g).length,3);
  for(const q of junctionChecks){
    assert.equal(q.panels.length,2);
    q.panels.forEach(([key,,u,v,,{trace,level}],i)=>{
      const {d,path,window:[x,y,w,h]}=junctionSources[key],bytes=readFileSync('evidence/'+path);
      assert.deepEqual([bytes.readUInt32BE(16),bytes.readUInt32BE(20)],[w,h]);
      assert.deepEqual(trace[1],[u,v]);
      const panel=report.data[q.id][i];
      assert.equal(panel.level,level);
      assert.equal(panel.d,d);
      trace.forEach(([a,b],j)=>{
        assert.ok(a>=x&&a<x+w&&b>=y&&b<y+h,q.id+' '+key);
        if(q.plan){
          const [s,t]=toPaper(report.axes[d])(panel.points[j].xyz);
          near(s,a,.01);near(t,b,.01);
        }
      });
    });
  }
});

test('every 3D comparison resolves real rises and both source strokes on both fits',()=>{
  for(const step of junctionChecks)for(const trial of [true,false]){
    const colors=new Set();
    const draw=(pts,color)=>{assert.ok(pts.flat().every(Number.isFinite));colors.add(color);};
    junctionReport(report).draw(step,trial,{face:draw,line:draw});
    for(const c of [0x59859a,0x4b788c,0xffa04d,0x78edd2])assert.ok(colors.has(c),step.id);
  }
});

test('independent post measurements check the profile and preserve the D/E discrepancy',()=>{
  const x=(k,i)=>report.data[k][i].points[1].xyz[0];
  for(const [i,r] of report.comparisons.entries()){
    near(x(i?'cPost':'bPost',0),x('turn',i),.07);
    assert.ok(r.profileTurnMiss<-.35&&r.profileTurnMiss>-.50);
    near(r.shortFlight,1,.03);
    near(x('through',i),64.008,.03);
  }
  near(x('landingEnd',1)-x('landingEnd',0),.97,.03);
  assert.equal(junctionChecks.find(q=>q.id==='landing').panels[0][3],3192);
});