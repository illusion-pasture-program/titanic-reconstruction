import test from 'node:test';
import assert from 'node:assert/strict';
import spec from '../data/evidence/reconcile-spec.json' with {type:'json'};
import {compileWalk} from '../src/walk/assembly.js';
import {destinations} from '../src/walk/places.js';
import {findPlaces,highlights} from '../src/walk/directory.js';
import {axes,furnishedPlan,planSources} from '../src/walk/atlas.js';
const {model:m,nav}=await compileWalk(spec);
const list=destinations(m,nav);

test('directory prioritizes typed numbers and names with optional accents',()=>{
  for(const [term,id] of [['cafe','b-cafe'],['B 51','cabin-b-51'],['a-37','cabin-a-37'],['café parisien','b-cafe']])
    assert.equal(findPlaces(list,term)[0].id,id);
  assert.ok(highlights.every(k=>list.find(q=>q.id===k)));
  assert.equal(findPlaces(list,'','B','cabins').length,99);
  assert.equal(findPlaces(list,'','A','cabins').length,36);
  assert.ok(findPlaces(list,'Grand','B','stairs').some(t=>t.id==='grand-C'));
  assert.equal(new Set(list.map(q=>q.id)).size,list.length);
});

test('unchanged historical strip coordinates round-trip through the ship-wide axes',()=>{
  for(const key of Object.keys(m.report.sheets)){
    const map=axes(m,key);
    for(const q of [[0,-13],[259,10],[114,0],[85,-7],[151,1]]){
      const [x,y]=map.world(map.pixel(q));
      assert.ok(Math.hypot(x-q[0],y-q[1])<1e-6,key);
    }
  }
  for(const t of m.houses.B.marks){
    const map=axes(m,t.sheet);
    for(const q of t.readings){
      const [x,y]=map.pixel(q.axis);
      assert.ok(Math.hypot(x-q.pixel[0],y-q.pixel[1])<1e-6,t.id);
    }
  }
});

test('the 1912 two-page comparison is confined to B with separate projection on each sheet',()=>{
  const fits=[];
  for(const d of ['boat','A','B','C','D']){
    const count=planSources(m,d).filter(t=>t[0].includes('1912')).length;
    assert.equal(count,d==='B'?2:0);
  }
  for(const key of ['fore','aft']){
    const t=furnishedPlan(m,key);
    const [u,v]=t.pixel(t.world([11.5,875.9]));
    assert.ok(Math.hypot(u-11.5,v-875.9)<1e-6);
    fits.push(t);
  }
  assert.notEqual(fits[0].file,fits[1].file);
  assert.ok(Math.abs(fits[0].px-fits[1].px)>.1);
});
