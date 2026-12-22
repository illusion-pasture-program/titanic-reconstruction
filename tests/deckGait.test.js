// Check the game-space motion after phase alignment and shoe contact correction.
import test from 'node:test';
import assert from 'node:assert/strict';
import {Vector3} from 'three';
import {deckFoot,gait,swingArm} from '../src/walk/promenade.js';
import {benchPose} from '../src/walk/crowdPoses.js';
import {cards,readBook} from '../src/walk/morningActions.js';

test('deck cycle is periodic, plants a shoe and swings the opposite arm',()=>{
  let double=0;
  function clearance([,,height,pitch]){
    return height-Math.sin(pitch)*(pitch>0?.162:-.067)+.069*(1-Math.cos(pitch));
  }
  for(let i=-128;i<128;i++){
    const phase=i/128;
    const a=deckFoot(phase,1,1),b=deckFoot(phase,-1,1);
    assert.deepEqual(a,deckFoot(phase+1,1,1));
    assert.ok(Math.min(clearance(a),clearance(b))<.001);
    if(Math.max(clearance(a),clearance(b))<.001)double++;
    if(Math.abs(phase)<.19)assert.ok(Math.abs(a[0]+1.08*phase)<.0001);
  }
  assert.ok(double>0&&double<128);
  for(const side of [1,-1]){
    const phase=side>0?.25:.75;
    const shoulder=new Vector3(0,.2*side,1.3),hand=new Vector3(),elbow=new Vector3();
    swingArm(gait(phase,1),side,shoulder,hand,elbow);
    assert.ok(hand.x>.15&&deckFoot(phase,side,1)[0]<-.2);
    assert.ok(Math.abs(shoulder.distanceTo(elbow)-.331)<1e-6);
    assert.ok(Math.abs(elbow.distanceTo(hand)-.303)<1e-6);
  }
});

test('pinch stays shut while a card or leaf travels, then eases back onto the fan or book',()=>{
  for(let i=0;i<=225;i++){
    const t=i/30,pose=benchPose('m_1st_overcoat');
    const {card}=cards(pose,{i:0,players:[]},t,1);
    if(card.elements[14]>.326001){
      assert.equal(pose.arms.right.grasp.kind,'Deal');
      assert.equal(pose.arms.right.grasp.amount,1);
    }
    if(i===0)assert.equal(pose.arms.right.grasp.kind,'Fan');
    if(readBook(pose,t,1).leaf)assert.equal(pose.arms.right.grasp.amount,1);
  }
});
