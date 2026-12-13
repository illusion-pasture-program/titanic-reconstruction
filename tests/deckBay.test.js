import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {workspaceStore} from '../alignment/alignment-store.mjs';
import {path as checklist} from '../src/review/checks.js';
import {reviewNotes,reviewDraft} from '../alignment/review-notes.mjs';
import {reviewBay,buildBay} from '../src/ship/deckBay.js';
import {pantryLayout,pantryChecks,validPantry} from '../src/ship/pantry.js';
import {reviewEdges,rawPoint} from '../src/ship/reviewEdges.js';
import {meshMap} from '../alignment/registration.mjs';
import {deckZ,halfBreadth} from '../src/ship/hull.js';

const root=fileURLToPath(new URL('../',import.meta.url));
let state;
await workspaceStore(root)({method:'GET'},{writeHead(){},end(text){state=JSON.parse(text);}});
const snapshot=JSON.stringify(state);
const {geometry,rows,fit,proposed}=reviewBay(state);

test('review proposes only missing boundaries and never edits marks or saved links',()=>{
  assert.equal(JSON.stringify(state),snapshot);
  assert.ok(proposed.every(l=>l.axis==='x'&&l.b.side==='line'));
  assert.ok(fit.wallResults.slice(state.sharedWalls.length).every(r=>!r.issue));
  assert.ok(rows.every(row=>row.gap<.01&&fit.reconciliation[row.deck].minDet>0));
});

test('bay deck surfaces follow the hull and deck sheer and leave exactly one opening',()=>{
  for(const [i,g] of geometry.entries()){
    const r=rows[i];
    const [l,k]=r.ends;
    assert.equal(r.x1,k);
    if(r.deck!=='D')assert.equal(r.x0,l);
    for(const [x,y,z] of g.outer){
      assert.equal(z,deckZ(r.deck,x));
      assert.equal(Math.abs(y),halfBreadth(x,z));
    }
    let area=0;
    for(const [[x,y],[a,b],[c,d]] of g.plates){
      area+=Math.abs((a-x)*(d-y)-(c-x)*(b-y))/2;
      const u=(x+a+c)/3,v=(y+b+d)/3;
      assert.ok(u<=r.x0||u>=r.x1||v<=r.y0||v>=r.y1);
    }
    let envelope=0;
    for(let j=1;j<g.outer.length;j++){
      const [x,y]=g.outer[j-1],[u,v]=g.outer[j];
      envelope+=(x*v-y*u)/2;
    }
    assert.ok(Math.abs(Math.abs(envelope)-area-r.area)<1e-6);
  }
});

test('adjacent casing sections meet from G to E and D closes around the smaller trunk',()=>{
  assert.deepEqual(geometry[0].cap,geometry[1].opening);
  assert.deepEqual(geometry[1].cap,geometry[2].opening);
  assert.ok(rows[3].x0>rows[2].x0&&rows[3].y1<rows[2].y1);
  for(const [x,y,z] of geometry[2].cap){
    assert.equal(z,deckZ('D',x));
    assert.equal(Math.abs(y),rows[2].y1);
  }
  const changed=rows.map(r=>r.deck==='F'?{...r,y1:r.y1+.1}:r);
  const next=buildBay(changed,'D');
  assert.notDeepEqual(next[0].cap,geometry[0].cap);
  assert.deepEqual(next[0].cap,next[1].opening);
  assert.throws(()=>buildBay([{...rows[0],y1:20}],'D'),/hull/);
});

test('notes persist in a separate notebook, reject invalid coordinates and append across tabs',async t=>{
  const tmp=mkdtempSync(join(tmpdir(),'bay-notes-'));
  t.after(()=>rmSync(tmp,{recursive:true,force:true}));
  const handler=reviewNotes(tmp,'example');
  async function request(note){
    let status,body;
    await handler({method:note?'POST':'GET',async *[Symbol.asyncIterator](){yield JSON.stringify(note);}},
      {writeHead(code){status=code;},end(s){body=JSON.parse(s);}});
    return {status,body};
  }
  const n={deck:'G',text:'check the corner',point:[85,-7,9],revision:1,view:'plan'};
  assert.equal((await request(n)).status,200);
  assert.equal((await request({...n,view:'model'})).status,200);
  assert.equal((await request({...n,point:[1]})).status,400);
  assert.equal((await request({...n,view:'ui',deck:null,point:null})).status,200);
  assert.equal((await request({...n,view:'ui'})).status,400);
  assert.equal((await request({...n,raw:[1]})).status,400);
  assert.equal((await request({...n,raw:[81,4]})).status,200);
  const {body}=await request();
  assert.deepEqual(body.at(-1).raw,[81,4]);
  assert.deepEqual(body.map(v=>v.view),['plan','model','ui','plan']);
  assert.deepEqual(body[0].point,n.point);
});
test('preview registers the outer trace on both sides and D feedback on fixed L',()=>{
  const bay=reviewBay(state),preview=reviewEdges(bay,state.plans);
  for(const r of bay.rows){
    preview.apply(r);
    const grid=bay.fit.reconciliation[r.deck];
    assert.ok(grid.minDet>=.15);
    assert.ok(grid.residuals.port<.001&&grid.residuals.starboard<.001);
    assert.ok(r.gap<.01);
    // Outer ink readings between fit samples, outside both ends of the 3D cut.
    const measured={
      D:[[54.5,910.5],[54,911],[49,910.5],[49.5,910]],
      E:[[55.5,895.5],[54,896],[49.5,896],[49.5,896.5]],
      F:[[63,911.5],[63,912],[62,917.5],[62,918]],
      G:[[63,907.5],[62.5,908.5],[62,912.5],[62.5,912.5]]
    };
    const p=state.plans[r.deck];
    for(const [i,px] of [2700,2740,3500,3540].entries()){
      for(const py of measured[r.deck][i]){
        const [x,y]=meshMap(grid,p.x0+px/p.pxPerM,p.yTop-py/p.pxPerM);
        assert.ok(x<r.ends[0]||x>r.ends[1]);
        assert.ok(Math.abs(Math.abs(y)-halfBreadth(x,deckZ(r.deck,x)))<1/p.pxPerM,
          'Outer stroke off by more than one source pixel on '+r.deck+' at '+px+', '+py);
      }
    }
  }
  const d=bay.rows.at(-1);
  for(const point of [[81.7857,5.9738],[81.8773,-4.2936]]){
    const note=preview.project({view:'plan',deck:'D',point});
    assert.ok(Math.abs(note.point[0]-d.ends[0])<.001);
  }
  const old=bay.fit.reconciliation.D;
  const raw=rawPoint(old,[d.ends[0],6]);
  preview.apply(d,{L:.1,width:3.5,aft:96});
  assert.deepEqual(d.ends,rows.at(-1).ends);
  assert.ok(Math.abs(meshMap(bay.fit.reconciliation.D,raw[0]+.1,raw[1])[0]-d.ends[0])<.01);
  assert.deepEqual([d.x0,d.y0,d.y1],[96,-3.5,3.5]);
  assert.ok(bay.geometry.at(-1).opening.every(([x,y])=>x>=96&&Math.abs(y)===3.5));
  preview.apply(d);
  assert.deepEqual(bay.geometry,geometry);
  assert.equal(JSON.stringify(state),snapshot);
});

test('review edits survive reload separately and a stale tab cannot replace them',async t=>{
  const tmp=mkdtempSync(join(tmpdir(),'review-draft-'));
  t.after(()=>rmSync(tmp,{recursive:true,force:true}));
  const base={revision:233,scope:'sample'};
  const handler=reviewDraft(tmp,'example',()=>base);
  async function request(data){
    let status,body;
    await handler({method:data?(data.action?'POST':'PUT'):'GET',async *[Symbol.asyncIterator](){yield JSON.stringify(data);}},
      {writeHead(code){status=code;},end(s){body=JSON.parse(s);}});
    return {status,body};
  }
  const data={version:0,...base,edits:{D:{L:.1,width:3,aft:96},E:{starboard:-.2}}};
  assert.equal((await request({...data,edits:{E:{aft:96}}})).status,400);
  assert.equal((await request(data)).status,200);
  assert.equal((await request({...data,edits:{}})).status,409);
  assert.deepEqual((await request()).body,{...data,confirmed:[],version:1,status:'draft'});
  const updated={...data,version:1,confirmed:['D.L-starboard','D.shoulder','G.corner','E.port']};
  assert.equal((await request({...updated,confirmed:['E.L-starboard']})).status,400);
  assert.equal((await request(updated)).status,200);
  assert.deepEqual((await request()).body,{...updated,version:2,status:'draft'});
  assert.equal((await request({...data,version:2,confirmed:[]})).status,200);
  assert.deepEqual((await request()).body.confirmed,[]);
  const ids=checklist.map(c=>c.id);
  assert.equal(new Set(ids).size,23);
  const decision={...base,action:'approve',version:3};
  assert.equal((await request({...decision,confirmed:ids})).status,409);
  assert.equal((await request({...data,version:3,confirmed:ids})).body.status,'draft');
  assert.equal((await request(decision)).status,409);
  decision.version=4;
  assert.equal((await request({...decision,scope:'old'})).status,409);
  const approval=await request(decision);
  assert.equal(approval.status,200);
  assert.equal(approval.body.status,'approved');
  assert.equal(approval.body.approval.draftVersion,4);
  assert.ok(Number.isFinite(Date.parse(approval.body.approval.approvedAt)));
  assert.deepEqual((await request()).body,approval.body);
  assert.deepEqual(approval.body.edits,data.edits);
  assert.equal((await request({...data,version:5})).status,409);
  const reopened=await request({...decision,version:5,action:'reopen'});
  assert.equal(reopened.body.approval,undefined);
  assert.equal(reopened.body.status,'draft');
  assert.deepEqual(reopened.body.confirmed,ids);
  assert.equal((await request({...decision,version:6})).body.status,'approved');
  base.scope='new';
  assert.equal((await request()).body.status,'draft');
  assert.deepEqual((await request()).body.confirmed,[]);
  assert.equal((await request({...decision,version:7})).status,409);
});

test('galley floor is a check on D sheer while the casing opening stays free',()=>{
  const grid=fit.reconciliation.profile;
  assert.ok(grid.minDet>=.15);
  assert.ok(grid.calibration);
  const gap=grid.residuals['profile:galley-floor'];
  assert.ok(gap>.06&&gap<.08);
  for(const [u,v] of [[2880,1655],[2970,1655],[3050,1654],[3135,1653.5],[3200,1654]]){
    const [x,z]=meshMap(grid,u/30-12,72-v/30);
    assert.ok(Math.abs(z-deckZ('D',x))<.08);
  }
});

test('D partitions share editable endpoints and leave the approved opening and floor intact',()=>{
  const bay=reviewBay(state),preview=reviewEdges(bay,state.plans);
  const d=bay.rows.at(-1);
  preview.apply(d);
  const before=JSON.stringify(bay.geometry);
  const layout=pantryLayout(bay,state.plans.D);
  assert.equal(layout.checks.length,8);
  assert.equal(layout.walls.length,20);
  assert.ok(layout.grid.minDet>=.15);
  assert.ok(layout.grid.residuals.extension<.001);
  const wall=key=>layout.walls.find(w=>w.key===key);
  assert.equal(wall('aft').start[0],d.x0);
  assert.equal(wall('aft').end[1],d.y1);
  assert.equal(wall('silverEnd').end[1],d.y1);
  assert.equal(wall('chinaEnd').start[1],d.y0);
  for(const key of ['officeBase','knives','pantryBase']){
    const p=wall('pantry').start[0];
    assert.equal(wall(key)[key==='officeBase'?'end':'start'][0],p);
  }
  const x=wall('pantry').start[0];
  layout.apply({pantry:.25});
  assert.equal(wall('pantry').start[0],x+.25);
  assert.equal(wall('officeBase').end[0],x+.25);
  assert.equal(wall('knives').start[0],x+.25);
  assert.deepEqual(pantryChecks.filter(c=>c.depends.includes('pantry')).map(c=>c.id),['pantry','office']);
  assert.throws(()=>layout.apply({aft:.1}));
  assert.equal(validPantry({D:{cold:1}}),false);
  assert.equal(validPantry({E:{cold:.1}}),false);
  assert.equal(JSON.stringify(bay.geometry),before);
});
