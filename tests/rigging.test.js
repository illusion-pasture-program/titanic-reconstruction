import {test} from 'node:test';
import assert from 'node:assert/strict';
import spec from '../data/evidence/reconcile-spec.json' with {type:'json'};
import {compileWalk,roomAt} from '../src/walk/assembly.js';
import {destinations} from '../src/walk/places.js';
import {ladderView,rigging,mastOpening} from '../src/walk/rigging.js';
import {Batch} from '../src/walk/batch.js';
import {LayoutConflict} from '../src/ship/relativeLayout.js';
import {mastAxes} from '../src/ship/rigging.js';
import {currentFrame} from '../alignment/published-electric.mjs';

const {model:m,nav}=await compileWalk(spec);
const {main,fore}=m.poles;
const stops=destinations(m,nav);

test('check the slopes across both decks, both elevations and the independent lookout discrepancy',()=>{
  for(const t of [main,fore]){
    assert.ok(t.top>70&&t.top<71.1);
    assert.ok(Math.abs(t.heights[0]-t.heights[1])<.061);
    assert.ok(Math.abs((t.base-t.B)/(t.z-t.z0)-1/6)<.001);
    assert.ok(t.readings.every(q=>Math.abs(q.axis)<.22&&Math.abs(q.local)<.24));
    assert.ok(nav.blocked(t.base,0,t.z0)?.includes('mast'));
    assert.ok(nav.blocked(t.B,0,t.z)?.includes('mast'));
  }
  const c=fore.cage;
  assert.ok(Math.abs(c.levels[0]-c.levels[1])<.02);
  assert.ok(c.inquiry-c.floor>3.7);
  assert.ok(m.houses.C.ids.get('c-candy').lo>fore.r);
  assert.ok(m.houses.C.ids.get('c-surgery').hi< -fore.r);
});

test('internal foremast access and landing stay clear of the deck and the lookout rail',()=>{
  const base=stops.find(t=>t.id==='ladder').p,top=stops.find(t=>t.id==='lookout').p;
  assert.equal(nav.reason(base),'');
  assert.equal(nav.reason(top),'');
  assert.equal(nav.move(top,2,0).id,'lookout');
  assert.ok(nav.move(top,2,0).x<fore.cage.x+fore.cage.r);
  for(const [p,t] of [[base,0],[top,1]]){
    const [x,y,z]=ladderView(m,t);
    assert.ok(Math.hypot(x-p.x,y-p.y,z-p.z-1.6)<.04);
  }
  let through=0;
  for(let i=10;i<=90;i++){
    const [x,y,z]=ladderView(m,i/100);
    assert.ok(Math.hypot(x-fore.station(z),y)<fore.radius(z)-.13);
    if(Math.abs(z-fore.z)<.118){
      assert.ok(mastOpening(m).some(q=>x>=q.a&&x<=q.b&&y>=q.lo&&y<=q.hi));
      through++;
    }
  }
  assert.ok(through);
  const b=new Batch();
  rigging(b,m);
  for(const g of b.groups.values())assert.ok(g.pos.every(Number.isFinite));
});

test('stays terminate on actual decks and clear occupied rooms',()=>{
  assert.equal(m.rig.sets.length,4);
  for(const {id,d,foot,head} of m.rig.stays){
    const p=nav.at(...foot.slice(0,2),d);
    assert.ok(Math.abs(p.z-foot[2])<.02,id);
    for(let i=0;i<90;i++){
      const [x,y,z]=foot.map((v,k)=>v+(head[k]-v)*i/90);
      for(const level of ['A','B','boat']){
        const r=roomAt(m,level,x,y);
        if(!r)continue;
        const floor=nav.at(x,y,level);
        if(floor)assert.ok(z<=floor.z||z>floor.z+(r.rise??2.6),id+' through '+r.id);
      }
    }
  }
});

test('shifted parent carries the pole, ladder and cage. Reversed levels are flagged',()=>{
  const shifted=mastAxes(m,{...currentFrame,station:k=>currentFrame.station(k)+(['B','C'].includes(k)?.137:0)});
  assert.ok(Math.abs(shifted.fore.cage.x-fore.cage.x-.137)<.001);
  assert.equal(shifted.fore.r,fore.r);
  assert.equal(shifted.main.base,main.base);
  assert.throws(()=>mastAxes(m,{...currentFrame,level:()=>3}),e=>
    e instanceof LayoutConflict&&e.axis==='Z'&&e.path==='mainmast');
});
