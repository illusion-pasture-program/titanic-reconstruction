import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Triangle,Vector3} from 'three';
import spec from '../data/evidence/reconcile-spec.json' with {type:'json'};
import {compileWalk} from '../src/walk/assembly.js';
import {fireAtlas} from '../src/walk/lampField.js';
import {firingAlleys} from '../src/ship/fireWatch.js';
import {steamCircuit} from '../src/ship/steamCircuit.js';
import {fairPipe} from '../src/walk/plantParts.js';
import {shellBreadth} from '../src/ship/sidelights.js';
import {shaftGlands} from '../src/walk/drive.js';
import {doorPoint} from '../src/walk/doorStudy.js';
import {exitLeaves} from '../src/walk/doors.js';
import {wingPath} from '../src/walk/exterior.js';
import {exposedRim} from '../src/walk/core.js';
import {openBridgeSides} from '../src/walk/bridgeSide.js';
import {Batch} from '../src/walk/batch.js';
import {drawSteam} from '../src/walk/steam.js';
import {mitredRun} from '../src/walk/curves.js';

const {model:m,nav,panels}=await compileWalk(spec);
const {tankTop:t,boat}=m.houses;

test('all furnace rows retain their light sources, including both sides of a passage',()=>{
  const {map,rows,update}=fireAtlas(),alleys=firingAlleys(t.plant);
  for(const a of alleys)for(const f of a.fires)Object.assign(f,{heat:.8,open:.25});
  update(alleys);
  assert.equal(rows.reduce((n,q)=>n+q.w,0),159);
  for(const [j,a] of alleys.entries()){
    assert.equal(rows[j].x,a.x);
    for(const [i,f] of a.fires.entries()){
      const offset=4*(15*j+i),data=map.image.data;
      assert.ok(Math.abs(data[offset]-f.y)<1e-6);
      assert.equal(data[offset+3],.25);
    }
  }
  update([]);
  assert.ok(rows.every(r=>!r.w));
  map.dispose();
});

test('the No. 6 passage has no coal door or upright below its lintel',()=>{
  const b=new Batch(),{entry,floor,q}=t.fire;
  drawSteam(b,m);
  for(const [key,{pos}] of b.groups)for(let i=0;i<pos.length;i+=3){
    if(Math.abs(pos[i]-entry)>.23||Math.abs(pos[i+1])>=q.openings[0].half-.08)continue;
    assert.ok(pos[i+2]<=floor+.05||pos[i+2]>=q.openings[0].top,key);
  }
});

test('both steam ranges and both feed lines clear the actual uptake skins and shell',()=>{
  const paths=steamCircuit(t.drive,t.plant).paths.filter(q=>/steam range|engine room return|boiler supply/.test(q.label));
  assert.equal(paths.length,24);
  const faces=t.plant.ducts.flatMap(d=>d.faces).map(f=>{
    const tri=new Triangle(...f.map(p=>new Vector3(...p))),xs=f.map(p=>p[0]);
    return {tri,a:Math.min(...xs)-.5,b:Math.max(...xs)+.5};
  });
  const point=new Vector3(),foot=new Vector3();
  for(const path of paths){
    const line=fairPipe(path.points,path.r);
    for(let i=1;i<line.length;i++){
      const a=new Vector3(...line[i-1]),b=new Vector3(...line[i]),n=Math.ceil(a.distanceTo(b)/.06);
      for(let j=0;j<=n;j++){
        point.lerpVectors(a,b,j/n);
        assert.ok(shellBreadth(point.x,point.z)-Math.abs(point.y)>path.r+.03,path.label);
        for(const f of faces)if(point.x>f.a&&point.x<f.b)
          assert.ok(f.tri.closestPointToPoint(point,foot).distanceTo(point)>path.r+.03,path.label);
      }
    }
  }
});

test('shaft glands follow the recessed bulkhead and the turbine alley clears the tapered ends',()=>{
  const centre=panels.find(p=>p.d==='tankTop'&&p.id==='Bulkhead M'&&p.a[1]<0&&p.b[1]>0);
  const shift=p=>[p[0]+.12,p[1]];
  for(const dx of [0,.12]){
    const [g]=shaftGlands(t.drive,[dx?{...centre,a:shift(centre.a),b:shift(centre.b)}:centre]);
    assert.equal(g.x,centre.a[0]+dx);
    assert.equal(g.y,0);
  }
  assert.equal(t.drive.glands.filter(q=>Math.abs(q.x-t.div.M)<.01).length,2);
  for(const s of [-1,1]){
    let p=nav.at(80.324,s*2.325,'tankTop');
    for(let i=0;i<170;i++){
      p=nav.next(p,p.x-.03,p.y+s*.00312);
      assert.ok(p,'blocked at step '+i+' side '+s);
    }
    assert.ok(nav.blocked(t.drive.turbine.body.x,s*2.1,t.drive.turbine.base,.08));
  }
});

test('each escape has a working weather leaf above its local sill, including raised exits',()=>{
  const leaves=exitLeaves(m);
  assert.equal(leaves.length,6);
  for(const q of leaves){
    const route=m.fidleys.find(r=>r.room===q.o.fidley);
    assert.ok(Math.abs(q.low-route.floors.at(-1).z)<.07);
    assert.ok(doorPoint(q,1)[1]>q.cy+.45);
    assert.ok(Math.abs(doorPoint(q,0)[0]-q.o.q[0])<.07);
  }
});

test('the wing caps stop at both lookout jambs and the stair fascia excludes shared rims',()=>{
  const edge=m.ship.floors.find(t=>t.d==='boat').edges[0].points;
  for(const cab of boat.cabs){
    const run=wingPath(edge,boat.bridge,cab);
    assert.ok(run.length>40);
    assert.ok(run.every(([x,y])=>cab.side*y<Math.min(Math.abs(cab.lo),Math.abs(cab.hi))&&x>=cab.b-.001));
  }
  const parts=exposedRim([2,-3,5],[2,3,5],[{outline:[[0,-3],[2,-3],[2,1],[0,1]]}]);
  assert.deepEqual(parts,[[[2,1,5],[2,3,5]]]);
  const b=new Batch();
  mitredRun(b,'oak',[[0,0,0],[1,0,0],[1,1,0]],.1,.12);
  const p=b.groups.get('oak').pos;
  for(let j=0;j<p.length;j+=3)if(p[j]>.9&&p[j+1]<.1)assert.ok(Math.abs(p[j]+p[j+1]-1)<1e-7);
});

test('A deck transverse beams stop at the stair cuts on both sides',()=>{
  const holes=m.ship.floors.find(f=>f.d==='A').holes;
  const sides=new Set();
  class Beams extends Batch {
    beam(key,a,b,w,h){
      if(key!=='paint'||w!==.134||h!==.206)return;
      const [x,y]=a;
      for(const q of holes)if(x+w/2>q.a&&x-w/2<q.b){
        const low=Math.min(y,b[1]),high=Math.max(y,b[1]);
        assert.ok(high<=q.lo+1e-6||low>=q.hi-1e-6,q.name+' at '+x);
        if(Math.abs(high-q.lo)<1e-6||Math.abs(low-q.hi)<1e-6)sides.add(Math.sign(y));
      }
    }
  }
  openBridgeSides(new Beams(),m);
  assert.equal(sides.size,2);
});

test('runner crosses the interrupted cabin fronts and the linen store clears the uptake',()=>{
  assert.ok(m.houses.C.runnerJoins.some(({a,b})=>a.end<103.53&&b.start>103.53&&Math.abs(a.k-7.72)<.1));
  const cut=m.ship.floors.find(f=>f.d==='F').holes.find(h=>h.name==='Uptake 1');
  assert.ok(m.houses.F.ids.get('f-soiled-linen').lo>cut.hi+.04);
});
