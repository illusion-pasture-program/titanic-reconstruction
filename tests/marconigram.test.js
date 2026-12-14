import {test} from 'node:test';
import assert from 'node:assert/strict';
import {signal,marconigram,cleanWire,dot} from '../src/ship/marconigram.js';
import {periodRooms} from '../src/ship/periodRooms.js';
import {fitArrangement} from '../src/ship/arrangement.js';
import {rectangle} from '../src/ship/paperRegions.js';

test('signal duration and spacing use international Morse units',()=>{
  assert.equal(cleanWire('  hello,   world!  1912.'),'HELLO WORLD 1912');
  assert.equal(cleanWire('a'.repeat(99)).length,60);
  const q=signal('A E T');
  assert.deepEqual(q.map(r=>[Math.round(r.time/dot),Math.round(r.stop/dot)]),[[0,1],[2,5],[12,13],[20,23]]);
  assert.deepEqual(signal('MGY').map(r=>r.mark).join(''),'----.-.--');
});
test('C deck tube, warm-up, transmission interruption, reception and reserve are independent',()=>{
  const w=marconigram();
  assert.equal(w.submit('!'),false);
  assert.equal(w.submit('Hi mum'),true);
  assert.equal(w.send(),false);
  w.switchTo('main');w.advance(2);
  assert.ok(w.ready);assert.equal(w.send(),false);
  w.advance(.5);
  assert.ok(w.send()&&w.down);w.advance(.15);
  assert.equal(w.down,false);
  w.switchTo('off');
  assert.equal(w.stage,'waiting');assert.ok(!w.down&&!w.auto);
  w.switchTo('battery');w.advance(7);
  assert.ok(w.ready&&w.speed<.0001&&w.hz===25);
  assert.ok(w.send(true));w.advance(20);
  assert.equal(w.copy,'MGY MGY DE MCE');assert.equal(w.stage,'waiting');
  w.send();for(let i=0;i<123;i++)w.advance(.083);
  assert.equal(w.copy,'HI MUM');assert.equal(w.stage,'sent');
  w.switchTo('main');w.advance(6);
  assert.equal(Math.round(w.hz),560);
  w.tuning=.07;w.send(true);w.advance(17);
  assert.match(w.copy,/^·+ /);
});
test('manual key recognises separate letters, words and a held dash',()=>{
  const w=marconigram();
  w.key(true);assert.equal(w.down,false);
  w.switchTo('battery');
  for(const [on,off] of [[1,1],[3,3],[1,7],[3,4]]){
    w.key(true);w.advance(on*dot);w.key(false);w.advance(off*dot);
  }
  assert.equal(w.copy,'AE T');
});
test('the watch desk follows the aft wall and room centre with a fixed width and fails an impossible fit',()=>{
  const attempt=(x,y,h)=>{
    const r={id:'boat-marconi',d:'boat',a:x,b:x+3,w:3,h,lo:y,hi:y+h};
    r.ring=rectangle(r);
    const plan={ids:new Map([[r.id,r]]),openings:[],walls:[]};
    periodRooms(plan);
    periodRooms(plan);
    assert.equal(r.arrangement.length,1);
    return fitArrangement(r,plan,r.fittingSizes,2.35);
  };
  const a=attempt(0,0,2.4).items[0],b=attempt(10,5,2.6).items[0];
  assert.ok(Math.abs(b.x-a.x-10)<1e-8&&Math.abs(b.y-a.y-5.1)<1e-8);
  assert.equal(a.length,b.length);assert.equal(a.breadth,b.breadth);
  assert.equal(attempt(0,0,1.8).conflicts.length,1);
});
