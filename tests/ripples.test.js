import test from 'node:test';
import assert from 'node:assert/strict';
import {PlaneGeometry,Float32BufferAttribute,BoxGeometry,InstancedMesh,Matrix4,MeshBasicMaterial} from 'three';
import {impactSpray} from '../src/walk/floodSpray.js';
import {ripplePatch} from '../src/walk/ripples.js';

function water(depth=.3){
  const geometry=new PlaneGeometry(14,14);
  geometry.setAttribute('flow',new Float32BufferAttribute([depth,0,depth,0,depth,0,depth,0],2));
  geometry.setAttribute('drift',new Float32BufferAttribute(new Float32Array(8),2));
  const patch=ripplePatch();
  function frame(i,x,options={}){
    patch.update({time:i/48,seconds:19,geometry,x,y:0,feet:-.3,d:'G',...options});
  }
  return {patch,frame,geometry};
}

test('a falling stream aerates only the pool at its impact height',()=>{
  for(const z of [0,3]){
    const {frame,patch}=water();
    frame(0,0,{impacts:[{x:0,y:0,z,nx:1,ny:0,reach:0,width:.5,rate:.2,fall:1}]});
    assert.equal(patch.foam[patch.index(0,0)]>.5,z===0);
    patch.dispose();
  }
});

test('wading excites a bounded wave on a paused flood, then settles without moving the mean surface',()=>{
  const {frame,patch,geometry}=water();
  frame(0,0);frame(1,.03);
  const peak=()=>Math.max(...patch.h);
  assert.ok(peak()>.004);
  assert.ok(Math.max(...patch.foam)>.5);
  for(let i=2;i<35;i++)frame(i,.03);
  assert.ok(Math.abs(patch.h[patch.index(.96,0)])>.00001);
  for(let i=35;i<290;i++)frame(i,.03);
  assert.ok(peak()<.0003);
  assert.ok(Math.max(...patch.foam)<.0001);
  assert.equal(geometry.attributes.position.getZ(0),0);
  patch.dispose();
});

test('closed doors reflect the wake and an open passage transmits it',()=>{
  const door={cx:0,cy:0,dx:0,dy:1,span:2};
  for(const closed of [true,false]){
    const {frame,patch}=water();
    const walls=[{p:[0,-5],q:[0,-1]},{p:[0,1],q:[0,5]}];
    let signal=0;
    for(let i=0;i<65;i++){
      frame(i,i?-.66:-.69,{walls,door:closed?door:null});
      signal=Math.max(signal,Math.abs(patch.h[patch.index(.24,0)]));
    }
    if(closed)assert.equal(signal,0);else assert.ok(signal>.0001);
    patch.dispose();
  }
});

test('the wetted parts of furniture block waves while an elevated seat clears them',()=>{
  const {frame,patch}=water();
  const part=new InstancedMesh(new BoxGeometry(.24,.24,.8).toNonIndexed(),new MeshBasicMaterial(),2);
  part.setMatrixAt(0,new Matrix4().makeTranslation(.6,-.6,0));
  part.setMatrixAt(1,new Matrix4().makeTranslation(.6,.6,.5));
  frame(0,0,{parts:[part]});
  assert.equal(patch.solid[patch.index(.48,-.6)],1);
  assert.equal(patch.solid[patch.index(.48,.6)],0);
  assert.equal(patch.solid[patch.index(.48,0)],0);
  // A tipped floating board can cut the water even though its unrotated
  // bounding box sits entirely above the surface.
  const board=new InstancedMesh(new BoxGeometry(.6,.24,.04).toNonIndexed(),part.material,1);
  board.setMatrixAt(0,new Matrix4().makeRotationY(Math.PI/2).setPosition(0,0,.06));
  frame(1,0,{parts:[board],seconds:20});
  assert.equal(patch.solid[patch.index(0,.12)],1);
  assert.equal(patch.solid[patch.index(.48,-.6)],0);
  board.geometry.dispose();board.dispose();
  part.geometry.dispose();part.material.dispose();part.dispose();patch.dispose();
});

test('dry floors, other decks, time jumps and teleports leave no false wake',()=>{
  for(const options of [{seconds:0},{d:'F'},{feet:4},{jump:3}]){
    const {frame,patch}=water();
    frame(0,0);frame(1,.04);
    for(let i=2;i<14;i++)frame(i,options.jump??.04,options);
    assert.ok(patch.h.every(v=>v===0));
    patch.dispose();
  }
  const {frame,patch}=water(0);
  for(let i=0;i<85;i++)frame(i,i*.04);
  assert.ok(patch.foam.every(v=>v===0));patch.dispose();
});

test('recentring does not drag a previous footfall through the room',()=>{
  const {patch,frame}=water();
  frame(0,0);frame(1,.03);
  const value=patch.h[patch.index(.27,.12)],origin=patch.area.x;
  assert.ok(value>.001);
  frame(1.1,.84);
  assert.ok(patch.area.x>origin);
  assert.equal(patch.h[patch.index(.27,.12)],value);
  patch.dispose();
});

test('wall film leads a slow rise, lingers above retreating water, and clears on rewind',()=>{
  const {frame,patch,geometry}=water();
  const sample=(i,z,x=0)=>{
    const pos=geometry.attributes.position;
    for(let j=0;j<pos.count;j++)pos.setZ(j,z);
    frame(i,x,{seconds:i/48});
    const k=patch.index(0,0)*4;
    return patch.film.image.data.slice(k,k+4);
  };
  sample(0,0);
  const slow=sample(12,.002);
  assert.ok(slow[0]>.028&&slow[0]<.05);
  const fast=sample(24,.18);
  assert.ok(fast[0]>.18&&fast[0]<.195);
  const down=sample(36,.01,.8);
  assert.ok(down[0]<.06&&down[1]>.18&&down[2]>.95);
  const rewind=sample(0,0);
  assert.ok(rewind[1]<.05);
  patch.dispose();
});

test('the wet edge follows every hydraulic frame at movie speed',()=>{
  const {frame,patch,geometry}=water();
  const pos=geometry.attributes.position;
  for(let i=0;i<12;i++){
    const level=.008*i;
    for(let j=0;j<pos.count;j++)pos.setZ(j,level);
    frame(2*i,0,{seconds:i*.32,jump:0});
    const k=patch.index(0,0)*4;
    assert.ok(Math.abs(patch.film.image.data[k+3]-level)<1e-6);
  }
  patch.dispose();
});

test('rail posts intercept water and excite their wet side without blocking the gap',()=>{
  const {frame,patch}=water();
  const posts=[{x:1,y:0,z:-.1,h:1},{x:2,y:0,z:.2,h:1}];
  frame(0,0,{posts});
  assert.ok(patch.solid[patch.index(1,0)]);
  assert.ok(patch.foam[patch.index(1.08,0)]>.1);
  assert.ok(patch.depth[patch.index(1.5,0)]>0);
  assert.equal(patch.solid[patch.index(2,0)],0);
  patch.dispose();
});

test('jet impacts use repeatable arcs and vanish as soon as the free fall closes',()=>{
  const spray=impactSpray({});
  const source={id:582,x:1,y:2,z:1,nx:-1,ny:0,reach:.46,width:1,fall:.7,speed:1.4,rate:.2};
  const camera={x:3,y:2,z:-2};
  const sample=time=>{
    spray.update([source],time,camera);
    return spray.points.map(({geometry:g})=>{
      assert.ok(g.drawRange.count>0&&g.drawRange.count<=g.attributes.position.count);
      const p=g.attributes.position.array.slice(0,3*g.drawRange.count);
      assert.ok(p.every((x,i)=>i%3===0?x<1:i%3===2?x>1&&x<1.6:Number.isFinite(x)));
      return p;
    });
  };
  const a=sample(4);
  assert.notDeepEqual(a,sample(4.04));assert.deepEqual(a,sample(4));
  spray.update([],5,camera);
  assert.ok(spray.points.every(p=>!p.geometry.drawRange.count));
  spray.dispose();
});

test('a wake leaves a higher splash mark than still water',()=>{
  const {frame,patch}=water();
  frame(0,0);
  for(let i=1;i<=12;i++)frame(i,i*.03);
  const marks=patch.film.image.data;
  assert.ok(marks.some((h,i)=>i%4===1&&h>.085));
  patch.dispose();
});

test('foam moves with the signed hydraulic velocity, including the port axis',()=>{
  for(const [x,y] of [[.54,0],[-.54,.27],[0,-.54],[0,0]]){
    const {frame,patch,geometry}=water();
    for(let j=0;j<4;j++)geometry.attributes.drift.setXY(j,x,-y);
    frame(0,0);
    patch.foam[patch.index(0,0)]=1;
    for(let i=1;i<=24;i++)frame(i,0);
    let amount=0,mx=0,my=0;
    for(let j=-20;j<=20;j++)for(let i=-20;i<=20;i++){
      const f=patch.foam[patch.index(i*.06,j*.06)];
      amount+=f;mx+=f*i*.06;my+=f*j*.06;
    }
    assert.ok(Math.abs(amount-.961**24)<1e-5);
    assert.ok(Math.abs(mx/amount-x/2)<.012&&Math.abs(my/amount-y/2)<.012);
    assert.ok(patch.h.every(v=>v===0||Math.abs(v)<.001));
    patch.dispose();geometry.dispose();
  }
});

test('a bulkhead reflects the current without carrying foam into the next room',()=>{
  const {frame,patch,geometry}=water();
  for(let j=0;j<4;j++)geometry.attributes.drift.setXY(j,.52,0);
  const walls=[{p:[0,-7],q:[0,7]}];
  frame(0,0,{walls});
  patch.foam[patch.index(-.24,0)]=1;
  const sample=()=>{
    const values=[];
    for(let i=0;i<42;i++){
      frame(i+1,0,{walls});
      values.push(patch.foam[patch.index(.12,0)]);
      assert.equal(patch.foam[patch.index(0,0)],0);
    }
    return values;
  };
  const seeded=sample();
  frame(0,0,{walls});
  assert.deepEqual(sample(),seeded);
  patch.dispose();geometry.dispose();
});

test('a fast shallow runout leaves bubbles that drift and die away once the front stops',()=>{
  const {frame,patch,geometry}=water(.04);
  frame(0,0,{seconds:0});
  assert.equal(Math.max(...patch.foam),0);
  for(let j=0;j<4;j++){
    geometry.attributes.position.setZ(j,.025);
    geometry.attributes.flow.setX(j,.065);
  }
  frame(1,0,{seconds:.1});
  const k=patch.index(0,0),crest=patch.foam[k];
  assert.ok(crest>.1&&patch.h[k]>0);
  for(let i=2;i<=48;i++)frame(i,0,{seconds:.1});
  assert.ok(patch.foam[k]<.2*crest);
  frame(49,0,{seconds:0});
  assert.equal(patch.foam[k],0);
  patch.dispose();geometry.dispose();
});

test('a nearby shoe excites its own water cell only on the right deck and after seeking',()=>{
  for(const z of [-.25,.01,-3.2]){
    const {patch,frame}=water();
    const footfalls=[{x:1,y:.3,z,nx:1,ny:0,power:1}];
    frame(0,0,{footfalls});
    const k=patch.index(1,.3);
    assert.equal(patch.foam[k],0);
    frame(1,0,{footfalls});
    assert.equal(patch.foam[k]>.25,z===-.25);
    patch.dispose();
  }
});
