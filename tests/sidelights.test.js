import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Vector3,DoubleSide,Mesh,MeshBasicMaterial,Raycaster} from 'three';
import {sidelights,sectionCentres,toElevation} from '../src/ship/sidelights.js';
import {macroFrame,LayoutConflict} from '../src/ship/relativeLayout.js';
import {deckZ} from '../src/ship/hull.js';
import {skin} from '../src/walk/plating.js';
import {Batch} from '../src/walk/batch.js';
import {seaGeometry} from '../src/walk/sea.js';

const pts=sidelights(),printed=pts.filter(p=>!p.mirrored);
const near=(x,y,t=1e-7)=>assert.ok(Math.abs(x-y)<t,x+' vs '+y);
test('all Plate III readings project back to their source, with a separate inferred port repeat',()=>{
  assert.equal(pts.length,1136);
  assert.equal(printed.length,568);
  assert.equal(printed.filter(p=>p.extrapolated).length,7);
  assert.equal(printed.filter(p=>p.symbol==='box').length,31);
  for(const [i,p] of printed.entries()){
    const q=pts[i*2+1],uv=toElevation(p.ink);
    near(uv[0],p.u);near(uv[1],p.v);
    assert.ok(q.mirrored&&p.y<0&&q.y===-p.y&&q.z===p.z);
    near(p.x,p.ink[0],.061);
    near(p.z,p.ink[1],.4);
  }
  const double=printed.filter(p=>p.row==='D lower');
  assert.equal(double.length,49);
  for(const p of double){
    const upper=printed.find(q=>q.row==='D upper'&&Math.abs(q.x-p.x)<1e-6);
    near(upper.z-p.z,sectionCentres.Dhigh-sectionCentres.Dlow);
    assert.ok(p.w>upper.w&&p.z+p.rz<upper.z-upper.rz);
  }
});

test('a shell light inherits a moved bay, deck and beam without resizing the aperture',()=>{
  const frame=macroFrame();
  const moved=sidelights({station:id=>frame.station(id)+(id==='H'?.36:0),
    level:(d,x)=>deckZ(d,x)+(d==='C'?.12:0)},()=>13.5);
  const p=printed.find(p=>p.bay==='J–H'&&p.d==='C');
  const q=moved.find(t=>t.side===p.side&&t.id===p.id);
  near(q.w,17*.0254);near(q.b,22*.0254);
  near(q.w,p.w);near(q.b,p.b);
  near(q.x,p.x+.36*p.fraction);near(q.y,-13.5);
  near(q.z-deckZ(q.d,q.x),p.h+.12);
  assert.throws(()=>sidelights({...frame,station:id=>id==='H'?frame.station('J')+.5:frame.station(id)}),
    e=>e instanceof LayoutConflict&&e.axis==='X'&&e.path.includes('sidelight'));
  assert.throws(()=>sidelights({...frame,level:(d,x)=>deckZ(d,x)-(d==='B'?1:0)}),
    e=>e instanceof LayoutConflict&&e.axis==='Z');
  assert.throws(()=>sidelights(frame,()=>0),e=>e instanceof LayoutConflict&&e.axis==='Y');
});

test('the hull has real glazing openings, and the sea has a hole at the waterplane',()=>{
  const batch=new Batch();skin(batch,pts);
  const mat=new MeshBasicMaterial({side:DoubleSide});
  const group=batch.finish(new Proxy({},{get:()=>mat}));
  const shell=group.children.filter(o=>['ivory','black'].includes(o.name));
  const glass=group.children.filter(o=>['litPort','glass'].includes(o.name));
  const stubs=printed.filter((p,i)=>i%41===0||['C-042','D-081'].includes(p.id));
  for(const p of stubs){
    const probe=x=>new Raycaster(new Vector3(x,p.y-1,p.z),new Vector3(0,1,0),0,2);
    assert.equal(probe(p.x).intersectObjects(shell).length,0,p.id);
    assert.ok(probe(p.x).intersectObjects(glass).length,p.id);
    assert.ok(probe(p.x+1.35*p.rx).intersectObjects(shell).length,p.id);
  }
  const sea=new Mesh(seaGeometry(),mat);
  const wet=(x,y)=>new Raycaster(new Vector3(x,y,1),new Vector3(0,0,-1)).intersectObject(sea).length>0;
  assert.ok(wet(120,20)&&wet(-20,0)&&wet(300,0));
  for(const x of [7,36,105,169,232])assert.ok(!wet(x,0));
});
