import {rudder,manualBlade,lowerInk} from '../src/ship/rudder.js';
import {launch,meanGap,photoGaps,projectPhoto,ribCheck,sensitivity} from '../src/ship/sternPhoto.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync,readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {Readable} from 'node:stream';
import {readings,windows} from '../src/ship/sternReadings.js';
import {bladeCheck,bladeX,proposedBlade,current,trial,ruler,sternCheck,stages} from '../src/ship/sternStudy.js';
import {SHIP} from '../src/ship/shipDef.js';
import {X_STERN,xAft} from '../src/ship/hull.js';
import {sternSource} from '../alignment/stern-source.mjs';
import {reviewDraft,reviewNotes} from '../alignment/review-notes.mjs';
import {macroReceipt} from '../alignment/profile-datum.mjs';

const root=process.cwd(),source=sternSource(root);
const near=(a,b,tol=1e-7)=>assert.ok(Math.abs(a-b)<tol,a+' vs '+b);
for(const d of ['profileIII','profile']){
  test('Post ruler is local, invertible and independent of the tip and bend on '+d,()=>{
    const r=readings[d],f=ruler(d),tip=source.tips[d];
    const {origin,size}=windows[d],png=readFileSync('evidence/stern/'+d+'.png');
    assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20)],size);
    const [ap,p]=macroReceipt.calibrated[d].stations;
    const altered=ruler(d,{...r,face:[-1,-1],bend:[1,1],upper:[2,2],blade:[]});
    for(const pixel of [tip,r.face,r.upper,r.bend,...r.post,...r.blade,...r.shoulder??[]]){
      pixel.forEach((v,i)=>assert.ok(v>=origin[i]&&v<origin[i]+size[i]));
      assert.deepEqual(f.read(pixel),altered.read(pixel));
      for(const local of [true,false]){
        f.pixel(f.read(pixel,local),local).forEach((v,i)=>near(v,pixel[i]));
      }
    }
    const gaps=sternCheck(d,tip);
    near(gaps.tip[0],(tip[0]-ap[0])*p[1]/(p[0]-ap[0])-X_STERN);
    near(gaps.tip[0],d==='profile' ? -.163 : -.963,.002);
    assert.ok(Math.abs(gaps.upper[1])<.02);
    assert.ok(Math.abs(gaps.bend[1])<.11&&Math.abs(gaps.bend[0])>.3);
    // Keep the contrary evidence. The local trial worsens NARA's upright.
    if(d==='profile')assert.ok(Math.abs(gaps.face[1])>Math.abs(gaps.face[0]));
    assert.ok(Math.max(...f.pitches)-Math.min(...f.pitches)<.5);
  });
}

test('Approved trace retains the earlier comparison and preserves the mounting edge and envelope',()=>{
  assert.deepEqual(proposedBlade(),trial);
  assert.equal(current,SHIP.appendages.rudder.outline);
  assert.notDeepEqual(trial,current);
  assert.deepEqual(trial[0],current[0]);assert.deepEqual(trial.at(-1),current.at(-1));
  for(const [x,z] of trial){
    assert.ok(x>X_STERN&&x<xAft(z)&&z>0&&z<SHIP.stern.postTop);
  }
  for(let i=2;i<trial.length-1;i++)assert.ok(trial[i][1]<trial[i-1][1]);
  near(bladeX(current,4)-bladeX(trial,4),.74,.01);
  near(bladeX(trial,15)-bladeX(current,15),.96,.01);
  for(let z=1.11;z<17.75;z+=.01)assert.ok(bladeX(trial,z)<current[0][0]);
});

test('Independent lower and upper blade samples favour the trace even with alternate book axis',()=>{
  const book=ruler('book');
  near(book.pitch,62.5);near(book.read([590,710])[1],SHIP.draft);
  for(const part of ['blade','shoulder']){
    for(const [d,shift] of [['profileIII',0],['book',0],['book',.32]]){
      const rows=bladeCheck(d,shift,part);
      const avg=k=>rows.reduce((s,r)=>s+Math.abs(r[k]),0)/rows.length;
      assert.ok(rows.length>=7);
      assert.ok(avg('trial')<.31&&avg('trial')<avg('live')*.5);
      for(const row of rows)assert.ok(row.z>1.1&&row.z<17.75);
    }
  }
});

test('Stern review saves native feedback, requires every check, and cannot publish a live change',async t=>{
  const dir=mkdtempSync(join(tmpdir(),'stern-study-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const draft=reviewDraft(dir,'stern-study',()=>source,{checklist:stages,validate:v=>Object.keys(v).length===0});
  const notes=reviewNotes(dir,'stern-study',['profile','profileIII','book']);
  async function request(handle,method='GET',data,expected=200){
    const req=Readable.from(data?[JSON.stringify(data)]:[]);req.method=method;
    let result;
    await handle(req,{writeHead(n){assert.equal(n,expected);},end(body){result=JSON.parse(body);}});
    return result;
  }
  const first=await request(draft);
  assert.deepEqual(first.confirmed,[]);
  const partial=await request(draft,'PUT',{...first,confirmed:['edge']});
  await request(draft,'POST',{...partial,action:'approve'},409);
  await request(draft,'PUT',first,409);
  const ready=await request(draft,'PUT',{...partial,confirmed:stages.map(s=>s.id)});
  const done=await request(draft,'POST',{...ready,action:'approve'});
  assert.equal(done.approval.unit,'stern-study');
  assert.equal((await request(draft)).status,'approved');
  const note={revision:first.revision,deck:'book',view:'profile',point:[-4,0,3],raw:[349.5,1170],text:'[blade] test'};
  assert.deepEqual((await request(notes,'POST',note))[0].raw,note.raw);
  assert.equal((await request(draft,'POST',{...done,action:'reopen'})).status,'draft');
  assert.deepEqual(sternSource(root),source);
});

test('Stern receipt binds both historical scans, measurements and plots',()=>{
    const decision=JSON.parse(readFileSync('data/accepted/stern-study.json'));
    assert.equal(decision.applied.scope,sternSource(root).scope);
  });
test('Published blade matches the public inputs and the live envelope',()=>{
  const decision=JSON.parse(readFileSync('data/accepted/stern-study.json'));
  assert.equal(source.scope,'ca619425763bcb4897a2515d8743aaed27572f2712a291848cd5de39c73b9ec7');
  assert.deepEqual(decision.tips,source.tips);
  assert.deepEqual(decision.confirmed,stages.map(s=>s.id));
  assert.equal(decision.approval.draftVersion+1,decision.version);
  assert.notDeepEqual(rudder.outline,trial);
  assert.deepEqual(rudder.outline.slice(0,13),trial.slice(0,13));
  assert.deepEqual(rudder.outline.at(-1),trial.at(-1));
  for(const pixel of lowerInk){
    const [x,z]=ruler('book').read(pixel);
    near(bladeX(rudder.outline,z),x);
  }
  const x=before=>Math.min(...before.map(p=>p[0]));
  near(x(rudder.outline),-4.624,.001);
  for(let i=2;i<rudder.outline.length;i++){
    const [x,z]=rudder.outline[i];
    assert.ok(z<rudder.outline[i-1][1]&&x<0&&z>0&&x<xAft(z));
  }
  assert.throws(()=>manualBlade(trial,{read:()=>[5,0]}),/rudder\/lower blade/);
  assert.equal(rudder.thickness,SHIP.appendages.rudder.thickness);
  assert.deepEqual(rudder.outline,manualBlade(proposedBlade()));
  for(const d of ['profile','profileIII']){
    const gaps=sternCheck(d,source.tips[d]);
    near(gaps.face[1],d==='profile'?.23:.19,.006);
    assert.ok(Math.abs(gaps.bend[1])<gaps.face[1]);
  }
});

test('Launch photo favours a fuller heel without fitting to edge samples',()=>{
  for(const key of ['approved','manual','before','plate','live']){
    const pts=projectPhoto(key);
    for(let i=1;i<pts.length;i++)assert.ok(pts[i][1]>pts[i-1][1]);
    assert.equal(photoGaps(key).length,launch.edge.length);
  }
  const pts=projectPhoto('approved');
  near(pts[0][1],385);near(pts.at(-1)[1],963);
  near(meanGap('approved'),15.06,.02);
  near(meanGap('manual'),2.96,.02);
  near(meanGap('live'),2.44,.02);
  assert.ok(ribCheck().live<1.3);
  assert.ok(meanGap('approved')<meanGap('before'));
  assert.deepEqual(sensitivity(),{total:108,manualCloser:108});
  const ribs=ribCheck();
  assert.ok(ribs.errors.every(x=>Math.abs(x)<1.2));
  assert.ok(ribs.manual<2&&ribs.approved>12);
});
