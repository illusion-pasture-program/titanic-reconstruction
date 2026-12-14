import {envelopeHandlers} from './alignment/envelope-source.mjs';
import {electricHandlers} from './alignment/electric-source.mjs';
import {tunnelHandlers} from './alignment/tunnel-source.mjs';
import {hatchHandlers} from './alignment/hatch-source.mjs';
import {bankHandlers} from './alignment/bank-source.mjs';
import {junctionHandlers} from './alignment/junction-source.mjs';
import {edgeHandlers} from './alignment/f-edges-source.mjs';
import {runHandlers} from './alignment/structure-run-source.mjs';
import {wallHandlers} from './alignment/wall-m-source.mjs';
import {deckHandlers} from './alignment/deck-source.mjs';
import {sternHandlers,fitHandlers} from './alignment/stern-source.mjs';
import {reviewIdentity} from './alignment/calibration-source.mjs';
import {stages as macroChecks} from './alignment/macro-profile.mjs';
import {structureHandlers} from './alignment/structure-source.mjs';
import {ids as structureIds} from './src/ship/structureReviews.js';
import {fireSource,publishedFire} from './alignment/fire-source.mjs';
import {validFire} from './alignment/fire-master.mjs';
import {checks as fireChecks} from './src/ship/fireRoute.js';
import {aftSource,publishedAft} from './alignment/aft-source.mjs';
import {stairChecks as aftChecks,validStairs as validAft} from './src/ship/aftStairs.js';
import {stairSource,publishedStairs} from './alignment/stair-source.mjs';
import {stairChecks,validStairs} from './src/ship/stairAnchors.js';
import {uptakeLinks} from './alignment/uptake-links.mjs';
import {plateChecks} from './src/ship/plateVI.js';
import {boilerChecks,validBoilers} from './src/ship/boilerBay.js';
// Dev server. Besides serving the viewer it stores what is marked on the deck
// plans as plain JSON, one file per deck:
//   /api/marks/<deck>     data/marks/<deck>.json     stairs, ladders, shafts (mark.html), a list
//   /api/controls/<deck>  data/controls/<deck>.json  control features (control.html), keyed by feature
//   /api/notes/<deck>     data/notes/<deck>.json     notes written beside a feature in control.html

import { createHash } from 'node:crypto';
import { turbineChecks, validTurbine } from './src/ship/turbine.js';
import { pantryChecks, validPantry } from './src/ship/pantry.js';
import { reviewNotes, reviewDraft, engineRoomSource } from './alignment/review-notes.mjs';
import { workspaceStore } from './alignment/alignment-store.mjs';
import {walkPins} from './alignment/walk-pins.mjs';
import { defineConfig } from 'vite';
import { execFile } from 'node:child_process';
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

const DATA = join(fileURLToPath(new URL('.', import.meta.url)), 'data');
const DECKS = ['boat', 'A', 'B', 'C', 'D', 'E', 'F', 'G', 'orlop', 'lowerOrlop', 'tankTop', 'profile', 'profileIII', 'boilerElev', 'boilerPlan', 'section', 'bodyPlan'];

// One JSON file per deck under data/<folder>. `empty` is what a deck with
// nothing saved reads as; `ok` says whether a body is the right shape.
// The model follows the marks: a few seconds after the last save in the
// control-point tool, tools/follow-marks.mjs works the model's figures out
// again from them (src/ship/fromMarks.js). One run at a time; a save during a
// run starts another when it ends. The file it writes is not watched (see
// `server.watch` below), so an open page is not reloaded under whoever is
// marking: a page picks the new figures up the next time it is loaded.
const ROOT = fileURLToPath(new URL('.', import.meta.url));
let followTimer = null, following = false, followAgain = false;
function follow() {
  clearTimeout(followTimer);
  followTimer = setTimeout(() => {
    if (following) { followAgain = true; return; }
    following = true;
    const child = execFile(process.execPath, [join(ROOT, 'tools', 'follow-marks.mjs'), '--quiet'], { cwd: ROOT, windowsHide: true }, (err, out, errOut) => {
      following = false;
      if (err || errOut) console.error(`follow-marks: ${String(errOut || err.message).trim()}`);
      if (followAgain) { followAgain = false; follow(); }
    });
    child.stdin?.end();
  }, 3000);
}
let syncTimer = null, syncing = false, syncAgain = false;
function syncAlignment() {
  clearTimeout(syncTimer);
  syncTimer = setTimeout(() => {
    if (syncing) { syncAgain = true; return; }
    syncing = true;
    const child = execFile(process.execPath, [join(ROOT, 'tools', 'sync-alignment.mjs'), '--quiet'], { cwd: ROOT, windowsHide: true }, (err, out, errOut) => {
      syncing = false;
      if (err || errOut) console.error(`sync-alignment: ${String(errOut || err.message).trim()}`);
      if (syncAgain) { syncAgain = false; syncAlignment(); }
    });
    child.stdin?.end();
  }, 1500);
}

const store = (folder, empty, ok, also = [], saved = null) => (req, res) => {
  const deck = decodeURIComponent((req.url || '').split('?')[0].replace(/^\//, ''));
  if (![...DECKS, ...also].includes(deck)) { res.statusCode = 404; res.end('no such deck'); return; }
  const dir = join(DATA, folder), file = join(dir, `${deck}.json`);
  res.setHeader('Content-Type', 'application/json');
  if (req.method === 'GET') { res.end(existsSync(file) ? readFileSync(file, 'utf8') : empty); return; }
  if (req.method !== 'POST') { res.statusCode = 405; res.end('{}'); return; }
  let body = '';
  req.on('data', (c) => { body += c; if (body.length > 2e6) req.destroy(); });
  req.on('end', () => {
    try {
      const value = JSON.parse(body);
      if (!ok(value)) throw new Error('not the expected shape');
      mkdirSync(dir, { recursive: true });
      writeFileSync(file, `${JSON.stringify(value, null, 2)}\n`);
      res.end(JSON.stringify({ saved: Array.isArray(value) ? value.length : Object.keys(value).length }));
      saved?.();
    } catch (e) { res.statusCode = 400; res.end(JSON.stringify({ error: String(e.message) })); }
  });
};

export default defineConfig({
  // What follow-marks writes is read on the next load, not pushed to open pages.
  server: { watch: { ignored: [...structureIds.map(id=>'**/data/accepted/'+id+'.json*'),'**/data/reviews/**','**/data/accepted/envelope.json*','**/data/accepted/stairs.json*','**/data/accepted/aft-stairs.json*','**/data/accepted/firemen.json*','**/src/ship/fromMarks.js', '**/src/ship/alignedFootprints.js', '**/data/evidence/**', '**/data/alignment-workspace.json*'] } },
  plugins: [{
    name: 'deck-plan-marks',
    configureServer(server) {
      server.middlewares.use('/api/reviews/walk-pins',walkPins(DATA));
      const envelope=envelopeHandlers(ROOT,syncAlignment);
      server.middlewares.use('/api/reviews/interdeck',reviewNotes(DATA,'interdeck',['boat','A','B','C','orlop','lowerOrlop','tankTop','nara-a','nara-b','nara-c','nara-boat','profile','profileIII']));
      server.middlewares.use('/api/reviews/escapes',reviewNotes(DATA,'escapes',['boat','A','B','C','orlop','lowerOrlop','tankTop','nara-boat','profile','profileIII','plateVI']));
      server.middlewares.use('/api/reviews/envelope',envelope.notes);
      server.middlewares.use('/api/review-draft/envelope',envelope.draft);
      const electric=electricHandlers(ROOT);
      server.middlewares.use('/api/reviews/electric-bay',electric.notes);
      server.middlewares.use('/api/review-draft/electric-bay',electric.draft);
      const tunnel=tunnelHandlers(ROOT);
      server.middlewares.use('/api/reviews/tunnel-limits',tunnel.notes);
      server.middlewares.use('/api/review-draft/tunnel-limits',tunnel.draft);
      const hatch=hatchHandlers(ROOT);
      server.middlewares.use('/api/reviews/hatch-limits',hatch.notes);
      server.middlewares.use('/api/review-draft/hatch-limits',hatch.draft);
      const bank=bankHandlers(ROOT);
      server.middlewares.use('/api/reviews/forward-bank',bank.notes);
      server.middlewares.use('/api/review-draft/forward-bank',bank.draft);
      const junctions=junctionHandlers(ROOT);
      server.middlewares.use('/api/reviews/stair-junctions',junctions.notes);
      server.middlewares.use('/api/review-draft/stair-junctions',junctions.draft);
      const edges=edgeHandlers(ROOT);
      server.middlewares.use('/api/reviews/f-edges',edges.notes);
      server.middlewares.use('/api/review-draft/f-edges',edges.draft);
      const run=runHandlers(ROOT);
      server.middlewares.use('/api/reviews/structure-run',run.notes);
      server.middlewares.use('/api/review-draft/structure-run',run.draft);
      const wall=wallHandlers(ROOT);
      server.middlewares.use('/api/reviews/wall-m',wall.notes);
      server.middlewares.use('/api/review-draft/wall-m',wall.draft);
      const deck=deckHandlers(ROOT);
      server.middlewares.use('/api/reviews/deck-fit',deck.notes);
      server.middlewares.use('/api/review-draft/deck-fit',deck.draft);
      const fit=fitHandlers(ROOT);
      server.middlewares.use('/api/reviews/rudder-fit',fit.notes);
      server.middlewares.use('/api/review-draft/rudder-fit',fit.draft);
      const stern=sternHandlers(ROOT);
      server.middlewares.use('/api/reviews/stern-study',stern.notes);
      server.middlewares.use('/api/review-draft/stern-study',stern.draft);
      server.middlewares.use('/api/reviews/macro',reviewNotes(DATA,'macro',['profile','profileIII']));
      server.middlewares.use('/api/review-draft/macro',reviewDraft(DATA,'macro',()=>{
        const hash=createHash('sha256');
        for(const name of ['alignment/macro-profile.mjs','data/evidence/macro-profile-checks.json','src/ship/shipDef.js',
          'src/ship/structures.js','src/ship/hull.js','src/ship/relativeLayout.js','data/alignment-workspace.json',
          'evidence/plans/index.json','alignment/nara.json'])hash.update(readFileSync(join(ROOT,name),'utf8').replace(/\r\n/g,'\n'));
        return {revision:JSON.parse(readFileSync(join(DATA,'alignment-workspace.json'))).revision,scope:reviewIdentity(ROOT,'macro',hash.digest('hex'))};
      },{checklist:macroChecks,accepted:(r=>({...r,applied:{scope:r.scope}}))(JSON.parse(readFileSync(join(DATA,'accepted/macro.json'),'utf8'))),validate:edits=>!!edits&&Object.keys(edits).length===0}));
      for(const id of structureIds){
        const {notes,draft}=structureHandlers(ROOT,DATA,id,syncAlignment);
        server.middlewares.use('/api/reviews/'+id,notes);
        server.middlewares.use('/api/review-draft/'+id,draft);
      }
      server.middlewares.use('/api/reviews/firemen',reviewNotes(DATA,'firemen'));
      server.middlewares.use('/api/review-draft/firemen',reviewDraft(DATA,'firemen',()=>fireSource(ROOT),{
        checklist:fireChecks,validate:validFire,
        publication:{file:join(DATA,'accepted/firemen.json'),read:publishedFire,changed:syncAlignment}
      }));
      server.middlewares.use('/api/reviews/aft-stairs',reviewNotes(DATA,'aft-stairs'));
      server.middlewares.use('/api/review-draft/aft-stairs',reviewDraft(DATA,'aft-stairs',()=>aftSource(ROOT),{
        checklist:aftChecks,validate:validAft,
        publication:{file:join(DATA,'accepted/aft-stairs.json'),read:publishedAft,changed:syncAlignment}
      }));
      server.middlewares.use('/api/reviews/stairs',reviewNotes(DATA,'stairs'));
      server.middlewares.use('/api/review-draft/stairs',reviewDraft(DATA,'stairs',()=>stairSource(ROOT),{
        checklist:stairChecks,validate:validStairs,
        publication:{file:join(DATA,'accepted/stairs.json'),read:publishedStairs,changed:syncAlignment}
      }));
      server.middlewares.use('/api/uptake-links',uptakeLinks(DATA));
      server.middlewares.use('/api/reviews/boilers',reviewNotes(DATA,'boilers'));
      const boilerReceipt=JSON.parse(readFileSync(join(DATA,"accepted/boilers.json"),"utf8"));
      const boilerSource=()=>{
        const base=engineRoomSource(ROOT);
        const hash=createHash('sha256').update(base.scope);
        for(const name of ['steppedBay','boilerBay','boilerProfile'])
          hash.update(readFileSync(join(ROOT,'src/ship/'+name+'.js'),'utf8').replace(/\r\n/g,'\n'));
        for(const name of ['C','boilerElev','boilerPlan','section'])hash.update(readFileSync(join(ROOT,'evidence/plans/'+name+'.jpg')));
        hash.update(readFileSync(join(ROOT,'alignment/nara-c.jpg')));
        return {...base,scope:reviewIdentity(ROOT,'boilers',hash.digest('hex'))};
      };
      server.middlewares.use('/api/review-draft/boilers',reviewDraft(DATA,'boilers',boilerSource,{checklist:boilerChecks,validate:validBoilers,
        accepted:{...boilerReceipt,applied:{scope:boilerReceipt.scope}}}));
      const nativePlate=createHash('sha256').update(readFileSync(join(ROOT,'evidence/plans/plateVI.png')))
        .update(readFileSync(join(ROOT,'evidence/plans/shipbuilder-fig46.png'))).digest('hex');
      server.middlewares.use('/api/reviews/machinery',reviewNotes(DATA,'machinery'));
      server.middlewares.use('/api/review-draft/machinery',reviewDraft(DATA,'machinery',()=>{
        const base=boilerSource(),file=join(DATA,'reviews/boilers-draft.json');
        const draft=existsSync(file)?JSON.parse(readFileSync(file,'utf8')):boilerReceipt;
        const edits=draft?.scope===base.scope?draft.edits:{};
        const hash=createHash('sha256').update(base.scope).update(nativePlate).update(JSON.stringify(edits));
        for(const name of ['ship/plateVI','review/machineryModel'])
          hash.update(readFileSync(join(ROOT,'src/'+name+'.js'),'utf8').replace(/\r\n/g,'\n'));
        return {...base,scope:hash.digest('hex')};
      },{checklist:plateChecks,
        accepted:JSON.parse(readFileSync(join(DATA,'accepted','machinery.json'),'utf8')),
        validate:e=>!!e&&typeof e==='object'&&!Array.isArray(e)&&!Object.keys(e).length}));
      server.middlewares.use('/api/reviews/turbine',reviewNotes(DATA,'turbine'));
      server.middlewares.use('/api/review-draft/turbine',reviewDraft(DATA,'turbine',()=>{
        const base=engineRoomSource(ROOT);
        const hash=createHash('sha256').update(base.scope);
        for(const name of ['steppedBay','turbine','turbineEvidence'])
          hash.update(readFileSync(join(ROOT,'src/ship/'+name+'.js'),'utf8').replace(/\r\n/g,'\n'));
        for(const file of ['evidence/plans/G.jpg','evidence/plans/F.jpg','evidence/plans/E.jpg','evidence/plans/D.jpg',
          'evidence/plans/profile.jpg','src/review/evidence.js','alignment/nara.json','alignment/nara-a.jpg','alignment/nara-b.jpg','alignment/nara-c.jpg',
          ...['A','B','C','orlop','tankTop'].map(d=>'evidence/plans/'+d+'.jpg')])
          hash.update(readFileSync(join(ROOT,file)));
        return {...base,scope:reviewIdentity(ROOT,'turbine',hash.digest('hex'))};
      },{checklist:turbineChecks,validate:validTurbine,
        accepted:JSON.parse(readFileSync(join(DATA,'accepted','turbine.json'),'utf8'))}));
      server.middlewares.use('/api/reviews/galley',reviewNotes(DATA,'galley'));
      server.middlewares.use('/api/review-draft/galley',reviewDraft(DATA,'galley',()=>{
        const base=engineRoomSource(ROOT);
        const proposal=readFileSync(join(ROOT,'src/ship/pantry.js'),'utf8').replace(/\r\n/g,'\n');
        return {...base,scope:createHash('sha256').update(base.scope).update(proposal).digest('hex')};
      },{checklist:pantryChecks,validate:validPantry}));
      server.middlewares.use('/api/review-draft/engine-room',reviewDraft(DATA,'engine-room',()=>engineRoomSource(ROOT),{
        accepted:JSON.parse(readFileSync(join(DATA,'accepted','engine-room.json'),'utf8'))
      }));
      server.middlewares.use('/api/reviews/engine-room',reviewNotes(DATA,'engine-room'));
      server.middlewares.use('/api/alignment', workspaceStore(ROOT, syncAlignment));
      server.middlewares.use((req, res, next) => {
        if (req.url?.split('?')[0] === '/') req.url = req.url.replace('/', '/alignment.html');
        next();
      });
      server.middlewares.use('/api/marks', store('marks', '[]', Array.isArray));
      server.middlewares.use('/api/controls', store('controls', '{}', (v) => v && typeof v === 'object' && !Array.isArray(v), [], follow));
      // Notes written in the control-point tool: one file a drawing, keyed by
      // feature, and `general` for answers to the questions in data/requests.json.
      server.middlewares.use('/api/notes', store('notes', '{}', (v) => v && typeof v === 'object' && !Array.isArray(v), ['general']));
    },
  }],
});
