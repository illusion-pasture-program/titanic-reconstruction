import {auditSurfaces} from '../src/ship/surfaceFit.js';
import {compileBays,bayIndex} from '../src/ship/bays.js';
import survey from '../data/evidence/envelope.json' with {type:'json'};
import {approvedEnvelope} from '../alignment/envelope-source.mjs';
import {acceptedDecks,applyEnvelope,exportOpening} from '../alignment/published-envelope.mjs';
import {macroReceipt} from '../alignment/profile-datum.mjs';
import {approvedFire} from '../alignment/fire-source.mjs';
// Exports the Stage 2 compartment-reconciled inverse warp grids and true 3D
// structural boundaries (hull floor breadth, bulkheads, deck openings) for every
// deck plan and the NARA profile so Python CV tools can unwarp and extract
// interiors, doors, windows, and portholes in exact 3D ship coordinates.
//
//   node tools/export-reconcile-spec.mjs

import { existsSync,readFileSync,writeFileSync,renameSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { workspaceStore } from '../alignment/alignment-store.mjs';
import { reconciledMapping, scan } from '../alignment/network.mjs';
import {fullAlignment,hatchOpenings,currentFrame,mCut} from '../alignment/published-electric.mjs';
import {approvedStructures} from '../alignment/structure-source.mjs';
import {reviewedOpenings} from '../src/ship/structureModel.js';
import {approvedAft} from '../alignment/aft-source.mjs';
import {approvedStairs} from '../alignment/stair-source.mjs';
import { invert } from '../src/planWarp.js';
import { SHIP as S } from '../src/ship/shipDef.js';
import { halfBreadth, deckZ, hullTop, xAft, xFwd, PROFILE, X_STERN, X_BOW } from '../src/ship/hull.js';
import { bulkheadX, levelZ, bulkheadTop, deckOpenings, flatZ, flats, tankTopZ, tankTopHalfBreadth, doubleBottomExtent } from '../src/ship/structures.js';

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const OUT = join(ROOT, 'data', 'evidence', 'reconcile-spec.json');

const handler = workspaceStore(ROOT);
let raw = '';
await handler({ method: 'GET' }, { writeHead() {}, end(s) { raw = s; } });
const { revision, plans, observations, sharedWalls, excludedSkeleton=[] } = JSON.parse(raw);
const stairs=approvedStairs(ROOT);
const aft=stairs&&approvedAft(ROOT);
const fire=aft&&approvedFire(ROOT);
const decisions=approvedStructures(ROOT);
const approved=Object.fromEntries(Object.entries(decisions).map(([id,r])=>[id,r.edits]));
const state={revision,plans,observations,sharedWalls};
const original=fullAlignment(state,stairs?.edits,aft?.edits,fire?.edits,approved);
const solved=applyEnvelope(original,state,approvedEnvelope(ROOT));
const envelope=solved.structuralReadings?.envelope;
const ship=envelope?acceptedDecks():null;
const bays=ship&&compileBays(ship,survey);

const DECKS = ['boat', 'A', 'B', 'C', 'D', 'E', 'F', 'G', 'orlop', 'lowerOrlop', 'tankTop'];

// Sample inverse warp grid (ship [X, Y] -> source image pixels [px, py]) for fast cv2.remap
function buildInverseGrid(deck, plan, forwardFn, x0, x1, y0, y1, nx = 140, ny = 28) {
  const fit = { map: forwardFn };
  const mapX = [];
  const mapY = [];
  for (let j = 0; j < ny; j++) {
    const Y = y1 - (j / (ny - 1)) * (y1 - y0); // top (port +y or high z) to bottom (stbd -y or low z)
    const rowX = [];
    const rowY = [];
    for (let i = 0; i < nx; i++) {
      const X = x0 + (i / (nx - 1)) * (x1 - x0);
      const [sx, sy] = invert(fit, X, Y);
      // Convert initial-sheet metres (sx, sy) to pixel coords in the rectified plan image
      const px = (sx - plan.x0) * plan.pxPerM;
      const py = (plan.yTop - sy) * plan.pxPerM;
      rowX.push(Math.round(px * 100) / 100);
      rowY.push(Math.round(py * 100) / 100);
    }
    mapX.push(rowX);
    mapY.push(rowY);
  }
  return { x0, x1, y0, y1, nx, ny, mapX, mapY };
}

function deckHullBoundary(deck, xMin, xMax, step = 1.0) {
  const samples = [];
  const floor=ship?.floors.find(f=>f.d===deck);
  const deckKey = deck === 'lowerOrlop' ? 'lower orlop' : deck;
  for (let x = xMin; x <= xMax + 1e-6; x += step) {
    let hb = 0;
    let z = null;
    if(floor){
      const t=floor.strips.find(t=>x>=t.a&&x<=t.b);
      if(t){hb=t.width(x);z=t.z(x);}
    }else if (deck === 'tankTop') {
      if (x >= doubleBottomExtent.x0 && x <= doubleBottomExtent.x1) {
        z = tankTopZ(x);
        hb = tankTopHalfBreadth(x);
      }
    } else if (deck === 'orlop' || deck === 'lowerOrlop') {
      z = currentFrame.level(deckKey, x);
      if (z !== null) hb = halfBreadth(x, z);
    } else if (deck === 'boat' || deck === 'A') {
      // Superstructure decks: span the bridge deck length, width capped to hull at B deck
      if (x >= PROFILE.bridgeStart && x <= PROFILE.bridgeEnd) {
        z = deckZ(deck, x);
        hb = halfBreadth(x, deckZ('B', x));
      }
    } else if (deck === 'B') {
      // B deck exists on poop, bridge deck, and forecastle (not in the open well decks)
      const onB = x <= PROFILE.poopEnd || (x >= PROFILE.bridgeStart && x <= PROFILE.bridgeEnd) || x >= PROFILE.fcStart;
      if (onB) {
        z = deckZ('B', x);
        hb = halfBreadth(x, z);
      }
    } else {
      z = deckZ(deck, x);
      if (z !== null && z <= hullTop(x) + 0.25 && x >= xAft(z) && x <= xFwd(z)) {
        hb = halfBreadth(x, z);
      }
    }
    samples.push([Math.round(x * 100) / 100, Math.round(hb * 1000) / 1000, z !== null ? Math.round(z * 1000) / 1000 : null]);
  }
  return samples;
}

function deckBulkheads(deck) {
  const deckKey = deck === 'lowerOrlop' ? 'lower orlop' : deck;
  const order = Object.keys(S.decks);
  const idx = order.indexOf(deck);
  const out = [];
  for (const b of S.bulkheads) {
    let reaches = false;
    if (deck === 'tankTop' || deck === 'orlop' || deck === 'lowerOrlop') {
      reaches = true;
    } else if (idx >= 0) {
      const topIdx = order.indexOf(b.top);
      // Bulkhead rises TO `b.top`, meaning it divides the space BELOW `b.top` (strictly below top deck floor)
      reaches = idx < topIdx;
    }
    if (reaches) {
      const z=deck==='tankTop'?tankTopZ(b.x):currentFrame.level(deckKey,b.x);
      const path=b.id==='M'&&mCut(solved.structuralReadings.electric,z);
      out.push({id:b.id,x:path?.length===2?path[0][0]:bulkheadX(b,z),top:b.top,...(path?{path}:{})});
    }
  }
  return out;
}

const spec = {
  switchboard:solved.structuralReadings.electric.section,
  structuralReadings:solved.structuralReadings,
  ...(ship?{layout:bayIndex(bays),support:auditSurfaces(ship,survey,bays)}:{}),
  revision,
  ...(stairs?{stairs:{units:solved.units,approval:stairs.approval,aftApproval:aft?.approval,fireApproval:fire?.approval,fire:solved.fire,controls:solved.stairControls,nara:{}}}:{}),
  ...(solved.structures?{structures:solved.structures,structureControls:solved.structureControls,
    structureApprovals:Object.fromEntries(Object.entries(decisions).map(([id,r])=>[id,r.approval]))}:{}),
  excludedSkeleton,
  sharedWalls,
  wallResults:solved.wallResults,
  geometry:solved.geometry,
  consensus:solved.consensus,
  lengthBP: S.lengthBP,
  beam: S.beam,
  xStern: X_STERN,
  xBow: X_BOW,
  decks: {},
  calibration: macroReceipt.approval,
  profile: null,
};

for (const d of DECKS) {
  const plan = plans[d];
  if (!plan) continue;
  const forward = reconciledMapping(plan, solved.fields[d], solved.reconciliation[d]);
  const x0 = Math.floor(X_STERN - 2);
  const x1 = Math.ceil(X_BOW + 2);
  const y0 = -16;
  const y1 = 16;
  const grid = buildInverseGrid(d, plan, forward, x0, x1, y0, y1, 140, 28);
  const deckKey = d === 'lowerOrlop' ? 'lower orlop' : d;
  const openings = hatchOpenings(reviewedOpenings(deckOpenings(deckKey),d,solved.structures),d,solved).map((o) => ({
    id: o.id,
    kind: o.kind,
    x0: Math.round(o.x0 * 100) / 100,
    x1: Math.round(o.x1 * 100) / 100,
    y0: Math.round(o.y0 * 100) / 100,
    y1: Math.round(o.y1 * 100) / 100,
    ...(o.radius ? { radius: Math.round(o.radius * 100) / 100 } : {}),
  }));
  const hull = deckHullBoundary(d, x0, x1, 1.0);
  const bulkheads = deckBulkheads(d);
  // Compute typical deck height z at amidships and ceiling height to deck above
  const order = ['tankTop', 'lowerOrlop', 'orlop', 'G', 'F', 'E', 'D', 'C', 'B', 'A', 'boat'];
  const oi = order.indexOf(d);
  const zMid = d === 'tankTop' ? tankTopZ(S.lengthBP / 2) : d === 'orlop' || d === 'lowerOrlop' ? S.decks[d] : deckZ(d, S.lengthBP / 2);
  const above = oi >= 0 && oi < order.length - 1 ? order[oi + 1] : null;
  const zAbove = above ? (above === 'orlop' || above === 'lowerOrlop' ? S.decks[above] : deckZ(above, S.lengthBP / 2)) : zMid + 2.8;
  spec.decks[d] = {
    file: plan.file,
    label: plan.label,
    zMid: Math.round(zMid * 100) / 100,
    wallHeight: Math.round(Math.min(3.5, Math.max(2.1, zAbove - zMid - 0.15)) * 100) / 100,
    grid,
    hull,
    bulkheads,
    ...(envelope?{
      openings:envelope.decks[d].holes.map(exportOpening),
      legacyOpenings:openings,
      perimeters:envelope.decks[d].edges,deckhouses:envelope.decks[d].houses,
      patches:envelope.decks[d].changes,risers:envelope.decks[d].joints
    }:{openings}),
  };
}

// Additional witnesses for the same decks, not extra physical storeys.
if(stairs)for(const d of ['nara-boat','nara-a','nara-b','nara-c']){
  const plan=plans[d],map=reconciledMapping(plan,solved.fields[d],solved.reconciliation[d]);
  spec.stairs.nara[d]={file:'alignment/'+plan.file,grid:buildInverseGrid(d,plan,map,plan.x0,plan.x1,-16,16,553,65)};
}

// Also export the registered NARA profile grid for porthole & window extraction
if (plans.profile) {
  const plan = plans.profile;
  const forward = reconciledMapping(plan, solved.fields.profile, solved.reconciliation.profile);
  const x0 = Math.floor(X_STERN - 2);
  const x1 = Math.ceil(X_BOW + 2);
  const z0 = 0;
  const z1 = 36;
  const deckCurves = {};
  for (const d of ['boat', 'A', 'B', 'C', 'D', 'E', 'F', 'G']) {
    const pts = [];
    for (let x = x0; x <= x1; x += 2) {
      const z = deckZ(d, x);
      pts.push([x, Math.round(z * 100) / 100]);
    }
    deckCurves[d] = pts;
  }
  const hullTopCurve = [];
  for (let x = x0; x <= x1; x += 2) {
    hullTopCurve.push([x, Math.round(hullTop(x) * 100) / 100]);
  }
  spec.profile = {
    file: plan.file,
    grid: buildInverseGrid('profile', plan, forward, x0, x1, z0, z1, 160, 36),
    deckCurves,orlopRuns:currentFrame.runs,
    hullTopCurve,
    bridgeStart: PROFILE.bridgeStart,
    bridgeEnd: PROFILE.bridgeEnd,
    poopEnd: PROFILE.poopEnd,
    fcStart: PROFILE.fcStart,
  };
}

if(plans.profileIII&&solved.reconciliation.profileIII){
  const p=plans.profileIII,map=reconciledMapping(p,solved.fields.profileIII,solved.reconciliation.profileIII);
  spec.profileIII={file:p.file,grid:buildInverseGrid('profileIII',p,map,p.x0,p.x1,0,40,160,36)};
}
const body=JSON.stringify(spec);
if(!existsSync(OUT)||readFileSync(OUT,'utf8')!==body){
  const temp=OUT+'.'+process.pid+'.tmp';
  writeFileSync(temp,body);
  renameSync(temp,OUT);
}
console.log(`export-reconcile-spec: wrote ${Object.keys(spec.decks).length} decks + profile to data/evidence/reconcile-spec.json`);
