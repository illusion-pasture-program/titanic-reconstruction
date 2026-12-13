import {previousGrid,macroReceipt} from '../alignment/profile-datum.mjs';
// Read-only. Rebuild the actual published comparison and the candidate
// from current source inputs. Keep check rows separate from fitted rows.
import {readFileSync} from 'node:fs';
import {workspaceStore} from '../alignment/alignment-store.mjs';
import {approvedStairs} from '../alignment/stair-source.mjs';
import {approvedAft} from '../alignment/aft-source.mjs';
import {approvedFire} from '../alignment/fire-source.mjs';
import {approvedStructures} from '../alignment/structure-source.mjs';
import {fullAlignment} from '../alignment/structure-master.mjs';
import {auditGrid} from '../alignment/distortion.mjs';
import {profiles,stats,checkProfiles} from '../alignment/macro-profile.mjs';

const root=process.cwd(),source=JSON.parse(readFileSync('data/evidence/macro-profile-checks.json'));
let state;
await workspaceStore(root)({method:'GET'},{writeHead(){},end(v){state=JSON.parse(v);}});
const accepted=approvedStructures(root);
const live=fullAlignment(state,...[approvedStairs,approvedAft,approvedFire].map(f=>f(root)?.edits),
  Object.fromEntries(Object.entries(accepted).map(([k,r])=>[k,r.edits])));
const report={revision:state.revision,accepted:Object.keys(accepted),drawings:{}};
const json=process.argv.includes('--json');
for(const d of profiles){
  const old=previousGrid(d,readFileSync(macroReceipt.previous.grids[d].path));
  const {fit,grid,points}=checkProfiles(state,d,source,old);
  const current=live.reconciliation[d];
  if(current.calibration!==macroReceipt.scope||grid.offsets.length!==current.offsets.length||
     !grid.offsets.every((v,i)=>Math.abs(v-current.offsets[i])<1e-8)){
    throw Error('Live profile differs from the independently rebuilt calibration on '+d);
  }
  const bend=g=>auditGrid(state.plans[d],null,g).bow.value;
  const all=report.drawings[d]={scale:fit.scale,stationErrors:stats(fit.loo),minDet:grid.minDet,
    oldBend:bend(old),bend:bend(grid),groups:{},points};
  for(const group of ['scale','strip','verify','ends','tank','step']){
    const list=points.filter(p=>group==='step'?p.context==='Bunker step':p.group===group);
    all.groups[group]=Object.fromEntries(['prior','delta','gap'].map(k=>[k,stats(list,k)]));
  }
  if(!json){
    const cm=x=>Math.round(100*x);
    console.log(d,fit.scale.toFixed(3),'vertical px/m · maximum 4 m bend',cm(all.oldBend),'→',cm(all.bend),'cm');
    console.log('Set          Count    Median cm and 90th percentile cm · before / paper only / live');
    for(const [name,rows] of Object.entries(all.groups)){
      console.log(name.padEnd(12),String(rows.gap.n).padStart(4),'  ',...Object.values(rows).map(s=>
        (cm(s.median)+' / '+cm(s.p90)).padEnd(12)));
    }
    console.log('Verification errors over 20 cm (scan minus model)');
    for(const p of points.filter(p=>p.group==='verify'&&Math.abs(p.gap)>.2))
      console.log(p.deck,p.x.toFixed(2)+' m',cm(p.gap)+' cm',p.context,p.pixel);
  }
}
if(json)console.log(JSON.stringify(report,null,2));
