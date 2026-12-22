import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { ARCHETYPE_HEIGHTS, buildRig, poseRig, nightFill, wardrobe, hash01, tuckHair, paintWardrobe } from './archetypes.js';
import { benchPose, deckPose } from './crowdPoses.js';
import {cards,readBook,serve,tea} from './morningActions.js';

export const ARCHETYPE_IDS = Object.keys(ARCHETYPE_HEIGHTS);
const ID_TO_ROW = new Map(ARCHETYPE_IDS.map((id, i) => [id, i]));

// Bone DataTexture row layout:
//   row   0      -> neutral upright standing (deckPose(id, 0, 0))
//   rows  1..24  -> 24-frame walking cycle
//   rows 25..56  -> 4 animated standing idle loops (8 frames each)
//   row  57      -> SEATED neutral bench pose (benchPose(id))
//   rows 58..63  -> 6 seated gaze angles (-0.75..+0.75 rad)
//   rows 64..66  -> reading, drinking and holding cards at rest
//   steward only -> balanced tray, standing and a 12-sample stride
const WALK_START = 1;
const WALK_FRAMES = 24;
const IDLE_START = 25;
const IDLE_FRAMES = 8;
const IDLE_MODES = 4;
export const SEATED = IDLE_START + IDLE_FRAMES * IDLE_MODES; // 57
const SEATED_GAZES = [-0.75, -0.45, -0.2, 0.2, 0.45, 0.75];
const BOOK = SEATED + 1 + SEATED_GAZES.length;
const CUP = BOOK + 1;
const CARDS = CUP + 1;
export const SEATED_END = CARDS + 1;
const TRAY = SEATED_END, TRAY_FRAMES = 12;
const MAX_BONES = 24;

const GLTF_TO_SHIP = new T.Matrix4().makeRotationFromEuler(
  new T.Euler(Math.PI / 2, Math.PI / 2, 0, 'XYZ')
);
const _m = new T.Matrix4();
const _s = new T.Vector3();
const _tint = new T.Color();
const _idMat = new T.Matrix4();

function makeIdlePose(id, mode, f) {
  const base = deckPose(id, 0, 0);
  const a = (f / IDLE_FRAMES) * Math.PI * 2;
  const s1 = Math.sin(a), c1 = Math.cos(a);
  const hip = 0.939;
  const lean = mode === 1 ? 0.023 + 0.015 * c1 : 0.015 * s1;
  const yaw = mode === 2 ? 0.08 * c1 : 0;
  const shift = mode === 2 ? 0.025 * s1 : 0;
  base.body = new T.Matrix4().makeRotationFromEuler(new T.Euler(0, lean, yaw, 'ZYX')).setPosition(0, shift, hip);

  let headYaw = 0, headPitch = 0;
  if (mode === 0) {
    headYaw = 0.34 * s1;
    headPitch = 0.07 * c1;
  } else if (mode === 1) {
    headYaw = 0.16 * s1;
    headPitch = 0.08;
  } else if (mode === 2) {
    headYaw = -0.24 * c1;
    headPitch = 0.04 * s1;
  } else {
    // Gestures belong to actual conversations in the close range rig.
    headYaw = 0.2 * c1;
    headPitch = 0.045 * Math.sin(a * 2);
  }
  base.head = new T.Matrix4().makeRotationFromEuler(new T.Euler(0, headPitch, headYaw, 'ZYX'));
  return base;
}

export function bakeBoneAtlas(gltf, id) {
  const height = ARCHETYPE_HEIGHTS[id] ?? 1.72;
  const rig = buildRig({ scene: gltf.scene, height }, id);
  let skinned = null;
  rig.model.traverse(o => { if (!skinned && o.isSkinnedMesh) skinned = o; });
  if (!skinned || !skinned.skeleton) return null;

  const skeleton = skinned.skeleton;
  const nBones = Math.min(MAX_BONES, skeleton.bones.length);
  const rows = id==='crew_steward' ? TRAY+1+TRAY_FRAMES : SEATED_END;
  const data = new Float32Array(rows * MAX_BONES * 16);
  const hats = new Array(rows);
  const belts = new Array(rows);
  const invInner = new T.Matrix4();
  const bmTmp = new T.Matrix4();

  function bakeRow(row, pose) {
    const belt = new T.Matrix4();
    poseRig(rig, { ...pose, matrix: _idMat, belt });
    rig.wrapper.updateMatrixWorld(true);
    invInner.copy(rig.inner.matrixWorld).invert();
    skeleton.update();
    const bm = skeleton.boneMatrices;
    const rowOff = row * MAX_BONES * 16;
    for (let b = 0; b < nBones; b++) {
      bmTmp.fromArray(bm, b * 16).premultiply(invInner);
      bmTmp.toArray(data, rowOff + b * 16);
    }
    for (let b = nBones; b < MAX_BONES; b++) {
      const o = rowOff + b * 16;
      data[o] = data[o + 5] = data[o + 10] = data[o + 15] = 1;
    }
    belts[row] = belt;
    hats[row] = rig.hatSocket?.matrixWorld.clone();
  }

  // Row 0: neutral standing
  bakeRow(0, deckPose(id, 0, 0));

  // Rows 1..24: walk cycle
  for (let f = 0; f < WALK_FRAMES; f++) {
    bakeRow(WALK_START + f, deckPose(id, f / WALK_FRAMES, 1));
  }

  // Rows 25..56: 4 animated standing idle loops
  for (let mode = 0; mode < IDLE_MODES; mode++) {
    for (let f = 0; f < IDLE_FRAMES; f++) {
      bakeRow(IDLE_START + mode * IDLE_FRAMES + f, makeIdlePose(id, mode, f));
    }
  }

  // Row 57: SEATED neutral
  bakeRow(SEATED, benchPose(id));

  // Rows 58..63: seated gaze variants (head yaw only)
  for (let i = 0; i < SEATED_GAZES.length; i++) {
    const p = benchPose(id);
    p.head = new T.Matrix4().makeRotationZ(SEATED_GAZES[i]);
    bakeRow(SEATED + 1 + i, p);
  }

  const reader=benchPose(id),diner=benchPose(id);
  readBook(reader);
  tea(diner);
  bakeRow(BOOK,reader);
  bakeRow(CUP,diner);
  const player=benchPose(id);
  if(!id.startsWith('c_'))cards(player);
  bakeRow(CARDS,player);
  if(id==='crew_steward'){
    for(let j=0;j<=TRAY_FRAMES;j++){
      const phase=j?(j-1)/TRAY_FRAMES:0,walk=j?1:0;
      const carrier=deckPose(id,phase,walk);
      serve(carrier.arms,phase,walk);
      bakeRow(TRAY+j,carrier);
    }
  }
  const atlas = new T.DataTexture(data, MAX_BONES * 4, rows, T.RGBAFormat, T.FloatType);
  atlas.magFilter = T.NearestFilter;
  atlas.minFilter = T.NearestFilter;
  atlas.needsUpdate = true;
  return { skinned, atlas, belts, hats, hatOrigin: rig.hatOriginModel };
}

function makeGpuSkinnedMaterial(srcMat, atlas, nightUniform, hatOrigin, coatMix) {
  const mat = srcMat.clone();
  mat.skinning = false;
  mat.vertexColors = false;
  mat.emissive = nightFill.clone();
  mat.emissiveIntensity = 0;
  mat.onBeforeCompile = s => {
    s.uniforms.uBoneAtlas = { value: atlas };
    s.uniforms.uNightBoost = nightUniform;
    s.uniforms.uNightFill = { value: nightFill };
    s.uniforms.uHatOrigin = { value: hatOrigin };
    s.uniforms.uCoatMix = { value: coatMix };
    s.vertexShader = `
      uniform highp sampler2D uBoneAtlas;
      uniform vec3 uHatOrigin;
      attribute vec4 instLook;
      varying vec4 vLook;
      varying vec3 vCoat;
      attribute vec4 skinIndex;
      attribute vec4 skinWeight;
      attribute vec4 instGait;
      attribute vec3 color;
      varying float vInstLit;
      varying vec3 vRegion;
      mat4 fetchBone(int b, int f) {
        int x = b * 4;
        return mat4(
          texelFetch(uBoneAtlas, ivec2(x,     f), 0),
          texelFetch(uBoneAtlas, ivec2(x + 1, f), 0),
          texelFetch(uBoneAtlas, ivec2(x + 2, f), 0),
          texelFetch(uBoneAtlas, ivec2(x + 3, f), 0)
        );
      }
      mat4 sampleSkin(vec4 idx, vec4 w, vec3 frames) {
        int f0 = int(frames.x), f1 = int(frames.y);
        float a = frames.z;
        mat4 m0 = w.x * fetchBone(int(idx.x), f0) + w.y * fetchBone(int(idx.y), f0)
                + w.z * fetchBone(int(idx.z), f0) + w.w * fetchBone(int(idx.w), f0);
        if (f0 == f1) return m0;
        mat4 m1 = w.x * fetchBone(int(idx.x), f1) + w.y * fetchBone(int(idx.y), f1)
                + w.z * fetchBone(int(idx.z), f1) + w.w * fetchBone(int(idx.w), f1);
        return m0 * (1.0 - a) + m1 * a;
      }
    ` + s.vertexShader
      .replace('#include <beginnormal_vertex>', `
        #include <beginnormal_vertex>
        vInstLit = instGait.w;
        vRegion = color;
        vLook = instLook;
        vCoat = instanceColor;
        mat4 crowdSkin = sampleSkin(skinIndex, skinWeight, instGait.xyz);
        objectNormal = normalize(mat3(crowdSkin) * objectNormal);
      `)
      .replace('#include <begin_vertex>', `
        #include <begin_vertex>
        float uHatTuck = step(0.0, vLook.w);
        ${tuckHair}
        transformed = (crowdSkin * vec4(transformed, 1.0)).xyz;
      `);
    s.fragmentShader = `
      uniform float uNightBoost;
      uniform vec3 uNightFill;
      uniform float uCoatMix;
      varying vec4 vLook;
      varying vec3 vCoat;
      varying float vInstLit;
      varying vec3 vRegion;
    ` + s.fragmentShader
      .replace('#include <color_fragment>', `
        vec3 uCoatColor = vCoat;
        vec3 uHairColor = vLook.rgb;
        float uHairMix = 0.68;
        vec3 uSkinTint = vec3(.84,.81,.79) + vec3(.26,.25,.24) * (abs(vLook.w)-1.);
        ${paintWardrobe}
      `)
      .replace('#include <emissivemap_fragment>', `
        #include <emissivemap_fragment>
        totalEmissiveRadiance += uNightFill * (0.24 * uNightBoost * vInstLit);
      `);
  };
  return mat;
}

export function createCrowdLODs(parentGroup) {
  const host = new T.Group();
  host.name = 'Ship’s company · crowd LODs';
  parentGroup.add(host);

  const nightUniform = { value: 0 };
  const timeUniform = { value: 0 };
  const loader = typeof window !== 'undefined' ? new GLTFLoader() : null;
  const texLoader = typeof window !== 'undefined' ? new T.TextureLoader() : null;

  const tiers = { near: new Map(), mid: new Map(), dist: new Map() };
  const loading = new Set();

  function installTier(tier, id, gltf) {
    const baked = bakeBoneAtlas(gltf, id);
    if (!baked) return;
    const geom = baked.skinned.geometry.clone();
    geom.morphAttributes = {};
    const cap = tier === 'near' ? 256 : tier === 'mid' ? 512 : 1200;
    const gaitAttr = new T.InstancedBufferAttribute(new Float32Array(cap * 4), 4);
    gaitAttr.setUsage(T.DynamicDrawUsage);
    geom.setAttribute('instGait', gaitAttr);
    const lookAttr = new T.InstancedBufferAttribute(new Float32Array(cap * 4), 4);
    lookAttr.setUsage(T.DynamicDrawUsage);
    geom.setAttribute('instLook',lookAttr);
    const mat = makeGpuSkinnedMaterial(baked.skinned.material, baked.atlas, nightUniform, baked.hatOrigin, wardrobe(id,0).coatMix);
    const mesh = new T.InstancedMesh(geom, mat, cap);
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    mesh.count = 0;
    mesh.frustumCulled = false;
    mesh.castShadow = false;
    mesh.receiveShadow = true;
    mesh.name = `Crowd · ${tier} · ${id}`;
    host.add(mesh);
    tiers[tier].set(id, {
      mesh, gaitAttr, lookAttr, cap, hats:baked.hats,
      height: ARCHETYPE_HEIGHTS[id] ?? 1.72,
      belts: baked.belts,
    });
  }

  function loadTier(tier, id) {
    if (!loader || id === 'c_infant') return;
    const key = `${tier}:${id}`;
    if (tiers[tier].has(id) || loading.has(key)) return;
    loading.add(key);
    loader.load(
      `./models/archetypes/${id}_${tier}.glb`,
      gltf => {
        installTier(tier, id, gltf);
        loading.delete(key);
      },
      undefined,
      () => { loading.delete(key); }
    );
  }

  function shareNear(id, scene) {
    if (id === 'c_infant' || tiers.near.has(id)) return;
    installTier('near', id, { scene });
  }

  let impostorMesh = null, impostorAttr = null;
  const IMP_CAP = 2207;
  if (texLoader) {
    texLoader.load('./models/archetypes/impostor_atlas.png', tex => {
      tex.colorSpace = T.SRGBColorSpace;
      tex.magFilter = T.LinearFilter;
      tex.minFilter = T.LinearMipmapLinearFilter;
      const geom = new T.PlaneGeometry(1, 1).rotateX(Math.PI / 2).rotateZ(Math.PI / 2).translate(0, 0, 0.5);
      impostorAttr = new T.InstancedBufferAttribute(new Float32Array(IMP_CAP * 4), 4);
      impostorAttr.setUsage(T.DynamicDrawUsage);
      geom.setAttribute('instSprite', impostorAttr);
      const mat = new T.MeshLambertMaterial({ map: tex, alphaTest: 0.4, side: T.DoubleSide });
      mat.onBeforeCompile = s => {
        s.uniforms.uNightBoost = nightUniform;
        s.uniforms.uNightFill = { value: nightFill };
        s.vertexShader = `
          attribute vec4 instSprite;
          varying vec4 vSprite;
        ` + s.vertexShader.replace('#include <uv_vertex>', `
          #include <uv_vertex>
          vSprite = instSprite;
          #ifdef USE_MAP
            vMapUv = vec2((uv.x + instSprite.x) / 8.0, (uv.y + instSprite.y) / ${ARCHETYPE_IDS.length}.0);
          #endif
        `);
        s.fragmentShader = `
          uniform float uNightBoost;
          uniform vec3 uNightFill;
          varying vec4 vSprite;
        ` + s.fragmentShader.replace('#include <emissivemap_fragment>', `
          #include <emissivemap_fragment>
          totalEmissiveRadiance += uNightFill * (0.24 * uNightBoost * vSprite.z);
        `);
      };
      impostorMesh = new T.InstancedMesh(geom, mat, IMP_CAP);
      impostorMesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
      impostorMesh.count = 0;
      impostorMesh.frustumCulled = false;
      impostorMesh.name = 'Crowd · impostors';
      host.add(impostorMesh);
    });
  }

  if (loader) {
    for (const id of ARCHETYPE_IDS) {
      loadTier('mid', id);
      loadTier('dist', id);
    }
  }

  const headwear = new Map(), socket = new T.Matrix4();
  function shareHat(root) {
    if (headwear.has(root.name)) return;
    const parts = [];
    root.updateWorldMatrix(true,true);
    root.traverse(o => {
      if (!o.isMesh) return;
      const mat = o.material.clone();
      if (root.name !== 'cap_officer') mat.color.set(0xffffff);
      const mesh = new T.InstancedMesh(o.geometry, mat, IMP_CAP);
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
      mesh.count = 0;
      mesh.frustumCulled = false;
      mesh.receiveShadow = true;
      mesh.name = 'Crowd · ' + root.name;
      host.add(mesh);
      parts.push({mesh, local:o.matrixWorld.clone()});
    });
    headwear.set(root.name,parts);
  }

  function start(night, power, time = 0) {
    nightUniform.value = night ? (power ?? 1) : 0;
    timeUniform.value = time;
    for (const map of [tiers.near, tiers.mid, tiers.dist]) {
      for (const e of map.values()) e.mesh.count = 0;
    }
    for (const parts of headwear.values()) for (const {mesh} of parts) mesh.count = 0;
    if (impostorMesh) impostorMesh.count = 0;
  }

  // Compute the two rows once per person, so hats, belts and skinned
  // vertices all follow precisely the same frame (including loop wrap).
  function blend(out, matrix, rows, a, b, t) {
    const l=rows[a].elements, r=rows[b].elements;
    for(let j=0;j<16;j++) out.elements[j]=l[j]+(r[j]-l[j])*t;
    return out.premultiply(matrix);
  }

  function putSkinned(tier, id, matrix, seed, phase, walk, lit = 0.85, seated = false, beltOut = null, role = null, traits = null, noHat = false, prop = null) {
    const map = tiers[tier] ?? tiers.mid;
    const e = map.get(id) ?? tiers.mid.get(id) ?? tiers.dist.get(id);
    if (!e || e.mesh.count >= e.cap) return false;
    const i = e.mesh.count++;
    const localScale = 1.75 / e.height;
    _m.copy(matrix).multiply(GLTF_TO_SHIP).scale(_s.setScalar(localScale));
    e.mesh.setMatrixAt(i, _m);
    const outfit = wardrobe(id,seed,traits,noHat);
    const parts = e.hats[0] && headwear.get(outfit.hat);
    e.mesh.setColorAt(i,outfit.coat);
    const {r,g,b}=outfit.hair;
    e.lookAttr.setXYZW(i,r,g,b,(1+outfit.skin)*(parts?1:-1));
    let f0, f1, mix;
    if (seated && prop) {
      f0=f1=prop==='book'?BOOK:prop==='cards'?CARDS:CUP;
      mix=0;
    } else if (prop==='tray' && id==='crew_steward') {
      const u=(phase-Math.floor(phase))*TRAY_FRAMES, j=Math.floor(u);
      f0=walk<.04?TRAY:TRAY+1+j;
      f1=walk<.04?TRAY:TRAY+1+(j+1)%TRAY_FRAMES;
      mix=u-j;
    } else if (seated) {
      const gaze = Math.min(.75,Math.abs(phase));
      const first = SEATED + (phase < 0 ? 3 : 4), dir = phase < 0 ? -1 : 1;
      const j = gaze <= .2 ? 0 : gaze <= .45 ? 1 : 2;
      f1 = first + j*dir;
      f0 = j ? f1-dir : SEATED;
      mix = j===0 ? gaze/.2 : j===1 ? (gaze-.2)/.25 : (gaze-.45)/.3;
    } else {
      const idle = walk < .04, h = hash01(seed,17);
      const n = idle ? IDLE_FRAMES : WALK_FRAMES;
      const start = idle ? IDLE_START + Math.floor(h*IDLE_MODES)*n : WALK_START;
      const u = idle ? timeUniform.value*(.14+.07*((h*7.3)%1))+h : phase;
      const frame = (u-Math.floor(u))*n, j = Math.floor(frame);
      f0 = start+j;
      f1 = start+(j+1)%n;
      mix = frame-j;
    }
    e.gaitAttr.setXYZW(i,f0,f1,mix,lit);
    if (beltOut) blend(beltOut,matrix,e.belts,f0,f1,mix);
    if (parts) {
      blend(socket,matrix,e.hats,f0,f1,mix);
      for (const {mesh,local} of parts) {
        const k = mesh.count++;
        mesh.setMatrixAt(k,_m.multiplyMatrices(socket,local));
        if (outfit.hat!=='cap_officer') mesh.setColorAt(k,_tint.setHex(outfit.hatColor));
      }
    }
    return true;
  }

  function putImpostor(id, x, y, z, yaw, scale, eye, lit = 0.85) {
    if (!impostorMesh || impostorMesh.count >= IMP_CAP) return false;
    const row = ID_TO_ROW.get(id) ?? 0;
    const height = ARCHETYPE_HEIGHTS[id] ?? 1.72;
    const h = 1.75 * scale * 1.08;
    const viewAngle = Math.atan2(eye.y - y, eye.x - x);
    let rel = viewAngle - yaw;
    rel = ((rel % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
    const col = Math.floor((rel / (Math.PI * 2)) * 8 + 0.5) % 8;

    const i = impostorMesh.count++;
    _m.makeRotationZ(viewAngle).scale(_s.set(h, h, h)).setPosition(x, y, z);
    impostorMesh.setMatrixAt(i, _m);
    impostorAttr.setXYZW(i, col, row, lit, 0);
    return true;
  }

  function finish() {
    let any = false;
    for (const map of [tiers.near, tiers.mid, tiers.dist]) {
      for (const { mesh, gaitAttr, lookAttr } of map.values()) {
        mesh.visible = mesh.count > 0;
        if (!mesh.count) continue;
        any = true;
        mesh.instanceMatrix.clearUpdateRanges();
        mesh.instanceMatrix.addUpdateRange(0, 16 * mesh.count);
        mesh.instanceMatrix.needsUpdate = true;
        if (mesh.instanceColor) {
          mesh.instanceColor.clearUpdateRanges();
          mesh.instanceColor.addUpdateRange(0, 3 * mesh.count);
          mesh.instanceColor.needsUpdate = true;
        }
        lookAttr.clearUpdateRanges();
        lookAttr.addUpdateRange(0, 4 * mesh.count);
        lookAttr.needsUpdate = true;
        gaitAttr.clearUpdateRanges();
        gaitAttr.addUpdateRange(0, 4 * mesh.count);
        gaitAttr.needsUpdate = true;
      }
    }
    if (impostorMesh) {
      impostorMesh.visible = impostorMesh.count > 0;
      if (impostorMesh.count) {
        any = true;
        impostorMesh.instanceMatrix.clearUpdateRanges();
        impostorMesh.instanceMatrix.addUpdateRange(0, 16 * impostorMesh.count);
        impostorMesh.instanceMatrix.needsUpdate = true;
        impostorAttr.clearUpdateRanges();
        impostorAttr.addUpdateRange(0, 4 * impostorMesh.count);
        impostorAttr.needsUpdate = true;
      }
    }
    for (const parts of headwear.values()) for (const {mesh} of parts) {
      mesh.visible = mesh.count > 0;
      if (!mesh.visible) continue;
      for (const attr of [mesh.instanceMatrix,mesh.instanceColor]) if (attr) {
        attr.clearUpdateRanges();
        attr.addUpdateRange(0,attr.itemSize*mesh.count);
        attr.needsUpdate=true;
      }
    }
    host.visible = any;
  }

  return { start, finish, putSkinned, putImpostor, shareNear, shareHat };
}
