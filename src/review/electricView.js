import {runGuide} from './structureRunView.js';
import {paperOverlay,traceBand} from './stairComparison.js';
import {electricGroups} from './electricBay.js';
import {tankTopHalfBreadth} from '../ship/structures.js';
const $=id=>document.getElementById(id);
const m=n=>n.toFixed(2)+' m';
const cm=n=>Math.round(Math.abs(n)*100)+' cm';
const center=(r,k,i=0)=>r.data[k][i].points[1].xyz;
export const paired=q=>['shoulder','ledge','dividerA','dividerB','foreSet'].includes(q.id);

export function electricGuide(view,r){
  const {step,panel}=view,options=panel[5],t=options.trace;
  if(paired(step)&&$('ghost').getAttribute('aria-pressed')==='true'){
    // Project the detailed figure onto the independently calibrated sheet.
    // Leave the native Fig. 122 reading on the right for direct comparison.
    if(panel===step.panels[0]){
      const {line,finish}=paperOverlay(view,r,panel[0]);
      line(r.data[step.id][1].points.map(({xyz:[x,y,z]})=>[x,step.plan?y:z]));
      finish();return;
    }
  }
  if(step.id==='rounds'){
    const [[a,b],[u,v],[x,y]]=t;
    const stroke=Array.from({length:49},(_,i)=>{
      const theta=i*Math.PI/24;
      return [u+(x-a)/2*Math.cos(theta),(y+b)/2+((y+b)/2-v)*Math.sin(theta)];
    });
    return runGuide({...view,panel:[...panel.slice(0,5),{...options,trace:[...t,stroke[12]],strokes:[stroke]}]});
  }
  return runGuide(view);
}

export function electricEvidence(step,r){
  $('title').textContent=electricGroups[step.group]+' · '+step.title;
  $('explain').textContent=step.detail;
  const rows=[];
  for(const [i,{d,points}] of r.data[step.id].entries()){
    const {xyz:[x,y,z],alt,earlier}=points[1];
    rows.push([step.panels[i][1],step.plan?m(x)+' from AP':m(z)+' high']);
    if(step.plan)rows.push(['From centre',m(Math.abs(y))+(y>0?' port':' starboard')]);
    if(d==='fig')rows.push(['With 63 ft to outer wall',step.plan?m(alt[0])+' from AP':m(alt[2])+' high']);
    else if(step.plan)rows.push(['On registered sheet',m(earlier[0])+' from AP']);
    const excess=Math.max(...points.map(p=>p.overhang??0));
    if(excess)rows.push(['Outer trace beyond tank top',m(excess)]);
  }
  const v=r.validation.find(x=>x.id===step.id);
  if(v)rows.push(['Miss with inner wall',cm(v.inner)],['Miss with outer wall',cm(v.outer)]);
  else if(paired(step))rows.push(['Station difference',cm(center(r,step.id,0)[0]-center(r,step.id,1)[0])]);
  if(step.id==='stairs')rows.push(['Walkway height difference',cm(center(r,'stairs')[2]-center(r,'stairs',1)[2])]);
  $('metrics').replaceChildren(...rows.map(([k,v])=>{
    const row=document.createElement('div'),value=document.createElement('b');value.textContent=v;row.append(k,value);return row;
  }));
  const link=document.createElement('a');
  link.href='/evidence/magazine/pages_full/p0301.jpg';link.target='_blank';link.textContent='1911 · Central Station, p. 108 ↗';
  $('limit').replaceChildren('The text gives about 63 ft. We test that length from N to the inner or outer face of M. The inner fit misses the two tank dividers by 9 and 5 cm. The drawings share a publication. '+
    (step.plane==='section'?'Section heights use the tank top. The station is unknown. ':
    step.group===1?'Plan lines can extend past the floor as the hull widens above. They do not set a vertical wall. ':
    'AP is the aft perpendicular. Heights are above keel. '),link);
  $('evidence').showModal();
}

export function electricReport(r){
  const {N,M,outer,shelf,z}=r.bay;
  const rows=step=>r.data[step.id];
  const value=(p,trial)=>trial?p.xyz:p.alt;
  function rowsForBeds(report,trial){
    return report.data.beds.reduce((z,p)=>z+value(p.points[1],trial)[2]/2,0);
  }
  function draw(step,trial,tools){
    const {line,face,overview}=tools,blue=0x89b9d5,light=0xe1edf4;
    const section=step.plane==='section';
    if(step.plan){
      // Faint outlines are projections. They are never cut into the hull.
      for(const side of [-1,1]){
        const points=Array.from({length:65},(_,i)=>{
          const x=N+(outer-N)*i/64;
          return [x,side*tankTopHalfBreadth(x),z];
        });
        line(points,blue);
        const h=center(r,'shoulder'),u=r.data.shoulder[0].points[2].xyz;
        line([[M,0,z],[M,side*u[1],z],[outer,side*h[1],z],[outer,side*6.2,z]],light);
        const edge=(center(r,'dividerA')[1]+center(r,'dividerB')[1])/2;
        line([[N,side*edge,z],[outer,side*edge,z]],blue);
        for(const k of ['dividerA','dividerB']){
          const x=center(r,k)[0];
          line([[x,side*edge,z],[x,side*tankTopHalfBreadth(x),z]],light);
        }
      }
      line([[N,-6.2,z],[N,6.2,z]],blue);
      line([[N,0,z],[M,0,z]],blue);
      if(overview){
        const bed=rowsForBeds(r,trial);
        for(const {outline} of r.footprints){
          const ring=outline.map(p=>[...p,bed]);
          line(ring,0x70e7da,true);
          ring.forEach((a,i)=>{
            const b=ring[(i+1)%ring.length];
            face([[a[0],a[1],z],[b[0],b[1],z],b,a],0x4fa3ab,.23);
          });
        }
        const h=center(r,'shoulder')[1],u=r.data.shoulder[0].points[2].xyz[1];
        const boundary=[[outer,-6.2],[outer,-h],[M,-u],[M,u],[outer,h],[outer,6.2]];
        for(let i=1;i<boundary.length;i++){
          const a=boundary[i-1],b=boundary[i];
          face([[...a,z],[...b,z],[...b,shelf],[...a,shelf]],0x98bbd3,.17);
        }
      }
    }else if(section){
      line([[-6.4,0,z],[6.4,0,z]],blue);
      line([[0,0,z],[0,0,shelf]],blue);
      for(const side of [-1,1]){
        const x=side*2.8,bed=rowsForBeds(r,trial);
        face([[x-1.25,0,z],[x+1.25,0,z],[x+1.25,0,bed],[x-1.25,0,bed]],blue,.12);
      }
    }else{
      line([[N,0,z],[M,0,z],[M,0,shelf],[outer,0,shelf],[outer,0,r.bay.top]],blue);
      if(step.id==='stairs')line(rows(step).map(p=>value(p.points[1],trial)),light);
    }
    rows(step).forEach(({points},i)=>{
      const pts=points.map(p=>value(p,trial).slice());
      if(step.id==='rounds'){
        const [[a,,h],[x,,v],[b,,j]]=pts;
        pts.length=0;
        for(let k=0;k<=48;k++){
          const t=k*Math.PI/24;
          pts.push([x+(b-a)/2*Math.cos(t),0,(h+j)/2+(v-(h+j)/2)*Math.sin(t)]);
        }
      }
      traceBand(pts,i?0x78edd2:0xffa04d,step,tools);
    });
    return 'Orange follows the left view and mint the right. '+(section?
      'Section as printed. Blue marks the tank top and centre. Supports are schematic.':
      step.plan&&overview?'The four bases show approximate footprints at the measured bed height. M is a proposed boundary.':step.plan?'Blue marks the floor limit and tank edge. White shows the proposed wall and dividers.':'Blue shows the accepted switchboard return.')+
      (rows(step).some(row=>row.d==='fig')?' Switch the 63 ft endpoint to test Figure 122.':' Both readings use the same plan.');
  }
  function focus(step){
    const axis=step.plan?1:2;
    const pts=rows(step).flatMap(p=>p.points.flatMap(v=>[v.xyz,v.alt]));
    if(step.plane==='section')pts.push([0,0,z]);
    const extent=k=>{
      const coords=pts.map(p=>p[k]),a=Math.min(...coords),b=Math.max(...coords);
      return [(a+b)/2,b-a];
    };
    const [x,w]=extent(0),[v,h]=extent(axis);
    return {center:step.plan?[x,v,z]:[x,0,v],width:Math.max(w*1.35,5),height:Math.max(h*1.5,3)};
  }
  return {...r,overview:true,draw,focus,before:{},trial:{}};
}
