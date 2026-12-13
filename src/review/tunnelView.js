import {tunnelGroups} from './tunnelLimits.js';
import {runGuide} from './structureRunView.js';
import {traceBand,paperOverlay} from './stairComparison.js';
const $=id=>document.getElementById(id);

// Stay inside the actual dashes on Plate III. Do not bridge the gaps or
// imply a visible vertical connection where the section is interrupted.
const runs=[[1324,1353],[1372,1404],[1427,1463],[1487,1529],[1553,1601],[1621,1661],
  [1687,1724],[1756,1803],[1825,1862],[1879,1924],[1931,1965],[1989,2026],[2056,2107],
  [2130,2181],[2209,2249],[2272,2312],[2334,2387],[2416,2463],[2491,2551],[2576,2600]];
export function dashPieces(trace){
  const pieces=[];
  for(let j=1;j<trace.length;j++){
    const [x,y]=trace[j-1],[u,v]=trace[j];
    if(x===u){
      if(x===1317)pieces.push([[x,2524],[x,2552]],[[x,2577],[x,2596]]);
      continue;
    }
    for(const [a,b] of runs){
      const l=Math.max(a,x),r=Math.min(b,u);
      if(r>l)pieces.push([l,r].map(t=>[t,y+(v-y)*(t-x)/(u-x)]));
    }
  }
  return pieces;
}
export function tunnelGuide(view,report){
  const {panel,step}=view,d=panel[0];
  if($('ghost').getAttribute('aria-pressed')!=='true'){
    if(d!=='profileIII')return runGuide(view);
    return runGuide({...view,panel:[...panel.slice(0,5),{...panel[5],strokes:dashPieces(panel[5].trace)}]});
  }
  const {line,finish}=paperOverlay(view,report,d);
  if(!step.plan)line(report.roof);
  else if(d==='orlop'){
    const x=report.roof[0][0];line([[x,-3],[x,3]]);
  }else for(const row of report.lines)if(row.d===d)line(row.points);
  finish();
}

const m=x=>x.toFixed(2)+' m';
const cm=x=>Math.round(Math.abs(x)*100)+' cm';
export function tunnelEvidence(step,r){
  $('title').textContent=tunnelGroups[step.group]+' · '+step.title;
  $('explain').textContent=step.detail;
  const rows=[],s=r.stats;
  r.data[step.id].forEach(({points},i)=>{
    const {earlier,xyz:[x,y,z]}=points[1];
    rows.push([step.panels[i][1],step.plan?m(x)+' from AP':m(z)+' high'],
      [step.plan?'Across ship · earlier → independent':'Height · earlier → calibrated',m(earlier[1])+' → '+m(step.plan?y:z)]);
  });
  if(step.group===0)rows.push(['Mean gap to Plate III · upper edge',cm(s.upper)],['Mean gap · lower edge',cm(s.lower)],
    ['Fall along NARA / Plate III samples',cm(s.drop)+' / '+cm(s.dropIII)]);
  if(step.group===1)rows.push(['Mean gap along aft slope',cm(s.aft)],['Largest bend across five runs',cm(s.bend)]);
  if(step.id==='cross')rows.push(['Distance between the two ends',m(r.data.cross[1].points[1].xyz[0]-r.data.cross[0].points[1].xyz[0])]);
  else if(step.plan){
    const [a,b]=r.data[step.id].map(p=>p.points[1].xyz[1]);
    rows.push(['Distance across the tunnel',m(a-b)],['Pair midpoint from centre',cm((a+b)/2)]);
  }
  $('metrics').replaceChildren(...rows.map(([k,v])=>{
    const row=document.createElement('div'),value=document.createElement('b');value.textContent=v;row.append(k,value);return row;
  }));
  $('limit').textContent=step.plan?'AP is the aft perpendicular. Port is positive. The fit uses O and N. Positions aft of O are extrapolated. The two sides are readings from the same publication.':
    'Heights are above the marked keel. The earlier alignment is shown for comparison. Neither edge alone establishes the floor surface. The 6.80 m level remains provisional.';
  $('evidence').showModal();
}

// Average the two separate long runs at the parent stations. Only the
// comparison uses these estimates. Retain the full measured paths above.
export function trialRoof(r){
  function at(t,x){
    const [a,z]=t[0],[b,h]=t.at(-1);
    return z+(h-z)*(x-a)/(b-a);
  }
  const start=r.data.returnP.reduce((s,p)=>s+p.points[1].xyz[0]/2,0);
  return r.roof.map(([u],i)=>{
    const x=i===0?start:u,[a,b]=i<2?[r.aft,r.aftIII]:[r.upper,r.forwardIII];
    return [x,(at(a,x)+at(b,x))/2];
  });
}

export function tunnelReport(report){
  const candidate=trialRoof(report);
  function draw(step,trial,tools){
    const {line,face}=tools;
    const data=report.data[step.id];
    const colors=[0xffa04d,0x78edd2];
    if(step.plan){
      for(const wall of report.divisions)face(wall,0x739ebc,.21);
    }else{
      const start=step.group===0?2:0,end=step.id==='stepO'?4:start+2;
      const show=(arr,color)=>line(arr.slice(start,end).map(([x,z])=>[x,0,z]),color);
      show(report.roof,0x9fc6ff);
      if(trial)show(candidate,0xfff6d7);
      if(trial&&step.id!=='stepO'){
        const [a,b]=candidate.slice(start,end);
        face([[a[0],-1,a[1]],[b[0],-1,b[1]],[b[0],1,b[1]],[a[0],1,a[1]]],0xfff6d7,.13);
      }
    }
    data.forEach(({points},i)=>{
      const pts=points.map(({xyz:[x,y,z],earlier:[a,b]})=>step.plan?[trial?x:a,trial?y:b,z+.045]:[trial?x:a,i?.38:-.38,trial?z:b]);
      traceBand(pts,colors[i],step,tools);
    });
    return 'Orange and mint follow the left and right drawings. '+(step.plan?
      'Blue shows the earlier partition proposal. The calibrated ship stays unchanged.':
      'Blue is the existing roof. '+(trial?'Ivory tests a slope from both profiles. ':'')+'Use Side for heights. The traces are separated across the ship for visibility.');
  }
  function focus(step){
    const pair=report.data[step.id];
    // Keep the same framing when switching registrations, including the
    // neighbouring roof on either side of the step.
    const pts=pair.flatMap(p=>p.points.flatMap(({xyz:[x,y,z],earlier})=>[[x,step.plan?y:z],earlier]));
    const span=i=>{
      const a=pts.map(p=>p[i]),lo=Math.min(...a),hi=Math.max(...a);
      return [(lo+hi)/2,hi-lo];
    };
    const [x,dx]=span(0),[v,dv]=span(1);
    return {center:step.plan?[x,v,4]:[x,0,v],width:Math.max(4,dx*1.22),height:Math.max(2,dv*1.35)};
  }
  return {...report,draw,focus,before:{},trial:{}};
}
