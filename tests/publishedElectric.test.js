import {test} from 'node:test';
import assert from 'node:assert/strict';
import {electricSource} from '../alignment/electric-source.mjs';
import {electricRoom,liveRoom,currentFrame,mCut,mPanels,electricLines} from '../alignment/published-electric.mjs';
import {sternFrame} from '../alignment/published-tunnels.mjs';
import {macroFrame} from '../src/ship/relativeLayout.js';
import {acceptedSection} from '../src/ship/acceptedWallM.js';
import receipt from '../data/accepted/electric-bay.json' with {type:'json'};

const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,a+' vs '+b);
test('Approved electric room joins the stern flat without dropping the return a second time',()=>{
  assert.equal(electricSource(process.cwd()).scope,receipt.scope);
  const r=liveRoom;
  near(r.shelf,acceptedSection().bottom);
  near(r.shelf,currentFrame.runs.at(-1)[1][1]);
  assert.deepEqual(mCut(r,r.z).slice(1,-1),r.boundary.slice(1,-1));
  assert.equal(mCut(r,r.shelf)[0][0],r.fore);
  assert.equal(mCut(r,r.section.top)[0][0],r.M);
  const panels=mPanels(r,[r.z,r.section.g,r.section.top+2]);
  assert.ok(panels.some(p=>p.every(v=>v[2]===r.shelf)&&p.some(v=>v[0]===r.M)&&p.some(v=>v[0]===r.fore)));
  assert.equal(electricLines(r,'tankTop').filter(p=>p.number).length,4);
});
test('Foundations travel with their end of the bay and retain size',()=>{
  const base=macroFrame();
  const room=atN=>electricRoom(sternFrame(macroFrame({station:k=>k==='N'?atN:base.station(k),
    level:(d,x)=>base.level(d,x)+(d==='orlop'?.07:0)})));
  const changed=room(liveRoom.N+.12);
  near(changed.shelf-liveRoom.shelf,.07);
  for(const [i,b] of changed.beds.entries()){
    const old=liveRoom.beds[i];
    near(b.a-old.a,b.aft?.12:0);
    near(b.b-b.a,old.b-old.a);
    near(b.top,old.top);
  }
  assert.throws(()=>room(58),/electric engine room.* · X/);
});