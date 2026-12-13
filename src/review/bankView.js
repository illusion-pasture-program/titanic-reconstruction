import {bankGroups} from './forwardBank.js';
import {paperOverlay,traceBand} from './stairComparison.js';
import {runGuide} from './structureRunView.js';

const $=id=>document.getElementById(id);
const m=x=>x.toFixed(2)+' m';
const rim=step=>['rim','lowerRim'].includes(step.id);
const flightFor=(report,key)=>report.flights.find(f=>f.key===key);
const hatchFor=(report,level)=>report.hatches.find(h=>h.d===level);
const offset=x=>Math.abs(x)<.005?'under 1 cm':Math.round(Math.abs(x)*100)+' cm '+(x<0?'aft':'forward');
export function bankEvidence(step,report){
  $('title').textContent=bankGroups[step.group]+' · '+step.title;
  $('explain').textContent=step.detail;
  const rows=[];
  report.data[step.id].forEach(({d,level,points,flight},i)=>{
    const prefix=step.id==='lowest'?step.panels[i][5].tag:step.panels[i][1]+(step.id==='pair'?(i?' starboard':' port'):'');
    const {earlier,xyz}=points[1],f=flightFor(report,flight);
    const width=['inside','outside'].includes(step.id),axis=width?1:0;
    rows.push([prefix+(width?' · from centre':' · station'),m(Math.abs(xyz[axis]))],
      [step.plan?'On registered sheet':'Before calibration',m(Math.abs(earlier[axis]))]);
    if(width)rows.push(['Distance from model edge',m(Math.abs(xyz[1]-(step.id==='inside'?f.hi:f.lo)))]);
    else{
      const target=rim(step)?hatchFor(report,level).b:step.id==='pair'?(f.a+f.b)/2:
        (['entry','near','upper'].includes(step.id)||(step.id==='lowest'&&!i))?f.a:f.b;
      rows.push(['Relative to model',offset(xyz[0]-target)]);
    }
    const r=report.comparisons.find(q=>q.d===d);
    if(r&&step.id!=='portBank'&&!width){
      rows.push(['Hatch to stair · ink / model',m(r.gap)+' / '+m(r.modelGap)]);
      if(step.id==='far')rows.push(['Stair width · ink / model',m(r.width)+' / '+m(f.hi-f.lo)]);
    }
    if(!step.plan)rows.push(['Height above keel',m(xyz[2])]);
  });
  if(step.id==='lowest'){
    const [a,b]=report.data.lowest.map(p=>p.points[1].xyz[0]);
    rows.push(['Run in profile / G plan',m(b-a)+' / '+m(report.comparisons[3].length)]);
  }
  $('metrics').replaceChildren(...rows.map(([label,v])=>{
    const row=document.createElement('div'),b=document.createElement('b');b.textContent=v;row.append(label,b);return row;
  }));
  $('limit').textContent='Stations are metres forward of the aft perpendicular. '+(step.plan?
    'The independent fit excludes these stairs and No. 2 hatch. The C plans put the first bar about 2.15 m beyond the rim. F and G show about 0.88 m. A short printed symbol may show only the visible part of a flight.':
    'These levels share the NARA profile. The lower ends read farther forward than the F and G plan bars. No paper has been stretched to reconcile them.');
  $('evidence').showModal();
}

const at=(f,i)=>f.start+(f.end-f.start)*i/f.n;
const height=(f,i)=>f.z+(f.high-f.z)*i/f.n;
const edges=h=>[[h.a,h.lo],[h.b,h.lo],[h.b,h.hi],[h.a,h.hi],[h.a,h.lo]];
export function bankGuide(view,report){
  if($('ghost').getAttribute('aria-pressed')!=='true')return runGuide(view);
  const {step,panel}=view,d=panel[0],level=d==='nara-c'?'C':d;
  const {line,finish}=paperOverlay(view,report,d);
  if(step.plan)line(edges(hatchFor(report,level)));
  for(const f of report.flights){
    if(step.plan){
      if(f.key!==panel[5].flight)continue;
      line(edges(f));
      for(let i=1;i<f.n;i++)line([[at(f,i),f.lo],[at(f,i),f.hi]]);
      if(f.lanes>1)line([[f.a,f.y],[f.b,f.y]]);
    }else if(f.y<0){
      const path=[[f.start,f.z]];
      for(let i=1;i<=f.n;i++)path.push([at(f,i-1),height(f,i)],[at(f,i),height(f,i)]);
      line(path);
    }
  }
  finish();
}

export function bankReport(report){
  function draw(step,trial,{face,line}){
    const pair=report.data[step.id];
    for(const f of report.flights.filter(f=>pair.some(p=>p.flight===f.key))){
      for(let i=1;i<=f.n;i++){
        const z=height(f,i),a=at(f,i-1),b=at(f,i);
        face([[a,f.lo,z],[a,f.hi,z],[b,f.hi,z],[b,f.lo,z]],0x78bada,.38);
      }
    }
    const seen=new Set();
    for(const [i,{points,level,flight}] of pair.entries()){
      const f=flightFor(report,flight),h=step.plan?hatchFor(report,level):null;
      if(h&&!seen.has(level)){
        seen.add(level);
        const y=step.id==='portBank'?h.hi:h.lo;
        line([[h.b-1,y,h.z],[h.b,y,h.z],[h.b,y-Math.sign(y)*1.8,h.z]],0xd5e0e4);
      }
      const pts=points.map(({xyz:[x,y,z],earlier:[a,b]})=>step.plan?
        [trial?x:a,trial?y:b,h.z]:[trial?x:a,f.y,trial?z:b]);
      traceBand(pts,i?0x78edd2:0xffa04d,step,{face,line});
    }
    return 'Orange follows the left drawing and mint follows the right. Blue shows the model treads. '+
      (step.plan?'The white corner marks No. 2 hatch. Compare positions in Plan view.':'Use Side to compare the slopes to the ends of the treads.');
  }
  return {...report,draw,before:{},trial:{}};
}