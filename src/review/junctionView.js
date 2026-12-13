import {macroReceipt} from '../../alignment/profile-datum.mjs';
import {paperOverlay,traceBand} from './stairComparison.js';
import {runGuide} from './structureRunView.js';
import {junctionSources,junctionGroups} from './stairJunctions.js';

const $=id=>document.getElementById(id);
const m=x=>x.toFixed(2)+' m';
const offset=x=>Math.abs(x)<.005?'under 1 cm':Math.round(Math.abs(x)*100)+' cm '+(x<0?'aft':'forward');

export function junctionEvidence(step,report){
  $('title').textContent=junctionGroups[step.group]+' · '+step.title;
  $('explain').textContent=step.detail;
  const rows=[],unit=report.stairs[step.core];
  const reference=({foot:'foot',turn:'turn',boundary:'end',bPost:'turn',cPost:'turn',strip:'end',
    liftBack:'foot',liftFront:'turn',landing:'turn',landingEnd:'end',through:'end'})[step.id];
  report.data[step.id].forEach(({points},i)=>{
    const name=step.panels[i][1],{earlier,xyz}=points[1];
    rows.push([name+' · station',m(xyz[0])],[step.plan?'Same ink on live sheet':'Before calibration',m(earlier[0])]);
    if(reference)rows.push(['Ink relative to model '+({foot:'start',turn:'turn',end:'forward edge'})[reference],
      offset(xyz[0]-unit[reference])]);
    if(step.id==='firstBar')rows.push(['To the main landing edge',m(report.comparisons[i].shortFlight)]);
    if(step.id==='landingEnd')rows.push(['From the lift to this edge',m(report.comparisons[i].landingDepth)]);
    if(step.id==='landing')rows.push(['Horizontal shelf',m(report.comparisons[i].profileLanding)]);
    if(step.id==='turn')rows.push(['Turn to forward wall',m(report.comparisons[i].profileWidth)]);
  });
  if(step.id==='landing')rows.push(['D–C flat below the earlier point',Math.round(100*(step.panels[0][3]-3179)/macroReceipt.calibrated.profile.scale)+' cm']);
  $('metrics').replaceChildren(...rows.map(([label,v])=>{
    const row=document.createElement('div'),b=document.createElement('b');b.textContent=v;row.append(label,b);return row;
  }));
  $('limit').textContent='Stations are metres forward of the aft perpendicular. '+(step.plan?
    'The independent sheet fit excludes the stair and lift. The live sheet can already be pulled toward their model positions.':
    'These are two levels of the same NARA profile. The calibration uses the keel and bulkheads. The earlier fit had local stair ties.');
  $('evidence').showModal();
}

function relevant(unit,level){
  return unit.rises.filter(r=>r.d===level||(!unit.rises.some(a=>a.d===level)&&r.top===level));
}

export function junctionGuide(view,report){
  if($('ghost').getAttribute('aria-pressed')!=='true')return runGuide(view);
  const {step,panel}=view,unit=report.stairs[step.core];
  const {d}=junctionSources[panel[0]],{level}=panel[5];
  const {line,finish}=paperOverlay(view,report,d);
  for(const r of relevant(unit,level)){
    if(step.plan)line([...r.landing,r.landing[0]]);
    else line([[unit.turn,r.z],[unit.end,r.z]]);
    for(const flight of r.flights){
      if(step.plan){
        for(const t of flight)line(t.front);
        line(flight.at(-1).back);
        for(const i of [0,-1])line([...flight.map(t=>t.front.at(i)),flight.at(-1).back.at(i)]);
      }else for(const t of flight){
        const xs=[...t.front,...t.back].map(p=>p[0]);line([[Math.min(...xs),t.z],[Math.max(...xs),t.z]]);
      }
    }
  }
  finish();
}

export function junctionReport(report){
  function draw(step,trial,{line,face}){
    const unit=report.stairs[step.core],panels=report.data[step.id];
    const levels=new Set(panels.flatMap(p=>relevant(unit,p.level)));
    for(const r of levels){
      face(r.landing.map(p=>[...p,r.z]),0x59859a,.35);
      for(const flight of r.flights)for(const {front,back,z} of flight){
        // The fan ends on a straight two-point landing edge.
        const n=Math.max(front.length,back.length)-1;
        const edge=(path,i)=>path.length===n+1?path[i]:path[0].map((a,k)=>a+(path.at(-1)[k]-a)*i/n);
        for(let j=1;j<=n;j++)face([edge(front,j-1),edge(front,j),edge(back,j),edge(back,j-1)]
          .map(p=>[...p,z]),0x4b788c,.28);
      }
    }
    panels.forEach(({points,level},i)=>{
      const color=i?0x78edd2:0xffa04d;
      const h=relevant(unit,level)[0].z;
      const pts=points.map(({xyz:[x,y,z],earlier:[a,b]})=>step.plan?
        [trial?x:a,trial?y:b,h]:[trial?x:a,0,trial?z:b]);
      traceBand(pts,color,step,{face,line});
    });
    return 'Blue shows the current stairs. Orange follows the left image and mint follows the right. '+
      (step.plan?'Traces are projected onto the landing plane for position checks.':'Both traces lie in the centre plane at their measured heights.');
  }
  return {...report,draw,before:{},trial:{}};
}