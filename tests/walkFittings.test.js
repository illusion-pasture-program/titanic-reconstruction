import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Vector3,MeshBasicMaterial} from 'three';
import {Batch} from '../src/walk/batch.js';
import {beamSpans} from '../src/walk/weatherFront.js';
import {railPath} from '../src/walk/grand.js';
import {binnacle,telegraph} from '../src/walk/instruments.js';
import {walkShadowBounds} from '../src/walk/scene.js';
import {X_BOW,X_STERN} from '../src/ship/hull.js';

test('soffit beams stop on both rims even if only an edge clips a moved stair cut',()=>{
  for(const side of [1,-1]){
    const cut=(a,b)=>({a,b,lo:side===1?9:-11,hi:side===1?11:-9});
    const holes=[cut(100,102),cut(101,103)];
    assert.deepEqual(beamSpans(holes,101.5,side,8,14,.065),[[8,9],[11,14]]);
    assert.deepEqual(beamSpans(holes,99.98,side,10,14,.065),[[11,14]]);
    assert.deepEqual(beamSpans(holes,99.95,side,8,14,.065),[[8,14]]);
    assert.deepEqual(beamSpans(holes,102.5,side,9,11,.065),[]);
  }
});

test('the return rail eases into the landing within the adjacent treads',()=>{
  for(const s of [-1,1]){
    const path=railPath([[1,0,2],[1,s*.28,2.2],[1,s*.56,2.2]]);
    assert.deepEqual(path[0],[1,0,2]);
    assert.deepEqual(path.at(-1),[1,s*.56,2.2]);
    const runs=path.slice(1).map((p,i)=>new Vector3(...p).sub(new Vector3(...path[i])));
    for(const [i,v] of runs.entries()){
      assert.ok(v.y*s>0&&v.z>=-1e-10);
      if(i)assert.ok(v.angleTo(runs[i-1])<.1);
    }
  }
});

test('a turned taper has continuous side normals and a sharp planar end',()=>{
  const b=new Batch();
  b.rod('brass',[0,0,0],[0,0,1],.3,16,.2,1,true,true);
  const [mesh]=b.finish({brass:new MeshBasicMaterial()}).children;
  const {normal}=mesh.geometry.attributes;
  const at=i=>new Vector3().fromBufferAttribute(normal,i);
  assert.ok(at(1).equals(at(6)));
  assert.ok(Math.abs(at(0).z-.1/Math.hypot(1,.1))<1e-6);
  assert.equal(at(96).z,-1);
  assert.equal(at(99).z,1);
});

test('bridge fittings share material batches and the hood closes at the pole',()=>{
  const b=new Batch();
  binnacle(b,[0,0,0]);
  telegraph(b,[2,0,0]);
  const palette=Object.fromEntries([...b.groups.keys()].map(k=>[k,new MeshBasicMaterial()]));
  const group=b.finish(palette);
  assert.equal(group.children.length,Object.keys(palette).length);
  const {position,normal}=group.getObjectByName('brass').geometry.attributes;
  let poles=0;
  for(let i=0;i<position.count;i++){
    if(position.getX(i)>.5||position.getZ(i)<1.14)continue;
    const p=new Vector3().fromBufferAttribute(position,i).sub(new Vector3(0,0,1.136)).normalize();
    assert.ok(p.dot(new Vector3().fromBufferAttribute(normal,i))>.99999);
    if(p.z>.999999)poles++;
  }
  assert.ok(poles>0);
});

test('walk shadow bounds include both ends of the ship in all three light directions',()=>{
  for(const d of [[.4,.85,.45],[-.86,.159,-.641],[.4,.71,-.48]]){
    const sun=new Vector3(...d).normalize();
    const {width,height,center,up}=walkShadowBounds(sun);
    const right=up.clone().cross(sun);
    for(const x of [X_STERN,X_BOW])for(const y of [0,66])for(const z of [-20,20]){
      const p=new Vector3(x,y,z).sub(center);
      assert.ok(Math.abs(p.dot(up))<height&&Math.abs(p.dot(right))<width);
    }
  }
});
