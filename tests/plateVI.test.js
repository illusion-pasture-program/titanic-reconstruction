import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {workspaceStore} from '../alignment/alignment-store.mjs';
import {reviewBay} from '../src/ship/deckBay.js';
import {boilerBay} from '../src/ship/boilerBay.js';
import {plateVI} from '../src/ship/plateVI.js';
import {halfBreadth,deckZ} from '../src/ship/hull.js';
import {tankTopZ} from '../src/ship/structures.js';
import {Vector3,Ray,Box3} from 'three';

let state;
const root=fileURLToPath(new URL('../',import.meta.url));
await workspaceStore(root)({method:'GET'},{writeHead(){},end(v){state=JSON.parse(v);}});
const bay=boilerBay(reviewBay(state),state),m=plateVI(bay,state);
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,a+' vs '+b);

test('Plate VI uses the native plate and both projections share the ship coordinates',()=>{
  const png=readFileSync(new URL('../evidence/plans/plateVI.png',import.meta.url));
  assert.equal(png.readUInt32BE(16),10710);
  assert.equal(png.readUInt32BE(20),5600);
  assert.equal(createHash('sha256').update(png).digest('hex'),'ee335f5c1b135ffa03fe819a97825df574a46d6a9c76817ce41bfb43249001a3');
  for(const t of m.ducts.flatMap(d=>d.faces))for(const p of t){
    for(const side of [true,false]){
      const q=m.axes.world(m.axes.pixel(p,side),side),i=side?2:1;
      close(p[0],q[0]);close(p[i],q[i]);
    }
  }
});

test('The single and double ended banks fit the hull, seats and all 15 independent uptake contacts',()=>{
  assert.equal(m.shells.length,10);
  assert.ok(m.pitch>2*m.radius);
  assert.ok(m.foot>m.axis&&m.foot<m.axis+m.radius);
  for(const r of [1,2]){
    const group=m.shells.filter(s=>s.room===r);
    assert.equal(group.length,5);
    group.forEach((s,i)=>{
      close(s.cy,(i-2)*m.pitch);
      assert.equal(s.feet.length,r*2);
      for(const f of s.feet){
        assert.ok(s.l<f.x&&f.x<s.r);
        close(f.z,tankTopZ(f.x,s.cy));
      }
      assert.equal(s.outlets.length,r);
      for(const k of s.outlets){
        const box=m.branches[k];
        close(k===1?box.r:box.l,k===1?s.l:s.r);
        const foot=box.runs[i].rings[0];
        close((foot[0][1]+foot[3][1])/2,s.cy);
        close(foot[0][2],m.foot);
        close(foot[k===1?1:0][0],k===1?s.l:s.r);
        assert.ok(Math.max(...foot.map(p=>Math.abs(p[1]-s.cy)))<s.radius);
      }
      for(const x of [s.l,(s.l+s.r)/2,s.r])for(let j=0;j<96;j++){
        const a=Math.PI*j/48,y=s.cy+s.radius*Math.sin(a),z=s.axis+s.radius*Math.cos(a);
        assert.ok(z>tankTopZ(x,y)&&halfBreadth(x,z)>Math.abs(y));
      }
    });
  }
});

function incidence(parts){
  const edges=new Map();
  for(const {faces} of parts)for(const tri of faces)for(let i=0;i<3;i++){
    const pair=[tri[i],tri[(i+1)%3]].map(p=>p.map(x=>Math.round(x*1e6)).join(','));
    const direction=pair[0]<pair[1]?1:-1;
    const key=pair.sort().join('/');
    const uses=edges.get(key)??[];
    uses.push(direction);
    edges.set(key,uses);
  }
  return [...edges].filter(([,uses])=>uses.length!==2||uses[0]===uses[1]);
}

test('Three fans of five separate legs exhaust into one open collector',()=>{
  const fans=m.branches.filter(d=>d.runs);
  assert.equal(fans.length,3);
  for(const d of fans){
    assert.equal(d.runs.length,5);
    for(const [i,run] of d.runs.entries()){
      // A section across any fan has four open gaps, including at
      // the bottom. No common smoke box bridges the five boilers.
      const mirror=d.runs[4-i].rings;
      run.rings.forEach((row,j)=>{
        row.forEach(([x,y,z],k)=>{
          const [a,b,c]=mirror[j][3-k];
          close(x,a);close(y,-b);close(z,c);
        });
        if(i>0)assert.ok(d.runs[i-1].rings[j][2][1]<row[0][1]);
        if(j>0)for(let k=0;k<4;k++)assert.ok(row[k][2]>run.rings[j-1][k][2]);
      });
      for(const other of d.runs.slice(i+1)){
        assert.deepEqual(collisions(surfaces(run.faces),surfaces(other.faces)),[]);
      }
      assert.equal(incidence([run]).length,4);
    }
    assert.equal(d.faces.length,d.runs.reduce((n,r)=>n+r.faces.length,0));
  }
  const rim=m.collar.rings.at(-1);
  for(const [x,,z] of rim)close(z,deckZ('C',x));
  const fan=rim.map((p,i)=>[p,rim[(i+1)%rim.length],[(m.banks[0].r+m.banks[1].l)/2,0,m.lid]]);
  assert.equal(incidence(m.ducts).length,rim.length);
  assert.deepEqual(incidence([...m.ducts,{faces:fan}]),[]);
});

function surfaces(tris){
 return tris.map(t=>{const p=t.map(v=>new Vector3(...v));return {p,box:new Box3().setFromPoints(p)};});
}
function cross(a,b){
 // Adjacent legs lie on a common plane along the outside of a fan.
 // Skip parallel rays to avoid dividing by roundoff at grazing angles.
 const normal=b[1].clone().sub(b[0]).cross(b[2].clone().sub(b[0])).normalize();
 for(let i=0;i<3;i++){
   const v=a[(i+1)%3].clone().sub(a[i]),len=v.length();
   if(Math.abs(v.dot(normal))<1e-10*len)continue;
   const p=new Ray(a[i],v.normalize()).intersectTriangle(...b,false,new Vector3());
   if(p&&p.distanceTo(a[i])>1e-6&&p.distanceTo(a[i])<len-1e-6)return p.toArray();
 }
}
function collisions(s,t){
 let hits=[];
 for(const a of s)for(const b of t)if(a.box.intersectsBox(b.box)){
    const p=cross(a.p,b.p)||cross(b.p,a.p);
    if(p)hits.push(p);
 }
 return hits;
}

test('Flues clear the five openings and do not cross the casing walls or one another',()=>{
  assert.deepEqual(m.clearances.map(c=>c.deck),['G','F','E','D','C']);
  for(const c of m.clearances)assert.ok(c.count>0&&c.min>0,c.deck);
  const structure=surfaces(bay.geometry.flatMap(g=>[...g.walls,...g.plates,...g.trunks,...g.ends]));
  for(const [i,part] of m.ducts.entries()){
    const tris=surfaces(part.faces);
    assert.deepEqual(collisions(tris,structure),[],part.name);
    for(const next of m.ducts.slice(i+1))assert.deepEqual(collisions(tris,surfaces(next.faces)),[]);
  }
  const rows=structuredClone(bay.rows.map(({deck,cuts})=>({deck,cuts})));
  rows.find(r=>r.deck==='F').cuts.find(c=>c.n===3).h=.1;
  assert.ok(plateVI({...bay,rows},state).clearances.find(c=>c.deck==='F').min<0);
});
