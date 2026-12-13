import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createServer} from 'node:http';
import {uptakeLinks} from '../alignment/uptake-links.mjs';
import {defaults} from '../src/review/uptakeSources.js';
import {camera,projections,fitPairs,fitCamera,rms,wrap} from '../src/review/uptakeProjection.js';

const point=(...points)=>({kind:'point',points:[points]});
const link=(id,marks,relation='same')=>({id,marks,relation,name:'Test',note:'',fit:false});
const unit={read:x=>x,pixel:x=>x};
const model={axis:5,axes:{world:([u,v],side)=>side?[u,0,v]:[u,v,0],plan:unit,elev:unit,y:unit,z:unit}};
test('Projections keep conflicting observations, section half and photo identity separate',()=>{
  const p=projections(model);
  const l=link(1,{plan:point(118,-2),elevation:point(120,7),section:point(1832-236,4098-236),photo:point(1710,2590)});
  const {xyz,delta}=p.measure(l);
  assert.deepEqual(xyz,[119,-2,7]);
  assert.deepEqual(delta,{station:-2,offset:0,height:0});
  assert.deepEqual(p.guides('section',{offset:2}).xs,[1596,2068]);
  assert.deepEqual(fitPairs([l],p),[]);
  l.fit=true;assert.equal(fitPairs([l],p).length,1);
  l.relation='similar';assert.deepEqual(fitPairs([l],p),[]);
  assert.deepEqual(p.from('photo',[500,500]),{});
  assert.equal(p.measure(link(2,{plan:l.marks.plan,section:l.marks.section})).xyz,null);
});
test('Only explicit, separated links calibrate further deck axes',()=>{
  const p=projections(model);
  const a=link(1,{plan:point(110,-4),G:point(1000,2300)});
  const b=link(2,{plan:point(130,4),G:point(1800,2000)},'station');
  const c=link(3,{plan:point(50,2),G:point(1500,2000)},'similar');
  p.calibrate([a,b,c]);
  assert.deepEqual(p.from('G',[1400,2150]),{x:120});
  assert.deepEqual(p.guides('G',{x:120}).xs,[1400]);
  b.relation='same';p.calibrate([a,b,c]);
  assert.deepEqual(p.from('G',[1400,2150]),{x:120,y:0,offset:0});
  p.calibrate([a]);assert.deepEqual(p.from('G',[1400,2150]),{});
});
test('The perspective fit recovers both camera directions from known landmarks',()=>{
  for(const yaw of [-137,35]){
    const truth={...defaults,yaw,tilt:3,roll:2.5,u:1680,v:2870,scale:77,distance:42};
    const pts=[[107,10,6],[107,-10,6],[119,8,6],[125,-5,7],[112,1,16],[109,-3,12],[115,1,13],[125,8,7]];
    const pairs=pts.map(xyz=>({xyz,photo:camera(truth)(xyz).slice(0,2)}));
    const pose=fitCamera(defaults,pairs);
    assert.ok(Math.abs(wrap(pose.yaw-yaw))<.001);
    assert.ok(rms(pose,pairs)<.01);
    assert.throws(()=>fitCamera(defaults,pairs.slice(0,3)));
    assert.throws(()=>fitCamera(defaults,pairs.map(p=>({...p,photo:[400,300]}))));
  }
});
test('Link store saves page pixels and mixed shapes, and rejects stale tabs and invalid pages',async t=>{
  const tmp=mkdtempSync(join(tmpdir(),'uptakes-'));
  const server=createServer(uptakeLinks(tmp));
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  t.after(()=>{server.close();rmSync(tmp,{recursive:true,force:true});});
  const url='http://127.0.0.1:'+server.address().port;
  const get=async()=>await (await fetch(url)).json();
  const put=async data=>(await fetch(url,{method:'PUT',body:JSON.stringify(data)})).status;
  const data=await get();
  data.links.push(link(1,{plan:point(8050,2000),photo:{kind:'trace',points:[[300,2100],[430,2250]]}}));
  assert.equal(await put(data),200);
  assert.equal(await put(data),409);
  const doc=await get();
  assert.deepEqual(doc.links,data.links);
  assert.equal(doc.sources.photo.page,238);
  doc.links[0].marks.plan.points[0][0]=20000;
  assert.equal(await put(doc),400);
  assert.equal((await get()).version,1);
});
