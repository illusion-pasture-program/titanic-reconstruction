import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {fanRun,landingFraction,fitAft,fitLanding} from '../alignment/published-junctions.mjs';
import {bankChecks,bankSources} from '../src/review/forwardBank.js';
import {bankReport} from '../src/review/bankView.js';
import {bankSource} from '../alignment/bank-source.mjs';
import {toPaper} from '../src/review/deckStairGuide.js';
import report from '../data/evidence/forward-bank.json' with {type:'json'};
import survey from '../data/evidence/stair-junctions.json' with {type:'json'};

const near=(a,b,tol=1e-6)=>assert.ok(Math.abs(a-b)<tol,a+' vs '+b);
test('Aft Grand rebuilds both fans on the same relative run with a fixed outer opening',()=>{
  const rises=['B','C'].map(d=>({id:'aftGrand.'+d,v:{first:10,last:6,split:60,width:5,curve:.3,reverse:0}}));
  const g={core:'aftGrand',foot:survey.stairs.aftGrand.foot,end:survey.stairs.aftGrand.end,
    edge:3.16,base:{throat:2.84},rises};
  const s={core:'aftSecond',wall:35,hatchHalfWidth:2.8,base:{gap:0,landing:2.32,run:1.87,span:5.88,well:2},
    rises:['C','D','E','F'].map(d=>({id:'aftSecond.'+d,v:{first:8,last:8,split:50,reverse:0}}))};
  const a=fitAft([g,s]),moved=fitAft([{...g,foot:g.foot+2,end:g.end+2},s]);
  near(a.turn-g.foot,fanRun);near(moved.turn,a.turn+2);
  near(a.end,g.end);near(a.turn,91.934,.001);
  a.rises.forEach((r,i)=>{
    near(a.turn,survey.data[i?'cPost':'bPost'][0].points[1].xyz[0],.08);
    const [centre,port,starboard]=r.flights;
    near(centre.finish[0],a.turn);
    assert.equal(centre.treads[0].front.length,17);
    near(port.start[1],-starboard.start[1]);
    near(port.treads[0].front[0][0],a.turn);
    near(port.treads[0].front[1][0],a.end);
  });
  assert.throws(()=>fitAft([{...g,end:g.foot+1},s]),/landing \/ X/);
});

test('Second-class landing follows the parent decks and recalculates each riser',()=>{
  const row={id:'second.D',bottom:16.58859944,topZ:19.78899944,v:{},flights:[true,false].map(first=>({
    first,count:9,treads:Array.from({length:9},()=>({}))}))};
  const a=fitLanding(row),b=fitLanding({...row,topZ:row.topZ+1});
  near(a.z,survey.data.landing[0].points[1].xyz[2],.002);
  near(b.z-a.z,landingFraction);
  near(b.flights[0].treads.at(-1).z,b.z);
  near(b.flights[1].treads[0].base,b.z);
  near(b.flights[1].treads.at(-1).z,b.topZ);
  assert.throws(()=>fitLanding({...row,topZ:row.bottom}),/landing \/ Z/);
});

test('All 12 paired checks use native windows with the stair and No. 2 withheld from the fit',()=>{
  assert.equal(bankSource(process.cwd()).revision,report.revision);
  assert.equal(new Set(bankChecks.map(q=>q.id)).size,12);
  for(const f of Object.values(report.axes))assert.ok(f.stations.every(p=>!/stairs|No. 2 hatch/i.test(p[2])));
  for(const q of bankChecks){
    assert.equal(q.panels.length,2);
    for(const [i,[d,,u,v,,{trace,flight}]] of q.panels.entries()){
      const {window:[x,y,w,h],path}=bankSources[d],png=readFileSync('evidence/'+path);
      assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20)],[w,h]);
      const row=report.data[q.id][i];
      assert.equal(row.flight,flight);
      assert.equal(row.d,d);
      assert.deepEqual([u,v],trace[1]);
      trace.forEach(([a,b],j)=>{
        assert.ok(a>=x&&a<x+w&&b>=y&&b<y+h);
        if(!q.plan)return;
        const [p,r]=toPaper(report.axes[d])(row.points[j].xyz);
        near(p,a,.01);near(r,b,.01);
      });
    }
    for(const trial of [true,false]){
      const colors=new Set();
      const draw=(ps,c)=>{assert.ok(ps.flat().every(Number.isFinite));colors.add(c);};
      bankReport(report).draw(q,trial,{face:draw,line:draw});
      for(const c of [0x78bada,0xffa04d,0x78edd2])assert.ok(colors.has(c),q.id);
    }
  }
});

test('No. 2 stays close across plans even when symbol positions and profile disagree',()=>{
  const [n,c,f,g]=report.comparisons;
  for(const r of [n,c,f,g])near(r.rim,report.hatches[0].b,.14);
  near(n.gap,c.gap,.03);near(f.gap,g.gap,.02);
  assert.ok(c.gap-f.gap>1.2);
  near(f.length,g.length,.04);
  near(f.width,2*g.width,.1);
  assert.ok(report.data.lowest[1].points[1].xyz[0]-g.start-g.length>1);
});