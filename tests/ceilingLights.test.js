import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Group,Mesh,BufferGeometry,Float32BufferAttribute} from 'three';
import {suiteCeiling,panelledSuite} from '../src/walk/suiteCeiling.js';
import {Batch} from '../src/walk/batch.js';
import {ceilingPrototype,overhead,roomLights,seatLight} from '../src/walk/ceilingLights.js';

const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,a+' vs '+b);
const corridor=(a,w)=>({
  id:'test-corridor',purpose:'first-class corridor',d:'A',top:'boat',rise:null,
  w,a,x:a+w/2,h:1.6,lo:-5,ring:[[a,-5],[a+w,-5],[a+w,-3.4],[a,-3.4]],
  lightSchedule:{bowls:9,painted:1}
});
const ship=(lift,holes=[])=>({ship:{floors:['boat','A'].map(d=>({d,holes,
  strips:[{a:0,b:200,z:x=>x*.01+(d==='boat'?lift:0)}]}))}});

test('the Olympic passage trial preserves the inventory when the parent widens and rises',()=>{
  for(const [a,w,rise] of [[5,22,3],[20,25,3.35]]){
    const lamps=roomLights(ship(rise),corridor(a,w));
    assert.equal(lamps.length,10);
    for(const [i,t] of lamps.entries()){
      close(t.x,a+(i+.5)*w/10);
      close(t.y,-4.2);
      close(t.mount,t.x*.01+rise-.083);
      assert.equal(t.fixture,i===9?'paintedGlobe':'crystal');
    }
  }
  assert.throws(()=>roomLights(ship(3),corridor(4,2)),e=>e.axis==='X');
  assert.throws(()=>roomLights(ship(1.92),corridor(4,25)),e=>e.axis==='Z');
  assert.throws(()=>roomLights(ship(3,[{a:5,b:7,lo:-5,hi:-3}]),corridor(4,25)),e=>e.axis==='XY');
});

test('a lamp seats into the actual sloping panel, clears pipes and follows its light source',()=>{
  const g=new BufferGeometry();
  g.setAttribute('position',new Float32BufferAttribute([0,0,3,4,0,3.04,0,4,3],3));
  const p=new Group();p.add(new Mesh(g));
  const ceiling=overhead(p);
  const t={x:1,y:1,z:2.674,mount:3,fixture:'utility',r:{cold:true,ring:[[0,0],[4,0],[0,4]]}};
  seatLight(t,ceiling,(_,y)=>Math.abs(y-1)<.03?2.85:Infinity);
  close(t.mount,3.013);
  close(t.mount-t.z,.326);
  assert.ok(Math.abs(t.y-1)>.084);
  assert.throws(()=>seatLight(t,()=>Infinity,()=>Infinity),e=>e.axis==='Z');
});

test('a blocked rosette reports a conflict even when the adjacent ceiling is clear',()=>{
  const r={...corridor(5,22),id:'test-cafe',b:27,hi:-3.4,lightSchedule:null,parisien:{beam:-4.6}};
  const m=ship(3);
  const [lamp]=roomLights(m,r);
  assert.equal(lamp.fixture,'bareBulb');
  const {x,y}=lamp;
  assert.throws(()=>seatLight(lamp,(a,b)=>a===x&&b===y?Infinity:3,()=>Infinity),
    e=>e.axis==='Z'&&e.message.includes(r.id));
  assert.throws(()=>roomLights(ship(3,[{a:x-.1,b:x+.1,lo:y-.1,hi:y+.1}]),r),
    e=>e.axis==='XY'&&e.message.includes(r.id));
});

test('the B suite ceiling moves with the room, carries its bowl and preserves the two corner treatments',()=>{
  const draw=(a,w,s,finish='oak')=>{
    const r={id:'test-suite',purpose:'stateroom',a,w,d:'A',top:'boat',rise:null,h:5,
      ring:[[a,8*s],[a+w,8*s],[a+w,13*s],[a,13*s]],
      photoFit:{s,inner:8,outer:13,finish}};
    const layout=suiteCeiling(r),b=new Batch(),[lamp]=roomLights(ship(3),r);
    assert.deepEqual(layout.centre,[lamp.x,lamp.y]);
    assert.equal(lamp.fixture,'suiteBowl');
    assert.equal(layout.ring(0).length,finish==='oak'?8:4);
    panelledSuite(b,r,(x,y,h)=>[x,y,3+.01*x-h]);
    assert.equal(b.groups.has('suiteLeaves'),finish==='oak');
    for(const group of b.groups.values()){
      const pos=group.pos.subarray(),uv=group.uv.subarray();
      assert.ok(pos.every(Number.isFinite)&&uv.every(Number.isFinite));
      for(let i=0;i<pos.length;i+=3){
        assert.ok(pos[i]>a&&pos[i]<a+w&&pos[i+1]*s>8&&pos[i+1]*s<13);
      }
    }
    assert.throws(()=>seatLight(lamp,()=>3, (x,y)=>x>lamp.x+.1?2.9:Infinity),e=>e.axis==='Z');
    return layout;
  };
  const first=draw(2,3.72,-1),second=draw(16,3.72,1);
  close(second.centre[0]-first.centre[0],14);
  close(second.centre[1],-first.centre[1]);
  assert.ok(draw(16,4,1,'oakPanel').hx>first.hx);
  assert.throws(()=>draw(1,2,1),e=>e.axis==='X'&&e.message.includes('test-suite'));
  assert.throws(()=>suiteCeiling({id:'short',w:4,photoFit:{inner:8,outer:10,s:1,finish:'oak'}}),e=>e.axis==='Y');
});

test('ceiling fittings have finite, nondegenerate faces and the bowl retains its measured envelope',()=>{
  for(const key of ['utility','globe','gallery','crystal','paintedGlobe','suiteBowl']){
    const pts=[];
    for(const {pos:positions,shade} of ceilingPrototype(key).groups.values()){
      const pos=positions.subarray();
      assert.equal(pos.length,shade.length);
      assert.ok(pos.every(Number.isFinite));
      for(let i=0;i<pos.length;i+=9){
        const [x,y,z,a,b,c,d,e,f]=pos.slice(i,i+9);
        const area=Math.hypot((b-y)*(f-z)-(c-z)*(e-y),(c-z)*(d-x)-(a-x)*(f-z),(a-x)*(e-y)-(b-y)*(d-x));
        assert.ok(area>1e-11,key+' collapsed triangle');
      }
      for(let i=0;i<pos.length;i+=3)pts.push(pos.slice(i,i+3));
    }
    close(Math.max(...pts.map(p=>p[2])),0);
    if(key==='crystal'){
      close(2*Math.max(...pts.map(([x,y])=>Math.hypot(x,y))),.22);
      close(Math.min(...pts.map(p=>p[2])),-.15);
    }
  }
});
