import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Box3,Matrix4,Triangle,Vector3} from 'three';
import {doorHardware,hardwareMatrix} from '../src/walk/doors.js';
import {doorPoint} from '../src/walk/doorStudy.js';
import {cove} from '../src/walk/jacobean.js';
import {diningChair} from '../src/walk/saloon.js';
import {tablecloth} from '../src/walk/diningPieces.js';
import {poolFlights,treadLight} from '../src/walk/pool.js';
import {Batch} from '../src/walk/batch.js';
import {sizes} from '../src/ship/furniture.js';
import {prototypeBatch} from '../src/walk/furnish.js';

const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,a+' differs from '+b);
const rejects=axis=>e=>e.axis===axis&&e.path?.length>0;
function points(b,k){
  const output=[];
  for(const [key,{pos}] of b.groups){
    if(k&&k!==key)continue;
    for(let j=0;j<pos.length;j+=3)output.push(pos.slice(j,j+3));
  }
  return output;
}

test('the lock rotates around the actual pin with constant dimensions on narrow, wide and two-faced leaves',()=>{
  for(const [wood,other,faces] of [['oak'],['white','walnut',['garlands','figured']],['flush']]){
    const kit=doorHardware(wood,other,faces);
    const p=points(kit.b);
    assert.ok(p.length>20);
    if(wood!=='flush'){
      const knobs=p.filter(([,y])=>Math.abs(y)>.065);
      for(const i of [0,2])near(Math.max(...knobs.map(q=>q[i])),.032);
    }
    for(const span of [.368,.448,.735,.953])for(const sign of [1,-1]){
      const leaf={span,h:span+1.4,x:4.7,y:-3.5,low:2,sign,bearing:.14,travel:1.4};
      for(const f of [0,.47,1]){
        const m=hardwareMatrix(new Matrix4(),leaf,leaf.bearing+leaf.travel*sign*f,kit);
        const [x,y]=doorPoint(leaf,f,span*kit.u);
        const centre=new Vector3().applyMatrix4(m);
        near(centre.x,x);near(centre.y,y);near(centre.z,leaf.low+leaf.h*kit.v);
        for(const v of p)near(new Vector3(...v).applyMatrix4(m).distanceTo(centre),Math.hypot(...v));
      }
    }
  }
});

test('scalloped chairs stay within the reserved footprint, including the scrolls',()=>{
  for(const [w,d,h] of [sizes.host,[.496,.502,.962]]){
    const b=new Batch(Float64Array);
    diningChair(b,w,d,h);
    const p=points(b);
    for(const [x,y,z] of p)assert.ok(Math.abs(x)<=w/2&&Math.abs(y)<=d/2&&z>=0&&z<=h,[x,y,z].join());
    const crest=points(b,'morocco').map(v=>v[2]).filter(z=>z>h-.072);
    near(Math.max(...crest),h);
    assert.ok(new Set(crest).size>5);
  }
  assert.throws(()=>diningChair(new Batch(Float64Array),.44,.29,.91),rejects('Y'));
  assert.throws(()=>diningChair(new Batch(Float64Array),.15,.456,.91),rejects('X'));
  assert.throws(()=>diningChair(new Batch(Float64Array),.472,.456,.75),rejects('Z'));
});

test('Plate II side chair has four turned feet, low rails and an inset scroll on both arms',()=>{
  for(const [w,d,h] of [sizes.host,[.496,.502,.962]]){
    const b=new Batch();
    diningChair(b,w,d,h);
    const wood=points(b,'walnut');
    for(const sx of [-1,1]){
      const side=wood.filter(([x])=>x*sx>w/2-.06);
      for(const sy of [-1,1]){
        const leg=side.filter(([,y,z])=>sy*y>d/2-.09&&z<.33);
        near(Math.min(...leg.map(p=>p[2])),0);
        // A swelling between narrower collars and a floor-level foot.
        const width=(a,b)=>Math.max(...leg.filter(p=>p[2]>=a&&p[2]<b).map(p=>p[0]*sx));
        assert.ok(width(.13,.19)>width(.22,.30)+.006);
        assert.ok(width(.22,.30)>0);
      }
      const rails=side.filter(([,y,z])=>Math.abs(y)<.01&&z<.3);
      assert.ok(rails.length>0&&rails.every(p=>p[2]>.05&&p[2]<.11));
      const arm=side.filter(([,y,z])=>y>0&&z>.54);
      const setback=d/2-Math.max(...arm.map(p=>p[1]));
      assert.ok(setback>.08&&setback<.11);
      assert.ok(arm.some(([,y,z])=>y>d/2-.13&&z<.56));
    }
    const studs=points(b,'brass');
    assert.ok(studs.some(([x,,z])=>Math.abs(x)<.02&&z<h&&z>h-.03));
    for(const s of [-1,1])assert.ok(studs.some(([x,,z])=>s*x>w/2-.04&&z>.64&&z<.78));
  }
});

// Test faces, not just vertices. A solid cushion cap can bridge a
// recess without putting a single vertex inside the post.
function clearOfPad(b,key,x,y,r,low,high){
  const box=new Box3(new Vector3(x-r,y-r,low),new Vector3(x+r,y+r,high));
  const {pos}=b.groups.get(key);
  const triangle=new Triangle();
  for(let i=0;i<pos.length;i+=9){
    triangle.a.fromArray(pos,i);
    triangle.b.fromArray(pos,i+3);
    triangle.c.fromArray(pos,i+6);
    assert.ok(!box.intersectsTriangle(triangle),key+' crosses post at '+[x,y]);
  }
}

test('rear feet, seat blocks and upper collars share an axis and clear the leather',()=>{
  for(const [w,d,h] of [sizes.host,[.496,.502,.962]]){
    const b=new Batch();
    diningChair(b,w,d,h);
    const wood=points(b,'walnut');
    for(const s of [-1,1]){
      const x=s*(w/2-.024),rear=.053-d/2;
      for(const z of [0,.161,.467,.498,.538]){
        const section=wood.filter(([u,v,t])=>Math.abs(t-z)<1e-7&&Math.abs(u-x)<.04&&Math.abs(v-rear)<.04);
        assert.ok(section.length>=4,'missing rear post at '+z);
        for(const [axis,centre] of [[0,x],[1,rear]]){
          const edge=section.map(p=>p[axis]);
          near((Math.min(...edge)+Math.max(...edge))/2,centre);
        }
      }
      for(const y of [rear,d/2-.17])clearOfPad(b,'morocco',x,y,.0199,.395,.467);
      clearOfPad(b,'morocco',x,rear,.014,.468,.5379);
    }
    const pad=points(b,'morocco').filter(p=>p[2]>=.395&&p[2]<.5);
    near(Math.max(...pad.map(p=>p[2])),.467);
    near(Math.max(...pad.map(p=>p[1])),d/2-.008);
  }
});

test('upholstery clears the other saloon arm supports and suite stiles',()=>{
  for(const s of [-1,1]){
    for(const [kind,material] of [['rose','floral'],['saloon','damask'],['morocco','morocco'],['carmine','velvet']]){
      const b=prototypeBatch(kind);
      clearOfPad(b,material,s*sizes[kind][0]*.42,.176,.016,.408,.486);
    }
    clearOfPad(prototypeBatch('suiteSideChair',true,'canopy'),'silkSeat',s*.18,-.18,.014,.397,.468);
    clearOfPad(prototypeBatch('shieldChair'),'floral',s*.212,-.192,.016,.378,.445);
    clearOfPad(prototypeBatch('suiteSideChair',true,'garlands'),'lozengeSeat',s*.166,-.218,.015,.436,.515);
  }
});

test('each cloth reaches the leg tops at the same height without stretching the hem',()=>{
  for(const k of ['pair','oval12','service6','cover2','cover5','square4']){
    const group=prototypeBatch(k);
    const [w,d]=sizes[k];
    for(const [x,y,z] of points(group,'linen'))assert.ok(Math.abs(x)<=w/2+.00001&&Math.abs(y)<=d/2+.00001&&z>0,k);
    const top=Math.max(...points(group,'walnut').map(p=>p[2]));
    near(top,k==='service6'?.767:k.startsWith('cover')||k==='square4'?.761:.751);
  }
  for(const w of [.8,2.1]){
    const b=new Batch();tablecloth(b,w,.69,.76,.39,false);
    near(Math.min(...points(b).map(p=>p[2])),.76-.39-.116);
    near(Math.max(...points(b).map(p=>p[0])),w/2);
  }
  assert.throws(()=>tablecloth(new Batch(),.8,.66,.49,.39,false),rejects('Z'));
});

test('the plaster relief mirrors and terminates at both girder ends after a move',()=>{
  for(const a of [4,7.63])for(const side of [1,-1]){
    const b=new Batch(),c=a+3.6;
    cove(b,(x,y,h)=>[x,y,3-h],a-.3,a,c,side*3,side);
    const p=points(b,'white');
    assert.ok(p.length>200);
    for(const [x,y,z] of p)assert.ok(x>=a&&x<=c&&side*y>3&&z<=3);
  }
  assert.throws(()=>cove(new Batch(),null,0,2,2,3,1),rejects('X'));
});

test('both stair runs seat on the actual rim and level floor with independent riser counts',()=>{
  const q={a:10,b:19.144,lo:2,hi:6.2672,rim:[8.1,8.28],bottom:6.24};
  const visibility=[];
  for(const lift of [0,.365]){
    const flights=poolFlights({...q,rim:q.rim.map(z=>z+lift),bottom:q.bottom+lift});
    assert.notEqual(flights[0].n,flights[1].n);
    const light=treadLight(flights);
    const well=treadLight(flights,{...q,rim:q.rim.map(z=>z+lift)});
    const floor=[14.5,4,q.bottom+lift],up=[0,0,1];
    assert.ok(well(floor,up)<light(floor,up));
    assert.ok(well(floor,up)>well([10.07,4,q.bottom+lift],up));
    for(const [i,{at,n,sign}] of flights.entries()){
      near(at(.144,0)[2],q.rim[i]+lift);near(at(.824,n)[2],q.bottom+lift);
      near(at(.144,n)[0]-at(.144,0)[0],sign*1.638);
      const [x,y]=at(.484,n-1);
      const foot=light([x,y,q.bottom+lift],[0,0,1]);
      assert.ok(foot<light([x,y+1.6,q.bottom+lift],[0,0,1]));
      near(light(at(.484,0),[0,0,1]),1);
      if(lift)near(foot,visibility[i]);
      else visibility.push(foot);
    }
  }
  for(const [key,value,axis] of [['b',12,'X'],['hi',2.2,'Y'],['bottom',8,'Z']])
    assert.throws(()=>poolFlights({...q,[key]:value}),rejects(axis));
});
