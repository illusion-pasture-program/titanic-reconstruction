import {connections,stairSurvey} from '../ship/shipSections.js';
import {runGuide} from './structureRunView.js';
import {project} from '../../alignment/deck-fit.mjs';
import {compileEnvelope} from '../ship/envelope.js';
import {interpolate} from '../../alignment/profile-datum.mjs';
const $=id=>document.getElementById(id);
const cm=x=>Math.round(x*100),m=x=>x.toFixed(2)+' m';
const node=(tag,text)=>{const e=document.createElement(tag);e.textContent=text;return e;};
export function native(f,[x,y]){
  const v=-y*f.scale;
  const u=interpolate(f.stations.map(([a,b])=>[b,a]),x)+v*f.skew;
  return [u,v+interpolate(f.centre,u)];
}
export function envelopeReport(data){
  const model=compileEnvelope(data);
  return {...data,model,spans:connections(data,model),survey:stairSurvey(data,model)};
}
export function envelopeGuide(view,r){
  const {c,X,Y,panel}=view;
  const {sheet,nara}=panel[5],s=r.sheets[sheet];
  if(!s||$('ghost').getAttribute('aria-pressed')!=='true')return runGuide(view);
  const prior=$('prior').getAttribute('aria-pressed')==='true';
  const paths=r.lines[sheet];
  function point([u,v]){
    if(nara){
      const [a,,x,,e,y]=s.plan.toScan;
      return [X((u-x)/a),Y((v-y)/e)];
    }
    return [X(u),Y(v)];
  }
  c.save();
  for(const path of paths){
    const pts=prior?path.old:path.points.map(p=>native(s.fit,p));
    c.beginPath();for(const p of pts)c.lineTo(...point(p));c.closePath();
    c.lineWidth=5;c.strokeStyle='#fffdf4cf';c.stroke();
    c.lineWidth=2.7;c.strokeStyle=prior?'#7b3fa6':'#007269';c.stroke();
  }
  c.restore();
}
export function envelopeEvidence(step,r){
  $('title').textContent=step.title+' · Structural fit';
  $('explain').textContent=step.detail;
  const {model}=r,rows=[];
  const [,x,y]=step.focus;
  if(step.id==='wall')rows.push(['Aft edge to C',m(model.cuts.find(c=>c.reading).a)],['Forward edge',m(model.cuts.find(c=>c.reading).b)]);
  if(step.id==='apron')rows.push(['Smallest edge margin',m(Math.min(...model.cuts.filter(c=>c.deck==='lowerOrlop').map(c=>c.margin)))]);
  if(step.id==='gallery'){
    const cut=model.cuts.find(c=>c.name==='Gallery air space');
    rows.push(['Proposed air space',m(cut.b-cut.a)+' × '+m(cut.hi-cut.lo)]);
  }
  if(step.id==='wings'){
    const delta=step.panels.map(p=>{
      const {sheet,trace,nara}=p[5],{fit,plan}=r.sheets[sheet];
      const [a,,x,,b,y]=plan.toScan;
      return [trace[0],trace.at(-1)].map(([u,v])=>project(fit,nara?[x+a*u,y+b*v]:[u,v])[0]);
    });
    delta.forEach(([a,b],i)=>rows.push([step.panels[i][1]+' · Forward run',m(b-a)]));
    rows.push(['NARA forward shift at start / end',delta[1].map((u,i)=>cm(u-delta[0][i])+' cm').join(' / ')]);
  }
  if(step.id==='seam')rows.push(['G · Peak bend',cm(r.sheets.G.before.bend)+' → '+cm(r.sheets.G.after.bend)+' cm']);
  for(const p of step.panels){
    const s=r.sheets[p[5].sheet];if(!s)continue;
    rows.push([p[1]+' · Peak bend',cm(s.before.bend)+' → '+(100*s.after.bend).toFixed(1)+' cm']);
    if(s.fit.lift?.used)rows.push(['Lift miss before adding it',m(Math.abs(s.fit.lift.error))]);
  }
  if(step.group>0){
    const floor=model.floors.find(f=>f.d===step.focus[0]);
    const edges=floor.strips.flatMap(t=>[t.a,t.b]).sort((a,b)=>Math.abs(x-a)-Math.abs(x-b));
    rows.push(['Nearest deck break from AP',m(edges[0])]);
  }
  $('metrics').replaceChildren(...rows.map(([k,v])=>{const div=node('div',k);div.append(node('b',v));return div;}));
  $('limit').textContent='Bend measures the largest departure from a straight 4 m chord on that sheet. A smaller bend alone cannot establish accuracy. The 1911 drawings are design evidence. Approval covers the marked readings only.';
  $('evidence').showModal();
}
export function envelopeAudit(r){
  const model=r.model;
  const rows=$('rows');rows.replaceChildren();
  const beyond=c=>Math.abs(c.errors[1])>.25;
  const rms=(list,i)=>list.length?cm(Math.sqrt(list.reduce((s,h)=>s+h.errors[i]**2,0)/list.length)):'—';
  $('summary').textContent=r.checks.filter(beyond).length+' of '+r.checks.length+' drawing readings differ by over 25 cm. Repeated marks can describe one structure. '+r.moves.filter(o=>o.move>.25).length+' of '+r.moves.length+' marks shift over 25 cm in projection. Physical geometry stays fixed for this comparison.';
  for(const [d,s] of Object.entries(r.sheets)){
    const f=s.fit,checks=r.checks.filter(o=>o.d===d),moves=r.moves.filter(o=>o.d===d);
    const h=r.hull.filter(o=>o.d===d),row=node('tr',''),button=node('button',d),td=node('td','');
    td.append(button);row.append(td);
    const vals=[f.direct+' / '+f.stations.length,f.scale.toFixed(2),[s.before,s.after].map(o=>(o.bend*100).toFixed(1)).join(' → '),
      h.length?rms(h,0)+' → '+rms(h,1):'—',checks.filter(beyond).length+' / '+checks.length,cm(Math.max(0,...moves.map(o=>o.move)))];
    for(const v of vals)row.append(node('td',v));rows.append(row);
    row.onclick=()=>{
      for(const b of rows.children)b.classList.toggle('active',b===row);
      const more=$('more');more.replaceChildren(node('h3',d+' · '+f.stations.length+' stations'));
      more.append(node('p',f.stations.map(([,u,name])=>name+' '+m(u)).join(' · ')));
      if(f.lift)more.append(node('p','Aft lift before correction '+cm(f.lift.error)+' cm. '+(f.lift.used?'Used on this sheet. Nearby stairs share that reference.':'Held out on this sheet.')));
      function add(title,items){
        if(!items.length)return;
        const group=node('details','');group.append(node('summary',title),node('p',items.join(' · ')));more.append(group);
      }
      if(checks.length){
        const list=node('details','');
        list.append(node('summary','Locate drawing readings · cm, largest first'));
        for(const c of checks.sort((a,b)=>Math.abs(b.errors[1])-Math.abs(a.errors[1]))){
          const b=node('button',c.name+' '+(c.axis?'Y':'X')+' '+c.errors.map(cm).join(' → ')+' ↗');
          b.onclick=()=>$('sectionTool').onclick({d,id:c.id});
          list.append(b);
        }
        more.append(list);
      }
      add('Change to existing marks in cm',moves.sort((a,b)=>b.move-a.move).map(o=>o.name+' '+cm(o.move)));
      add('Station omitted in turn, cm',f.loo.map(([k,v])=>k+' '+cm(v)));
    };
    if(d==='E')row.click();
  }
  $('validation').textContent='The alternate fit keeps '+r.wallCount+' wall links. The '+r.hull.length+' hull points change from '+rms(r.hull,0)+' to '+rms(r.hull,1)+' cm RMS. These points helped define the hull. '+model.links.length+' adjacent opening comparisons test overlap in plan. Across '+r.climbs.length+' stair rises, '+model.contacts.filter(c=>c.gap<=.001).length+' of '+model.contacts.length+' flight centre points touch a floor. '+model.issues.length+' conflicts found. These checks do not certify headroom or passage. The lower orlop borrows its transverse scale from F and G. The 3D view omits camber, thickness and unresolved local openings.';
  const total=k=>r.survey.reduce((s,o)=>s+o[k],0);
  $('validation').textContent+=' Across five lanes, '+total('missing')+' of '+total('approaches')+' approach samples lack a floor and '+total('blocked')+' of '+total('samples')+' tread samples fall outside a cut. The smallest separation to a tread or landing on the next rise is '+m(Math.min(...r.survey.map(o=>o.min)))+'. These are surface checks. They exclude beams, slab thickness and spirals.';
  $('sheets').querySelector('a').href='/data/evidence/envelope.json';
  $('sheets').showModal();
}