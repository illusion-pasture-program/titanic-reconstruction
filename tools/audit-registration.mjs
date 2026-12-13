import {fitAft,fitLanding} from '../alignment/published-junctions.mjs';
import junctions from '../data/evidence/stair-junctions.json' with {type:'json'};
import {localRise} from '../alignment/live-alignment.mjs';
import {profileGrid,profiles} from '../alignment/macro-profile.mjs';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {workspaceStore} from '../alignment/alignment-store.mjs';
import {solve,metres,mapping,scan} from '../alignment/network.mjs';
import {meshMap,registerSheet} from '../alignment/registration.mjs';
import {auditGrid,limits} from '../alignment/distortion.mjs';
import {masterAlignment} from '../alignment/master.mjs';
import {combinedAlignment} from '../alignment/aft-master.mjs';
import {structureContext,includeStructures} from '../alignment/structure-master.mjs';
import {approvedStairs} from '../alignment/stair-source.mjs';
import {approvedAft} from '../alignment/aft-source.mjs';
import {approvedFire} from '../alignment/fire-source.mjs';
import {structureHandlers,approvedStructures} from '../alignment/structure-source.mjs';
import {ids,reviews} from '../src/ship/structureReviews.js';

const root=process.cwd();
async function read(handler){
  let result;
  await handler({method:'GET'},{writeHead(){},end(v){result=JSON.parse(v);}});
  return result;
}
const state=await read(workspaceStore(root)),{plans,observations,sharedWalls}=state;
const [six,seven,eight]=[approvedStairs,approvedAft,approvedFire].map(f=>f(root)?.edits);
const pins={},base=solve(plans,observations,sharedWalls,pins),ctx=structureContext(state,six,seven,eight);
const accepted=Object.fromEntries(Object.entries(approvedStructures(root)).map(([k,v])=>[k,v.edits]));
const published=includeStructures(ctx,accepted),proposals={...accepted};
const rows=[],pulls=[],gaps=[],shifts=[];
const names=new Map(observations.map(o=>[o.id,o.feature]));
function measure(stage,sheet,grid,pin){
  const {point,axis,target,id}=pin;
  const gap=target-meshMap(grid,...point)[axis];
  pulls.push({stage,sheet,feature:pin.feature??names.get(id)??id,axis,gap,point});
}
for(const [sheet,list] of Object.entries(pins)){
  // Measurements below are conditional on the smooth macro solve.
  // These are differences BEFORE local pinning, not independent accuracy.
  for(const pin of list){
    if(!Number.isFinite(pin.target))continue;
    const gap=pin.target-mapping(plans[sheet],base.fields[sheet])(...pin.point)[pin.axis];
    pulls.push({stage:'master pins',sheet,feature:names.get(pin.id)??pin.id,axis:pin.axis,gap,point:pin.point});
  }
}
function compare(stage,before,after,marks=after.stairControls??observations){
  if(/^\d{2}( draft)?$/.test(stage)){
    marks=marks.filter(o=>o.origin==='Review '+stage.slice(0,2));
    for(const o of marks){
      const sheet=o.deck;
      measure(stage,sheet,before.reconciliation[sheet],{...o,...o.anchor,target:o.anchor.value,point:metres(plans[sheet],o.points[0])});
    }
    for(const m of after.structures??[])for(const [sheet,list] of Object.entries(m.comparisons??{})){
      for(const t of list){
        const value=meshMap(after.reconciliation[sheet],...metres(plans[sheet],t.origin))[t.axis];
        gaps.push({stage,sheet,feature:t.id,pixel:t.origin,value,target:t.target,gap:t.target-value});
      }
    }
  }
  // Track where older marks follow the paper along a free axis. Their
  // movement does not imply a physical wall or an accepted solid moved.
  if(before?.geometry)for(const o of observations){
    if(o.hold||o.feature==='centre line'||o.feature==='keel line')continue;
    const a=before.geometry[o.id],b=after.geometry[o.id];
    if(!a||!b)continue;
    const vectors=a.map(([x,y],i)=>[b[i][0]-x,b[i][1]-y]);
    const lengths=vectors.map(v=>Math.hypot(...v)),max=Math.max(...lengths);
    if(max>.1)shifts.push({stage,sheet:o.deck,feature:o.feature,id:o.id,max,vector:vectors[lengths.indexOf(max)]});
  }
  for(const [sheet,g] of Object.entries(after.reconciliation)){
    const old=before?.reconciliation[sheet];
    if(old===g)continue;
    const result=auditGrid(plans[sheet],old,g);
    if(old&&result.move.value<1e-9)continue;
    const points=marks.filter(o=>o.deck===sheet&&!o.hold).flatMap(o=>o.points.map(p=>({feature:o.feature,p:metres(plans[sheet],p)})));
    for(const key of Object.keys(limits)){
      const peak=result[key];if(!peak)continue;
      const [x,y]=peak.at;
      let nearest=Infinity;
      for(const {feature,p} of points){
        const dist=Math.hypot(p[0]-x,p[1]-y);
        if(dist<nearest){nearest=dist;peak.near=feature;peak.distance=dist;}
      }
    }
    rows.push({stage,sheet,...result});
  }
}
const smooth={reconciliation:Object.fromEntries(Object.keys(base.reconciliation).map(d=>
  [d,registerSheet(plans[d],mapping(plans[d],base.fields[d]),[],{independent:true})]))};
compare('master pins',smooth,base);
const grand=masterAlignment(state,six),aft=combinedAlignment(state,six,seven);
compare('06',base,grand);
compare('07',grand,aft);
compare('08',aft,ctx.fit);
for(const id of ids){
  const {edits}=await read(structureHandlers(root,join(root,'data'),id).draft);
  proposals[id]=accepted[id]??edits;
  const solo=includeStructures(ctx,{[id]:proposals[id]});
  const label=reviews[id].number+(accepted[id]?'':' draft');
  compare(label,ctx.fit,solo,solo.structureControls);
  if(!accepted[id]){
    const joint=includeStructures(ctx,{...accepted,[id]:proposals[id]});
    compare(label+' on live',published,joint,joint.structureControls);
  }
}
compare('published',ctx.fit,published,published.structureControls);
compare('all drafts',published,includeStructures(ctx,proposals));
compare('total',null,published,[...observations,...published.stairControls]);
const flagged=rows.filter(r=>r.flags.length);
const cm=v=>Math.round(v*100);
const keys=Object.keys(limits);
const keyFor=r=>r.stage.replace(' draft','')+' / '+r.sheet;
const values=r=>keys.map(k=>cm(r[k]?.value??0));
if(process.argv.includes('--markdown')){
  console.log('# Registration measurements at revision '+state.revision+'\n');
  console.log('See [interpretation and priorities](registration-audit.md). All lengths are in centimetres. Pixel locations refer to the full scan. The last column identifies the nearest observation to the peak bend, which may be a different feature from the one driving it.\n');
  console.log('| Stage / sheet | Move | Change | Bend | Bend midpoint | Nearby mark |\n|---|---:|---:|---:|---|---|');
  for(const r of flagged)console.log('| '+keyFor(r)+' | '+values(r).join(' | ')+' | '+r.bow.pixel.join(', ')+' | '+(r.bow.near??'')+' |');
  console.log('\n## Large requested corrections before the local fit\n');
  console.log('Largest absolute request per feature, axis and sheet above 40 cm. Signs follow the ship axes. A close fit after these corrections cannot validate a location.\n');
  console.log('| Stage | Sheet | Feature | Axis | Request | Scan pixel |\n|---|---|---|---|---:|---|');
  const seen=new Set();
  for(const r of pulls.sort((a,b)=>Math.abs(b.gap)-Math.abs(a.gap))){
    const {stage,sheet,feature,axis,gap,point}=r;
    const id=[stage,sheet,feature,axis].join('/');
    if(Math.abs(gap)<=.4||seen.has(id))continue;
    seen.add(id);
    console.log('| '+[stage,sheet,feature,axis?(plans[sheet].plane==='profile'?'Z':'Y'):'X',cm(gap),scan(plans[sheet],point).map(Math.round).join(', ')].join(' | ')+' |');
  }
}else if(process.argv.includes('--json'))console.log(JSON.stringify({revision:state.revision,limits,rows,pulls,gaps,shifts},null,2));
else if(process.argv.includes('--check')){
  const previous=new Map(),requests=new Map();
  const lines=readFileSync(join(root,'docs/registration-measurements.md'),'utf8').split(/\r?\n/);
  for(const line of lines){
    const [,id,...v]=line.split('|').map(s=>s.trim());
    if(v.length>=5&&Number.isFinite(+v[3]))requests.set([id,...v.slice(0,3)].join('|'),+v[3]);
    if(id?.includes(' / ')&&Number.isFinite(+v[0]))previous.set(id,v.slice(0,3).map(Number));
  }
  // The old motion peak included a different scale and origin. Require an
  // independent reconstruction from the raw controls at EVERY grid node.
  // Keep the original bend and strain regression checks as well.
  for(const d of profiles){
    const expected=profileGrid(state,d),actual=published.reconciliation[d];
    const residual=auditGrid(plans[d],expected,actual).move.value;
    if(residual>1e-8)throw Error('Profile moved away from the approved fit: '+d+' by '+residual+' m');
    const total=rows.find(r=>r.sheet===d&&r.stage==='total');
    console.log(d+' · full-sheet motion '+cm(total.move.value)+' cm · bend '+cm(total.bow.value)+' cm · matches independently rebuilt datum');
    if(total.bow.value>.05||total.change.value>.2)process.exitCode=1;
  }
  const worse=flagged.filter(r=>{
    const prev=previous.get(keyFor(r));
    return !prev||values(r).some((v,i)=>!(r.stage==='total'&&profiles.includes(r.sheet)&&keys[i]==='move')&&v>Math.max(prev[i]+3,cm(limits[keys[i]])));
  });
  console.log(rows.length+' comparisons, '+flagged.length+' flags, '+worse.length+' new or larger. See docs/registration-audit.md');
  for(const r of worse)console.error(keyFor(r),values(r),r.bow.pixel);
  // Measured conflicts under the approved calibration, with signed gaps
  // and native pixel identity. Preserve the historical comparison table.
  const open=JSON.parse(readFileSync(join(root,'data/evidence/profile-conflicts.json')));
  const changed=new Set();
  // Keep the historical registration baseline. Separately check the
  // published geometry against the unpulled plan posts and profile ink.
  const aft=fitAft(published.units),second=published.units.find(u=>u.core==='second');
  for(const [i,post] of ['bPost','cPost'].entries()){
    const miss=aft.turn-junctions.data[post][0].points[1].xyz[0];
    const {level,points}=junctions.data.landing[i];
    const delta=fitLanding(second.rises.find(r=>r.d===level)).z-points[1].xyz[2];
    console.log('Aft Grand',post,'· held-out plan',cm(miss)+' cm · second class',level,'landing',cm(delta)+' cm');
    if(Math.abs(miss)>.11)changed.add(post+' independent plan');
    if(Math.abs(delta)>.03)changed.add(level+' second class landing');
  }
  for(const {stage,sheet,feature,axis,gap,point} of pulls){
    if(Math.abs(gap)<=.4)continue;
    const key=[stage.replace(' draft',''),sheet,feature,axis?(plans[sheet].plane==='profile'?'Z':'Y'):'X'].join('|');
    const prior=requests.get(key);
    if(prior!==undefined&&Math.abs(cm(gap))<=Math.abs(prior)+3)continue;
    const known=open[key],pixel=scan(plans[sheet],point).map(Math.round);
    if(known&&known.pixel.every((p,i)=>pixel[i]===p)&&Math.sign(known.cm)===Math.sign(gap)&&
       Math.abs(cm(gap))<=Math.abs(known.cm)+3){
      if(key==='06|profile|grand F level|Z'){
        const lower=localRise(published.units.find(u=>u.core==='grand').rises.find(r=>r.d==='F'));
        const residual=lower.bottom-meshMap(published.reconciliation.profile,...point)[1];
        console.log('Grand F · historical control',cm(gap)+' cm · local stair floor',cm(residual)+' cm · opening pending');
        if(Math.abs(residual)>.05)changed.add(key+' local floor');
      }else if(key==='07|profile|aftGrand C turn|X'){
        const residual=aft.turn-meshMap(published.reconciliation.profile,...point)[0];
        console.log('Aft Grand C · historical control',cm(gap)+' cm · current turn',cm(residual)+' cm');
        if(Math.abs(residual)>.11)changed.add(key+' current turn');
      }else console.log('Open discrepancy',key,cm(gap)+' cm',known.reason);
    }else changed.add(key);
  }
  for(const key of changed)console.error('Investigate control',key);
  if(worse.length||changed.size)process.exitCode=1;
}
else{
  console.log('Revision',state.revision,'·',rows.length,'sheet comparisons ·',flagged.length,'flagged');
  console.log('Stage              Sheet          Move  Change  Bow (cm) · strongest flag at scan pixel / nearest mark');
  for(const r of process.argv.includes('--all')?rows:flagged){
    const worst=keys.reduce((a,b)=>(r[a]?.value??0)/limits[a]>(r[b]?.value??0)/limits[b]?a:b);
    const peak=r[worst];
    console.log(r.stage.padEnd(18),r.sheet.padEnd(13),...keys.map(k=>String(Math.round(100*(r[k]?.value??0))).padStart(5)),worst,peak.pixel.join(','),peak.near??'');
  }
}
if(process.argv.includes('--strict')&&flagged.length)process.exitCode=1;
