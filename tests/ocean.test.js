import {test} from 'node:test';
import assert from 'node:assert/strict';
import {PerspectiveCamera,Group,Scene,Vector3,Raycaster} from 'three';
import {waves} from '../src/walk/oceanBands.js';
import {seascape,waveUniforms} from '../src/walk/sea.js';
import {flotation} from '../src/walk/flotation.js';
import {engineClock} from '../src/ship/engineMotion.js';
import {line} from '../src/ship/floodHydro.js';
import {SHIP} from '../src/ship/shipDef.js';
import {shellBreadth} from '../src/ship/sidelights.js';

test('baked swell and short waves retain their energy, order and phase in a translating frame',()=>{
  assert.equal(waves.length,28);
  let variance=0;
  for(const [i,[x,z,a,p,w]] of waves.entries()){
    const k=Math.hypot(x,z);
    assert.ok(a>0&&p>=0&&p<Math.PI*2);
    assert.ok(Math.abs(w*w-9.81*k*Math.tanh(68*k)*(i<19?1:1+(k/370)**2))<.0001);
    assert.equal(2*Math.PI/k>12,i<10);
    variance+=.5*a*a;
  }
  assert.ok(Math.abs(4*Math.sqrt(variance)-.41)<.01);
  const {bands,update}=waveUniforms();
  for(const t of [0,23,86400])for(const distance of [11,-3,0]){
    update(t,distance);
    for(const [i,[x,z,a,p,w]] of waves.entries()){
      const b=bands[i];
      assert.ok(Math.abs(b.w)<2*Math.PI);
      assert.ok(Math.abs(b.z*Math.cos(b.x*50+b.y*7+b.w)-a*Math.cos(x*(50+distance)+z*7+p-w*t))<1e-8);
    }
  }
});

test('headway advances the sea continuously through coasting, pause, restore and astern',()=>{
  const clock=engineClock(75);
  clock.advance(1);
  assert.ok(Math.abs(clock.distance-11.3)<1e-8);
  const saved=clock.record(),distance=clock.distance;
  clock.order(0);clock.advance(1);
  assert.ok(clock.distance>distance&&clock.distance<2*distance);
  clock.restore(saved);
  clock.paused=true;clock.advance(10);
  assert.equal(clock.distance,distance);
  const legacy=JSON.parse(saved);
  delete legacy.distance;
  clock.restore(JSON.stringify(legacy));
  assert.equal(clock.distance,0);
  const backing=engineClock(-25);
  backing.advance(1);
  assert.ok(backing.distance<0);
});

test('walking and exterior cameras share the sinking ocean grid at the same heel and trim',()=>{
  const view=seascape(new Scene()),camera=new PerspectiveCamera();
  const body=flotation(new Group(),view,camera),sea=view.ocean;
  const rest=sea.geometry,pose={sx:.002,sy:-.04,d:SHIP.draft+.32};
  const wet=(x,z)=>{
    sea.updateMatrixWorld();
    return new Raycaster(new Vector3(x,25,z),new Vector3(0,-1,0)).intersectObject(sea).length>0;
  };
  body.afloat(null,'outside');
  const open=sea.geometry;
  assert.equal(view.uniforms.lift.value,1);
  assert.ok(open.attributes.position.count<40000);
  assert.ok(open.index.array instanceof Uint16Array);
  for(const x of [20,130,241]){
    assert.ok(!wet(x,0));
    for(const s of [-1,1])assert.ok(wet(x,s*(shellBreadth(x,SHIP.draft)+.2)));
  }
  body.afloat(pose,'outside');
  assert.ok(wet(130,0));
  const grid=sea.geometry;
  body.afloat(pose,'walk');
  assert.equal(view.uniforms.lift.value,1);
  assert.equal(sea.geometry,grid);
  sea.updateMatrixWorld();
  const p=grid.attributes.position;
  for(let i=0;i<p.count;i+=6){
    const v=new Vector3().fromBufferAttribute(p,i).applyMatrix4(sea.matrixWorld);
    assert.ok(Math.abs(v.y-line(pose,v.x,-v.z))<.0001);
    v.applyMatrix4(view.uniforms.horizon.value).add(view.uniforms.seaOffset.value);
    assert.ok(v.distanceTo(new Vector3(p.getX(i),SHIP.draft,-p.getY(i)))<.0001);
  }
  body.afloat(null,'walk');
  assert.equal(sea.geometry,rest);
  body.afloat(null,'outside');
  assert.equal(sea.geometry,open);
});

test('both sides of the ocean face the air and immersion follows the actual displaced triangle',()=>{
  const sea=seascape(new Scene()),camera=new PerspectiveCamera();
  flotation(new Group(),sea,camera).afloat(null,'outside');
  const g=sea.ocean.geometry,p=g.attributes.position;
  sea.update(17.125,camera);sea.ocean.updateMatrixWorld();
  const up=new Vector3(0,0,1),v=new Vector3(),w=new Vector3(),u=new Vector3();
  for(let i=0;i<g.index.count;i+=3){
    v.fromBufferAttribute(p,g.index.getX(i));
    w.fromBufferAttribute(p,g.index.getX(i+1));
    u.fromBufferAttribute(p,g.index.getX(i+2));
    assert.ok(w.sub(v).cross(u.sub(v)).dot(up)>0);
  }
  const signal=(x,z)=>sea.uniforms.bands.value.slice(0,10).reduce((h,b)=>h+b.z*Math.cos(b.x*x+b.y*z+b.w),0);
  for(const z of [-23,23]){
    const {face}=new Raycaster(new Vector3(175.4,27,z),new Vector3(0,-1,0)).intersectObject(sea.ocean)[0];
    let x=0,y=0,expected=0;
    for(const k of [face.a,face.b,face.c]){
      x+=p.getX(k)/3;y-=p.getY(k)/3;
      expected+=signal(p.getX(k),-p.getY(k))/3;
    }
    assert.ok(Math.abs(sea.elevation({x,z:y})-expected)<1e-6);
  }
});
