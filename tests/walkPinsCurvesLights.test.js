import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Group,Mesh,BoxGeometry,MeshBasicMaterial,PerspectiveCamera} from 'three';
import {Batch} from '../src/walk/batch.js';
import {sweep,moulding,halfSteps} from '../src/walk/curves.js';
import {bakeLamps} from '../src/walk/lampField.js';
import {pickSurface} from '../src/walk/pins.js';
import {walkPins} from '../alignment/walk-pins.mjs';
import {createServer} from 'node:http';
import {mkdtempSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';

test('the arch only has free edges at the jambs, the wheel has none',()=>{
  for(const full of [false,true]){
    const b=new Batch(),section=moulding(.066,.083,.005);
    sweep(b,'walnut',(a,r,h)=>[r*Math.cos(a),h,r*Math.sin(a)],.39,section,full);
    const group=b.finish({walnut:new MeshBasicMaterial()});
    const mesh=group.children[0],{position,uv,normal}=mesh.geometry.attributes;
    assert.ok(mesh.userData.preserveNormals);
    const edges=new Map();
    const key=i=>position.array.slice(i*3,i*3+3).join('/');
    for(let i=0;i<position.count;i++){
      const k=[key(i),key(i%3===2?i-2:i+1)].sort().join('|');
      edges.set(k,(edges.get(k)??0)+1);
      assert.ok(Math.abs(Math.hypot(normal.getX(i),normal.getY(i),normal.getZ(i))-1)<1e-6);
    }
    assert.equal([...edges.values()].filter(n=>n===1).length,full?0:2*section.length);
    assert.equal(Math.max(...edges.values()),2);
    const stride=6*section.length,steps=halfSteps*(full?2:1);
    for(let i=1;i<steps;i++){
      for(let j=0;j<stride;j+=6){
        const p=i*stride+j;
        assert.equal(uv.getX(p),uv.getX(p-stride+1));
        assert.equal(uv.getY(p),uv.getY(p-stride+1));
      }
    }
  }
});

test('distant lamps illuminate their rooms independently of the observer',()=>{
  const lamps=[20,42,64].map(x=>({x,y:0,z:7.3,mount:7.6,r:{a:x-3,b:x+3,lo:-1,hi:1},watts:2.4}));
  const {data,width,height,depth}=bakeLamps(lamps,()=>5,256).image;
  const sample=(x,y,z)=>data[3+4*(Math.floor((x+12)*width/288)+width*(Math.floor((y+18)*height/36)+height*Math.floor((z+1)*depth/36)))];
  for(const {x} of lamps){
    assert.ok(sample(x,0,6)>0);
    assert.equal(sample(x,2,6),0);
    assert.equal(sample(x,0,8),0);
    assert.equal(sample(x,0,4),0);
  }
});

test('picking skips cut decks and returns the first visible ship surface in ship axes',()=>{
  const root=new Group(),camera=new PerspectiveCamera(60,1,.1,100);
  root.rotation.x=-Math.PI/2;
  camera.position.set(0,1,5);
  for(const [name,y,visible] of [['Hidden',-3,false],['Near',-2,true],['Far',1,true]]){
    const m=new Mesh(new BoxGeometry(),new MeshBasicMaterial());
    m.position.set(0,y,1);m.name=name;m.visible=visible;root.add(m);
  }
  const hit=pickSurface({root,camera},0,0);
  assert.equal(hit.part,'Near');
  assert.deepEqual(hit.point.map(n=>+n.toFixed(4)),[0,-2.5,1]);
  assert.equal(pickSurface({root,camera},.98,.98),null);
});

test('project pins survive reload, validate hits and guard against stale edits',async t=>{
  const dir=mkdtempSync(join(tmpdir(),'walk-notes-'));
  let saves=0;
  const server=createServer(walkPins(dir,()=>saves++));
  await new Promise(r=>server.listen(0,'127.0.0.1',r));
  t.after(()=>{server.close();rmSync(dir,{recursive:true,force:true});});
  const url='http://127.0.0.1:'+server.address().port;
  const save=p=>fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(p)});
  const v=[12,3,8],view={mode:'walk',deck:'B',feet:v,eye:v,target:v,heading:0,pitch:0,light:2};
  const p={view,point:v,part:'walnut',place:'B deck',note:'Check this edge',resolved:false};
  assert.equal((await save({...p,point:[null,2,3]})).status,400);
  const a=await (await save(p)).json(),b=await (await save(p)).json();
  assert.notEqual(a.id,b.id);
  const done=await (await save({...a,resolved:true})).json();
  assert.equal((await save(a)).status,409);
  assert.deepEqual(await (await fetch(url)).json(),[b,done]);
  assert.equal((await (await save({...done,resolved:false})).json()).resolved,false);
  assert.equal(saves,4,'only successful writes schedule an HQ sync');
});
