import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {ARCHETYPE_HEIGHTS,buildRig,poseRig,measureBelt,wardrobe} from '../src/walk/archetypes.js';
import {bakeBoneAtlas,SEATED,SEATED_END,createCrowdLODs} from '../src/walk/crowdSkin.js';
import {benchPose,deckPose} from '../src/walk/crowdPoses.js';
import {cupLip,tea,cards,readBook} from '../src/walk/morningActions.js';
import {dressHands} from '../src/walk/grasp.js';
import {garment} from '../src/walk/figures.js';
import {rigFit} from '../src/walk/rigFit.js';
import {wrist} from '../src/walk/conduct.js';
import {fitGesture} from '../src/walk/people.js';
import {socialTakes} from '../src/walk/social.js';
import clips from '../src/walk/gestures.json' with {type:'json'};

const ids=Object.keys(ARCHETYPE_HEIGHTS).filter(id=>id!=='c_infant');

// Exercise the shipped skin weights without loading images in Node.
// Keep the JSON chunk's byte length and all binary offsets intact.
async function asset(id,tier=''){
  const bytes=readFileSync(new URL('../public/models/archetypes/'+id+tier+'.glb',import.meta.url));
  const end=20+bytes.readUInt32LE(12);
  const json=JSON.parse(bytes.subarray(20,end));
  delete json.images;
  delete json.textures;
  delete json.materials;
  for(const m of json.meshes)for(const p of m.primitives)delete p.material;
  bytes.fill(32,20,end);
  bytes.write(JSON.stringify(json),20);
  return new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length),'');
}

// Reconstruct the instanced shader's positions. A mere translation of
// the standing mesh can fit the head OR the feet but never both.
function extent(id,{atlas,skinned},frame){
  const {position,skinIndex,skinWeight}=skinned.geometry.attributes;
  const m=new T.Matrix4(),v=new T.Vector3();
  const n=atlas.image.width/4;
  let low=Infinity,high=-Infinity;
  for(let i=0;i<position.count;i++){
    let y=0;
    for(let k=0;k<4;k++){
      const bone=skinIndex.getComponent(i,k);
      m.fromArray(atlas.image.data,16*(frame*n+bone));
      y+=v.fromBufferAttribute(position,i).applyMatrix4(m).y*skinWeight.getComponent(i,k);
    }
    const z=y*1.75/ARCHETYPE_HEIGHTS[id];
    low=Math.min(low,z);
    high=Math.max(high,z);
  }
  return {low,high};
}

test('the curled hands follow a cup on each adult passenger rig without leaking to the next clone',async()=>{
  for(const id of Object.keys(cupLip)){
    const {scene}=await asset(id);
    const make=()=>buildRig({scene,height:ARCHETYPE_HEIGHTS[id]},id);
    const rig=make(),other=make();
    const mesh=rig.meshes[0],index=mesh.skeleton.bones.indexOf(rig.bones.rHand);
    const curl=mesh.morphTargetDictionary.curl_right;
    assert.ok(Number.isInteger(curl));
    assert.equal(other.meshes[0].geometry,mesh.geometry);
    assert.equal(other.meshes[0].morphTargetInfluences.length,mesh.geometry.morphAttributes.position.length);
    assert.ok(other.palms.every(p=>p.palm.toArray().every(Number.isFinite)));
    const {position,skinIndex,skinWeight}=mesh.geometry.attributes;
    for(const time of [0,4.9,6.15]){
      const pose=benchPose(id),local=tea(pose,time,1).invert();
      poseRig(rig,{...pose,matrix:new T.Matrix4()});
      rig.wrapper.updateMatrixWorld(true);
      assert.ok(mesh.morphTargetInfluences[curl]>.8);
      assert.equal(other.meshes[0].morphTargetInfluences[curl],0);
      const handle=new T.Vector3(0,-.059,.034),v=new T.Vector3();
      let distance=Infinity;
      for(let i=0;i<position.count;i++)if(skinIndex.getX(i)===index&&skinWeight.getX(i)>=.6){
        mesh.getVertexPosition(i,v).applyMatrix4(mesh.matrixWorld).applyMatrix4(local);
        distance=Math.min(distance,v.distanceTo(handle));
      }
      assert.ok(distance<.015,id+' hand to handle '+distance);
    }
    poseRig(rig,{...deckPose(id,0,0),matrix:new T.Matrix4()});
    assert.equal(mesh.morphTargetInfluences[curl],0);
  }
});

test('a walking deck hand keeps the same cap and uniform across the instancing boundary',async()=>{
  const id='crew_deck',seed=1349,look=wardrobe(id,seed);
  assert.equal(look.hat,'cap_flat');
  const root=new T.Group(),crowd=createCrowdLODs(root);
  crowd.shareNear(id,(await asset(id)).scene);
  for(const child of (await asset('hats')).scene.children)crowd.shareHat(child);
  const body=root.getObjectByName('Crowd · near · '+id);
  const hat=root.getObjectByName('Crowd · '+look.hat);
  for(const [phase,seated,noHat] of [[.13,false,false],[-.25,true,false],[0,true,true]]){
    crowd.start(false,1,3);
    crowd.putSkinned('near',id,new T.Matrix4(),seed,phase,1,1,seated,null,'deck',{},noHat);
    crowd.finish();
    assert.equal(hat.visible,!noHat);
    assert.equal(body.geometry.attributes.instLook.getW(0)>0,!noHat);
    const coat=new T.Color();
    body.getColorAt(0,coat);
    assert.equal(coat.getHex(),look.coat.getHex());
    if(noHat)continue;
    const mat=new T.Matrix4();
    hat.getMatrixAt(0,mat);
    assert.ok(mat.elements.every(Number.isFinite));
    assert.ok(seated?mat.elements[14]<1.3:mat.elements[14]>1.5);
  }
});

test('brims sit on the head surface in bind space across the wardrobe',async()=>{
  for(const id of ids){
    const {scene}=await asset(id);
    const rig=buildRig({scene,height:ARCHETYPE_HEIGHTS[id]},id);
    const top=rig.meshes[0].geometry.boundingBox.max.y;
    const band=top-rig.hatOriginModel.y;
    assert.ok(band>.066&&band<.131,id+' '+band);
    const actual=new T.Box3().setFromObject(rig.meshes[0],true).max.z-rig.hatSocket.matrixWorld.elements[14];
    assert.ok(actual>.082&&actual<.13,id+' world gap '+actual);
  }
});

test('the support knee straightens over the planted foot and shoes point along the walk',async()=>{
  const at=b=>b.getWorldPosition(new T.Vector3());
  for(const id of ids){
    const {scene}=await asset(id);
    const rig=buildRig({scene,height:ARCHETYPE_HEIGHTS[id]},id);
    for(const side of ['l','r']){
      poseRig(rig,deckPose(id,side==='l'?0:.5,1));
      const joint=part=>rig.bones[side+part];
      const knee=at(joint('Leg')),foot=at(joint('Foot'));
      const bend=Math.PI-at(joint('UpLeg')).sub(knee).angleTo(foot.clone().sub(knee));
      assert.ok(bend>.04&&bend<.32,id+' '+side+' support flexion '+bend);
      const toe=at(joint('Foot').children[0]).sub(foot);
      assert.ok(Math.abs(Math.atan2(toe.y,toe.x))<.18,id+' '+side);
    }
  }
});

test('contact hands replace the fused skin, seat both covers and release the pooled actor',async()=>{
  for(const id of ['m_1st_overcoat','f_2nd_coat','m_elder','c_girl']){
    const rig=buildRig({...(await asset(id)),height:ARCHETYPE_HEIGHTS[id]},id);
    const original=rig.meshes[0].geometry;
    function sample(pose){
      poseRig(rig,pose);
      dressHands(rig,pose,.5,new T.Color(),0);
      rig.wrapper.updateMatrixWorld(true);
    }
    const pose=benchPose(id),{book}=readBook(pose);
    sample(pose);
    assert.ok(rig.meshes[0].geometry.index.count<original.index.count);
    // The hand bone also weights some fabric. Keep the cuff even when
    // the character's unarticulated fingers are removed from the index.
    const remaining=new Set(rig.meshes[0].geometry.index.array);
    const {skinIndex,color}=original.attributes;
    const wrists=[rig.bones.lHand,rig.bones.rHand].map(b=>rig.meshes[0].skeleton.bones.indexOf(b));
    let cuff=0,kept=0;
    for(let i=0;i<skinIndex.count;i++)if(wrists.includes(skinIndex.getX(i))&&color.getX(i)>.5){
      cuff++;
      if(remaining.has(i))kept++;
    }
    assert.ok(kept>=.75*cuff,id+' fabric retained '+kept+'/'+cuff);
    for(const [i,mesh] of rig.hands.entries()){
      const sign=i?-1:1;
      const toBoard=book.clone().multiply(new T.Matrix4().makeRotationX(sign*.21))
        .invert().multiply(mesh.matrixWorld);
      let top=Infinity,bottom=Infinity;
      const p=new T.Vector3();
      for(let k=0;k<mesh.geometry.attributes.position.count;k++){
        mesh.getVertexPosition(k,p).applyMatrix4(toBoard);
        if(Math.abs(p.x)>.11||sign*p.y<0||sign*p.y>.13)continue;
        if(p.z>-.013)top=Math.min(top,p.z);
        else bottom=Math.min(bottom,-.026-p.z);
      }
      assert.ok(Math.abs(top)<.001&&Math.abs(bottom)<.001,id+' '+[top,bottom]);
    }
    // Inspect the actual posed skin in card space, including both
    // ends of the fan and the overlapping, staggered sheets.
    function checkPinch(mesh,prop,count){
      const local=prop.clone().invert().multiply(mesh.matrixWorld);
      const p=new T.Vector3();
      let above=Infinity,below=Infinity;
      for(let k=0;k<mesh.geometry.attributes.position.count;k++){
        mesh.getVertexPosition(k,p).applyMatrix4(local);
        for(let j=-count;j<=count;j++){
          const c=Math.cos(j*.19),s=Math.sin(j*.19),y=p.y-j*.024;
          if(Math.abs(p.x*c+y*s)>.0445||Math.abs(y*c-p.x*s)>.029)continue;
          const z=p.z-.0017*j;
          if(z>=0)above=Math.min(above,z);
          else below=Math.min(below,-z);
        }
      }
      assert.ok(above>.0007&&above<.003&&below>.0007&&below<.003,id+' card '+[above,below]);
    }
    const {fan}=cards(pose,{i:0},0,1);
    sample(pose);
    for(const hand of rig.hands)checkPinch(hand,fan,2);
    const {card}=cards(pose,{i:0},2.7,1);
    sample(pose);
    checkPinch(rig.hands[1],card,0);
    for(const [i,arm] of [pose.arms.left,pose.arms.right].entries()){
      assert.ok(rig.hands[i].position.distanceTo(arm.hand)<.001);
      assert.equal(rig.hands[i].morphTargetInfluences[0],0);
    }
    sample(deckPose(id,.25,1));
    assert.ok(rig.hands.every(m=>!m.visible));
    assert.equal(rig.meshes[0].geometry,original);
  }
});

test('the whole seated silhouette stays on the bench across all three instanced tiers',async()=>{
  for(const id of ids)for(const tier of ['','_mid','_dist']){
    const baked=bakeBoneAtlas(await asset(id,tier),id);
    const seat=extent(id,baked,SEATED),idle=extent(id,baked,0);
    assert.equal(baked.atlas.image.height,SEATED_END+(id==='crew_steward'?13:0));
    for(let f=SEATED+1;f<SEATED_END;f++){
      const look=extent(id,baked,f);
      assert.ok(Math.abs(look.low-seat.low)<.001&&Math.abs(look.high-seat.high)<.03,id+tier);
    }
    const label=id+tier+' '+JSON.stringify({seat,idle});
    for(let f=SEATED_END;f<baked.atlas.image.height;f++){
      const carrier=extent(id,baked,f);
      assert.ok(carrier.low<.08&&carrier.high>1.61,label+' tray '+f);
    }
    assert.ok(Math.abs(idle.low)<.04&&Math.abs(idle.high-1.75)<.07,label);
    assert.ok(Math.abs(seat.low+.449)<.04&&seat.high>.65&&seat.high<.94,label);
    assert.ok(baked.atlas.image.data.every(Number.isFinite),label);
    assert.ok(baked.hats.every(h=>h?.elements.every(Number.isFinite)),label);
    assert.ok(baked.hats[0].elements[14]>1.5,label);
    assert.ok(baked.hats[SEATED].elements[14]<baked.hats[0].elements[14]-.5,label);
    assert.equal(baked.belts[SEATED].elements[14],.033);
    assert.ok(baked.belts[0].elements[14]>.85);
  }
});

test('standing, walking and seated poses restore the rig on reuse and keep knees forward',async()=>{
  for(const id of ids){
    const {scene}=await asset(id);
    const rig=buildRig({scene,height:ARCHETYPE_HEIGHTS[id]});
    const at=b=>b.getWorldPosition(new T.Vector3());
    const sample=pose=>{
      poseRig(rig,{...pose,matrix:new T.Matrix4()});
      rig.wrapper.updateMatrixWorld(true);
      return at(rig.bones.lHand);
    };
    const first=sample(benchPose(id));
    for(const side of ['l','r']){
      const knee=at(rig.bones[side+'Leg']),ankle=at(rig.bones[side+'Foot']);
      assert.ok(knee.x>.25&&knee.z>ankle.z+.18,id);
    }
    // A nearly straight leg has no reliable pole in the destination rig's
    // bind frame. Reproduce a weight shift and staggered feet at rest.
    for(const shift of [-.04,0,.04]){
      const pose=deckPose(id,0,0);
      pose.body.makeRotationZ(.3).setPosition(0,shift,.937);
      for(const s of [-1,1]){
        const leg=s===1?pose.legs.left:pose.legs.right;
        leg.thigh.set(0,s*.095+shift,.937);
        leg.ankle.set(s*.05,s*.115,.075);
        leg.knee.lerpVectors(leg.thigh,leg.ankle,.52);
        leg.knee.x+=.006;
      }
      sample(pose);
      const gap=at(rig.bones.lLeg).y-at(rig.bones.rLeg).y;
      assert.ok(gap>.16&&gap<.26,id+' knee separation '+gap);
    }
    for(let f=0;f<12;f++)sample(deckPose(id,f/12,1));
    assert.ok(sample(benchPose(id)).distanceTo(first)<1e-6,id);
  }
});

test('fitted pocket and yoke vertices match through the lap blend',async()=>{
  for(const id of ids){
    const {scene}=await asset(id);
    const pattern=measureBelt(id,buildRig({scene,height:ARCHETYPE_HEIGHTS[id]}));
    const g=garment('cork',id,pattern),{position,seatPosition,seatNormal}=g.attributes;
    assert.equal(position.count,seatPosition.count);
    assert.equal(position.count,seatNormal.count);
    for(const side of pattern.shoulders){
      // The inner hem rises towards the collar. Check where the strap
      // bears on the shoulder, independently of that raised edge.
      const crown=side[Math.floor(side.length/2)];
      assert.ok(Math.abs(crown[3][2]-rigFit[id].crown)<.032,id);
      assert.ok(Math.abs(side[0][0][2]-pattern.top)<.01,id);
      assert.ok(Math.abs(side.at(-1)[0][2]-pattern.top)<.01,id);
    }
    for(const a of [position,seatPosition]){
      const box=new T.Box3().setFromBufferAttribute(a);
      assert.ok(Math.abs(box.max.z-rigFit[id].crown)<.045,id);
      assert.ok(box.min.z>=(a===seatPosition?.095:0),id);
      assert.ok(box.max.x>rigFit[id].front&&-box.min.x>rigFit[id].back,id);
    }
    for(const key of ['cork','corkFar','corkFarSeated']){
      const shape=key==='cork'?g:garment(key,id,pattern);
      const pos=shape.attributes.position;
      for(const p of [pos,shape.attributes.seatPosition].filter(Boolean)){
        assert.ok(p.array.every(Number.isFinite),id);
        // No filled caps across the body, even under the tapes.
        const index=shape.index.array;
        for(let i=0;i<index.length;i+=3){
          const xs=[p.getX(index[i]),p.getX(index[i+1]),p.getX(index[i+2])];
          assert.ok(Math.max(...xs)-Math.min(...xs)<.245,id+' '+key);
        }
      }
    }
  }
});

test('a fuller coat changes the front pattern independently of the nominal measurements',async()=>{
  const id='m_1st_overcoat';
  const rig=buildRig({scene:(await asset(id)).scene,height:ARCHETYPE_HEIGHTS[id]});
  const before=measureBelt(id,rig);
  rig.model.traverse(o=>{
    if(!o.isSkinnedMesh)return;
    const p=o.geometry.attributes.position;
    // Push only the front of this GLB forward by a centimetre.
    for(let i=0;i<p.count;i++)if(p.getZ(i)>.05)p.setZ(i,p.getZ(i)+.01);
  });
  const after=measureBelt(id,rig);
  assert.ok(after.depth(1,0,.2)-before.depth(1,0,.2)>.008);
  assert.equal(after.depth(-1,0,.2),before.depth(-1,0,.2));
  assert.ok(after.shoulders[0][0][0][0]>before.shoulders[0][0][0][0]+.007);
});

test('mirrored gestures keep each wrist on its own side and out of the central cork panels',()=>{
  for(const id of ids)for(const clip of Object.keys({...clips,...socialTakes})){
    for(const side of [-1,1])for(let i=0;i<=20;i++)for(const s of [-1,1]){
      const act={clip,side,amount:i/20,phase:i/20};
      const hand=wrist(act,s,new T.Vector3(.064,s*.242,-.132));
      const fit=rigFit[id];
      fitGesture(hand,act,s,fit,true);
      const label=[id,clip,side,i,s,hand.toArray()].join(' ');
      assert.ok(hand.y*s>.05,label);
      if(Math.abs(hand.y)<fit.width-.02&&hand.z>.015&&hand.z<fit.crown-.12)
        assert.ok(hand.x>Math.max(fit.front,fit.chest)+.045,label);
    }
  }
});
