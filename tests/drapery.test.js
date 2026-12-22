import test from 'node:test';
import assert from 'node:assert/strict';
import {garment} from '../src/walk/figures.js';
import {drapePose,longDress} from '../src/walk/drapery.js';

const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,a+' != '+b);
test('all three dresses reach the same lap, boots and cork pockets at the end of boarding',()=>{
  for(const style of [1,3,6]){
    assert.ok(longDress(style));
    const g=garment('skirt',style),lap=garment('lap',style);
    const {seatPosition:p,seatNormal:n,clothFit:w}=g.attributes;
    const q=lap.attributes.position;
    assert.equal(w.count,p.count);
    const boot=garment('boot').attributes.position;
    assert.equal(q.count,p.count+2*boot.count);
    let knees=0,hem=0;
    for(let i=0;i<p.count;i++){
      near(q.getX(i),p.getX(i));
      near(q.getY(i),p.getY(i));
      near(q.getZ(i),p.getZ(i)-.907);
      assert.ok(Number.isFinite(n.getX(i)+n.getY(i)+n.getZ(i)));
      if(q.getZ(i)<0)assert.ok(q.getX(i)>.12,'fabric clears the forward bench edge');
      if(q.getZ(i)>.1&&q.getX(i)>.28)knees++;
      if(q.getZ(i)<-.34)hem++;
    }
    assert.ok(knees>20&&hem>80);
    for(let s=0;s<2;s++)for(let i=0;i<boot.count;i++){
      const j=p.count+s*boot.count+i;
      near(q.getX(j),boot.getX(i)+.34);
      near(q.getY(j),boot.getY(i)+(s?.096:-.096));
      near(q.getZ(j),boot.getZ(i)-.449);
    }
    const jacket=garment('belt',style),seated=garment('rower',style);
    assert.equal(jacket.attributes.position.count,seated.attributes.position.count);
    assert.deepEqual(jacket.attributes.seatPosition.array,seated.attributes.position.array);
    assert.deepEqual(jacket.index.array,seated.index.array);
    const far=garment('far',style);
    far.computeBoundingBox();
    near(far.boundingBox.min.z,-.449);
  }
});

test('the cloth tracks both feet on a step and loses its stride offsets at seat contact',()=>{
  const stride=drapePose(0,.90,.01,[.21,.09,.15],[-.19,-.10,0],{x:.18,z:.51});
  near(stride.fit[3],.2);
  near(stride.ankle[2],.115);
  near(stride.rise,.075);
  near(drapePose(0,.90,.01,[-.19,.09,0],[.21,-.10,.15],{x:.18,z:.51}).rise,-.075);
  const seated=drapePose(1,.033,0,[.34,.096,-.449],[.34,-.096,-.449],
    {x:.4,z:.08},{seatTop:0,seatEdge:.12});
  near(seated.edge,.12);near(seated.top,.907);
  for(const v of [...seated.fit.slice(1),...seated.ankle,seated.rise])near(v,0);
});

test('passengers in trousers keep their separate legs and unmodified belt',()=>{
  const a=garment('lap',0);
  for(const style of [0,2,4,5,7]){
    assert.ok(!longDress(style));
    assert.deepEqual(garment('lap',style).attributes.position.array,a.attributes.position.array);
    assert.equal(garment('belt',style).attributes.seatPosition,undefined);
  }
});
