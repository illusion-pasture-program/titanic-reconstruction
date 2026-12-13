import {hatchGroups,hatchChecks} from './hatchLimits.js';
import {accessPreview} from '../ship/hatchAccess.js';
import {paperOverlay,traceBand} from './stairComparison.js';
import {runGuide} from './structureRunView.js';
const $=id=>document.getElementById(id);
const metres=x=>x.toFixed(2)+' m';
const cm=x=>Math.round(Math.abs(x)*100)+' cm';
const ring=({a,b,lo,hi})=>[[a,lo],[b,lo],[b,hi],[a,hi],[a,lo]];
const access=step=>step.group===3||['aftFace','foreFace'].includes(step.id);
const wallPlan=([a,b,lo,hi])=>ring({a,b,lo,hi});

// The surveyed corners describe the whole opening. Highlight only the ink
// inside each dash, leaving the paper breaks and the stroke ends exposed.
// Each row lists the printed X intervals along a horizontal edge of Plate V.
const dashInk={
  port:[[[2156,2180],[2193,2216],[2225,2237]],[[2156,2175],[2190,2212],[2224,2237]]],
  starboard:[[[2162,2192],[2202,2220],[2233,2258]],[[2162,2189],[2197,2220],[2231,2258]]]
};
export function dashStrokes({trace,side},points=trace){
  return dashInk[side].flatMap((runs,row)=>{
    const i=row?3:0,j=row?2:1;
    const at=x=>{
      const t=(x-trace[i][0])/(trace[j][0]-trace[i][0]);
      return points[i].map((v,k)=>v+t*(points[j][k]-v));
    };
    return runs.map(([a,b])=>[at(a+3),at(b-3)]);
  });
}

// Keep the camera and guide styling independent of the signed survey.
export const hatchDisplay=hatchChecks.map(q=>q.id!=='dash'?q:{...q,
  hint:'Check for white gaps between the black dashes along the top and bottom. Hold Space to see the scan alone.',
  panels:q.panels.map(([key,name,,,span,options])=>{
    const {trace,side}=options,[[a,y],[b],[,v]]=trace;
    const [first,second]=dashInk[side][0];
    return [key,name,(a+b)/2,(y+v)/2,span,{...options,tag:'Gap?',direction:'upperRight',
      target:[(first[1]+second[0])/2,y],gap:5,strokes:dashStrokes(options)}];
  })
});

export function hatchGuide(view,report){
  if($('ghost').getAttribute('aria-pressed')!=='true'){
    if(view.step.id!=='jambs')return runGuide(view);
    const panel=view.panel,options=panel[5],t=options.trace;
    return runGuide({...view,panel:[...panel.slice(0,5),{...options,gap:5,strokes:[t.slice(0,2),t.slice(2)]}]});
  }
  const {panel,step}=view,d=panel[0];
  const {line,finish}=paperOverlay(view,report,d);
  if(d==='orlop'&&access(step)){
    const room=accessPreview(report);
    for(const w of room.walls)if(w[4]===room.z)line(wallPlan(w));
    for(const door of room.doors){
      line([door.pivot,door.endPoint]);
      line(door.arc);
    }
  }else line(ring(report.references[d][panel[5].side]));
  finish();
}

export function hatchEvidence(step,report){
  $('title').textContent=hatchGroups[step.group]+' · '+step.title;
  $('explain').textContent=step.detail;
  const rows=[];
  const room=accessPreview(report);
  const axis=['bar','portEdge','outer','top','base'].includes(step.id)?1:0;
  report.data[step.id].forEach(({points,d,side},i)=>{
    const {xyz,earlier}=points[1],h=report.references[d][side];
    const target=({bar:h.lo,portEdge:h.hi,outer:h.lo,wall:h.a,top:h.hi,base:h.lo,dash:h.b,
      aftFace:h.a,foreFace:h.b,walls:room.a-room.gauge,jambs:room.left,swing:room.right})[step.id];
    rows.push([step.panels[i][1]+(axis?' · from centre':' · station'),metres(Math.abs(xyz[axis]))],
      ['On registered sheet',metres(Math.abs(earlier[axis]))]);
    if(step.group<3){
      const err=xyz[axis]-target;
      rows.push(['From corresponding hatch edge',Math.abs(err)<.005?'under 1 cm':
        cm(err)+' '+(axis?(err*xyz[1]>0?'outboard':'inboard'):(err>0?'forward':'aft'))]);
    }
  });
  if(['aftFace','foreFace'].includes(step.id)){
    const delta=report.data[step.id][1].points[1].xyz[0]-report.data[step.id][0].points[1].xyz[0];
    rows.push(['Orlop relative to G',cm(delta)+(delta>0?' forward':' aft')]);
  }
  if(step.group===3)rows.push(['Wall depth estimate',metres(room.gauge)],['Opening between jambs',metres(room.right-room.left)],
    ['Door height · assumed',metres(room.height)]);
  $('metrics').replaceChildren(...rows.map(([key,v])=>{
    const row=document.createElement('div'),b=document.createElement('b');b.textContent=v;row.append(key,b);return row;
  }));
  $('limit').textContent='Stations are metres forward of the aft perpendicular. The independent fit excludes both hatches. '+
    (access(step)?'The accepted enclosure sits below the hatch. Its floor remains intact.':
    step.id==='bar'?'NARA B lies beyond its last reliable aft control. Use the wall contact as the primary check.':
    'The two sides are measured separately. The existing No. 4 pair is symmetric about the centreline.');
  $('evidence').showModal();
}

function enclosure(report,degrees,{line,face}){
  const r=accessPreview(report,degrees);
  const {a,b,lo,hi,gauge,z}=r;
  face([[a,lo,z],[b,lo,z],[b,hi,z],[a,hi,z]],0x416c7a,.32);
  for(const w of r.walls){
    const pts=wallPlan(w);
    for(let i=1;i<pts.length;i++){
      const p=pts[i-1],q=pts[i];
      face([[...p,w[4]],[...q,w[4]],[...q,w[5]],[...p,w[5]]],0x538fa7,.11);
    }
  }
  for(const d of r.doors){
    const [x,y]=d.pivot;
    face(d.leaf,0xf9c259,.89);
    line([[x,y,z],[x,y,z+r.height]],0xfff5d0);
    line(d.arc.map(p=>[...p,z+.025]),0xffdd93);
    for(const [u,v] of d.jambs)line([[u,v,z],[u,v-d.side*gauge,z]],0xffd685);
  }
  const h=report.references.G.h5;
  line(ring(h).map(p=>[...p,h.z]),0xdbedf3);
}

export function hatchReport(report){
  function draw(step,trial,tools){
    const {face,line,angle}=tools;
    const seen=new Set();
    if(access(step))enclosure(report,angle,tools);
    const pair=report.data[step.id];
    for(const [i,{points,d,side}] of pair.entries()){
      const h=report.references[d][side];
      if(!access(step)&&!seen.has(side)){
        seen.add(side);
        const bottom=d==='orlop'?h.z:Math.min(...pair.map(p=>p.points[1].xyz[2]));
        const top=d==='orlop'?report.references.G[side].z:Math.max(...pair.map(p=>p.points[1].xyz[2]));
        const ringPts=ring(h);
        if(d==='orlop'){
          line(ringPts.map(p=>[...p,top]),0xdbedf3);
          face(ringPts.slice(0,4).map(p=>[...p,bottom]),0x528093,.25);
        }else{
          for(let j=1;j<ringPts.length;j++){
            const a=ringPts[j-1],b=ringPts[j];
            face([[...a,bottom],[...b,bottom],[...b,top+.10],[...a,top+.10]],0x679fbc,.19);
          }
        }
      }
      const pts=points.map(({xyz:[x,y,z],earlier:[a,b]})=>[trial?x:a,trial?y:b,z+.04]);
      const color=i?0x78edd2:0xffa04d;
      if(step.id==='dash'){
        for(const segment of dashStrokes(step.panels[i][5],pts))line(segment,color);
      }else traceBand(pts,color,step,tools);
    }
    return 'Orange follows the left drawing and mint follows the right. '+(access(step)?
      'White is the hatch above. Blue walls and gold doors show the enclosure. Use Plan to check the swing.':
      step.id==='dash'?'White outlines show the openings at G above the intact orlop.':'Blue shows the accepted hatch at the heights being compared.');
  }
  return {...report,draw,before:{},trial:{},hasDoors:access};
}