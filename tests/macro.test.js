import {previousGrid,macroReceipt} from '../alignment/profile-datum.mjs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {workspaceStore} from '../alignment/alignment-store.mjs';
import {checkProfiles,profiles,stationFit,proposedZ,proposalFrame,previousFrame,stats} from '../alignment/macro-profile.mjs';
import {auditGrid} from '../alignment/distortion.mjs';
import {solve,metres,mapping} from '../alignment/network.mjs';
import {registerSheet} from '../alignment/registration.mjs';
import {previousDeckZ as deckZ} from '../src/ship/hull.js';
import {bulkhead} from '../src/ship/structures.js';
import {structureModel} from '../src/ship/structureModel.js';
import {structureParts} from '../src/ship/structureMesh.js';
import {ids} from '../src/ship/structureReviews.js';
import {compileLayout,compileAccess,accessDefinition,macroFrame,LayoutConflict} from '../src/ship/relativeLayout.js';

const source=JSON.parse(readFileSync('data/evidence/macro-profile-checks.json'));
let state;
await workspaceStore(process.cwd())({method:'GET'},{writeHead(){},end(v){state=JSON.parse(v);}});
const fit=solve(state.plans,state.observations,state.sharedWalls);
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,a+' vs '+b);
for(const d of profiles)test('Unforced elevations and full sheet smoothness on '+d,()=>{
  const {grid,points,fit:f}=checkProfiles(state,d,source,previousGrid(d,readFileSync(macroReceipt.previous.grids[d].path)));
  assert.equal(fit.reconciliation[d].calibration,macroReceipt.scope);
  assert.deepEqual(fit.reconciliation[d].offsets,grid.offsets);
  const verify=points.filter(p=>p.group==='verify');
  assert.equal(verify.length,d==='profile'?54:81);
  assert.ok(stats(verify,'gap').median<.085);
  assert.ok(stats(verify,'gap').p90<.17);
  assert.ok(stats(verify,'gap').mean<stats(verify,'delta').mean);
  assert.ok(stats(f.loo).max<.31);
  assert.ok(stats(points.filter(p=>p.group==='tank')).max<.10);
  assert.ok(grid.minDet>.90);
  const a=auditGrid(state.plans[d],null,grid);
  assert.ok(a.bow.value<.05&&a.change.value<.20);
  for(const p of points){
    const [u,v]=f.invert(f.project(p.pixel));
    near(u,p.pixel[0]);near(v,p.pixel[1]);
  }
  const plan=state.plans[d],pixel=verify[0].pixel,raw=metres(plan,pixel);
  const [x,z]=mapping(plan,fit.fields[d])(...raw);
  near(x,verify[0].x);near(z,verify[0].z);
  // Even an impossible new local control must report the real gap.
  const pinned=registerSheet(plan,()=>[0,0],[{id:'conflict',point:raw,target:z+1,weight:1000,axis:1}]);
  assert.deepEqual(pinned.offsets,grid.offsets);
  assert.ok(Math.abs(pinned.residuals.conflict-1)<.005);
  assert.ok(stats(verify,'prior').median>stats(verify,'gap').median);
  // A local stair or hatch cannot change this projection.
  const clean=stationFit({...state,observations:state.observations.filter(o=>!(/hatch|stair|casing/.test(o.feature)))},d);
  assert.equal(clean.scale,f.scale);
  assert.deepEqual(clean.keel,f.keel);
  assert.deepEqual(clean.stations,f.stations);
});

test('Taper keeps the midship ladder, published endpoints, upper decks and paired lower surfaces',()=>{
  for(const x of [0,105,259.08])for(const d of ['B','C','D','E','F','G'])near(proposedZ(d,x),deckZ(d,x));
  for(let x=0;x<=259;x+=.5){
    near(proposedZ('C',x),deckZ('C',x));
    near(proposedZ('D',x)-proposedZ('G',x),deckZ('D',x)-deckZ('G',x));
    assert.ok(proposedZ('C',x)-proposedZ('D',x)>2.74);
  }
});

test('Rebuild the six structural groups from the same inputs and compare 2D and 3D outputs',()=>{
  const frame=proposalFrame();
  for(const id of ids){
    const original=structureModel(fit,id,{},previousFrame()),next=structureModel(fit,id);
    assert.deepEqual(next,structureModel(fit,id,{},frame));
    assert.deepEqual(next.values,original.values);
    assert.deepEqual(next.cuts.map(c=>[c.a,c.b,c.lo,c.hi]),original.cuts.map(c=>[c.a,c.b,c.lo,c.hi]));
    for(const f of next.flights){
      near(f.z,proposedZ(f.d,f.start));near(f.high,proposedZ(f.top,f.end));
      assert.ok(f.high>f.z);
      assert.ok(next.lines.some(l=>l.d==='profile'&&l.points[0][1]===f.z));
    }
    for(const c of next.cuts)near(c.z,frame.level(c.d==='lowerOrlop'?'lower orlop':c.d,(c.a+c.b)/2));
    let count=0;
    structureParts(next,(g)=>{
      assert.ok(g.attributes.position.array.every(Number.isFinite));count++;g.dispose();
    },true,frame);
    assert.ok(count);
  }
});

test('A bulkhead move carries a section, room, fixed-size fitting and trim without changing the definition',()=>{
  const definition={id:'bay',aft:'O',forward:'N',floor:'orlop',ceiling:'G',limits:[-3,3],children:[
    {id:'section',x:{inset:[.5,.5]},children:[
      {id:'room',x:{from:'max',size:4,offset:.2},children:[
        {id:'fitting',x:{size:1,offset:.1},y:{size:.5,offset:.2},z:{size:1},children:[
          {id:'trim',x:{inset:[.05,.05]},z:{from:'max',size:.02}}]}]}]}]};
  const before=JSON.stringify(definition),part='bay/section/room/fitting/trim';
  const a=compileLayout(macroFrame(),definition).get(part);
  const b=compileLayout(macroFrame({station:id=>bulkhead(id).x+(id==='N'?.6:0),
    level:d=>d==='orlop'?7.1:9.4}),definition).get(part);
  near(b.x[0]-a.x[0],.6);near(b.z[0]-a.z[0],.3);
  near(b.x[1]-b.x[0],.90);near(b.z[1]-b.z[0],.02);
  assert.equal(JSON.stringify(definition),before);
  assert.throws(()=>compileLayout(macroFrame({station:id=>id==='N'?31:28}),definition),e=>
    e instanceof LayoutConflict&&e.path==='bay/section/room'&&e.axis==='X');
});

test('The cargo enclosure keeps its opening, and a short deck interval reports the precise conflict',()=>{
  const r=structureModel(fit,'aft-hatches'),def=accessDefinition(r.cuts[0],r.values.bottom);
  const current=compileAccess(def,previousFrame()),next=compileAccess(def);
  assert.deepEqual(next,r.cargoAccess);
  assert.ok(next.top<current.top-.07);
  near(next.right-next.left,1.22);near(next.height,1.95);
  assert.throws(()=>compileAccess(def,macroFrame({level:d=>d==='orlop'?6.8:8.6})),
    e=>e instanceof LayoutConflict&&e.path.endsWith('/access/opening')&&e.axis==='Z');
});