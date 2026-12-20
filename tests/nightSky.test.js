import test from 'node:test';
import assert from 'node:assert/strict';
import {Matrix4,Scene,PerspectiveCamera} from 'three';
import {seascape} from '../src/walk/sea.js';
import {attitude} from '../src/walk/flotation.js';
import {collisionHeading,equatorial,horizonBasis,nightSky} from '../src/walk/nightSky.js';
import catalog from '../data/evidence/atlantic-sky-1912.json' with {type:'json'};

function check(time,object,az,alt,tol=.025){
  const [ra,dec,,,endRA,endDec]=catalog.planets[object]??catalog.stars[catalog.named[object]];
  const v=equatorial(ra,dec);
  if(endRA!=null)v.lerp(equatorial(endRA,endDec),time/catalog.seconds).normalize();
  const {x,y,z}=v.applyMatrix3(horizonBasis(time));
  const actual=(collisionHeading+Math.atan2(z,x)*180/Math.PI+360)%360;
  assert.ok(Math.abs(actual-az)<tol,object+' azimuth '+actual);
  assert.ok(Math.abs(Math.asin(y)*180/Math.PI-alt)<tol,object+' altitude '+Math.asin(y)*180/Math.PI);
}

test('geometric Jupiter bearings match JPL Horizons at 02:38, 03:57 and 05:16 GMT',()=>{
  check(0,'Jupiter',125.035316,4.775809,.01);
  check(4740,'Jupiter',140.100273,15.667748,.01);
  check(9480,'Jupiter',157.854960,23.306475,.01);
});

test('stars move about the pole while Mars sets in the west',()=>{
  check(0,'Polaris',359.76,40.58);check(9480,'Polaris',.78,40.72);
  check(0,'Arcturus',135.57,61.90);check(4740,'Arcturus',178.27,67.90);
  check(9480,'Arcturus',222.09,62.60);
  check(0,'Vega',61.04,27.13);check(9480,'Vega',79.12,54.82);
  check(0,'Mars',293.26,11.82);check(9480,'Mars',320.16,-11.81);
});

test('one sky follows ship time through a seek, change of camera frame and rewind',()=>{
  const light={value:.009},horizon={value:new Matrix4()},sky=nightSky({light,horizon});
  const u=sky.stars.material.uniforms;
  sky.update(0);const first=u.basis.value.clone();
  sky.update(4740);
  assert.equal(u.phase.value,.5);
  assert.ok(!first.equals(u.basis.value));
  assert.ok(u.basis.value.equals(horizonBasis(4740)));
  const exterior=equatorial(...catalog.stars[catalog.named.Vega]).applyMatrix3(u.basis.value);
  const {rotation}=attitude({sx:.16,sy:.14,d:18});
  horizon.value.makeRotationFromQuaternion(rotation);
  const deck=exterior.clone().applyMatrix4(u.horizon.value.clone().transpose());
  assert.ok(deck.applyQuaternion(rotation).distanceTo(exterior)<1e-8);
  sky.update(9480);sky.update(0);
  assert.ok(first.equals(u.basis.value));assert.equal(u.phase.value,0);
  assert.equal(sky.stars.visible,true);
  for(const amount of [.36,1]){
    light.value=amount;sky.update(0);assert.equal(sky.stars.visible,false);
  }
});

test('the sky sphere and stellar background share the simulation clock across camera moves',()=>{
  const sea=seascape(new Scene()),camera=new PerspectiveCamera();
  sea.uniforms.light.value=.009;
  sea.ocean.visible=false;
  const stars=sea.sky.children.find(o=>o.isPoints);
  const u=stars.material.uniforms;
  assert.equal(u.basis,sea.uniforms.skyBasis);
  assert.equal(u.horizon,sea.uniforms.horizon);
  assert.equal(stars.geometry.attributes.position.count,catalog.stars.length+5);
  sea.update(12,camera,null,0);
  const a=u.basis.value.clone();
  camera.position.set(21,7,-300);
  sea.update(12,camera,null,9480);
  assert.ok(u.basis.value.equals(horizonBasis(9480)));
  assert.ok(sea.sky.position.equals(camera.position));
  sea.update(289,camera,null,0);
  assert.ok(a.equals(u.basis.value));
});
