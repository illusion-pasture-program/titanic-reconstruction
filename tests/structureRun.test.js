import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {wallSource} from '../alignment/wall-m-source.mjs';
import {acceptedSection,displayCut,displayHalf,platePanels} from '../src/ship/acceptedWallM.js';
import {levelZ} from '../src/ship/structures.js';
import {runChecks,windows,groups} from '../src/review/structureRun.js';
import {runSource} from '../alignment/structure-run-source.mjs';

const section=acceptedSection();
const {data,revision}=JSON.parse(readFileSync('data/evidence/structure-run.json'));
test('Signed M cut is shared by profile and plan, with no claimed breadth',()=>{
  assert.equal(section.scope,wallSource(process.cwd()).scope);
  assert.equal(section.breadth,null);
  const cut=displayCut(section,section.g);
  assert.deepEqual(cut.map(([x])=>x),section.path.slice(1,5).map(p=>p[0]));
  assert.equal(displayCut(section,section.top+.01),null);
  assert.equal(displayCut(section,section.bottom-.01),null);
  const panels=platePanels(section,[2,section.g,16],()=>12);
  for(const [x,y] of cut)assert.ok(panels.some(q=>q.some(p=>p[0]===x&&p[1]===y&&p[2]===section.g)));
  const middle=panels.filter(q=>q.every(p=>p[2]>=section.bottom&&p[2]<=section.top));
  assert.ok(middle.filter(q=>q.every(([x])=>x===section.x)).every(q=>
    q.every(([,y])=>y>=displayHalf)||q.every(([,y])=>y<=-displayHalf)));
});
test('M follows its station and decks and rejects a cut wider than the hull',()=>{
  const moved=acceptedSection({x:section.x+1,level:d=>levelZ(d,section.x)+.23});
  moved.path.forEach(([x,z],i)=>{
    assert.ok(Math.abs(x-section.path[i][0]-1)<1e-7&&Math.abs(z-section.path[i][1]-.23)<1e-7);
  });
  assert.throws(()=>platePanels(moved,[3,17],()=>.9),/M .*y outside/);
  assert.throws(()=>platePanels(moved,[8,17],()=>12),/M .*z or breadth/);
});
test('Every review trace fits its exact native crop and has both projected readings',()=>{
  assert.equal(runSource(process.cwd()).revision,revision);
  assert.equal(new Set(runChecks.map(q=>q.id)).size,12);
  groups.forEach((_,i)=>assert.equal(runChecks.filter(q=>q.group===i).length,3));
  for(const q of runChecks){
    assert.equal(q.panels.length,2);
    q.panels.forEach(([key,,u,v,,{trace,ref}],i)=>{
      const [,x,y,w,h]=windows[key],png=readFileSync('evidence/structure-run/'+key+'.png');
      assert.equal(png.readUInt32BE(16),w);assert.equal(png.readUInt32BE(20),h);
      for(const [a,b] of [[u,v],...trace,...ref])assert.ok(a>=x&&a<x+w&&b>=y&&b<y+h);
      const {points}=data[q.id][i];
      assert.equal(points.length,trace.length);
      for(const p of points)assert.ok([...p.earlier,...p.xyz].every(Number.isFinite));
    });
  }
});
test('Independent checks retain the difference at N and bound the lower F run',()=>{
  const at=(q,i,j)=>data[q][i].points[j].xyz;
  assert.ok(Math.abs(at('face',0,1)[0]-at('face',1,1)[0])<.1);
  assert.ok(at('n',1,1)[2]-at('n',0,1)[2]>.25);
  for(const i of [0,1]){
    assert.ok(at('down',i,1)[2]-at('down',i,2)[2]>.35);
    assert.ok(at('up',i,2)[2]-at('up',i,1)[2]>.35);
    assert.ok(at('lip',i,1)[2]-at('lip',i,2)[2]>.35);
    assert.ok(Math.abs(at('aftRim',i,1)[0]-215.7984)<.05);
  }
});