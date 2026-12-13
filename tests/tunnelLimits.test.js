import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {tunnelSource} from '../alignment/tunnel-source.mjs';
import {hatchSource} from '../alignment/hatch-source.mjs';
import {accessLines,enclosureMark,hatchOpenings} from '../alignment/published-hatches.mjs';
import {accessPreview} from '../src/ship/hatchAccess.js';
import {tunnelChecks,tunnelSources} from '../src/review/tunnelLimits.js';
import {tunnelReport,trialRoof,dashPieces} from '../src/review/tunnelView.js';
import {macroReceipt,interpolate} from '../alignment/profile-datum.mjs';
import {toPaper} from '../src/review/deckStairGuide.js';
import hatch from '../data/accepted/hatch-limits.json' with {type:'json'};
import survey from '../data/evidence/hatch-limits.json' with {type:'json'};
import report from '../data/evidence/tunnel-limits.json' with {type:'json'};

test('The signed hatch readings compile into a room with door gaps and no extra No. 5 cut',()=>{
  assert.equal(hatch.scope,hatchSource(process.cwd()).scope);
  const access=accessPreview(survey),plan=accessLines(access,'orlop');
  assert.equal(plan.filter(l=>l.arc).length,2);
  assert.equal(plan.filter(l=>l.points.length===5).length,6);
  assert.equal(accessLines(access,'profile')[0].points[0][1],access.z);
  assert.deepEqual(accessLines(access,'G'),[]);
  const key='No. 5 hatch',old={id:'["orlop","No. 5 hatch",218]',deck:'orlop',feature:key};
  assert.ok(enclosureMark(old));
  assert.ok(!enclosureMark({...old,id:'new'}));
  const solved={structuralReadings:{access},consensus:{[key]:{footprintDecks:['G'],x:[30,34],y:[-2,2]}}};
  const original=[{id:'No. 5'},{id:'No. 6'}];
  assert.deepEqual(hatchOpenings(original,'orlop',solved),[original[1]]);
  assert.deepEqual(hatchOpenings(original,'G',solved),[original[1],{id:'No. 5',kind:'hatch',x0:30,x1:34,y0:-2,y1:2}]);
});

test('Every tunnel reading projects back to its own native plate and stays visible in both comparisons',()=>{
  assert.equal(tunnelSource(process.cwd()).revision,report.revision);
  assert.equal(new Set(tunnelChecks.map(q=>q.id)).size,12);
  const view=tunnelReport(report);
  for(const q of tunnelChecks){
    assert.equal(q.panels.length,2);
    const {center,width,height}=view.focus(q);
    for(const [i,[d,,u,v,,{trace}]] of q.panels.entries()){
      const {window:[x,y,w,h],path}=tunnelSources[d],png=readFileSync('evidence/'+path);
      assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20)],[w,h]);
      assert.deepEqual(trace[1],[u,v]);
      const reading=report.data[q.id][i];
      assert.equal(reading.d,d);
      if(d==='profileIII')assert.ok(dashPieces(trace).length>=2);
      trace.forEach(([a,b],j)=>{
        assert.ok(a>=x&&a<x+w&&b>=y&&b<y+h);
        const {xyz,earlier}=reading.points[j];
        const [p,r]=q.plan?toPaper(report.axes[d])(xyz):(()=>{
          const {stations,keel,scale}=macroReceipt.calibrated[d];
          const u=interpolate(stations.map(([a,b])=>[b,a]),xyz[0]);
          return [u,interpolate(keel,u)-scale*xyz[2]];
        })();
        assert.ok(Math.hypot(p-a,r-b)<.01,q.id);
        const axis=q.plan?1:2;
        for(const [sx,sy] of [earlier,[xyz[0],xyz[axis]]]){
          assert.ok(Math.abs(sx-center[0])<width/2&&Math.abs(sy-center[axis])<height/2);
        }
      });
    }
    for(const trial of [true,false]){
      const colors=new Set();
      const draw=(ps,c)=>{assert.ok(ps.flat().every(Number.isFinite));colors.add(c);};
      view.draw(q,trial,{face:draw,line:draw});
      for(const c of [0xffa04d,0x78edd2])assert.ok(colors.has(c),q.id);
    }
  }
});

test('Aft profiles agree and the forward edge choice is measurable before changing the roof',()=>{
  const r=report.stats;
  assert.ok(r.upper<.06&&r.lower>.25&&r.aft<.03&&r.bend<.03);
  assert.ok(Math.abs(r.drop-r.dropIII)<.01&&r.drop>.18);
  const [,a,b,c]=trialRoof(report);
  assert.equal(a[0],b[0]);
  assert.ok(b[1]>a[1]&&b[1]>c[1]);
  assert.equal(report.roof[3][1],6.8);
  const [cargo,tunnel]=report.data.cross.map(p=>p.points[1].xyz[0]);
  assert.ok(tunnel-cargo>4.7&&Math.abs(cargo-trialRoof(report)[0][0])<.1);
  for(const fit of Object.values(report.axes))assert.ok(fit.stations.every(row=>!/tunnel|closure/i.test(row[2])));
});
