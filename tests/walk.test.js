import {test} from 'node:test';
import assert from 'node:assert/strict';
import spec from '../data/evidence/reconcile-spec.json' with {type:'json'};
import {acceptedAccess} from '../src/ship/acceptedAccess.js';
import {navigation} from '../src/walk/navigation.js';
import {traversals} from '../src/walk/traverse.js';
import {boundaries,registerStructure} from '../src/walk/structure.js';

const model=await acceptedAccess(spec),nav=navigation(model);
const panels=boundaries(model);
registerStructure(model,nav,panels);

test('all 95 flights carry a walking point onto the opposite surface both ways',()=>{
  const checks=traversals(model,nav);
  assert.equal(checks.length,190);
  assert.deepEqual(checks.filter(s=>!s.ok),[]);
  assert.deepEqual(checks.filter(s=>s.backstep).map(t=>[t.id,t.from,t.dir]),[['grand','F',1],['grand','F',-1]]);
  assert.ok(Math.abs(checks.find(t=>t.backstep).entry+.224)<.002);
});
test('open hatches, absent decking and standing barriers constrain real movement',()=>{
  const cut=model.ship.cuts.find(c=>c.name==='No. 5 hatch'&&c.deck==='C');
  assert.equal(nav.at((cut.a+cut.b)/2,(cut.lo+cut.hi)/2,'C'),undefined);
  assert.equal(nav.at(130,0,'orlop'),undefined);
  assert.ok(!panels.find(p=>p.id==='Bulkhead J'&&p.d==='D'));
  const w=panels.find(p=>p.id==='Bulkhead J'&&p.d==='G');
  assert.equal(nav.blocked(w.a[0],10,w.z0+.1),'Bulkhead J');
  const testNav=navigation(model),p=testNav.nearest('boat',135,11);
  assert.ok(p&&!testNav.reason(p));
  const wall=testNav.barrier([p.x+1,p.y-1],[p.x+1,p.y+1],p.z,p.z+2,'test wall');
  assert.ok(testNav.move(p,2,0).x<p.x+1);
  wall.disabled=true;
  assert.ok(testNav.move(p,2,0).x>p.x+1.99);
  assert.ok(testNav.move(p,0,10).y<14);
});
