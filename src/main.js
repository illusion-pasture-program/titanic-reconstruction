import {deckLayer} from './ship/liveDecks.js';
import {applyEnvelope} from '../alignment/published-envelope.mjs';
import {electricName,liveRoom,mPanels} from '../alignment/published-electric.mjs';
import {rudder} from './ship/rudder.js';
import {names as foreNames} from './ship/stairAnchors.js';
import {fullAlignment,accessName,accessLines,currentFrame} from '../alignment/published-electric.mjs';
import {ids as reviewIds,reviews} from './ship/structureReviews.js';
import {structureParts,materials} from './ship/structureMesh.js';
import {fireParts,colors as fireColors} from './ship/fireMesh.js';
import {routeName} from './ship/fireRoute.js';
import {names as aftNames,stairChecks as aftChecks} from './ship/aftStairs.js';
const stairNames={...foreNames,...aftNames};
const stairFeature=key=>key==='aftGrand'?'stern grand staircase':stairNames[key]+' stairs';
import {pieces,plate,rails} from './ship/stairMesh.js';
import { turbineBay } from './ship/turbine.js';
import { buildBay,engineRoom,reviewBay } from './ship/deckBay.js';
import { contour } from '../alignment/geometry.mjs';
import { STATION_SPACING } from './ship/controls.js';
// Viewer for the ship as built so far. Level 1: the hull, with the things it
// is checked against drawn over it.
//
// Ship coordinates (x forward from the AP, y to port, z up from the keel) map
// to the scene as (x - L/2, z - draft, -y): the load waterline is height 0.

import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { SHIP as S, PROVENANCE } from './ship/shipDef.js';
import { halfBreadth, outerHalfBreadth, xAft, xFwd, hullTop, deckZ, X_STERN, X_BOW } from './ship/hull.js';
import { hydrostatics, checkAgainstRecords } from './ship/hydrostatics.js';
import { levelZ, solids, funnels, bulkheadTop, bulkheadX, casingLofts, casingTop, flats, flatZ, tankTopZ, tankTopHalfBreadth, tankTopKnuckle, doubleBottomExtent, doubleBottomGirders } from './ship/structures.js';
import { FLUES, FLUE_BOX, FLUE_COLLAR } from './ship/flueSolids.js';
import { outlineLevel } from '../tools/outline-evidence.mjs';
import evidence from '../data/evidence/hull.json';

const P = (x, y, z) => new THREE.Vector3(x - S.lengthBP / 2, z - S.draft, -y);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
document.body.appendChild(renderer.domElement);
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0b1016);
const camera = new THREE.PerspectiveCamera(40, 1, 1, 5000);
camera.position.set(170, 90, 400);
const controls = new OrbitControls(camera, renderer.domElement);
controls.target.set(0, 4, 0);
scene.add(new THREE.HemisphereLight(0xcfe0f5, 0x2a2f36, 1.5));
const sun = new THREE.DirectionalLight(0xfff2dd, 2.2);
sun.position.set(-150, 220, 180);
scene.add(sun);

// --- Hull plating ---
// A grid over each side: along the length between the ends of the hull at
// that height, and from the keel up to the top of the plating.
const NT = 420, NV = 80;
function hullSide(side) {
  const pos = [], col = [], idx = [], ys = [];
  const red = new THREE.Color(0x6a211a), black = new THREE.Color(0x15171b), white = new THREE.Color(0xe6e2d6);
  for (let i = 0; i <= NT; i++) {
    const u = i / NT;
    const t = 0.5 * (u + 0.5 - 0.5 * Math.cos(Math.PI * u)); // denser at the ends
    for (let j = 0; j <= NV; j++) {
      const v = Math.pow(j / NV, 1.25); // denser at the bilge
      // x depends on height (the ends rake) and the top depends on x: settle both.
      let x = X_STERN + t * (X_BOW - X_STERN), z = 0;
      for (let k = 0; k < 4; k++) {
        z = v * hullTop(x);
        x = xAft(z) + t * (xFwd(z) - xAft(z));
      }
      const y = outerHalfBreadth(x, z);
      ys.push(y);
      pos.push(...P(x, side * y, z).toArray());
      const c = z < S.draft + 0.6 ? red : z < deckZ('C', x) + 0.9 ? black : white;
      col.push(c.r, c.g, c.b);
    }
  }
  const n = NV + 1;
  for (let i = 0; i < NT; i++) {
    for (let j = 0; j < NV; j++) {
      const a = i * n + j, b = (i + 1) * n + j, c = b + 1, d = a + 1;
      // No plating where the hull has no breadth at all: the propeller aperture.
      if (ys[a] + ys[b] + ys[c] + ys[d] < 1e-6) continue;
      if (side > 0) idx.push(a, b, c, a, c, d); else idx.push(a, c, b, a, d, c);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
const hullMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, side: THREE.DoubleSide });
const hull = new THREE.Group();
hull.add(new THREE.Mesh(hullSide(1), hullMat), new THREE.Mesh(hullSide(-1), hullMat));
scene.add(hull);

// --- Rudder and propellers ---
const A = S.appendages;
const fittings = new THREE.Group();
const bladeName = 'rudder blade';
let blade;
{
  // Rudder: its outline in the centreplane, given a thickness.
  const shape = new THREE.Shape(rudder.outline.map(([x, z]) => new THREE.Vector2(x - S.lengthBP / 2, z - S.draft)));
  const g = new THREE.ExtrudeGeometry(shape, { depth: rudder.thickness, bevelEnabled: false });
  g.translate(0, 0, -rudder.thickness / 2);
  blade = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0x6a211a, roughness: 0.8 }));
  blade.name = bladeName;
  hull.add(blade);

  // Propellers: a hub on the shaft line with flat, twisted blades.
  const bronze = new THREE.MeshStandardMaterial({ color: 0xb08d4f, roughness: 0.45, metalness: 0.6 });
  const propeller = ({ x, z, diameter, blades }, y) => {
    const r = diameter / 2, grp = new THREE.Group();
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.16, r * 0.1, r * 0.55, 20), bronze);
    hub.rotation.z = Math.PI / 2; // along the shaft
    grp.add(hub);
    for (let k = 0; k < blades; k++) {
      const blade = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 12), bronze);
      blade.scale.set(r * 0.05, r * 0.46, r * 0.26);
      blade.position.y = r * 0.54;
      blade.rotation.y = 0.5; // pitch
      const arm = new THREE.Group();
      arm.add(blade);
      arm.rotation.x = (k / blades) * 2 * Math.PI;
      grp.add(arm);
    }
    grp.position.copy(P(x, y, z));
    return grp;
  };
  fittings.add(propeller(A.centrePropeller, 0), propeller(A.wingPropellers, A.wingPropellers.y), propeller(A.wingPropellers, -A.wingPropellers.y));
}
scene.add(fittings);

// --- Lines drawn on the hull ---
const line = (points, color, opacity = 1) =>
  new THREE.Line(new THREE.BufferGeometry().setFromPoints(points), new THREE.LineBasicMaterial({ color, transparent: opacity < 1, opacity }));

// Deck lines along both sides, each deck where the plating reaches it.
const deckLines = new THREE.Group();
for (const name of Object.keys(S.decks)) {
  for (const side of [1, -1]) {
    let run = [];
    const flush = () => { if (run.length > 1) deckLines.add(line(run, 0x9fb3c8, 0.8)); run = []; };
    for (let x = X_STERN; x <= X_BOW; x += 0.5) {
      const z = deckZ(name, x), y = halfBreadth(x, z);
      if (y > 0.02 && z <= hullTop(x) + 1e-6) run.push(P(x, side * (y + 0.03), z)); else flush();
    }
    flush();
  }
}
// The orlop and lower orlop, where the ship has them.
for(const run of currentFrame.runs){
  const [[a,z],[b,h]]=run;
  for(const side of [-1,1]){
    const points=Array.from({length:49},(_,i)=>{
      const x=a+(b-a)*i/48,v=z+(h-z)*i/48;
      return P(x,side*(halfBreadth(x,v)+.03),v);
    });
    deckLines.add(line(points,0x9fb3c8,.8));
  }
}
for (const f of flats()) {
  if(f.deck==='orlop'&&['P','O'].includes(f.from))continue;
  for (const side of [1, -1]) {
    const run = [];
    for (let x = f.x0; x <= f.x1 + 1e-9; x += 0.5) {
      const xx = Math.min(x, f.x1), z = flatZ(f.deck, xx), y = halfBreadth(xx, z);
      if (y > 0.02) run.push(P(xx, side * (y + 0.03), z));
    }
    if (run.length > 1) deckLines.add(line(run, 0x9fb3c8, 0.8));
  }
}
scene.add(deckLines);

// Watertight bulkheads: the hull's section at each one.
const bulkheads = new THREE.Group();
function label(text) {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  g.font = 'bold 44px Consolas, monospace';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillStyle = '#ffd866';
  g.fillText(text, 32, 34);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), depthTest: false }));
  s.scale.setScalar(5);
  return s;
}
const bulkheadMat = new THREE.MeshBasicMaterial({ color: 0xffd866, transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false });
function buildBulkheads(fire){
for(const group of bulkheads.children){
  for(const m of group.children)m.geometry?.dispose();
  group.children[2].material.map.dispose();
  group.children[2].material.dispose();
  group.children[1].material.dispose();
  group.children[3]?.material.dispose();
}
bulkheads.clear();
for (const b of S.bulkheads) {
  const opening=fire?.openings.find(o=>Math.abs(o.x-b.x)<.001);
  // A plate filling the hull's section from the tank top up to the deck the
  // bulkhead is watertight to.
  const z0 = tankTopZ(b.x, 0) ?? S.decks.tankTop, top = bulkheadTop(b), n = 40;
  const pos = [], idx = [], rim = [];
  const heights = Array.from({length:n+1}, (_,k)=>z0+(top-z0)*k/n);
  const step = S.bulkheadSteps[b.id];
  const stepZ = step && deckZ(step.from,b.x);
  if (step && stepZ>z0 && stepZ<top) heights.push(stepZ-0.00001,stepZ);
  if(opening)heights.push(fire.floor,opening.top);
  heights.sort((a,b)=>a-b);
  for (const [k,z] of heights.entries()) {
    const x=bulkheadX(b,z),y=halfBreadth(x,z);
    pos.push(...P(x,y,z).toArray(), ...P(x,-y,z).toArray());
    if(!opening&&k+1<heights.length)idx.push(2*k,2*k+1,2*k+2,2*k+1,2*k+3,2*k+2);
    rim.push(P(x,y+0.04,z));
  }
  for(const z of heights.slice().reverse()){
    const x=bulkheadX(b,z);rim.push(P(x,-halfBreadth(x,z)-0.04,z));
  }
  rim.push(rim[0]);
  const section=b.id==='M'?liveRoom.section:null;
  if(section){
    pos.length=idx.length=0;
    rim.length=0;
    const outerZ=[...heights.filter(v=>v<section.top),section.top,section.top,...heights.filter(v=>v>section.top)];
    const turn=outerZ.indexOf(section.top);
    const edge=outerZ.map((z,i)=>[i<=turn?liveRoom.fore:liveRoom.M,z]);
    for(const side of [1,-1])for(const [x,z] of side>0?edge:edge.slice().reverse())rim.push(P(x,side*halfBreadth(x,z),z));
    rim.push(rim[0]);
    for(const quad of mPanels(liveRoom,heights)){
      const j=pos.length/3;
      for(const p of quad)pos.push(...P(...p).toArray());
      idx.push(j,j+1,j+2,j,j+2,j+3);
    }
  }else if(opening){
    pos.length=0;
    for(let i=1;i<heights.length;i++){
      const lo=heights[i-1],hi=heights[i],mid=(lo+hi)/2;
      const gap=mid>fire.floor&&mid<opening.top?opening.half:0;
      for(const sign of [-1,1]){
        const j=pos.length/3;
        for(const z of [lo,hi]){
          const x=bulkheadX(b,z);
          pos.push(...P(x,sign*gap,z).toArray(),...P(x,sign*halfBreadth(x,z),z).toArray());
        }
        idx.push(j,j+1,j+2,j+1,j+3,j+2);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  const plate=new THREE.Group();
  plate.name='bulkhead '+b.id;
  plate.add(new THREE.Mesh(g, bulkheadMat), line(rim, 0xffd866));
  const l = label(b.id);
  l.position.copy(P(b.x, 0, hullTop(b.x) + 4));
  plate.add(l);
  if(section){
    plate.userData.section=section;
    plate.add(line(section.path.map(([x,z])=>P(x,0,z)),0xff973d));
  }
  bulkheads.add(plate);
}
}
buildBulkheads();
scene.add(bulkheads);

// --- The double bottom: the inner skin (tank top) and its watertight girders ---
const doubleBottom = new THREE.Group();
{
  const { x0, x1, wings } = doubleBottomExtent, e = 1e-3;
  // Stations a metre apart, with one either side of each place the shape steps.
  const xs = [];
  for (let x = x0; x < x1; x += 1) xs.push(x);
  xs.push(x1, wings[0] - e, wings[0] + e, wings[1] - e, wings[1] + e);
  xs.sort((a, b) => a - b);
  const pos = [], idx = [], W = 7;
  for (const x of xs) {
    const edge = tankTopHalfBreadth(x), kk = Math.min(tankTopKnuckle(x), edge);
    for (const y of [-edge, -kk, -kk / 2, 0, kk / 2, kk, edge]) pos.push(...P(x, y, tankTopZ(x, y * (1 - 1e-6)) ?? 0).toArray());
  }
  for (let i = 0; i < xs.length - 1; i++) {
    for (let j = 0; j < W - 1; j++) { const a = i * W + j, b = a + W; idx.push(a, b, b + 1, a, b + 1, a + 1); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  doubleBottom.add(new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0x6f93b8, transparent: true, opacity: 0.6, roughness: 0.8, side: THREE.DoubleSide, depthWrite: false })));
  for (const r of doubleBottomGirders()) {
    const pts = [];
    for (let x = r.x0; x <= r.x1; x += 1) {
      const y = Math.sign(r.y) * Math.min(Math.abs(r.y), tankTopKnuckle(x));
      pts.push(P(x, y, (tankTopZ(x, y * (1 - 1e-6)) ?? 0) + 0.05));
    }
    doubleBottom.add(line(pts, 0xcfe3f7));
  }
}
scene.add(doubleBottom);

// --- Level 2: the structures that run up through the decks ---
const structures = new THREE.Group();
const observedStructures = new THREE.Group();
{
  const colors = { casing: 0xd9534f, hatch: 0x5cb85c, stair: 0xd66fd6, crew: 0x4fc3d9, lift: 0x9b6fe0, flue: 0x5a5148 };
  const shaded = (g, color, opacity = 0.6, group = structures) => {
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color, transparent: true, opacity, roughness: 0.8, side: THREE.DoubleSide, depthWrite: opacity > 0.9 }));
    group.add(m, new THREE.LineSegments(new THREE.EdgesGeometry(g, 20), new THREE.LineBasicMaterial({ color })));
    return m;
  };
  // Casings: walls running straight from each footprint to the one above.
  for (const c of S.structures.casings) {
    for (const { z0, z1, a, b } of casingLofts(c)) {
      const ring = (r, z) => [P(r.x0, -r.hb, z), P(r.x1, -r.hb, z), P(r.x1, r.hb, z), P(r.x0, r.hb, z)];
      const v = [...ring(a, z0), ...ring(b, z1)], idx = [];
      for (let k = 0; k < 4; k++) { const n = (k + 1) % 4; idx.push(k, n, 4 + n, k, 4 + n, 4 + k); }
      const g = new THREE.BufferGeometry().setFromPoints(v);
      g.setIndex(idx);
      g.computeVertexNormals();
      shaded(g, colors.casing, 0.35);
    }
  }
  // The flues inside them: a trunk down from the funnel, and a leg up from
  // each end of each boiler room. A leg is its outline as marked on the
  // profile, and as wide across the ship as the plan of the boiler rooms has
  // it: narrow where it joins the trunk, fanning out to take in every boiler
  // of its row at the foot (`across`: half-breadth at two heights).
  for (const f of S.structures.flues) {
    const c = S.structures.casings.find((k) => k.id === f.casing);
    const duct = (outline, half) => {
      // The outline in the centreplane, swept out to `half(z)` either side.
      const flat = outline.map(([x, z]) => new THREE.Vector2(x, z)), n = outline.length;
      const tris = THREE.ShapeUtils.triangulateShape(flat, []);
      const v = [...outline.map(([x, z]) => P(x, half(z), z)), ...outline.map(([x, z]) => P(x, -half(z), z))], idx = [];
      for (const [a, b, d] of tris) idx.push(a, b, d, n + a, n + d, n + b);
      for (let k = 0; k < n; k++) { const m = (k + 1) % n; idx.push(k, m, n + m, k, n + m, n + k); }
      const g = new THREE.BufferGeometry().setFromPoints(v);
      g.setIndex(idx);
      g.computeVertexNormals();
      shaded(g, colors.flue, 0.95);
    };
    const collar = f.casing === 'uptake 3' ? FLUE_COLLAR : null, top = collar ? collar.z[1] : f.bottom;
    duct([[f.trunk[0], top], [f.trunk[1], top], [f.trunk[1], casingTop(c)], [f.trunk[0], casingTop(c)]], () => f.trunkHalf);
    if (collar) duct([[collar.x[0], collar.z[0]], [collar.x[1], collar.z[0]], [collar.x[1], collar.z[1]], [collar.x[0], collar.z[1]]], () => FLUE_BOX.half);
    // The legs and the box they join: built from the outlines drawn on the
    // elevation and the plan (src/ship/flueSolids.js). A leg is a duct in a
    // few straight lengths, a four-cornered ring at each of its corners, from
    // its foot to the box's side; one to port and one to starboard.
    const pipe = (rings, side) => {
      // A pipe: its four faces from ring to ring, and a cap at each end.
      const v = [], idx = [];
      for (const ring of rings) for (const [x, y, z] of ring) v.push(P(x, side * y, z));
      for (let i = 0; i + 1 < rings.length; i++) for (let k = 0; k < 4; k++) { const a = 4 * i + k, b = 4 * i + ((k + 1) % 4); idx.push(a, b, b + 4, a, b + 4, a + 4); }
      const e = 4 * (rings.length - 1);
      idx.push(0, 1, 2, 0, 2, 3, e, e + 2, e + 1, e, e + 3, e + 2);
      const g = new THREE.BufferGeometry().setFromPoints(v);
      g.setIndex(idx);
      g.computeVertexNormals();
      shaded(g, colors.flue, 0.95);
    };
    const solid = FLUES[f.casing];
    for (const rings of solid.legs) { pipe(rings, 1); pipe(rings, -1); }
    // The hood each leg starts from, standing on the outermost boiler.
    for (const [xa, xb, yi, yo, zb, zt] of solid.hoods) {
      for (const side of [1, -1]) {
        const g = new THREE.BoxGeometry(xb - xa, zt - zb, yo - yi);
        shaded(g, colors.flue, 0.95).position.copy(P((xa + xb) / 2, (side * (yi + yo)) / 2, (zb + zt) / 2));
        structures.children.at(-1).position.copy(P((xa + xb) / 2, (side * (yi + yo)) / 2, (zb + zt) / 2));
      }
    }
    // The box under the funnel that the legs run into from either side.
    for (const piece of solid.box) duct(piece, () => FLUE_BOX.half);
  }
  // Hatches, stairs and lifts. A spiral stair is a round shaft.
  for (const s of solids().filter((k) => k.kind !== 'casing')) {
    const color = s.class === 'crew' ? colors.crew : colors[s.kind];
    const g = s.radius ? new THREE.CylinderGeometry(s.radius, s.radius, s.z1 - s.z0, 20) : new THREE.BoxGeometry(s.x1 - s.x0, s.z1 - s.z0, s.y1 - s.y0);
    const group = structures;
    const mesh = shaded(g, color, 0.6, group);
    mesh.name = s.id;
    mesh.userData.structureId = s.id;
    mesh.position.copy(P((s.x0 + s.x1) / 2, (s.y0 + s.y1) / 2, (s.z0 + s.z1) / 2));
    const edge = group.children.at(-1);
    edge.userData.structureId = s.id;
    edge.position.copy(P((s.x0 + s.x1) / 2, (s.y0 + s.y1) / 2, (s.z0 + s.z1) / 2));
  }
  // Funnels: an elliptical tube leaning aft, its top cut square to the tube.
  const buff = new THREE.MeshStandardMaterial({ color: 0xc98a3c, roughness: 0.6, side: THREE.DoubleSide });
  const black = new THREE.MeshStandardMaterial({ color: 0x101012, roughness: 0.7, side: THREE.DoubleSide });
  for (const f of funnels()) {
    const h = f.z1 - f.z0, split = 0.78; // the top fifth or so is black
    const part = (t0, t1, mat) => {
      const g = new THREE.CylinderGeometry(1, 1, 1, 40, 1, true);
      const p = g.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const t = p.getY(i) > 0 ? t1 : t0, along = p.getX(i) * f.a;
        // Height: up the tube, plus the tilt of a cut square to it (none at the base).
        const up = h * t + along * f.rake * t;
        p.setXYZ(i, along - f.rake * h * t, up, p.getZ(i) * f.b);
      }
      g.computeVertexNormals();
      const m = new THREE.Mesh(g, mat);
      m.position.copy(P(f.x, 0, f.z0));
      structures.add(m);
    };
    part(0, split, buff);
    part(split, 1, black);
  }
  // Masts.
  const M = S.structures.masts, wood = new THREE.MeshStandardMaterial({ color: 0x8a6a40, roughness: 0.7 });
  for (const { x, from } of M.at) {
    const z0 = deckZ(from, x), h = M.topZ - z0;
    const g = new THREE.CylinderGeometry(0.2, 0.45, h, 12);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) - M.rake * (p.getY(i) + h / 2));
    const m = new THREE.Mesh(g, wood);
    m.position.copy(P(x, 0, z0 + h / 2));
    structures.add(m);
  }
}
scene.add(structures);

// Load waterline.
const water = new THREE.Mesh(
  new THREE.PlaneGeometry(S.lengthOA + 60, S.beam + 50),
  new THREE.MeshBasicMaterial({ color: 0x2f7fb8, transparent: true, opacity: 0.28, side: THREE.DoubleSide, depthWrite: false }),
);
water.rotation.x = -Math.PI / 2;
scene.add(water);

// --- Evidence from the 1911 plates, as measured (not adjusted to fit) ---
const ev = new THREE.Group();
const dots = (points, color, size = 0.9) => {
  const m = new THREE.Points(new THREE.BufferGeometry().setFromPoints(points), new THREE.PointsMaterial({ color, size, sizeAttenuation: true }));
  ev.add(m);
};
for (const [deck, o] of Object.entries(evidence.deckOutlines)) {
  const name = deck.toUpperCase(), pts = [];
  // Drawn at the height that plan's outline shows the hull (at the stern that
  // is not always the deck's own floor: see tools/outline-evidence.mjs).
  for (const [x, y] of o.halfBreadth) for (const side of [1, -1]) pts.push(P(x, side * y, outlineLevel(name, x)));
  dots(pts, 0xff8a3d);
}
dots([...evidence.stem, ...evidence.counter].map(([x, z]) => P(x, 0, z)), 0xff8a3d);
dots(evidence.midship.flatMap(([y, z]) => [P(S.lengthBP / 2, y, z), P(S.lengthBP / 2, -y, z)]), 0x4fd6e0);
ev.visible = false;
scene.add(ev);

const referenceModel = new THREE.Group();
referenceModel.add(fittings, doubleBottom, structures, ev, water);
const outlines = new THREE.Group();
scene.add(hull, bulkheads, deckLines, outlines);
const decks=deckLayer(scene,P);
const params=new URLSearchParams(location.search);
const focusSelect=document.getElementById('focus'), drawingLink=document.getElementById('drawing');
let loadedRevision,loadedTurbine,loadedStairs;
function inspectFeatures(observations,wallResults,models=[]){
  const byId=new Map(observations.map(o=>[o.id,o.feature]));
  const linked=document.getElementById('linked');
  const groups=wallResults.filter(w=>!w.issue).map(w=>new Set(w.members.map(m=>byId.get(m.id))));
  const names=[...new Set([bladeName,...outlines.children.map(c=>c.name)])].sort((a,b)=>a.localeCompare(b,undefined,{numeric:true}));
  focusSelect.replaceChildren(new Option('Whole ship',''),...names.map(n=>new Option(n,n)));
  const requested=params.get('feature');
  focusSelect.value=names.includes(requested)?requested:'';
  function inspect(){
    const feature=focusSelect.value;
    if(feature)decks.selector.value='';
    const single=decks.display(feature);
    const level=single?decks.selector.value:'F';
    const station=({lowerOrlop:230.6,orlop:58})[level]??164.7;
    document.getElementById('bay-link').href='/bays.html?deck='+(single?level:'A')+'&x='+station;
    document.getElementById('section-link').href='/deck-fit.html?review=envelope&view=section&sheet='+level+'&x='+station;
    const neighbours=new Set();
    for(const group of groups)if(group.has(feature))for(const name of group)if(name!==feature)neighbours.add(name);
    document.getElementById('linked-control').hidden=!neighbours.size;
    document.getElementById('linked-names').textContent=[...neighbours].join(', ');
    const visible=name=>!feature||name===feature||feature===reviews['stern-tunnels'].title&&name===accessName||feature==='No. 5 hatch'&&name===accessName||feature===routeName&&name==='engineer bow stairs'||(linked.checked&&neighbours.has(name));
    const bounds=new THREE.Box3();
    for(const group of [outlines,observedStructures,bulkheads]){
      group.visible=true;
      for(const child of group.children){
        child.visible=visible(child.name)&&(!child.userData.replaced||!decks.layer.visible);
        if(child.visible && feature)bounds.expandByObject(child);
      }
    }
    hull.visible=!feature||feature===bladeName;
    deckLines.visible=!feature&&!decks.layer.visible;
    outlines.visible=!!feature||!decks.layer.visible;
    if(feature&&decks.layer.visible)for(const child of decks.layer.children)if(child.visible)bounds.expandByObject(child);
    if(single){
      hull.visible=bulkheads.visible=observedStructures.visible=false;
      for(const child of decks.layer.children)if(child.visible)bounds.expandByObject(child);
    }
    if(feature===bladeName)bounds.expandByObject(blade);
    const query=new URLSearchParams();
    const matches=observations.filter(o=>!o.hold&&!o.pendingMirror&&o.feature===feature);
    const d=single?level:matches.find(o=>o.deck===params.get('deck'))?.deck??matches[0]?.deck??params.get('deck');
    if(d)query.set('deck',d);
    if(feature)query.set('feature',feature);
    drawingLink.href='/alignment.html?'+query;
    drawingLink.textContent=feature||single?'View on '+d+' ↗':'Drawings ↗';
    const stairKey=Object.keys(stairNames).find(k=>feature===stairFeature(k));
    const model=models.find(m=>m.replaces.includes(feature)||reviews[m.id].title===feature);
    if(feature===electricName){
      drawingLink.href='/alignment.html?deck=tankTop&stairs=electric-bay';
      drawingLink.textContent='Tank top drawing ↗';
    }else if(model?.id==='stern-tunnels'){
      drawingLink.href='/deck-fit.html?review=tunnel-limits';
      drawingLink.textContent='Tunnel readings ↗';
    }else if(feature===accessName||feature==='No. 5 hatch'){
      drawingLink.href='/deck-fit.html?review=hatch-limits&check='+(feature===accessName?'swing':'foreFace');
      drawingLink.textContent='Review access ↗';
    }else if(feature?.endsWith('roof section')){
      drawingLink.href='/deck-fit.html?review=f-edges&check='+(feature.includes('3–4')?'gLeft':'eLeft');
      drawingLink.textContent='Roof measurements ↗';
    }else if(feature===bladeName){
      drawingLink.href='/stern.html?check=blade';
      drawingLink.textContent='Review rudder ↗';
    }else if(model){
      drawingLink.href='/index.html?review='+model.id+(model.replaces.length?'&check=h'+feature.split(' ')[1]:'');
      drawingLink.textContent='Review '+reviews[model.id].number+' ↗';
    }else if(feature===routeName||feature==='engineer bow stairs'){
      drawingLink.href='/index.html?review=firemen';
      drawingLink.textContent='Review passage ↗';
    }else if(stairKey){
      const aft=aftChecks.find(c=>c.core===stairKey);
      drawingLink.href=aft?'/index.html?review=aft-stairs&check='+aft.id:'/index.html?review=stairs&check='+stairKey+'.A';
      drawingLink.textContent='Review stairs ↗';
    }
    if(!bounds.isEmpty()){
      const size=bounds.getSize(new THREE.Vector3());
      bounds.getCenter(controls.target);
      const length=single?Math.max(60,size.x*1.63/camera.aspect,size.z*2.2):Math.max(8,size.length()*1.85);
      const direction=single?new THREE.Vector3(0,1,.24):feature===bladeName?new THREE.Vector3(-.28,.07,1):new THREE.Vector3(.46,.42,1);
      camera.position.copy(controls.target).addScaledVector(direction.normalize(),length);
      camera.near=Math.min(1,length/100);
    }else{
      controls.target.set(0,4,0);
      camera.position.set(83,76,Math.max(205,414/camera.aspect));
      camera.near=1;
    }
    camera.updateProjectionMatrix();
    controls.update();
  }
  linked.onchange=focusSelect.onchange=inspect;
  decks.selector.onchange=()=>{focusSelect.value='';inspect();};
  inspect();
}
async function loadDrawingOutlines() {
  const response = await fetch('/api/alignment');
  if (!response.ok) throw Error('Drawing observations unavailable');
  const {revision, plans, observations, sharedWalls, excludedSkeleton = []} = await response.json();
  const receipt=await fetch('/api/review-draft/turbine').then(r=>r.ok?r.json():null).catch(()=>null);
  const accepted=receipt?.revision===revision&&receipt.status==='approved'?receipt.version:null;
  const readStair=async unit=>{
    const r=await fetch('/api/review-draft/'+unit).then(r=>r.ok?r.json():null).catch(()=>null);
    return r?.revision===revision&&r.status==='approved'?r:null;
  };
  const [stairs,aft,fire,deckReceipt,...records]=await Promise.all(['stairs','aft-stairs','firemen','envelope',...reviewIds].map(readStair));
  const approved=Object.fromEntries(reviewIds.flatMap((id,i)=>records[i]?[[id,records[i].edits]]:[]));
  const aftActive=aft&&stairs&&aft.parentVersion===stairs.version;
  const fireActive=aftActive&&fire&&fire.parentVersion===aft.version;
  const stairVersion=[deckReceipt?.promoted?deckReceipt.version:null,stairs?.version,aftActive?aft.version:null,fireActive?fire.version:null,...records.map(r=>r?.version)].join('/');
  if(loadedRevision===revision&&loadedTurbine===accepted&&loadedStairs===stairVersion)return;
  const state={revision,plans,observations,sharedWalls};
  const solved=applyEnvelope(fullAlignment(state,stairs?.edits,aftActive?aft.edits:null,fireActive?fire.edits:null,approved),state,deckReceipt);
  const published=solved.structuralReadings?.envelope;
  decks.load(!!published);
  if(loadedRevision==null&&published&&Object.hasOwn(published.decks,params.get('floor')))decks.selector.value=params.get('floor');
  if(loadedStairs!==stairVersion)buildBulkheads(solved.fire);
  loadedStairs=stairVersion;
  let turbine;
  if(accepted){
    turbine=turbineBay(reviewBay({plans,observations,sharedWalls}),plans);
    for(const row of turbine.rows)turbine.turbine.apply(row,receipt.edits[row.deck]);
  }
  loadedTurbine=accepted;
  const excluded = new Set(excludedSkeleton);
  if(solved.structuralReadings?.access)excluded.add('No. 5');
  if(solved.structuralReadings?.tunnelScope)excluded.add('No. 6');
  for(const child of structures.children){
    if(child.userData.structureId)child.visible=!excluded.has(child.userData.structureId);
  }
  const {geometry, errors, consensus, diagnostics, wallResults} = solved;
  if(loadedRevision!=null){
    params.set('feature',focusSelect.value);
    for(const g of [outlines,observedStructures]){
      for(const child of g.children){child.geometry.dispose();child.material.dispose();}
      g.clear();
    }
  }
  loadedRevision=revision;
  const thr = diagnostics.summary.outlierThreshold;
  const deckName = (d) => d.replace(/^nara-([abc])$/, (_, x) => x.toUpperCase()).replace(/^nara-/, '');
  function drawingHeight(d,x){
    const deck=deckName(d);
    const z=currentFrame.level(deck==='lowerOrlop'?'lower orlop':deck,x);
    // Marks just beyond a lower-orlop flat use its level without extending the deck.
    return z===null && deck==='lowerOrlop' ? deckZ('G',x)-S.flats.find(f=>f.deck==='lower orlop').belowG : z;
  }
  for (const o of observations) {
    if(!geometry[o.id]||solved.structuralReadings?.tunnelScope&&o.deck==='orlop'&&o.feature==='No. 6 hatch')continue;
    if(turbine&&o.feature==='turbine casing'&&turbine.rows.some(r=>r.deck===o.deck))continue;
    if(o.origin==='Control trace' && (o.straight || /^keel line$|perpendicular|^centre line$/i.test(o.feature)))continue;
    if(o.center && o.origin?.startsWith('research/'))continue;
    const p = plans[o.deck], points = [];
    const vertices = contour(o.kind,geometry[o.id]);
    const closed = o.kind === 'circle' || o.kind === 'box';
    for (const [a,b] of closed ? [...vertices,vertices[0]] : vertices) {
      if (p.plane === 'profile') points.push(P(a, 0, b));
      else if (p.plane === 'section') {
        const station = /^station ([0-9.]+)$/.exec(o.feature);
        if (o.deck === 'bodyPlan' && !station) continue;
        points.push(P(station ? (Number(station[1])-1)*STATION_SPACING : S.lengthBP/2, a, b));
      } else if (p.plane === 'deck') {
        const z=drawingHeight(o.deck,a);
        if (Number.isFinite(z)) points.push(P(a,b,z));
      }
    }
    if(points.length===1 && o.kind==='point'){
      const center=points[0],r=.15;
      points.push(...[new THREE.Vector3(r,0,0),new THREE.Vector3(0,r,0),new THREE.Vector3(0,0,r)]
        .flatMap(v=>[center.clone().add(v),center.clone().sub(v),center]));
    }
    if (points.length < 2) continue;
    const isOutlier = (errors[o.id] ?? 0) > thr;
    const color = isOutlier ? 0xe74c3c : o.feature.startsWith('bulkhead ') ? 0xffd866 : 0x79c8bd;
    const trace = line(points, color, isOutlier ? 0.95 : 0.85);
    trace.userData.deck=o.deck;
    trace.name = o.feature;
    trace.userData.sighting = o.id;
    outlines.add(trace);
  }
  if(turbine)for(const g of turbine.geometry){
    const trace=line(g.opening.map(p=>P(...p)),0xffc170,.95);
    trace.name='turbine casing';trace.userData.deck=g.deck;outlines.add(trace);
    for(const [faces,color,opacity] of [[[...g.plates,...g.walls,...g.tank],0x64d4bb,.32],[g.platform,0x3daaff,.95]]){
      if(!faces.length)continue;
      const surface=new THREE.BufferGeometry().setFromPoints(faces.flat().map(p=>P(...p)));
      surface.computeVertexNormals();
      const mesh=new THREE.Mesh(surface,new THREE.MeshStandardMaterial({
        color,transparent:true,opacity,depthWrite:false,side:THREE.DoubleSide
      }));
      mesh.name='turbine casing';
      observedStructures.add(mesh);
    }
  }
  // The accepted well has different widths at each level and a step under D.
  // Show it only while its solved endpoints still share the approved stations.
  const bounds=consensus[engineRoom.opening]?.perDeck;
  const ends=[engineRoom.aft,engineRoom.forward].map(id=>S.bulkheads.find(b=>b.id===id)?.x);
  const levels=engineRoom.levels.map(deck=>{
    const b=bounds?.[deck];
    if(!b?.x||!b?.y)return null;
    const {x:[x0,x1],y:[y0,y1]}=b;
    return {deck,x0,x1,y0,y1,ends};
  });
  if(levels.every(r=>r&&r.x1===ends[1]&&(r.deck===engineRoom.shoulder||r.x0===ends[0]))){
    for(const g of buildBay(levels,engineRoom.shoulder)){
      const surface=new THREE.BufferGeometry().setFromPoints([...g.plates,...g.walls].flat().map(p=>P(...p)));
      surface.computeVertexNormals();
      const mesh=new THREE.Mesh(surface,new THREE.MeshStandardMaterial({
        color:0x64d4bb,transparent:true,opacity:.32,depthWrite:false,side:THREE.DoubleSide
      }));
      mesh.name=engineRoom.opening;
      observedStructures.add(mesh);
    }
  }
  // Only full, tied deck observations establish the vertical span of a solid.
  const consensusMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.27, depthWrite: false, roughness: 0.6, side: THREE.DoubleSide });
  let consensusCount = 0;
  for (const c of Object.values(consensus ?? {})) {
    if(solved.structures?.some(m=>m.replaces.includes(c.feature)))continue;
    if(solved.fire&&c.feature==='engineer bow stairs')continue;
    if (c.footprintDecks.length < 2 || (aftActive && c.feature===stairFeature('aftGrand'))) continue;
    const deckZs = [];
    const xMid = c.kind === 'box' && c.x ? (c.x[0] + c.x[1]) / 2 : c.x;
    if (!Number.isFinite(xMid)) continue;
    for (const d of c.footprintDecks) {
      if (plans[d]?.plane !== 'deck') continue;
      const z = drawingHeight(d,xMid);
      if (Number.isFinite(z)) deckZs.push(z);
    }
    if (deckZs.length < 2) continue;
    const z0 = Math.min(...deckZs), z1 = Math.max(...deckZs);
    if (z1 - z0 < 0.5) continue;
    if (c.kind === 'box' && c.x && c.halfBreadth > 0.05) {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(c.x[1] - c.x[0], z1 - z0, c.halfBreadth * 2), consensusMat);
      mesh.position.copy(P(xMid, c.yCenter ?? 0, (z0 + z1) / 2));
      mesh.name = c.feature;
      observedStructures.add(mesh);
      consensusCount++;
    } else if (c.kind === 'circle' && c.radius > 0.05 && Number.isFinite(c.y)) {
      const mesh = new THREE.Mesh(new THREE.CylinderGeometry(c.radius, c.radius, z1 - z0, 80), consensusMat);
      mesh.position.copy(P(xMid, c.y, (z0 + z1) / 2));
      mesh.name = c.feature;
      observedStructures.add(mesh);
      consensusCount++;
    }
  }
  const electric=solved.structuralReadings?.electric;
  if(electric){
    const trace=(ps,color)=>{
      const t=line(ps.map(p=>P(...p)),color,.92);
      t.name=electricName;t.userData.deck='tankTop';outlines.add(t);
    };
    for(const bed of electric.beds){
      const {ring,base,top}=bed;
      const shape=new THREE.Shape(ring.map(p=>new THREE.Vector2(...p)));
      const g=new THREE.ExtrudeGeometry(shape,{depth:top-base,bevelEnabled:false});
      g.translate(0,0,base).rotateX(-Math.PI/2).translate(...P(0,0,0).toArray());
      const m=new THREE.Mesh(g,new THREE.MeshStandardMaterial({color:0x439d99,roughness:.64}));
      m.name=electricName;m.userData={deck:'tankTop',generator:bed.number};observedStructures.add(m);
      trace([...ring,ring[0]].map(p=>[...p,top]),0x92ffe0);
    }
    const {boundary,z,shelf,N,edge}=electric;
    for(const h of [z,shelf])trace(boundary.map(p=>[...p,h]),0xffca74);
    for(const p of boundary)trace([[...p,z],[...p,shelf]],0xffca74);
    trace([[N,edge,z],[N,-edge,z]],0xb5cadd);
    for(const l of electric.tanks)trace(l.map(p=>[...p,z]),0x82acd6);
  }
  const room=solved.structuralReadings?.access;
  if(room){
    const place=(shape,color,opacity)=>{
      const mesh=new THREE.Mesh(shape,new THREE.MeshStandardMaterial({
        color,transparent:opacity<1,opacity,depthWrite:opacity===1,side:THREE.DoubleSide
      }));
      mesh.name=accessName;mesh.userData.deck='orlop';observedStructures.add(mesh);
      return mesh;
    };
    for(const section of room.sections){
      const shape=new THREE.BufferGeometry().setFromPoints(section.map(p=>P(...p)));
      const idx=[0,2,1,0,3,2,4,5,6,4,6,7];
      for(let i=0;i<4;i++){const j=(i+1)%4;idx.push(i,j,j+4,i,j+4,i+4);}
      shape.setIndex(idx);shape.computeVertexNormals();
      place(shape,0x69b7c5,.36);
    }
    for(const d of room.doors){
      const g=new THREE.BufferGeometry().setFromPoints(d.leaf.map(p=>P(...p)));
      g.setIndex([0,1,2,0,2,3]);g.computeVertexNormals();
      place(g,0xffbd55,1);
    }
    for(const l of accessLines(room,'orlop')){
      const trace=line(l.points.map(p=>P(...p,currentFrame.level('orlop',p[0])+.01)),l.door||l.arc?0xffce75:0x7de6d7,.95);
      trace.name=accessName;trace.userData.deck='orlop';outlines.add(trace);
    }
  }
  for(const roof of solved.structuralReadings?.roofs??[]){
    const section=line(roof.path.map(([x,z])=>P(x,0,z)),0xffaf59);
    section.name=roof.name;section.userData.deck='F';outlines.add(section);
  }
  for(const unit of solved.units??[]){
    const name=stairFeature(unit.core);
    function detail(g,color){
      g.rotateX(-Math.PI/2).translate(...P(0,0,0).toArray());
      const m=new THREE.Mesh(g,new THREE.MeshStandardMaterial({color,side:THREE.DoubleSide}));
      m.name=name;observedStructures.add(m);
    }
    for(const r of unit.rises){
      for(const t of pieces(r))detail(plate(t.polygon,t.z,t.base),t.flight?0xe1ac6c:0x54c6af);
      rails(r,g=>detail(g,0xd2ab67));
      for(const f of r.flights){
        const path=line([P(...f.start,f.lo),P(...f.finish,f.hi)],0xffc171,.85);
        path.name=name;path.userData.deck=r.d;outlines.add(path);
      }
    }
  }
  if(solved.fire){
    const u=solved.fire;
    const path=line([P(u.entry,0,u.floor),P(u.B,0,u.floor)],0x61dbc1,.85);
    path.name=routeName;outlines.add(path);
    fireParts(u,(g,kind,side)=>{
      g.rotateX(-Math.PI/2).translate(...P(0,0,0).toArray());
      const opacity=({wall:.23,roof:.21,base:.2,edge:.35})[kind]??1;
      const m=new THREE.Mesh(g,new THREE.MeshStandardMaterial({color:fireColors[kind],side:THREE.DoubleSide,
        transparent:opacity<1,opacity,depthWrite:opacity===1}));
      m.name=side?'engineer bow stairs':routeName;
      observedStructures.add(m);
    });
  }
  for(const model of solved.structures??[]){
    const name=key=>model.kind==='cargo'?'No. '+key[1]+' hatch':reviews[model.id].title;
    if(model.skin){
      const faces=model.skin.flatMap(([a,b,c,d])=>[a,b,c,c,d,a]);
      const g=new THREE.BufferGeometry().setFromPoints(faces.map(p=>P(...p)));
      const mesh=new THREE.Mesh(g,new THREE.MeshBasicMaterial({color:0x78c9e5,transparent:true,opacity:.22,side:THREE.DoubleSide,depthWrite:false}));
      mesh.name=name();mesh.userData.replaced=true;mesh.userData.deck='orlop';observedStructures.add(mesh);
      for(const run of model.runs.slice(0,2)){
        const trace=line(run.map(([x,z])=>P(x,0,z)),0x83dbef,.96);
        trace.name=name();trace.userData.deck='orlop';outlines.add(trace);
      }
    }
    structureParts(model,(g,kind,key,d)=>{
      g.rotateX(-Math.PI/2).translate(...P(0,0,0).toArray());
      const [color,opacity]=materials[kind];
      const m=new THREE.Mesh(g,new THREE.MeshStandardMaterial({color,opacity,transparent:opacity<1,depthWrite:opacity>.9,side:THREE.DoubleSide}));
      m.name=name(key);m.userData.deck=d;observedStructures.add(m);
    });
    for(const l of model.lines){
      if(l.type==='step'||l.type==='over'||l.d==='profile')continue;
      const trace=line(l.points.map(([x,y])=>P(x,y,l.d==='tankTop'?tankTopZ(x,y):drawingHeight(l.d,x))),0xeabb73,.8);
      trace.name=name(l.key);trace.userData.deck=l.d;outlines.add(trace);
    }
  }
  for(const m of observedStructures.children){
    if(/^(engine casing|turbine casing|uptake [123]|bow elevator|stern elevator)$/.test(m.name))m.userData.replaced=true;
  }
  inspectFeatures(observations,wallResults,solved.structures);
  const s = diagnostics?.summary;
  if (s) {
    document.getElementById('outline-status').textContent =
      published?`Revision ${revision} · ${Object.keys(published.decks).length} levels · gold edges mark openings`:`Revision ${revision} · ${consensusCount} shared solids · ${s.outlierCount} pre-registration differences >${s.outlierThreshold} m in red`;
  }
}
function refreshDrawings(){
  loadDrawingOutlines().catch(error=>{document.getElementById('outline-status').textContent=error.message;});
}
refreshDrawings();
window.addEventListener('focus',refreshDrawings);
scene.add(referenceModel, observedStructures);
const referenceToggle = document.getElementById('reference-model');
function showReference() {
  referenceModel.visible = referenceToggle.checked;
  document.getElementById('reference-info').hidden = !referenceModel.visible;
}
referenceToggle.addEventListener('change', showReference);
showReference();

// --- Readout ---
const h = hydrostatics();
const counts = { documented: 0, inferred: 0, invented: 0 };
for (const [tier] of Object.values(PROVENANCE)) counts[tier]++;
const fmt = (v, unit) => (unit === 'm' ? v.toFixed(2) : Math.round(v).toLocaleString());
const records = checkAgainstRecords()
  .map((r) => `  <span class="${r.ok ? 'doc' : 'inv'}">${r.ok ? 'ok' : 'NO'}</span> ${r.name.padEnd(37)} ${fmt(r.model, r.unit).padStart(7)} / ${fmt(r.record, r.unit).padStart(7)} ${r.unit}`)
  .join('\n');
document.getElementById('stats').innerHTML =
  `\nlength overall ${S.lengthOA.toFixed(2)} m   between perpendiculars ${S.lengthBP.toFixed(2)} m\n` +
  `beam ${S.beam.toFixed(2)} m   load draft ${S.draft.toFixed(2)} m\n\n` +
  `this hull / Harland &amp; Wolff's figures\n${records}\n` +
  `block ${h.cb.toFixed(3)}   midship ${h.cm.toFixed(3)}   prismatic ${h.cp.toFixed(3)}   waterplane ${h.cwp.toFixed(3)}\n\n` +
  `where the numbers come from:\n  <span class="doc">${counts.documented} documented</span>   <span class="inf">${counts.inferred} inferred</span>   <span class="inv">${counts.invented} invented</span>\n` +
  `E shows the plate evidence: <span style="color:#ff8a3d">deck outlines, stem</span>, <span style="color:#4fd6e0">midship section</span>`;

// --- Input and loop ---
// The hull starts see-through, so what stands inside it can be seen.
let seeThrough = false;
function setSeeThrough(on) {
  seeThrough = on;
  hullMat.transparent = on;
  hullMat.opacity = on ? 0.22 : 1;
  hullMat.depthWrite = !on;
  hullMat.needsUpdate = true;
}
setSeeThrough(true);
window.addEventListener('keydown', (e) => {
  if(!e.ctrlKey&&!e.metaKey&&!e.altKey&&['KeyQ','KeyA'].includes(e.code)&&decks.layer.children.length){
    const s=decks.selector,last=s.options.length-2;
    e.preventDefault();
    s.selectedIndex=s.selectedIndex<1||s.selectedIndex>last?(e.code==='KeyQ'?last:1):
      THREE.MathUtils.clamp(s.selectedIndex+(e.code==='KeyQ'?-1:1),1,last);
    s.onchange();return;
  }
  if(e.target===focusSelect)return;
  if (e.code === 'KeyS') {
    observedStructures.visible = !observedStructures.visible;
    structures.visible = observedStructures.visible;
  }
  if (e.code === 'KeyO') outlines.visible = !outlines.visible;
  if (e.code === 'KeyW') water.visible = !water.visible;
  if (e.code === 'KeyB') bulkheads.visible = !bulkheads.visible;
  if (e.code === 'KeyD') deckLines.visible = !deckLines.visible;
  if (e.code === 'KeyE') ev.visible = !ev.visible;
  if (e.code === 'KeyT') doubleBottom.visible = !doubleBottom.visible;
  if (e.code === 'KeyX') setSeeThrough(!seeThrough);
});
function resize() {
  if (!(window.innerWidth > 0 && window.innerHeight > 0)) return;
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
}
window.addEventListener('resize', resize);
resize();
renderer.setAnimationLoop(() => {
  controls.update();
  renderer.render(scene, camera);
});
window.__ship = { decks, blade, outlines, observedStructures, referenceModel, scene, camera, controls, hull, ev, water, bulkheads, deckLines, fittings, structures, doubleBottom, setSeeThrough };
