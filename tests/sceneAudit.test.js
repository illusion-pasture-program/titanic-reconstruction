import assert from 'node:assert/strict';
import test from 'node:test';
import spec from '../data/evidence/reconcile-spec.json' with {type:'json'};
import {compileWalk} from '../src/walk/assembly.js';
import {audit,Survey,sweepRange,reachDistance} from '../src/review/sceneAudit.js';
import {auditDoors,jambGaps} from '../src/review/doorAudit.js';
import {auditBath,surveyBath} from '../src/review/bathAudit.js';
import {bathFields,bathCeiling} from '../src/walk/bathFinish.js';
import {bathAftReturn,bathStations} from '../src/ship/baths.js';
import {currentFrame} from '../alignment/published-electric.mjs';
import {portSurvey} from '../src/review/portAudit.js';
import {Vector3} from 'three';
import {trim} from '../src/walk/joinery.js';
import {leafGeometry} from '../src/walk/doors.js';
import {LayoutConflict} from '../src/ship/relativeLayout.js';

const scene=await compileWalk(spec),{model:m}=scene;
const pool=t=>t.o.shared.includes('f-swimming');
const doors=m.doors.leaves.filter(pool);
const room=m.houses.F.ids.get('f-swimming');

test('Shipbuilder p.19 sets the shell pitch independently of the tank and the rail posts',()=>{
  const station=id=>currentFrame.station(id)+.13;
  const shifted=bathStations({d:'F',frame:{station}},{...room,a:room.a+.13,b:room.b+.13,
    sidelights:room.sidelights.map(t=>({...t,x:t.x+.13}))});
  assert.equal(shifted.length,15);
  for(const [i,x] of room.frames.entries()){
    assert.ok(Math.abs(x+.13-shifted[i])<1e-6);
    assert.ok(Math.abs(room.b-x-(15-i)*36*.0254)<1e-6);
  }
  assert.throws(()=>bathStations({d:'F',frame:currentFrame},{...room,b:room.b+.3}),
    e=>e instanceof LayoutConflict&&e.axis==='X');
  for(const t of room.sidelights.filter(t=>t.comparison)){
    const other=m.ports.find(p=>p.side===1&&p.id===t.id);
    assert.equal(other.x,t.comparison.original.x);
    assert.equal(t.w,other.w);
  }
});

test('a glancing view can show a rim with the glass hidden. A plate over the light fails broadside',()=>{
  const wall=new Survey(),roof=new Survey();
  bathCeiling(wall,roof,m,room,[]);
  const webs=wall.find('beam','paint').filter(t=>t.hi[2]-t.lo[2]>2&&t.hi[1]<-13.4&&t.hi[1]-t.lo[1]>.15);
  assert.equal(webs.length,14);
  for(let i=1;i<webs.length;i++)assert.ok(Math.abs(webs[i].lo[0]-webs[i-1].lo[0]-.9144)<.001);
  const t=room.sidelights.at(-1),study=portSurvey(m,room,[wall,roof]);
  assert.equal(study.broadside.length,6);
  assert.ok(study.broadside.every(k=>k.clear));
  const view=study.inspect(t,new Vector3(169.0798,-9.5001,12.8465));
  assert.ok(view.visible.length>0&&view.visible.length<view.faces);
  assert.equal(view.glazing,0);
  const plate=new Survey();
  plate.box('paint',t.x,t.y+.4,t.z-.25,.5,.02,.5);
  assert.deepEqual(portSurvey(m,room,[plate]).broadside.filter(k=>!k.clear),[{id:t.id,clear:false}]);
  const clash={...room,sidelights:[{...t,x:room.frames.at(-2)}]};
  assert.throws(()=>bathStations({d:'F',frame:currentFrame},clash),
    e=>e instanceof LayoutConflict&&e.axis==='X');
});

test('aft casing stays on its bulkhead and leaves the door and first port clear',()=>{
  const q=m.baths.pool,{p,q:end}=doors.find(t=>t.id===room.id).o,edge=Math.min(p[1],end[1]);
  const c=room.aftReturn;
  assert.ok(room.sidelights.every(p=>p.x-p.rx>c.b));
  const moved=bathAftReturn({...room,a:room.a+.18},q,edge);
  assert.ok(Math.abs(moved.b-c.b-.18)<1e-8);
  assert.throws(()=>bathAftReturn({...room,a:q.a-.95},q,edge),e=>e instanceof LayoutConflict&&e.axis==='X');
  assert.throws(()=>bathAftReturn(room,q,c.hi),e=>e instanceof LayoutConflict&&e.axis==='Y');
});

test('an intermediate door corner travels past both end poses',()=>{
  const [,high]=sweepRange(.45,-.055,Math.PI/2);
  assert.ok(Math.abs(high-Math.hypot(.45,.055))<1e-9);
  assert.equal(reachDistance([1,2,0],[[0,0,0],[2,0,0]]),2);
});

test('both hands of working leaves clear their jambs across the ship',()=>{
  const {check,report}=audit();
  const rows=auditDoors(scene,m.doors.leaves,check,pool);
  assert.equal(new Set(rows.map(r=>r.path)).size,rows.length);
  assert.ok(rows.some(r=>r.t.id==='cabin-b-64'));
  assert.ok(rows.some(r=>r.t.d==='boat'));
  assert.ok(rows.some(r=>r.t.o.wellDoor));
  for(const {t,gaps} of rows){
    assert.ok(gaps&&gaps.hinge>=-1e-5&&gaps.latch>=-1e-5,t.id);
  }
  assert.deepEqual(rows.filter(r=>r.hit).map(r=>[r.t.id,r.hit]),[]);
  assert.equal(doors.length,16);
  assert.ok(doors.filter(t=>t.o.dressingScreen).every(t=>t.x<t.cx));
  assert.deepEqual(report().checks.filter(c=>c.status!=='pass'),[]);
});

test('oversize leaf, hinge overhang and obstruction fail independently',()=>{
  const t=doors.find(t=>t.o.dressingScreen),frame=new Survey();
  trim(frame,m,t.o,t);
  const mesh=leafGeometry('dressingScreen',t.sign);
  assert.ok(jambGaps({...t,span:t.span+.01},frame,mesh).latch<0);
  mesh.box('brass',0,0,.03,.08,.01,.02);
  assert.ok(jambGaps(t,frame,mesh).hinge<0);
  const {check,report}=audit();
  auditDoors({model:m,nav:{blocked:()=> 'bench'}},[t],check);
  assert.deepEqual(report().checks.map(t=>t.status),['pass','fail']);
});

test('survey catches a broken shell, hidden tread strips, a shifted gauge and detached rails',()=>{
  const parts=surveyBath(m);
  const inspect=()=>{
    const {check,report}=audit();
    auditBath(scene,check,parts);
    return report().checks.filter(c=>c.status==='fail').map(c=>c.path.split('/').pop());
  };
  assert.deepEqual(inspect(),[]);
  parts.base.find('face','steel')[0].hi[0]-=.04;
  parts.tank.find('box','brass')[0].hi[2]-=.003;
  parts.tank.find('face','depthBoard')[0].lo[2]+=.05;
  for(const part of parts.tank.find('face','white')){
    if(part.pos.length===9)for(let i=1;i<part.pos.length;i+=3)part.pos[i]-=.098;
  }
  assert.deepEqual(inspect(),['corners','gauge','sockets','tread-inlays']);
});

test('aft fields follow the entrance and reject an impossible bay',()=>{
  const door=doors.find(t=>t.id===room.id).o,fields=bathFields(room,door);
  assert.equal(fields.length,3);
  assert.ok(fields[0].y-fields[0].width/2>Math.max(door.p[1],door.q[1]));
  const move=([x,y])=>[x+.3,y+.2];
  const shifted=bathFields({...room,a:room.a+.3,hi:room.hi+.2},{p:move(door.p),q:move(door.q)});
  for(let i=0;i<3;i++){
    assert.ok(Math.abs(shifted[i].x-fields[i].x-.3)<1e-8);
    assert.ok(Math.abs(shifted[i].y-fields[i].y-.2)<1e-8);
  }
  assert.throws(()=>bathFields({...room,hi:fields[0].y},door),e=>e instanceof LayoutConflict&&e.axis==='Y');
});
