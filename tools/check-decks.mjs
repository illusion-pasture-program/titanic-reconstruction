import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {sourceKey,reportPath} from '../alignment/deck-source.mjs';
import {crops} from '../src/review/deckQuestions.js';

const writing=process.argv.includes('--write'),root=process.cwd();
const run=(tool,args)=>execFileSync(tool,args,{windowsHide:true,maxBuffer:64*1024*1024});
if(writing){
  const {sources}=JSON.parse(readFileSync('data/evidence/plan-registration.json'));
  mkdirSync('evidence/deck-fit',{recursive:true});
  for(const [id,[x,y,w,h]] of Object.entries(crops)){
    const file=sources['DE'.includes(id[0])?'plateIV':'plateV'];
    run('ffmpeg',['-v','error','-i',file,'-vf','crop='+[w,h,x,y].join(':')+':exact=1','-frames:v','1','-y','evidence/deck-fit/'+id+'.png']);
  }
}
const key=sourceKey(root);
function compile(...args){
  return JSON.parse(run(process.execPath,['tools/deck-replay.mjs',...args]));
}
const a=compile(),b=compile('--candidate');
if(a.revision!==b.revision||sourceKey(root)!==key)throw Error('Source changed during rebuild');
if(b.links!==a.links||b.accepted.length!==4||b.units.length!==4||b.machinery.maxGap>1e-6||
  Math.min(b.fire.hull,b.fire.shaft,...b.structures.map(s=>s.gap))<=0)throw Error('Check rebuild dependencies and clearances');
const distance=(p,q)=>Math.hypot(...p.map((v,i)=>v-q[i]));
const maxMove=(p,q)=>Math.max(...p.map((v,i)=>distance(v,q[i])));
const rms=rows=>rows.length?Math.sqrt(rows.reduce((s,o)=>s+o.error**2,0)/rows.length):null;
const report={key,revision:a.revision,sheets:{},before:a,trial:b,
  hull:{count:b.hull.length,rms:[rms(a.hull),rms(b.hull)]},
  changes:b.cuts.map((cut,i)=>({deck:cut.deck,feature:cut.feature,
    shift:cut.edges.map((v,j)=>v-a.cuts[i].edges[j])}))};
for(const [d,s] of Object.entries(b.sheets)){
  const old=a.sheets[d];
  const moved=Object.entries(b.marks).filter(([,o])=>o.deck===d).map(([id,o])=>({
    name:o.name,id,model:maxMove(o.points,a.marks[id].points),paper:maxMove(o.reading,a.marks[id].reading)
  })).sort((a,b)=>b.model-a.model);
  const checks=Object.values(b.controls).filter(o=>o.d===d).sort((a,b)=>Math.abs(b.error)-Math.abs(a.error));
  report.sheets[d]={moved,beyond:checks.filter(o=>Math.abs(o.error)>.25).length,total:checks.length,
    endShift:s.ends.map((p,i)=>distance(p.xy,old.ends[i].xy)),hull:[a,b].map(r=>rms(r.hull.filter(o=>o.d===d)))};
  if(s.bow>.1||s.det<=0)throw Error('Excessive bend or fold on '+d);
  console.log(d, '4 m bend (cm)',...[old,s].map(r=>(r.bow*100).toFixed(1)), 'over 25 cm',report.sheets[d].beyond+'/'+checks.length);
}
console.log('Hull RMS (cm)',...[a,b].map(r=>(100*rms(r.hull)).toFixed(1)));
for(const x of [a,b]){delete x.marks;delete x.hull;}
const json=JSON.stringify(report,(k,v)=>typeof v==='number'?+v.toFixed(6):v);
if(writing)writeFileSync(reportPath,json);
else if(readFileSync(reportPath,'utf8')!==json)throw Error('Report changed. Review before refreshing with --write.');
