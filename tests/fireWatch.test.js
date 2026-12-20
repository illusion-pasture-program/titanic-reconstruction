import test from 'node:test';
import assert from 'node:assert/strict';
import {compileWalk} from '../src/walk/assembly.js';
import spec from '../data/evidence/reconcile-spec.json' with {type:'json'};
import {engineClock} from '../src/ship/engineMotion.js';
import {fireWatch,firingAlleys,escapePoint,flueCentre,whistleJets} from '../src/ship/fireWatch.js';
import {enginePendants} from '../src/walk/propulsion.js';
import {servicePendants} from '../src/walk/steam.js';
import {travel} from '../src/walk/plumes.js';
import {daylight} from '../src/walk/lampField.js';
import {LayoutConflict} from '../src/ship/relativeLayout.js';
import {firing} from '../src/ship/steamPlant.js';

const {model}=await compileWalk(spec);
const tank=model.houses.tankTop,{plant}=tank;
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,a+' vs '+b);

test('each fire, including the after-facing rows, lands in its own drawn aperture',()=>{
  const {aisles,fires}=fireWatch(plant);
  assert.equal(aisles.length,11);
  assert.equal(fires.length,159);
  assert.equal(aisles.flatMap(a=>a.lamps).length,53);
  for(const face of plant.fronts)for(const m of firing.mouths){
    const mouth=fires.filter(q=>q.s===face.s&&q.x===face.x&&q.y===face.y+face.s*m.y&&q.z===face.z+m.z);
    assert.equal(mouth.length,1);
  }
  const [first]=plant.banks;
  const move=b=>firingAlleys({banks:[{...first,b}]})[0];
  near(move(first.b+.22).lamps[0].x,aisles[0].lamps[0].x+.22);
  assert.throws(()=>move(first.space.b-1.2),LayoutConflict);
});

test('water at a centre grate quenches that fire before its neighbours and reduces only its own uptake',()=>{
  const clock=engineClock(75),watch=fireWatch(plant);
  watch.update(clock);
  assert.deepEqual(watch.groups.map(g=>[g.n,g.rooms,g.fraction]),[[3,[1,2],.75],[2,[3,4],1],[1,[5,6],.9]]);
  const bank=plant.banks.at(-1),centre=bank.axis+firing.mouths[1].z;
  const level=z=>({water:(d,x)=>x>bank.space.a?z:-60});
  watch.update(clock,level(centre-.1));
  assert.equal(watch.fires.filter(f=>f.quench>0).length,8);
  watch.update(clock,level(centre+.15));
  assert.equal(watch.fires.filter(f=>!f.heat).length,8);
  near(watch.groups[2].fraction,46/60);
  watch.update(clock,level(centre+1));
  assert.deepEqual(watch.groups.map(g=>g.fraction),[.75,1,.5]);
  assert.deepEqual(watch.groups[2].active,[1,0]);
  watch.update(clock);
  assert.equal(watch.groups[2].fraction,.9);
});

test('the inclined lips, safety escapes and forward whistle mouths follow their own stack',()=>{
  const stacks=model.funnels.stack;
  assert.deepEqual(stacks.map(f=>whistleJets(f).length),[0,0,3,3]);
  for(const f of stacks){
    const [x,,z]=flueCentre(f);
    near(x,f.x-f.rake*(z-f.z0));
    for(const s of [-1,1]){
      const [u,,h]=escapePoint(f,s);
      assert.ok(s*(u-x)>f.a-.1&&h<z);
      near(escapePoint({...f,x:f.x+.73},s)[0],u+.73);
    }
  }
  assert.ok(travel(4,11,1,false)[0]<travel(4,0,1,false)[0]);
  assert.ok(travel(.25,0,1,true)[2]>travel(.25,0,1,false)[2]);
});

test('banked fires, load rejection, pause and transfer share the machinery clock',()=>{
  const c=engineClock(75);
  c.advance(10);
  near(c.relief,0);near(c.draft,1);
  c.order(0);c.advance(8);
  assert.ok(c.relief>.45&&c.draft>.65&&c.way>9);
  c.paused=true;
  const s=c.record();c.advance(14);
  assert.equal(c.record(),s);
  const restored=engineClock();restored.restore(s);
  assert.equal(restored.record(),s);
  restored.paused=false;restored.advance(155);
  assert.ok(restored.relief<.001&&restored.draft<.01);
  restored.vent=12;restored.advance(3);
  assert.ok(restored.relief>.98);
  const watch=fireWatch(plant);
  watch.update(restored);
  assert.ok(watch.fires.every(f=>f.heat>0));
  assert.ok(watch.aisles.every(row=>row.fires.filter(f=>f.open>0).length<=1));
});

test('drawn fires leave hot metal, while the cold bank remains clear even on a seek',()=>{
  const c=engineClock(),watch=fireWatch(plant);
  const sample=(time,height)=>{
    watch.update(c,{collision:true,pose:{time},water:()=>height});
    return watch.fires.find(f=>f.room===5);
  };
  const f=sample(4500,-60);
  assert.equal(f.heat,0);
  const residual=sample(4500,f.bottom+.45).vapour;
  assert.ok(residual>.2&&residual<1);
  assert.ok(watch.fires.every(t=>t.room!==1||!t.vapour));
  assert.ok(sample(8000,f.bottom+.45).vapour<residual);
  assert.equal(sample(4500,f.bottom+.45).vapour,residual);
  assert.ok(sample(1200,-60).vapour>.7);
});

test('engine and service lights lie inside the rooms they illuminate',()=>{
  const gallery=enginePendants(tank),others=servicePendants(model);
  assert.equal(gallery.length,18);
  for(const q of [...gallery,...others]){
    assert.ok(q.x>=q.r.a&&q.x<=q.r.b&&q.y>=q.r.lo&&q.y<=q.r.hi,q.r.id);
    assert.ok(q.z<q.mount);
  }
  const {image:{width,height,depth,data}}=daylight(model.ports);
  const sample=(x,y,z)=>data[Math.floor((x+12)*width/288)+width*(Math.floor((y+18)*height/36)+height*Math.floor((z+1)*depth/36))];
  assert.ok(sample(125,0,3)<20);
  assert.equal(sample(125,0,34),255);
  const p=model.ports.find(p=>p.d==='F'&&p.x>100);
  assert.ok(sample(p.x,p.y*.92,p.z)>sample(p.x,0,p.z));
});

test('only the collision trial loses the No. 5 circuit, drawing its fires after power returns',()=>{
  const c=engineClock(),watch=fireWatch(plant);
  const seek=(time,collision=true)=>watch.update(c,{collision,pose:{time}});
  seek(0);
  assert.equal(watch.fires.filter(f=>f.heat===0).length,15);
  assert.deepEqual(watch.groups[0].active,[0,1]);
  seek(299);assert.equal(watch.state.dark,false);
  seek(300);assert.equal(watch.state.dark,true);
  assert.equal(watch.state.lift,1);
  assert.ok(watch.fires.filter(f=>f.room===5).every(f=>f.heat>0));
  seek(900);assert.equal(watch.state.dark,false);
  seek(2100);assert.deepEqual(watch.groups[2].active,[0,1]);
  seek(400,false);assert.equal(watch.state.dark,false);
  assert.equal(watch.state.lift,0);
  assert.deepEqual(watch.groups[2].active,[1,1]);
  assert.ok(watch.fires.every(f=>f.heat>0));
});
