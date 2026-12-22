import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { deckPose } from './crowdPoses.js';
import { fitLifebelt } from './lifebeltFit.js';
import { rigFit } from './rigFit.js';
import {fitPalms,facePalm} from './palmFit.js';
import {dressHands} from './grasp.js';

export const ARCHETYPE_HEIGHTS = {
  crew_officer: 1.76,
  crew_deck: 1.73,
  crew_stoker: 1.72,
  crew_steward: 1.73,
  m_1st_overcoat: 1.75,
  m_2nd_coat: 1.74,
  m_3rd_jacket: 1.72,
  m_elder: 1.71,
  f_1st_coat: 1.65,
  f_2nd_coat: 1.64,
  f_3rd_shawl: 1.62,
  c_boy: 1.24,
  c_girl: 1.22,
  c_infant: 0.52,
};

const ALL_IDS = Object.keys(ARCHETYPE_HEIGHTS);

// Period 1912 palettes for region-masked coat/dress, hair, and skin recoloring
const COAT_PALETTE = [
  new T.Color(0x283240), // navy charcoal
  new T.Color(0x4a3529), // warm brown tweed
  new T.Color(0x2e3b32), // dark olive wool
  new T.Color(0x522630), // deep burgundy
  new T.Color(0x3a3d42), // slate charcoal
  new T.Color(0x3b3044), // dark plum
  new T.Color(0x2b3e4c), // slate blue
  new T.Color(0x6b563e), // camel / tan wool
  new T.Color(0x24262a), // black wool
  new T.Color(0x4d3a36), // russet brown
];
const HAIR_PALETTE = [
  new T.Color(0x261d18), // dark brown / black
  new T.Color(0x4a3425), // chestnut
  new T.Color(0x6e4f32), // light brown
  new T.Color(0x8c6d46), // dark blonde
  new T.Color(0x633322), // auburn
  new T.Color(0x9e9a94), // silver / grey
  new T.Color(0x3a2a20), // medium dark brown
];
const HAT_COLORS = [
  0x22252b, 0x3b2c24, 0x2a333d, 0x4a3933, 0x522a32, 0x3a4238, 0x5a4c3c, 0x363240,
];

// Reusable scratch objects (zero per-frame heap allocations in hot loop)
const _v0 = new T.Vector3();
const _v1 = new T.Vector3();
const _v2 = new T.Vector3();
const _v3 = new T.Vector3();
const _v4 = new T.Vector3();
const _v5 = new T.Vector3();
const _pole = new T.Vector3();
const _q0 = new T.Quaternion();
const _q1 = new T.Quaternion();
const _q2 = new T.Quaternion();
const _q3 = new T.Quaternion();
const _qBody = new T.Quaternion(), _qPelvis=new T.Quaternion();
const _qHead = new T.Quaternion();
const _qFoot = new T.Quaternion();
const _eFoot = new T.Euler(0, 0, 0, 'ZYX');
const _mInv = new T.Matrix4();
const _mBelt = new T.Matrix4();
const _bodyPos = new T.Vector3();
const _bodyScale = new T.Vector3();
const _one = new T.Vector3(1, 1, 1);
export const nightFill = new T.Color(0x3a2816);
const _cTmp = new T.Color();

export function hash01(seed, salt = 1) {
  let n = Math.imul((seed | 0) ^ (salt * 0x9e3779b1), 0x45d9f3b);
  n = Math.imul(n ^ (n >>> 16), 0x45d9f3b);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

export function pickArchetype(p, seatKind = null) {
  if (!p) {
    if (seatKind === 0) return 'crew_officer';
    if (seatKind === 1) return 'f_1st_coat';
    if (seatKind === 3) return 'f_2nd_coat';
    if (seatKind === 6) return 'f_3rd_shawl';
    if (seatKind === 7) return 'crew_stoker';
    if (seatKind === 2) return 'm_2nd_coat';
    if (seatKind === 5) return 'm_3rd_jacket';
    return 'm_1st_overcoat';
  }
  const { role, gender, age, id = 0 } = p;
  if (age != null && age < 15) {
    return gender === 'f' ? 'c_girl' : 'c_boy';
  }
  if (role === 'deck') return id % 5 === 0 ? 'crew_officer' : 'crew_deck';
  if (role === 'engineering') return 'crew_stoker';
  if (role === 'victualling' || role === 'restaurant') return 'crew_steward';
  if (gender === 'f') {
    if (role === '1st') return 'f_1st_coat';
    if (role === '2nd') return 'f_2nd_coat';
    return 'f_3rd_shawl';
  }
  if (age != null && age >= 55) return 'm_elder';
  if (role === '1st') return 'm_1st_overcoat';
  if (role === '2nd') return 'm_2nd_coat';
  return 'm_3rd_jacket';
}

// The same identity travels through the individual and instanced rigs.
export function wardrobe(id,seed,traits,noHat=false) {
  return {
    hat: noHat ? null : pickHatName(id,seed),
    hatColor: id === 'crew_deck' ? 0x1d2633 : HAT_COLORS[Math.floor(hash01(seed,31)*HAT_COLORS.length)],
    coat: COAT_PALETTE[Math.floor(hash01(seed,3)*COAT_PALETTE.length)],
    coatMix: ['crew_officer','crew_steward','crew_deck'].includes(id) ? .08 : .72,
    hair: HAIR_PALETTE[traits?.elder ? 5 : Math.floor(hash01(seed,7)*(HAIR_PALETTE.length-1))],
    skin: hash01(seed,11)
  };
}

function pickHatName(archId, seed) {
  const r = hash01(seed, 19);
  if (archId === 'crew_officer') return 'cap_officer';
  if (archId === 'crew_deck') return r < 0.72 ? 'cap_flat' : null;
  if (archId === 'crew_stoker' || archId === 'crew_steward') return r < 0.12 ? 'cap_flat' : null;
  if (archId === 'm_1st_overcoat' || archId === 'm_2nd_coat' || archId === 'm_elder') {
    if (r < 0.34) return 'hat_bowler';
    if (r < 0.66) return 'hat_homburg';
    if (r < 0.80) return 'cap_flat';
    return null;
  }
  if (archId === 'm_3rd_jacket' || archId === 'c_boy') return r < 0.65 ? 'cap_flat' : null;
  if (archId === 'f_1st_coat' || archId === 'f_2nd_coat') {
    if (r < 0.44) return 'hat_lady_wide';
    if (r < 0.78) return 'hat_lady_toque';
    return null;
  }
  if (archId === 'f_3rd_shawl' || archId === 'c_girl') return r < 0.30 ? 'hat_lady_toque' : null;
  return null;
}

function findBone(root, names) {
  let found = null;
  const set = new Set(names.map(n => n.toLowerCase()));
  root.traverse(o => {
    if (!found && o.isBone && set.has(o.name.toLowerCase())) found = o;
  });
  return found;
}

function pathFromTo(ancestor, descendant) {
  const chain = [];
  let cur = descendant;
  while (cur && cur !== ancestor) {
    if (cur.isBone) chain.push(cur);
    cur = cur.parent;
  }
  if (cur === ancestor) {
    chain.reverse();
    return chain;
  }
  return [];
}

export const tuckHair = `
      if (uHatTuck > 0.5 && color.g > 0.0) {
        float above = transformed.y - uHatOrigin.y;
        if (above > -0.015) {
          float t = smoothstep(0.0, 0.043, above) * color.g;
          vec2 radial = transformed.xz - uHatOrigin.xz;
          transformed.xz = uHatOrigin.xz + radial * mix(1.0, 0.86, t);
          transformed.y = mix(transformed.y, uHatOrigin.y + 0.041, t);
        }
      }
`;
export const paintWardrobe = `
      float lum = dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114));
      if (vRegion.r > 0.25 && uCoatMix > 0.01) {
        vec3 recolored = uCoatColor * (0.45 + 1.45 * lum);
        diffuseColor.rgb = mix(diffuseColor.rgb, recolored, vRegion.r * uCoatMix);
      }
      // Reject warm skin-toned pixels (ears, cheeks, jaw, neck — even in shadow) from hair
      // recoloring so there is never a color seam between the front and side/back of the face.
      float skinLike = smoothstep(0.015, 0.065, diffuseColor.r - diffuseColor.b) * smoothstep(0.08, 0.24, lum);
      float hairW = vRegion.g * (1.0 - skinLike);
      if (uHairMix > 0.01) {
        vec3 rehair = uHairColor * (0.35 + 1.55 * lum);
        diffuseColor.rgb = mix(diffuseColor.rgb, rehair, hairW * uHairMix);
      }
      float skinW = max(vRegion.b, vRegion.g * skinLike);
      diffuseColor.rgb *= mix(vec3(1.0), uSkinTint, skinW);
`;

// Region-masked PBR recoloring shader (uses COLOR_0 R=coat, G=hair, B=skin without vertexColors multiply)
function makeRegionMaterial(srcMat) {
  const mat = srcMat.clone();
  mat.vertexColors = false;
  const uniforms = {
    uCoatColor: { value: new T.Color(1, 1, 1) },
    uCoatMix: { value: 0.0 },
    uHairColor: { value: new T.Color(1, 1, 1) },
    uHairMix: { value: 0.0 },
    uSkinTint: { value: new T.Color(1, 1, 1) },
    uHatTuck: { value: 0.0 },
    uHatOrigin: { value: new T.Vector3(0, 1.6, 0) },
  };
  mat.userData.regionUniforms = uniforms;
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, uniforms);
    s.vertexShader = `
      uniform float uHatTuck;
      uniform vec3 uHatOrigin;
      attribute vec3 color;
      varying vec3 vRegion;
    ` + s.vertexShader.replace('#include <begin_vertex>', `
      #include <begin_vertex>
      vRegion = color;
      ${tuckHair}
    `);
    s.fragmentShader = `
      uniform vec3 uCoatColor;
      uniform float uCoatMix;
      uniform vec3 uHairColor;
      uniform float uHairMix;
      uniform vec3 uSkinTint;
      varying vec3 vRegion;
    ` + s.fragmentShader.replace('#include <map_fragment>', `
      #include <map_fragment>
      ${paintWardrobe}
    `);
  };
  return mat;
}

function solveTwoBone(a, b, u, v, pole, out) {
  const d = _v4.copy(b).sub(a);
  const l = Math.max(0.001, Math.min(u + v - 0.002, d.length()));
  d.normalize();
  const h = Math.min(u - 0.0005, Math.max(-u + 0.0005, (u * u - v * v + l * l) / (2 * l)));
  _pole.copy(pole);
  _pole.addScaledVector(d, -_pole.dot(d));
  if (_pole.lengthSq() < 1e-6) _pole.set(1, 0, 0).addScaledVector(d, -d.x);
  _pole.normalize();
  return out.copy(a).addScaledVector(d, h).addScaledVector(_pole, Math.sqrt(Math.max(0, u * u - h * h)));
}

function setWorldDelta(rig, bone, deltaWorldQuat) {
  if (!bone || !bone.parent) return;
  bone.parent.updateMatrixWorld(true);
  bone.parent.getWorldQuaternion(_q0);
  const qBind = rig.bindWorldQuat.get(bone);
  _q1.copy(deltaWorldQuat).multiply(qBind);
  bone.quaternion.copy(_q0).invert().multiply(_q1);
  bone.updateMatrixWorld(true);
}

function aimBone(rig, bone, targetDirW) {
  if (!bone || !bone.parent) return;
  const localDir = rig.bindLocalDir.get(bone);
  if (!localDir) return;
  bone.parent.updateMatrixWorld(true);
  bone.parent.getWorldQuaternion(_q0);
  _q1.copy(_q0).multiply(bone.quaternion);
  const curDirW = _v5.copy(localDir).applyQuaternion(_q1).normalize();
  _q2.setFromUnitVectors(curDirW, targetDirW);
  _q3.copy(_q2).multiply(_q1);
  bone.quaternion.copy(_q0).invert().multiply(_q3);
  bone.updateMatrixWorld(true);
}

// Transfer the bend direction, not the whole thigh vector. If the authored
// leg is almost straight, even a small difference in bind hip width can
// otherwise send the knees inwards. Fade to a forward pole at full reach.
function kneePole(leg, side) {
  const axis = _v4.copy(leg.ankle).sub(leg.thigh).normalize();
  _pole.copy(leg.knee).sub(leg.thigh);
  _pole.addScaledVector(axis, -_pole.dot(axis));
  const bend = _pole.length();
  if (bend < .075) {
    const forward = .075 - bend;
    _pole.x += forward;
    _pole.y += side * .1 * forward;
  }
  return _pole;
}

function solveLimb(rig, upperB, lowerB, targetPt, poleDir, useRelativeOrigin = null, planted = 0) {
  if (!upperB || !lowerB) return;
  const uLen = rig.bindLen.get(upperB);
  const vLen = rig.bindLen.get(lowerB);
  if (!uLen || !vLen) return;

  upperB.parent.updateMatrixWorld(true);
  upperB.getWorldPosition(_v0);
  if (useRelativeOrigin) {
    // A free gesture follows the dressed shoulder. A contact belongs to
    // the actual object, regardless of the model's shoulder breadth.
    _v1.copy(targetPt).sub(useRelativeOrigin).add(_v0).lerp(targetPt,planted);
  } else {
    _v1.copy(targetPt);
  }
  const mid = solveTwoBone(_v0, _v1, uLen, vLen, poleDir, _v2);
  aimBone(rig, upperB, _v3.copy(mid).sub(_v0).normalize());

  lowerB.updateMatrixWorld(true);
  lowerB.getWorldPosition(_v0);
  const toEnd = _v3.copy(_v1).sub(_v0);
  if (toEnd.lengthSq() > 1e-6) {
    aimBone(rig, lowerB, toEnd.normalize());
  }
}

// The hands are terminal bones without finger joints. Measure a local
// palm axis once from the vertices beyond each cuff. The bind axes of
// the individual character meshes are not interchangeable.
function palmAxis(mesh,bone) {
  const indices=mesh?.geometry.attributes.skinIndex;
  const index=mesh?.skeleton?.bones.indexOf(bone)??-1;
  if(!indices||index<0)return;
  const inverse=bone.matrixWorld.clone().invert().multiply(mesh.matrixWorld);
  const tip=new T.Vector3(),axis=new T.Vector3();
  for(let i=0;i<indices.count;i++){
    if(indices.getX(i)!==index||mesh.geometry.attributes.skinWeight.getX(i)<.6)continue;
    mesh.getVertexPosition(i,tip).applyMatrix4(inverse);
    axis.addScaledVector(tip,tip.lengthSq());
  }
  return axis.lengthSq()>1e-12?axis.normalize():undefined;
}

const palmStart=new T.Quaternion();
function palm(rig,hand,arm) {
  if(!arm.fingers||!arm.plant||!rig.bindLocalDir.has(hand))return;
  palmStart.copy(hand.quaternion);
  aimBone(rig,hand,arm.fingers);
  facePalm(hand,rig.palms[hand===rig.bones.lHand?0:1],arm);
  hand.quaternion.slerp(palmStart,1-arm.plant);
  hand.updateMatrixWorld(true);
}

// Locate the lips from this head's existing mouth motion in the GLB
// bind frame. Lift the two corners a few millimetres and let that
// movement taper into the cheeks. One shared relative shape per mesh.
const smiles=new WeakMap();
function fitSmile(mesh,height){
  const g=mesh?.geometry,attrs=g?.morphAttributes;
  const mouth=attrs?.position?.[mesh?.morphTargetDictionary?.mouth_open];
  if(!mouth||!g.morphTargetsRelative)return;
  if(!smiles.has(g)){
    const pos=g.attributes.position;
    let x=0,y=0,z=0,mass=0;
    for(let i=0;i<pos.count;i++){
      const w=_v0.fromBufferAttribute(mouth,i).lengthSq();
      if(w<1e-7)continue;
      x+=w*pos.getX(i);y+=w*pos.getY(i);z+=w*pos.getZ(i);mass+=w;
    }
    if(!mass)return;
    x/=mass;y/=mass;z/=mass;
    const scale=height/1.75;
    const delta=new T.BufferAttribute(new Float32Array(3*pos.count),3);
    for(let i=0;i<pos.count;i++){
      const dx=(pos.getX(i)-x)/scale,dy=(pos.getY(i)-y)/scale-.008,dz=(pos.getZ(i)-z)/scale;
      if(Math.abs(dy)>.043||Math.abs(dx)>.069||dz<-.042)continue;
      const side=Math.abs(dx)-.028;
      const w=scale*Math.exp(-(side*side/.00027+dy*dy/.00053+dz*dz/.00098));
      delta.setXYZ(i,.0024*Math.sign(dx)*w,.0048*w,-.0012*w);
    }
    smiles.set(g,attrs.position.length);
    attrs.position.push(delta);
    if(attrs.normal)attrs.normal.push(new T.BufferAttribute(new Float32Array(3*pos.count),3));
  }
  const index=smiles.get(g);
  mesh.morphTargetDictionary.smile=index;
  mesh.morphTargetInfluences[index]=0;
}

export function buildRig(tpl, id = null) {
  const wrapper = new T.Group();
  wrapper.matrixAutoUpdate = false;
  wrapper.matrix.identity();

  const inner = new T.Group();
  inner.rotation.set(Math.PI / 2, Math.PI / 2, 0, 'XYZ');
  const localScale = 1.75 / tpl.height;
  inner.scale.setScalar(localScale);

  const model = SkeletonUtils.clone(tpl.scene);
  const mats = [];
  const meshes = [];
  const restPose = [];
  const isHumanoid = id !== 'c_infant';
  model.traverse(o => {
    if (o.isBone) {
      restPose.push([o, o.position.clone(), o.quaternion.clone(), o.scale.clone()]);
    }
    if (o.isMesh) {
      o.castShadow = false;
      o.receiveShadow = true;
      o.frustumCulled = false;
      meshes.push(o);
      // The geometry is shared across clones but their influence arrays
      // are copied from the original GLB. Include any runtime morphs
      // before measuring a second template's bind-pose vertices.
      const weights=o.morphTargetInfluences;
      if(weights)while(weights.length<o.geometry.morphAttributes.position?.length)weights.push(0);
      if (o.material) {
        const hasColorAttr = !!o.geometry?.attributes?.color;
        o.material = isHumanoid && hasColorAttr ? makeRegionMaterial(o.material) : o.material.clone();
        mats.push(o.material);
      }
    }
  });
  inner.add(model);
  wrapper.add(inner);

  wrapper.updateMatrixWorld(true);

  const bindWorldQuat = new Map();
  const bindWorldPos = new Map();
  for (const [b] of restPose) {
    bindWorldQuat.set(b, b.getWorldQuaternion(new T.Quaternion()));
    bindWorldPos.set(b, b.getWorldPosition(new T.Vector3()));
  }

  const hips = findBone(model, ['Hips']);
  const head = findBone(model, ['Head']);
  const headEnd = findBone(model, ['head_end']);
  const spineChain = hips && head ? pathFromTo(hips, head).slice(0, -1) : [];

  let hatSocket = null;
  let hatOriginModel = new T.Vector3(0, tpl.height - 0.08, 0);
  const hatMeshes = new Map();
  if (head) {
    hatSocket = new T.Group();
    hatSocket.name = 'HatSocket';
    // Cancel Armature cm->m scale (e.g. 0.01) so 1m-scale hats.glb renders at true size
    head.getWorldScale(_v0);
    const headModelScale = Math.max(1e-4, _v0.y / localScale);
    const invS = 1 / headModelScale;
    // Measure the brim band once per template in the mesh bind frame.
    // Head bones differ in length, pitch and fore/aft offset.
    if(!tpl.brim&&meshes.length===1){
      const g=meshes[0].geometry,xyz=g.attributes.position;
      if(!g.boundingBox)g.computeBoundingBox();
      // Seat the sweatband above the ears. The old cut crossed just
      // the crown of the hair. Children have a proportionally larger skull.
      const y=g.boundingBox.max.y-(id?.startsWith('c_')?.076:.061)*tpl.height;
      const ring=new T.Box3(),skinned=new T.Box3();
      for(let i=0;i<xyz.count;i++)if(Math.abs(xyz.getY(i)-y)<.012){
        ring.expandByPoint(_v0.fromBufferAttribute(xyz,i));
        // The raw mesh transform includes an armature scale of ~.01.
        // Use skinned vertices for the socket, raw coordinates for GLSL.
        skinned.expandByPoint(meshes[0].getVertexPosition(i,_v0).applyMatrix4(meshes[0].matrixWorld));
      }
      if(!ring.isEmpty())tpl.brim={
        raw:ring.getCenter(new T.Vector3()).setY(y),
        local:head.worldToLocal(skinned.getCenter(new T.Vector3()))
      };
    }
    if(tpl.brim){
      hatSocket.position.copy(tpl.brim.local);
      head.getWorldQuaternion(hatSocket.quaternion).invert().multiply(meshes[0].getWorldQuaternion(new T.Quaternion()));
    }else hatSocket.position.set(0,headEnd?headEnd.position.y*.7:.15*invS,0);
    hatSocket.scale.setScalar(invS);
    head.add(hatSocket);
    // Record exact bind-pose hat brim center in model (glTF Y-up) space for vertex-shader hair tuck
    hatSocket.updateMatrixWorld(true);
    _mInv.copy(inner.matrixWorld).invert();
    if(tpl.brim)hatOriginModel.copy(tpl.brim.raw);
    else hatOriginModel.set(0, 0, 0).applyMatrix4(hatSocket.matrixWorld).applyMatrix4(_mInv);
  }

  const lArm = findBone(model, ['LeftArm']);
  const lFore = findBone(model, ['LeftForeArm']);
  const lHand = findBone(model, ['LeftHand']);
  const rArm = findBone(model, ['RightArm']);
  const rFore = findBone(model, ['RightForeArm']);
  const rHand = findBone(model, ['RightHand']);

  const lUpLeg = findBone(model, ['LeftUpLeg']);
  const lLeg = findBone(model, ['LeftLeg']);
  const lFoot = findBone(model, ['LeftFoot']);
  const rUpLeg = findBone(model, ['RightUpLeg']);
  const rLeg = findBone(model, ['RightLeg']);
  const rFoot = findBone(model, ['RightFoot']);

  const bindLocalDir = new Map();
  const bindLen = new Map();
  const palms=tpl.palms??=[palmAxis(meshes[0],lHand),palmAxis(meshes[0],rHand)];
  const shapes=fitPalms(meshes[0],[lHand,rHand],palms);
  if(isHumanoid)fitSmile(meshes[0],tpl.height);
  if(palms[0])bindLocalDir.set(lHand,palms[0]);
  if(palms[1])bindLocalDir.set(rHand,palms[1]);
  const pairs = [
    [lArm, lFore], [lFore, lHand],
    [rArm, rFore], [rFore, rHand],
    [lUpLeg, lLeg], [lLeg, lFoot],
    [rUpLeg, rLeg], [rLeg, rFoot],
  ];
  for (const [parentB, childB] of pairs) {
    if (!parentB || !childB) continue;
    const p0 = bindWorldPos.get(parentB);
    const p1 = bindWorldPos.get(childB);
    const dirW = p1.clone().sub(p0);
    const len = dirW.length();
    if (len > 1e-4) {
      dirW.divideScalar(len);
      const qInv = bindWorldQuat.get(parentB).clone().invert();
      bindLocalDir.set(parentB, dirW.applyQuaternion(qInv).normalize());
      bindLen.set(parentB, len);
    }
  }

  const bindHipPos = hips ? bindWorldPos.get(hips).clone() : new T.Vector3(0, 0, 0.94);
  const bindAnkleZ = lFoot && rFoot
    ? 0.5 * (bindWorldPos.get(lFoot).z + bindWorldPos.get(rFoot).z)
    : (id && rigFit[id] ? rigFit[id].sole : 0.075);

  // Some imported feet already point 20 degrees outwards in bind pose.
  // Measure each shoe separately before adding a walk or idle turnout.
  const toeYaw=foot=>{
    const toe=foot?.children.find(b=>b.isBone);
    if(!toe)return 0;
    const d=_v0.copy(bindWorldPos.get(toe)).sub(bindWorldPos.get(foot));
    return d.x>.04?Math.atan2(d.y,d.x):0;
  };
  return {
    lToe:toeYaw(lFoot),rToe:toeYaw(rFoot),
    wrapper, inner, model, mats, meshes, restPose, localScale, height: tpl.height,palms:shapes,
    bindWorldQuat, bindWorldPos, bindLocalDir, bindLen, bindHipPos, bindAnkleZ, hatSocket, hatOriginModel, hatMeshes,
    bones: {
      hips, head, spineChain,
      lArm, lFore, lHand, rArm, rFore, rHand,
      lUpLeg, lLeg, lFoot, rUpLeg, rLeg, rFoot,
    },
  };
}

// Highest pelvis that can still reach the sole without locking the knee.
// The hip joint is offset from the pelvis differently on each GLB.
function supportedHip(rig,upper,lower,foot,dz) {
  const offset=_v0.copy(rig.bindWorldPos.get(upper)).sub(rig.bindHipPos);
  offset.applyQuaternion(_qPelvis);
  const dx=foot.x-_bodyPos.x-offset.x,dy=foot.y-_bodyPos.y-offset.y;
  const length=rig.bindLen.get(upper)+rig.bindLen.get(lower)-.003;
  return foot.z+dz-offset.z+Math.sqrt(Math.max(0,length*length-dx*dx-dy*dy));
}

export function poseRig(rig, pose) {
  const { wrapper, inner, restPose, bones } = rig;

  // Isolate from scene root's -90° X rotation during local bone solve
  const savedParent = wrapper.parent;
  wrapper.parent = null;
  wrapper.matrix.identity();
  wrapper.matrixWorld.identity();
  inner.position.set(0, 0, 0);

  // 1. Restore exact bind pose
  for (const [b, p, q, s] of restPose) {
    b.position.copy(p);
    b.quaternion.copy(q);
    b.scale.copy(s);
  }
  wrapper.updateMatrixWorld(true);

  // 2. Pelvis translation + spine rotation from pose.body
  pose.body.decompose(_bodyPos, _qBody, _bodyScale);
  _qPelvis.identity().slerp(_qBody,.35);
  if(pose.gait)_qPelvis.slerp(pose.gait.pelvis,pose.gait.amount);
  const sitW = pose.sit ?? 0;
  const soleH = rigFit[pose.id]?.sole ?? rig.bindAnkleZ;
  const ankleDZ = (Math.max(soleH, rig.bindAnkleZ) - (pose.ankleHeight??.075)) * (1 - sitW);
  let hipZTarget = _bodyPos.z + (rig.bindHipPos.z - 0.939) * (1 - sitW);
  if(pose.levelDrop!=null&&!sitW&&bones.lUpLeg&&bones.rUpLeg){
    hipZTarget=Math.min(
      supportedHip(rig,bones.lUpLeg,bones.lLeg,pose.legs.left.ankle,ankleDZ),
      supportedHip(rig,bones.rUpLeg,bones.rLeg,pose.legs.right.ankle,ankleDZ)
    )-pose.levelDrop;
    if(pose.gait){
      // Calibrate against this rig's extended leg. Bind poses can already
      // be crouching, especially under a long coat.
      const upper=bones.lUpLeg;
      const extension=rig.bindLen.get(upper)+rig.bindLen.get(bones.lLeg);
      const neutral=soleH+extension+rig.bindHipPos.z-rig.bindWorldPos.get(upper).z;
      hipZTarget=Math.min(hipZTarget,neutral+pose.gait.rise-pose.levelDrop);
    }
  }

  if (bones.hips && bones.hips.parent) {
    const deltaW = _v0.set(_bodyPos.x, _bodyPos.y, hipZTarget).sub(rig.bindHipPos);
    _mInv.copy(bones.hips.parent.matrixWorld).invert();
    const originL = _v1.set(0, 0, 0).applyMatrix4(_mInv);
    const deltaL = _v2.copy(deltaW).applyMatrix4(_mInv).sub(originL);
    bones.hips.position.add(deltaL);

    setWorldDelta(rig, bones.hips, _qPelvis);

    const n = bones.spineChain.length;
    for (let i = 0; i < n; i++) {
      _q3.copy(_qPelvis).slerp(_qBody,(i+1)/n);
      setWorldDelta(rig, bones.spineChain[i], _q3);
    }
  }

  // 3. Head orientation from pose.head
  if (bones.head && pose.head) {
    pose.head.decompose(_v0, _qHead, _bodyScale);
    setWorldDelta(rig, bones.head, _qHead);
  }

  // 4. Two-bone IK for legs
  if (pose.legs) {
    const l = pose.legs.left, r = pose.legs.right;
    if (l && bones.lUpLeg && bones.lLeg) {
      const tgtL = ankleDZ ? _v5.copy(l.ankle).setZ(l.ankle.z + ankleDZ) : l.ankle;
      solveLimb(rig, bones.lUpLeg, bones.lLeg, tgtL, kneePole(l, 1));
      if (bones.lFoot) {
        _eFoot.set(0, l.pitch || 0, (l.yaw||0)+(pose.levelDrop!=null?.09-rig.lToe:0), 'ZYX');
        _qFoot.setFromEuler(_eFoot);
        setWorldDelta(rig, bones.lFoot, _qFoot);
      }
    }
    if (r && bones.rUpLeg && bones.rLeg) {
      const tgtR = ankleDZ ? _v5.copy(r.ankle).setZ(r.ankle.z + ankleDZ) : r.ankle;
      solveLimb(rig, bones.rUpLeg, bones.rLeg, tgtR, kneePole(r, -1));
      if (bones.rFoot) {
        _eFoot.set(0, r.pitch || 0, (r.yaw||0)+(pose.levelDrop!=null?-.09-rig.rToe:0), 'ZYX');
        _qFoot.setFromEuler(_eFoot);
        setWorldDelta(rig, bones.rFoot, _qFoot);
      }
    }
  }

  // 5. Two-bone IK for arms
  const influences=rig.meshes[0]?.morphTargetInfluences;
  if(rig.palms[0]?.morph!=null)influences[rig.palms[0].morph]=pose.arms?.left?.curl??0;
  if(rig.palms[1]?.morph!=null)influences[rig.palms[1].morph]=pose.arms?.right?.curl??0;
  if (pose.arms) {
    const l = pose.arms.left, r = pose.arms.right;
    if (l && bones.lArm && bones.lFore) {
      _pole.copy(l.elbow).sub(l.shoulder);
      if (_pole.lengthSq() < 1e-5) _pole.set(-0.6, 0.2, -0.9);
      solveLimb(rig, bones.lArm, bones.lFore, l.hand, _pole, l.shoulder, l.plant);
      palm(rig,bones.lHand,l);
      if (l.grip && bones.lHand) {
        bones.lHand.rotateZ(-0.35 * l.grip);
        bones.lHand.rotateX(0.25 * l.grip);
      }
    }
    if (r && bones.rArm && bones.rFore) {
      _pole.copy(r.elbow).sub(r.shoulder);
      if (_pole.lengthSq() < 1e-5) _pole.set(-0.6, -0.2, -0.9);
      solveLimb(rig, bones.rArm, bones.rFore, r.hand, _pole, r.shoulder, r.plant);
      palm(rig,bones.rHand,r);
      if (r.grip && bones.rHand) {
        bones.rHand.rotateZ(0.35 * r.grip);
        bones.rHand.rotateX(0.25 * r.grip);
      }
    }
  }

  // 6. Optional fitted lifebelt frame output (0.71 of torso turn, at posed pelvis origin)
  if (pose.belt) {
    _q3.identity().slerp(_qBody, 0.71);
    _v0.set(_bodyPos.x, _bodyPos.y, hipZTarget);
    _mBelt.compose(_v0, _q3, _one);
    if (pose.matrix) pose.belt.copy(pose.matrix).multiply(_mBelt);
    else pose.belt.copy(_mBelt);
  }

  // 7. Reattach and place in ship world coordinates
  wrapper.parent = savedParent;
  if (pose.matrix) wrapper.matrix.copy(pose.matrix);
  wrapper.matrixWorldNeedsUpdate = true;
}

export function measureBelt(id, rig) {
  const beltFrame = new T.Matrix4();
  poseRig(rig, { ...deckPose(id, 0, 0), matrix: new T.Matrix4(), belt: beltFrame });
  rig.wrapper.updateMatrixWorld(true);
  let skinned = null;
  rig.model.traverse(o => { if (!skinned && o.isSkinnedMesh) skinned = o; });
  if (skinned?.skeleton) skinned.skeleton.update();
  return fitLifebelt(skinned, beltFrame, rigFit[id]);
}

export function createArchetypePool(parentGroup, maxActive = 120, onLoad = null, onHat = null) {
  const host = new T.Group();
  host.name = 'Ship’s company · archetypes';
  parentGroup.add(host);

  const templates = new Map();
  const belts = new Map();
  const hatTemplates = new Map();
  const pools = new Map();
  const used = new Map();
  const loading = new Set();
  const loader = typeof window !== 'undefined' ? new GLTFLoader() : null;

  let totalUsed = 0;
  let nightBoost = 0;

  function ensureLoaded(id) {
    if (!loader || templates.has(id) || loading.has(id)) return;
    loading.add(id);
    loader.load(
      `./models/archetypes/${id}.glb`,
      gltf => {
        gltf.scene.traverse(o => {
          if (o.isMesh) {
            o.castShadow = false;
            o.receiveShadow = true;
            o.frustumCulled = false;
          }
        });
        const tpl = {
          scene: gltf.scene,
          height: ARCHETYPE_HEIGHTS[id] ?? 1.72,
        };
        templates.set(id, tpl);
        if (id !== 'c_infant' && rigFit[id]) {
          try {
            const rig = buildRig(tpl, id);
            belts.set(id, measureBelt(id, rig));
          } catch {}
          onLoad?.(id, gltf.scene);
        }
        loading.delete(id);
      },
      undefined,
      () => { loading.delete(id); }
    );
  }

  if (loader) {
    for (const id of ALL_IDS) ensureLoaded(id);
    loader.load(
      './models/archetypes/hats.glb',
      gltf => {
        for (const child of gltf.scene.children) {
          child.traverse(o => {
            if (o.isMesh) {
              o.castShadow = false;
              o.receiveShadow = true;
            }
          });
          hatTemplates.set(child.name, child);
          onHat?.(child);
        }
      },
      undefined,
      () => {}
    );
  }

  function acquire(id) {
    const tpl = templates.get(id);
    if (!tpl || totalUsed >= maxActive) return null;
    let list = pools.get(id);
    if (!list) { list = []; pools.set(id, list); }
    const idx = used.get(id) ?? 0;
    let slot = list[idx];
    if (!slot) {
      slot = buildRig(tpl, id);
      host.add(slot.wrapper);
      list.push(slot);
    }
    used.set(id, idx + 1);
    totalUsed++;
    slot.wrapper.visible = true;
    return slot;
  }

  function start(night, power) {
    nightBoost = night ? (power ?? 1) : 0;
    totalUsed = 0;
    for (const [id, list] of pools) {
      used.set(id, 0);
      for (const slot of list) slot.wrapper.visible = false;
    }
  }

  function updateHat(slot, {hat:hatName,hatColor}) {
    if (!slot.hatSocket || !hatTemplates.size) return false;
    for (const [k, obj] of slot.hatMeshes) obj.visible = (k === hatName);
    if (!hatName) return false;
    let hObj = slot.hatMeshes.get(hatName);
    if (!hObj) {
      const tpl = hatTemplates.get(hatName);
      if (!tpl) return false;
      hObj = tpl.clone();
      hObj.traverse(o => {
        if (o.isMesh && o.material) o.material = o.material.clone();
      });
      slot.hatSocket.add(hObj);
      slot.hatMeshes.set(hatName, hObj);
    }
    hObj.visible = true;
    if (hatName !== 'cap_officer') {
      _cTmp.setHex(hatColor);
      hObj.traverse(o => {
        if (o.isMesh && o.material) o.material.color.copy(_cTmp);
      });
    }
    return true;
  }

  function applyPose(pose) {
    const slot = acquire(pose.id);
    if (!slot) return false;

    poseRig(slot, pose);

    // Facial morph targets (blink, talking mouth, worried brow, face identity)
    const blink = pose.blink ?? 0;
    const mouth = Math.min(1, (pose.mouth ?? 0) * 1.15);
    const brow = Math.min(1, (pose.strain ?? 0) * 0.9);
    const faceVar = Math.max(-0.45, Math.min(0.45, ((pose.traits?.face ?? 1) - 1) * 4.5));
    for (const m of slot.meshes) {
      const dict = m.morphTargetDictionary;
      const inf = m.morphTargetInfluences;
      if (!dict || !inf) continue;
      if (dict.blink != null) inf[dict.blink] = blink;
      if (dict.mouth_open != null) inf[dict.mouth_open] = mouth;
      if (dict.brow_worry != null) inf[dict.brow_worry] = brow;
      if (dict.face_var != null) inf[dict.face_var] = faceVar;
      if (dict.smile != null) inf[dict.smile] = pose.smile??0;
    }

    // Period 1912 hat on Head bone (returns true when wearing a hat so shader tucks hair under it)
    const seed = pose.seed ?? 0;
    const outfit = wardrobe(pose.id,seed,pose.traits,pose.noHat);
    const wearingHat = updateHat(slot, outfit);
    const skinT = outfit.skin;
    const em = 0.24 * nightBoost * (pose.lit ?? 1);
    dressHands(slot,pose,skinT,nightFill,em);

    for (const m of slot.mats) {
      const ru = m.userData.regionUniforms;
      if (ru) {
        ru.uCoatColor.value.copy(outfit.coat);
        ru.uCoatMix.value = outfit.coatMix;
        ru.uHairColor.value.copy(outfit.hair);
        ru.uHairMix.value = 0.68;
        ru.uSkinTint.value.setRGB(
          0.84 + 0.26 * skinT,
          0.81 + 0.25 * skinT,
          0.79 + 0.24 * skinT
        );
        ru.uHatTuck.value = wearingHat ? 1.0 : 0.0;
        ru.uHatOrigin.value.copy(slot.hatOriginModel);
      }
      if (m.emissive) {
        m.emissive.copy(nightFill);
        m.emissiveIntensity = em;
      }
    }
    return true;
  }

  function placeInfant(matrix, lit = 1) {
    const slot = acquire('c_infant');
    if (!slot) return false;
    slot.wrapper.matrix.copy(matrix);
    slot.wrapper.matrixWorldNeedsUpdate = true;
    slot.inner.scale.setScalar(1);
    slot.inner.position.set(0, 0, -0.22);
    const em = 0.24 * nightBoost * lit;
    for (const m of slot.mats) {
      if (m.emissive) {
        m.emissive.copy(nightFill);
        m.emissiveIntensity = em;
      }
    }
    return true;
  }

  function finish() {
    host.visible = totalUsed > 0;
  }

  return {
    start, finish, applyPose, placeInfant,
    beltFor: id => belts.get(id),
    has: id => templates.has(id),
  };
}
