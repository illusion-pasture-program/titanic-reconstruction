import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {fitBank} from '../alignment/published-bank.mjs';
import {hatchSource} from '../alignment/hatch-source.mjs';
import {hatchChecks,hatchSources} from '../src/review/hatchLimits.js';
import {hatchReport,hatchDisplay,dashStrokes} from '../src/review/hatchView.js';
import {toPaper} from '../src/review/deckStairGuide.js';
import {macroFrame} from '../src/ship/relativeLayout.js';
import {swingDoor} from '../src/ship/swingDoor.js';
import {accessPreview} from '../src/ship/hatchAccess.js';
import {structureModel,reviewedOpenings} from '../src/ship/structureModel.js';
import report from '../data/evidence/hatch-limits.json' with {type:'json'};
import survey from '../data/evidence/forward-bank.json' with {type:'json'};

const near=(x,y,tol=1e-5)=>assert.ok(Math.abs(x-y)<tol,x+' vs '+y);
test('Forward stair openings and treads move with the hatch and preserve the approved ascent',()=>{
  const original=structureModel({},'forward-third'),h=survey.hatches[0];
  const a=fitBank(original,h),b=fitBank(original,{...h,b:h.b+.3});
  assert.ok(a.gap>.7);
  near(a.flights[0].a,h.b+1.50,.01);
  near(a.flights[0].hi,-a.flights[1].lo);
  near(a.flights[1].hi,a.flights.at(-1).hi);
  near(a.flights.at(-1).hi,survey.data.far[1].points[0].xyz[1],.01);
  near(a.flights[1].hi-a.flights[1].lo,2.38,.01);
  a.flights.forEach((f,i)=>{
    assert.equal(f.n,original.flights[i].n);
    assert.ok(f.start>f.end&&f.high>f.z);
    near(b.flights[i].a,f.a+.3);
    near(b.flights[i].b,f.b+.3);
    assert.ok(reviewedOpenings([],f.top,[a]).some(o=>o.x0===f.a&&o.x1===f.b&&o.y0===f.lo&&o.y1===f.hi));
    // The port and starboard C-D rises share a single side projection.
    assert.ok(a.lines.some(l=>l.key[0]===f.d&&l.d==='profile'&&l.points[0][0]===f.start&&l.points[0][1]===f.z));
  });
  assert.throws(()=>fitBank(original,{...h,b:230}),/stairs · X/);
  assert.throws(()=>fitBank(original,h,macroFrame({level:()=>8})),/stairs\/DP · Z/);
});

test('A door rotates about a jamb on an arbitrary wall and cannot silently shrink to fit',()=>{
  const spec={path:'room/entry',start:[1,2],end:[4,6],offset:1,width:1.25,z:2,height:2,ceiling:4.5,hinge:'start',side:1};
  const closed=swingDoor(spec,0),open=swingDoor(spec,90);
  assert.deepEqual(open.pivot,closed.pivot);
  near(open.endPoint[0],.6);near(open.endPoint[1],3.55);
  near(closed.endPoint[0],closed.jambs[1][0]);
  for(const [x,y] of open.arc)near(Math.hypot(x-open.pivot[0],y-open.pivot[1]),spec.width);
  assert.throws(()=>swingDoor({...spec,width:4.6},60),/room\/entry · Y/);
  assert.throws(()=>swingDoor({...spec,height:2.8},60),/room\/entry · Z/);
  assert.throws(()=>swingDoor(spec,110),/swing/);
});

test('No. 5 enclosure follows O and its floors, retaining both mirrored openings',()=>{
  const parent=macroFrame();
  const a=accessPreview(report,0),b=accessPreview(report,90,macroFrame({
    station:k=>parent.station(k)+1,level:(d,x)=>parent.level(d,x-1)+.3}));
  near(a.b-a.a,4.14,.01);
  near(a.right-a.left,1.26,.01);
  near(b.a,a.a+1);near(b.left,a.left+1);near(b.z,a.z+.3);
  near(b.doors[0].endPoint[1],-b.doors[1].endPoint[1]);
  for(const [i,door] of b.doors.entries()){
    near(door.pivot[0],b.right);
    near(door.endPoint[0],b.right);
    near(door.width,a.doors[i].width);
    assert.ok(Math.abs(door.endPoint[1])<Math.abs(door.pivot[1]));
    near(door.leaf[0][2],b.z);near(door.leaf[2][2],b.z+door.height);
  }
  assert.throws(()=>accessPreview(report,45,macroFrame({station:k=>k==='N'?35:parent.station(k)})),/O-N\/h5 · X/);
});

test('No. 5 discrepancies remain visible on the independent fit and all 24 traces round-trip',()=>{
  assert.equal(hatchSource(process.cwd()).revision,report.revision);
  assert.equal(new Set(hatchChecks.map(q=>q.id)).size,12);
  const difference=(k,field)=>report.data[k][1].points[1][field][0]-report.data[k][0].points[1][field][0];
  near(difference('aftFace','xyz'),.08,.01);
  near(difference('foreFace','xyz'),.62,.01);
  near(difference('foreFace','earlier'),0,.03);
  for(const f of Object.values(report.axes))assert.ok(f.stations.every(p=>!/No. [45] hatch/i.test(p[2])));
  for(const q of hatchChecks){
    assert.equal(q.panels.length,2);
    for(const [i,[d,,u,v,,{trace,side}]] of q.panels.entries()){
      const {window:[x,y,w,h],path}=hatchSources[d],png=readFileSync('evidence/'+path);
      assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20)],[w,h]);
      const row=report.data[q.id][i];
      assert.equal(row.side,side);assert.equal(row.d,d);
      assert.deepEqual([u,v],trace[1]);
      trace.forEach(([a,b],j)=>{
        assert.ok(a>=x&&a<x+w&&b>=y&&b<y+h,q.id);
        const [p,r]=toPaper(report.axes[d])(row.points[j].xyz);
        near(p,a,.01);near(r,b,.01);
      });
    }
    for(const trial of [true,false]){
      const colors=new Set();
      const draw=(ps,c)=>{assert.ok(ps.flat().every(Number.isFinite));colors.add(c);};
      hatchReport(report).draw(q,trial,{face:draw,line:draw,angle:trial?90:0});
      for(const c of [0xffa04d,0x78edd2])assert.ok(colors.has(c),q.id);
      assert.equal(colors.has(0xf9c259),hatchReport(report).hasDoors(q));
    }
  }
});

test('No. 4 guides sit on the two surveyed edges and preserve the gaps in each view',()=>{
  const q=hatchDisplay.find(q=>q.id==='dash');
  for(const [i,panel] of q.panels.entries()){
    const options=panel[5],{trace,strokes,target}=options;
    assert.equal(strokes.length,6);
    const expected=report.data.dash[i].points.map(p=>p.xyz);
    const world=dashStrokes(options,expected);
    for(const [j,[[a,y],[b,z]]] of strokes.entries()){
      assert.ok(b>a);
      assert.equal(y,trace[j<3?0:3][1]);
      assert.equal(z,y);
      if(j%3)assert.ok(a>strokes[j-1][1][0]);
      for(const [k,x] of [a,b].entries()){
        const [u,v]=toPaper(report.axes.orlop)(world[j][k]);
        near(u,x,.01);near(v,y,.01);
      }
    }
    assert.ok(strokes[0][1][0]<target[0]&&target[0]<strokes[1][0][0]);
  }
});
