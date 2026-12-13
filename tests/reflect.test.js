import {test} from 'node:test';
import assert from 'node:assert/strict';
import {PerspectiveCamera,Vector3} from 'three';
import {reflectFrame} from '../src/walk/reflection.js';

test('ship reflection clips against the current waterline at two camera angles',()=>{
  const cam=new PerspectiveCamera(42,1.6,.17,4000),mirror=new PerspectiveCamera();
  for(const [x,y,z,level] of [[241,49,180,10.541],[86,17,-37,9.1]]){
    cam.position.set(x,y,z);cam.lookAt(127,19,0);
    assert.equal(reflectFrame(cam,mirror,level),true);
    assert.ok(Math.abs(mirror.position.y+y-level*2)<1e-9);
    for(const station of (z>0?[25,127,218]:[96,127,154])){
      const at=h=>new Vector3(station,h,0).project(mirror);
      const surface=at(level),a=new Vector3(station,level,0).project(cam);
      assert.ok(Math.abs(Math.abs(surface.x)-Math.abs(a.x))<1e-6);
      assert.ok(Math.abs(Math.abs(surface.y)-Math.abs(a.y))<1e-6);
      assert.ok(at(level+1).z> -1);
      assert.ok(at(level-1).z< -1);
    }
  }
});
