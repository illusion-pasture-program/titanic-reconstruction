import {macroReceipt,interpolate} from '../../alignment/profile-datum.mjs';
import {toPaper} from './deckStairGuide.js';
import {runGuide} from './structureRunView.js';
import {edgeGroups} from './fEdges.js';
const $=id=>document.getElementById(id);
const metres=x=>x.toFixed(2)+' m';

export function liftSpans(lift,axis='x'){
  const spans={};
  for(const [d,rows] of Object.entries(lift)){
    const span=key=>rows.reduce((sum,r)=>sum+(r.far[axis]-r[key][axis])/rows.length,0);
    spans[d]={wall:span('near'),...(rows.every(r=>r.alternative)?{stair:span('alternative')}:{})};
  }
  return spans;
}

export function edgeEvidence(q,r){
  $('title').textContent=edgeGroups[q.group]+' · '+q.title;
  $('explain').textContent=q.detail;
  const rows=[];
  if(q.id==='lift'){
    const independent=liftSpans(r.lift),live=liftSpans(r.lift,'prior');
    for(const d of ['E','D','C','B']){
      const values=independent[d];
      rows.push([d+(values.stair?' · right line to far wall':' · single line to far wall'),metres(values.wall)]);
      if(values.stair)rows.push([d+' · left line to far wall',metres(values.stair)]);
    }
    rows.push(['E / D · same spans on the live sheets',metres(live.E.wall)+' / '+metres(live.D.wall)]);
  }else if(q.id==='foreGap'){
    const [lower,upper]=r.data.foreGap.map(({points})=>points[1].xyz[0]);
    rows.push(['Lower flight · right edge from aft perpendicular',metres(lower)],['Upper flight · right edge from aft perpendicular',metres(upper)]);
  }else r.data[q.id].forEach(({points},i)=>{
    const {xyz:[x,y,z],earlier}=points[1],name=q.panels[i][1];
    const pair=(a,b)=>a.toFixed(2)+' / '+b.toFixed(2)+' m';
    rows.push([name+(q.plan?' · station / port':' · station / height'),pair(x,q.plan?y:z)],
      [q.plan?'Live sheet':'Before calibration',pair(...earlier)]);
    if(q.group>1){
      const {low,high}=r.spans[q.group-2][i];
      rows.push(['Low / high shelf length',pair(low,high)]);
    }
  });
  if(q.id==='stop'){
    $('explain').textContent='The orange bar is the last printed step. The space below it opens onto F deck. The short side lines alone do not establish another tread or the exact floor boundary.';
  }else if(q.id==='foreGap'){
    $('explain').textContent='Both views overlap on the same NARA profile. The right-hand upright is continuous. Only its alignment was checked.';
  }else if(q.id!=='lift'&&q.group<2){
    rows.push(['Model cross flight',metres(r.stair.width)],['Profile tread span',metres(r.stair.profileWidth)],
      ['F plan · between tread ends',metres(r.data.stop[1].points[1].xyz[0]-r.data.stop[0].points[1].xyz[0])]);
  }
  $('metrics').replaceChildren(...rows.map(([label,value])=>{
    const row=document.createElement('div'),b=document.createElement('b');
    b.textContent=value;row.append(label,b);return row;
  }));
  $('limit').textContent='Stations run forward from the aft perpendicular. '+(q.plan?
    'The independent deck fit leaves the stair out. Positive offsets are to port.':
    'The accepted profile calibration measures height above the keel. ')+(q.group<2?
    ' The tread span, the opening and the lift face may have different limits. Only the orange source edges are being reviewed.':
    ' Lengths run along the ship. The transverse width across the ship remains unknown.');
  if(q.id==='lift')$('limit').textContent='Each span is the average distance along the two lift dividers to the opposite wall on that sheet. The independent fit uses no lift or stair controls. E and D agree in span even though their absolute positions differ by about 26 cm. The live fit already uses the lift. C and B provide a second comparison.';
  if(q.id==='foreGap')$('limit').textContent='Both stations are measured from the aft perpendicular. No opening width or clearance is inferred.';
  $('evidence').showModal();
}

export function edgeReport(report){
  const {stair,data}=report;
  const amber=0xffa04d,teal=0x75e4ca,steel=0x567988;
  function draw(q,trial,{face,line}){
    const source=(point,i)=>{
      const {xyz:[x,y,z],earlier:[a,b]}=point;
      return q.plan?[trial?x:a,trial?y:b,z]:[trial?x:a,i?-.8:.8,trial?z:b];
    };
    if(q.id==='lift'){
      for(const [i,d] of ['E','D'].entries()){
        const position=p=>[trial?p.x:p.prior,p.y,p.z];
        const [a,b]=report.lift[d];
        const pts=[a.near,a.far,b.far,b.near].map(position);
        line(pts,steel,true);
        const [left,,,right]=pts,color=i?teal:amber;
        face([left,right,[right[0],right[1],right[2]+.22],[left[0],left[1],left[2]+.22]],color);
        if(a.alternative)line([a.alternative,b.alternative].map(position),0x86969d);
      }
      return 'Orange marks the proposed wall on E and teal marks D. Blue lines follow the two dividers to the far wall. Grey marks the other E stroke. The decks retain their measured offsets.';
    }
    if(q.id==='foreGap'){
      const [lower,upper]=data.foreGap;
      const projected=p=>trial?p.xyz:[p.earlier[0],0,p.earlier[1]];
      const pts=[upper.points[0],upper.points[1],lower.points[1],lower.points[2]].map(projected);
      line(pts,amber);
      for(const p of [lower.points[1],upper.points[1]]){
        const [x,y,z]=projected(p);
        line([[x-.16,y,z],[x,y,z]],amber);
      }
      return 'One upright on the same profile. Orange ticks locate the two landings. No sideways separation has been added.';
    }
    if(q.group<2){
      const levels=q.plan?q.panels.map(p=>p[0]):q.id==='mouth'?['F']:['F','E'];
      for(const rise of stair.rises.filter(r=>levels.includes(r.d))){
        face(rise.landing.map(p=>[...p,rise.z]),steel,.34);
        for(const flight of rise.flights)for(const t of flight)face(t.p.map(p=>[...p,t.z]),steel,.21);
      }
    }else{
      const prefix=q.group===2?'g':'e';
      for(const id of [prefix+'Left',prefix+'Right',prefix+'Flare']){
        if(q.id===id)continue;
        data[id].forEach(({points},i)=>line(points.map(p=>source(p,i)),steel));
      }
    }
    data[q.id].forEach(({points},i)=>{
      const pts=points.map(p=>source(p,i)),color=i?teal:amber;
      const add=([x,y,z])=>q.plan?[x,y,z+.12]:[x,y+(i?-.2:.2),z];
      for(let j=1;j<pts.length;j++)face([pts[j-1],pts[j],add(pts[j]),add(pts[j-1])],color,.92);
      const [x,y,z]=pts[1];
      line([[x,y,z-.16],[x,y,z+.2]],color);
    });
    return 'Orange follows the left drawing, teal the right. '+(q.group<2?
      'Blue shows the stair after the height correction. The opening is still under review. ':
      'Blue shows the other roof edges for context. ')+(q.plan?
      'Plan marks are shown at floor height.':'The two profile traces are separated sideways for visibility.');
  }
  return {...report,draw,before:{},trial:{}};
}
// Overlay the live treads using the inverse independent axes. A mismatch
// stays visible because neither edge is a control for this projection.
export function edgeGuide(view,report){
  const {step,panel,c,X,Y}=view;
  if(step.id==='lift')return liftGuide(view,report.lift[panel[0]]);
  if(step.id==='foreGap')return uprightGuide(view);
  if(step.group>1||$('ghost').getAttribute('aria-pressed')!=='true')return runGuide(view);
  const d=panel[0],{keel,scale,stations}=macroReceipt.calibrated.profile;
  const stationAxis=stations.map(([u,x])=>[x,u]);
  const paper=step.plan?toPaper(report.axes[d]):([x,z])=>{
    const u=interpolate(stationAxis,x);
    return [u,interpolate(keel,u)-z*scale];
  };
  c.save();c.setLineDash([8,5]);c.lineJoin='round';c.globalAlpha=.77;
  const line=points=>{
    c.beginPath();
    points.map(paper).forEach(([u,v])=>c.lineTo(X(u),Y(v)));
    c.lineWidth=4;c.strokeStyle='#fff';c.stroke();
    c.lineWidth=2.2;c.strokeStyle='#02695e';c.stroke();
  };
  for(const r of report.stair.rises){
    if(step.plan&&r.d!==d)continue;
    if(!step.plan&&r.d==='D')continue;
    if(step.plan)line([...r.landing,r.landing[0]]);
    for(const flight of r.flights){
      for(const {p,z} of flight){
        if(step.plan)line(p.slice(0,2));
        else{
          const xs=p.map(a=>a[0]);
          line([[Math.min(...xs),z],[Math.max(...xs),z]]);
        }
      }
      if(step.plan){
        const last=flight.at(-1).p;
        line([flight[0].p[0],last[3],last[2],flight[0].p[1]]);
      }
    }
  }
  c.restore();
}

// Pinpoint the two T junctions without painting over their black ink.
function liftGuide({c,X,Y,w,h,s,panel},rows){
  const x=X(panel[2]),y=Y(panel[3]),[a,b]=rows;
  c.save();
  const l=X((a.alternative??a.near).u-12),r=X(a.far.u+6);
  const top=Y(a.near.v-21),bottom=Y(b.near.v+21);
  c.beginPath();c.rect(0,0,w,h);c.roundRect(l,top,r-l,bottom-top,9);
  c.fillStyle='#091e2b72';c.fill('evenodd');
  function stroke(pts,guide=false){
    c.beginPath();pts.forEach(p=>c.lineTo(...p));
    c.setLineDash(guide?[5,4]:[]);c.lineCap='round';c.lineJoin='round';
    c.strokeStyle='#fff9e6';c.lineWidth=guide?3:6;c.stroke();
    c.strokeStyle=guide?'#376069':'#de5104';c.lineWidth=guide?1.7:3.6;c.stroke();
    c.setLineDash([]);
  }
  const clearance=Math.min(22,9*s);
  for(const {near,far} of rows){
    const xx=X(near.u),yy=Y(near.v);
    stroke([[xx+clearance,yy],[X(far.u-9),yy]]);
    for(const sign of [-1,1])stroke([[xx,yy+sign*clearance],[xx,yy+sign*25*s]]);
  }
  if(x>0&&x<w&&y>0&&y<h){
    function tag(label,cx,cy,guide){
      c.font='bold 13px Segoe UI,sans-serif';c.textBaseline='middle';c.textAlign='center';
      const width=c.measureText(label).width+18;
      cx=Math.max(5+width/2,Math.min(w-5-width/2,cx));cy=Math.max(18,Math.min(h-18,cy));
      c.fillStyle=guide?'#f1f4f4ea':'#ffa04d';c.beginPath();c.roundRect(cx-width/2,cy-14,width,28,5);c.fill();
      c.fillStyle=guide?'#345562':'#321802';c.fillText(label,cx,cy);
    }
    const dx=Math.min(92,w*.23);
    const y0=Y(a.near.v-26);
    stroke([[x,y0],[x+dx*.5,y0-16]]);
    tag(panel[5].tag,x+dx*.67,y0-23,false);
    if(a.alternative){
      const px=X(a.alternative.u),py=Y(b.near.v-14);
      stroke([[px,py],[px-dx*.75,py-15]],true);
      tag('Stair side',px-dx,py-19,true);
    }
  }
  c.restore();
}
function uprightGuide({c,X,Y,w,h,s,panel}){
  const x=X(panel[2]),y=Y(panel[3]);
  c.save();c.fillStyle='#10283370';
  c.beginPath();c.rect(0,0,w,h);c.rect(x-55*s,0,76*s,h);c.fill('evenodd');
  // A continuous side marker keeps the full length of the ink visible.
  const u=x+Math.max(7,4*s);
  c.beginPath();c.moveTo(u,Y(panel[5].trace[0][1]));c.lineTo(u,Y(panel[5].trace.at(-1)[1]));
  c.strokeStyle='#fffbeb';c.lineWidth=6;c.stroke();c.strokeStyle='#df5306';c.lineWidth=3.5;c.stroke();
  if(u>0&&u+102<w&&y>20&&y<h-20){
    c.fillStyle='#ffa04d';c.beginPath();c.roundRect(u+5,y-14,94,28,5);c.fill();
    c.font='bold 13px Segoe UI,sans-serif';c.fillStyle='#311806';c.textBaseline='middle';c.fillText('Right edge',u+10,y);
  }
  c.restore();
}