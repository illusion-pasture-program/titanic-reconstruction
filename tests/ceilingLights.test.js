import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Group,Mesh,BufferGeometry,Float32BufferAttribute} from 'three';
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

test('all five fittings have finite, nondegenerate faces and the bowl retains its measured envelope',()=>{
  for(const key of ['utility','globe','gallery','crystal','paintedGlobe']){
    const pts=[];
    for(const {pos,shade} of ceilingPrototype(key).groups.values()){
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
