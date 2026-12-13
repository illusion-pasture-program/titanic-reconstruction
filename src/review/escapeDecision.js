import {cards,cm,fitViews} from './escapeCases.js';
import {surveyScope} from '../ship/escapeStudy.js';

export async function hash(data){
  const json=JSON.stringify(data,(_,v)=>typeof v==='number'?+v.toFixed(7):v);
  const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(json));
  return Array.from(new Uint8Array(bytes),v=>v.toString(16).padStart(2,'0')).join('');
}

export async function escapeChecks(study){
  const all=cards(study);
  // A check covers only what was shown. O, N and D are three separate
  // comparisons even though they share one inventory entry.
  const checks=all.flatMap(c=>c.item.trunks?c.item.trunks.map((t,j)=>({...c,key:'trunk-'+t.id,
    title:['After tunnel · O','Electric room · N','Pipe tunnel · D'][j],groups:c.groups.filter(g=>g.trunk===t),
    finding:[ 'The box follows O on four sheets. The aftmost tunnel has a separate exit toward the steering house.',
      'The electric-room escape is documented at its aft end. The boxes follow N up through F. The exit on E is unlocated.',
      'The D marks vary by '+cm(t.spread)+' across the beam. The orlop mark lies outside the modeled floor. I have left the connection open.'][j]})):[{...c,key:c.id}]);
  const asked=checks.filter(c=>c.decision);
  await Promise.all(checks.map(async c=>{
    c.hash=await hash([surveyScope,c.key,c.question,c.groups,c.item]);
    const fit=study.fits[c.key];
    if(!fit)return;
    const views=fitViews(c,fit);
    const original=c.hash;
    c.hash=await hash([original,fit,views.question,views.groups]);
    Object.assign(c,views,{facts:[...views.facts,...c.facts],fit});
  }));
  const scope=await hash(checks.map(c=>c.hash));
  return {checks,asked,scope};
}
