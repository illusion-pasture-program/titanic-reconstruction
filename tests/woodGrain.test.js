import {test} from 'node:test';
import assert from 'node:assert/strict';
import {turned} from '../src/walk/cabinetry.js';
import {roundRail} from '../src/walk/curves.js';
import {Batch} from '../src/walk/batch.js';
import {leafGeometry} from '../src/walk/doors.js';

const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,a+' vs '+b);

// A longitudinal edge must move through the U coordinate at metric
// scale, with no transverse texture movement.
function along(group,axis){
  const {pos,uv}=group;
  let count=0;
  for(let i=0;i<pos.length/3;i+=3){
    for(let j=0;j<3;j++){
      const a=i+j,b=i+(j+1)%3;
      const d=axis.map((_,k)=>pos[3*b+k]-pos[3*a+k]);
      const length=Math.hypot(...d);
      if(!length||Math.abs(d.reduce((s,v,k)=>s+v*axis[k],0))<length-1e-8)continue;
      near(Math.abs(uv[2*a]-uv[2*b]),length);
      near(uv[2*a+1],uv[2*b+1]);
      count++;
    }
  }
  assert.ok(count>=8);
}

test('grain follows the axis of uprights, sloping handrails, wheel spokes and rotated stock',()=>{
  for(const axis of [[0,0,1],[1,0,0],[.36,.48,.8]]){
    const b=new Batch(Float64Array);
    b.beam('oak',[1,2,3],axis.map((v,i)=>1+i+2*v),.12,.072);
    b.rod('walnut',[0,0,0],axis,.047);
    for(const group of b.groups.values())along(group,axis);
  }
  const b=new Batch(Float64Array);
  b.box('mahogany',6,3,4,.07,1.2,.08,1,Math.PI/3);
  along(b.groups.get('mahogany'),[-Math.sin(Math.PI/3),.5,0]);
});

test('the normalized door leaf, inset fields and stiles run vertically and the rails run across',()=>{
  for(const name of ['oak','walnut']){
    const b=leafGeometry(name);
    for(const [k,{pos,uv}] of b.groups){
      if(!['oak','walnut','dark'].includes(k))continue;
      let horizontal=0,vertical=0;
      for(let i=0;i<pos.length/3;i+=3){
        const [p,q,r]=[i,i+1,i+2].map(j=>pos.slice(3*j,3*j+3));
        if(p[1]!==q[1]||p[1]!==r[1])continue;
        const height=Math.max(p[2],q[2],r[2])-Math.min(p[2],q[2],r[2]);
        const axis=height>.1?2:0;
        if(axis===2)vertical++;else horizontal++;
        for(const j of [i+1,i+2])near(Math.abs(uv[2*j]-uv[2*i]),Math.abs(pos[3*j+axis]-pos[3*i+axis]));
      }
      assert.ok(vertical>0);
      if(k===name)assert.ok(horizontal>0);
    }
  }
});

test('wood mapping respects hand-authored texture coordinates and leaves deck planking continuous',()=>{
  const b=new Batch(Float64Array),p=[[2,4,0],[3,4,0],[3,6,0],[2,6,0]];
  const uv=[[.1,.1],[.2,.1],[.2,.4],[.1,.4]];
  b.face('walnut',p,1,uv,null,[0,0,1]);
  b.face('teak',p);
  for(const [key,coords] of [['walnut',uv],['teak',p]]){
    assert.deepEqual(Array.from(b.groups.get(key).uv),[0,1,2,0,2,3].flatMap(i=>coords[i].slice(0,2)));
  }
});

test('turned furniture, inclined rods and curved rails share a single wrap across the facets',()=>{
  const n=12;
  for(const k of ['oak','dark','walnut','mahogany','gymWood','fawn']){
    for(const build of [
      b=>turned(b,k,1,3,0,[[0,.05],[.3,.042],[.6,.045]],n,1.26),
      b=>b.rod(k,[1,3,2],[2,4,5],.04,n,.04,1,false,true),
      b=>roundRail(b,k,[[1,3,2],[2,4,4],[3,5,4]],.071,n)
    ]){
      const b=new Batch();
      build(b);
      const {uv}=b.groups.get(k);
      for(let i=0;i<n;i++){
        const j=i*12;
        assert.ok(uv[j+3]>uv[j+1]);
        near(uv[j+3],uv[j+5]);
        if(i)near(uv[j+1],uv[j-9]);
      }
    }
  }
  const b=new Batch();
  turned(b,'mahogany',1,2,.3,[[0,.6],[0,0]],n);
  const {uv}=b.groups.get('mahogany');
  assert.ok(Math.max(...uv)-Math.min(...uv)>.5);
  assert.ok(new Set(uv.filter((_,i)=>!(i%2))).size>4);
});
