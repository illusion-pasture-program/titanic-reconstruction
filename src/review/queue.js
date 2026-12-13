import {reviews,ids} from '../ship/structureReviews.js';
import './queue.css';

const summaries=[
  'Nos. 1–3 · Compare open rims with enclosed spans through the holds.',
  'Nos. 5–6 · Check the trunk ends and the overhead marks on the orlop.',
  'No. 4 · Check both wings against the hull and the lower stores.',
  'C to G · Paired entrance, starboard continuation and the last narrow rise.',
  'C to G · Four lanes at the entrance and the reduced flight below F.',
  'P to N · Check the fan of partitions and the step in the flat at O.'
];
const plates=[['f-orlop',26,50],['a-C',40,50],['a-nara-c',78,15],['f-D',55,75],['a-nara-c',13,51],['a-tankTop',44,51]];
document.title='Titanic · Structural review queue';
document.body.className='queue';
document.body.innerHTML=`<main>
<nav><span>RMS TITANIC &nbsp; / &nbsp; RECONSTRUCTION</span><a href="/deck-fit.html?review=envelope" id="envelopeCheck">Ship structure ↗</a><a href="/deck-fit.html?review=electric-bay" id="electricCheck">Electric room ↗</a><a href="/deck-fit.html?review=tunnel-limits" id="tunnelCheck">Stern tunnels ↗</a><a href="/deck-fit.html?review=hatch-limits" id="hatchCheck">Aft hatches ↗</a><a href="/deck-fit.html?review=forward-bank" id="bankCheck">Forward stairs ↗</a><a href="/deck-fit.html?review=stair-junctions" id="junctionCheck">Stair junctions ↗</a><a href="/deck-fit.html?review=f-edges" id="edgeCheck">F deck · Edges ↗</a><a href="/deck-fit.html?review=structure-run" id="runCheck">Structural checks ↗</a><a href="/deck-fit.html?review=wall-m" id="wallCheck">Switchboard wall ↗</a><a href="/deck-fit.html" id="deckCheck">Deck alignment ↗</a><a href="/rudder-fit.html" id="fitCheck">Rudder assembly ↗</a><a href="/stern.html" id="sternCheck">Stern &amp; rudder ↗</a><a href="/macro.html">Macro calibration ↗</a><a href="/alignment.html">Master drawings ↗</a><a href="/index.html">Ship model ↗</a></nav>
<header><div><h1>Structural reviews</h1><p>Start anywhere. Each approval adds one structure group and its measurements to the ship. Reopen it to withdraw that group alone.</p></div>
<aside><strong id="count">…</strong><span id="base">Reading decisions…</span></aside></header>
<section></section>
<footer>Q / A &nbsp; Change deck &nbsp; · &nbsp; Space &nbsp; Hide overlay &nbsp; · &nbsp; P &nbsp; Pin feedback &nbsp; · &nbsp; ← / → &nbsp; Change check</footer></main>`;
const cards=ids.map((id,i)=>{
  const {number,title}=reviews[id],[image,x,y]=plates[i];
  const link=document.createElement('a');
  link.href='?review='+id;
  link.innerHTML=`<div class="print" style="background-image:url('/evidence/structures/${image}.png');background-position:${x}% ${y}%"><span>${number}</span></div>
  <article><small>Loading…</small><h2>${title}</h2><p>${summaries[i]}</p>
  <div><progress value="0" max="${reviews[id].path.length}"></progress><b>Open →</b></div></article>`;
  document.querySelector('section').append(link);return link;
});
const get=async url=>{const r=await fetch(url,{cache:'no-store'});if(!r.ok)throw Error(url);return r.json();};
async function refresh(){
  get('/api/review-draft/envelope').then(r=>{
    document.getElementById('envelopeCheck').textContent='Ship structure · '+(r.status==='approved'?'approved':r.confirmed.length+'/9')+' ↗';
  }).catch(()=>{});
  get('/api/review-draft/electric-bay').then(r=>{
    document.getElementById('electricCheck').textContent='Electric room · '+(r.status==='approved'?'approved':r.confirmed.length+'/12')+' ↗';
  }).catch(()=>{});
  get('/api/review-draft/tunnel-limits').then(r=>{
    document.getElementById('tunnelCheck').textContent='Stern tunnels · '+(r.status==='approved'?'approved':r.confirmed.length+'/12')+' ↗';
  }).catch(()=>{});
  get('/api/review-draft/hatch-limits').then(r=>{
    document.getElementById('hatchCheck').textContent='Aft hatches · '+(r.status==='approved'?'approved':r.confirmed.length+'/12')+' ↗';
  }).catch(()=>{});
  get('/api/review-draft/forward-bank').then(r=>{
    document.getElementById('bankCheck').textContent='Forward stairs · '+(r.status==='approved'?'approved':r.confirmed.length+'/12')+' ↗';
  }).catch(()=>{});
  get('/api/review-draft/stair-junctions').then(r=>{
    document.getElementById('junctionCheck').textContent='Stair junctions · '+(r.status==='approved'?'approved':r.confirmed.length+'/12')+' ↗';
  }).catch(()=>{});
  get('/api/review-draft/f-edges').then(r=>{
    document.getElementById('edgeCheck').textContent='F deck · '+(r.status==='approved'?'approved':r.confirmed.length+'/12')+' ↗';
  }).catch(()=>{});
  get('/api/review-draft/structure-run').then(r=>{
    document.getElementById('runCheck').textContent='Structural checks · '+(r.status==='approved'?'approved':r.confirmed.length+'/12')+' ↗';
  }).catch(()=>{});
  get('/api/review-draft/wall-m').then(r=>{
    document.getElementById('wallCheck').textContent='Switchboard wall · '+(r.status==='approved'?'approved':r.confirmed.length+'/2')+' ↗';
  }).catch(()=>{});
  get('/api/review-draft/deck-fit').then(r=>{
    document.getElementById('deckCheck').textContent='Deck alignment · '+(r.status==='approved'?'approved':r.confirmed.length+'/4')+' ↗';
  }).catch(()=>{});
  get('/api/review-draft/rudder-fit').then(r=>{
    const status=r.status==='approved'?'Approved':r.confirmed.length+' / 4';
    document.getElementById('fitCheck').textContent='Rudder assembly · '+status+' ↗';
  }).catch(()=>{});
  get('/api/review-draft/stern-study').then(r=>{
    const status=r.promoted?'In model':r.status==='approved'?'Approved':r.confirmed.length+' / 5';
    document.getElementById('sternCheck').textContent='Stern & rudder · '+status+' ↗';
  }).catch(()=>{});
  const done=await Promise.all(ids.map(async(id,i)=>{
    const card=cards[i],state=card.querySelector('small');
    try{
      const [record,notes]=await Promise.all([get('/api/review-draft/'+id),get('/api/reviews/'+id)]);
      const n=record.confirmed.length,total=reviews[id].path.length,yes=record.status==='approved';
      card.classList.toggle('approved',yes);
      state.textContent=(yes?'✓ Approved':n===total?'Ready to approve':n?'Draft':'New')+' · '+n+'/'+total+' checks'+(notes.length?' · '+notes.length+' notes':'');
      card.querySelector('b').textContent=yes?'Inspect →':n?'Resume →':'Review →';
      card.querySelector('progress').value=n;return yes;
    }catch{state.textContent='Decision unavailable';return false;}
  }));
  document.getElementById('count').textContent=done.filter(Boolean).length+' of '+ids.length+' approved';
  const base=await get('/api/review-draft/firemen');
  document.getElementById('base').textContent='Revision '+base.revision+' · 08 '+base.status;
}
window.addEventListener('pageshow',refresh);
window.addEventListener('focus',refresh);
refresh();
