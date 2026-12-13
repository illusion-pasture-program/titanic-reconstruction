import {rawPoint} from '../ship/reviewEdges.js';

const $=id=>document.getElementById(id);
const fmt=x=>x.toFixed(2)+' m';
export function boilerHeader(){
  document.title='Boiler uptakes · Titanic review';
  document.body.classList.add('turbine','boilers');
  document.querySelector('.wordmark span').textContent='RMS TITANIC   /   STRUCTURAL REVIEW   04';
  document.querySelector('h1').textContent='Boiler uptakes · K to D';
  const link=document.createElement('a');
  link.href='?review=machinery';link.textContent='05 · Boiler rooms 1 & 2 →';
  document.querySelector('.wordmark').append(' ',link);
  $('route').setAttribute('aria-label','Review 04 progress');
  document.querySelector('#review-dialog .tag').textContent='Review 04 · Boiler uptakes';
  $('mode').innerHTML='<button data-mode="joined">Assembled</button><button data-mode="all">All three</button><button data-mode="apart">Exploded</button><button data-mode="solo">Solo</button><button data-mode="section">Section</button>';
}

export function boilerControls(bay,plans,session,choose,level,revision){
  const {boilers,rows}=bay;
  const stages=document.createElement('div');
  stages.className='row';stages.id='uptakes';
  $('overall').after(stages);
  const buttons=boilers.groups.map(g=>{
    const b=document.createElement('button');
    b.onclick=()=>choose(g.n);
    stages.append(b);
    return {g,b};
  });
  for(const deck of [...rows.map(r=>r.deck),'Profile']){
    const b=document.createElement('button');
    b.textContent=deck;b.onclick=()=>level(deck);
    $('levels').append(b);
  }
  const dialog=document.createElement('dialog');
  dialog.id='evidence';dialog.setAttribute('aria-labelledby','evidence-title');
  dialog.innerHTML='<div class="row"><span class="tag">Review 04 · Source comparison</span><button autofocus>Close</button></div>'+
    '<h2 id="evidence-title"></h2><p id="explain"></p><div id="details"></div><p id="finding"></p>';
  document.body.append(dialog);
  dialog.querySelector('button').onclick=()=>dialog.close();
  const compare=document.createElement('button');
  compare.textContent='Compare drawings';
  $('show').after(compare);
  compare.onclick=()=>{
    const {n,ids,rooms,mid}=boilers.group;
    $('evidence-title').textContent='Uptake '+n+' · Boiler rooms '+rooms;
    const trace=boilers.traces[n];
    const delta=d=>Math.max(...trace.measured[d].map((x,j)=>Math.abs(x-trace.inner[d][j])));
    const reason=n===3?'Plate VI shows a square passage at J and a 47 cm upright foot above F on the forward slope. NARA rounds that foot.':
      'The NARA forward slope meets F about '+fmt(trace.forward-bay.fit.consensus['uptake '+n+', forward opening'].perDeck.F.x[1])+' farther forward than the existing F mark. This draft uses NARA. Plate VI only covers rooms 1 and 2.';
    const roof=n===2?'The two level bunker tops meet at a vertical step of about 47 cm. The upper part of bulkhead G lines up with the step. The lower part meets the lower landing farther forward. ':'';
    $('explain').textContent=roof+reason+' Amber follows the casing. Blue separates the fan trunks. Purple traces the flue in section only. Click a drawing to enlarge the original.';
    $('details').replaceChildren();
    const sources=['profile',...(n===3?['boilerElev','boilerPlan']:[]),'section','C','nara-c','D','E','F','G'];
    const fixed={
      boilerElev:[1610,1890,2580,1680,'Plate VI · Rooms 1 and 2 · Elevation'],
      boilerPlan:[1630,1540,2860,2740,'Plate VI · Rooms 1 and 2 · Plan'],
      section:[970,1780,1720,1940,'Fig. 14 · Midship section · E ledge and coal'],
      'nara-c':[{3:3755,2:4800,1:5870}[n],510,820,380,'NARA · C deck · Casing between fan trunks']
    };
    for(const key of sources){
      const profile=key==='profile',p=plans[key];
      const [x,y]=fixed[key]?[]:rawPoint(bay.fit.reconciliation[key],[mid,profile?12:0]);
      const [u,v,w,h,title]=fixed[key]??[(x-p.x0)*p.pxPerM,(p.yTop-y)*p.pxPerM,1110,profile?730:key==='G'?870:key==='F'?620:375];
      const card=document.createElement('figure'),image=new Image(),canvas=document.createElement('canvas');
      const caption=document.createElement('figcaption'),zoom=document.createElement('button');
      if(title)caption.textContent=title;
      else if(profile)caption.textContent='NARA profile · Flues and coal bunkers';
      else{
        const cuts=boilers.picks(rows.find(r=>r.deck===key));
        caption.textContent=key+' · '+cuts.map(c=>c.core?fmt(c.core[1]-c.core[0])+' casing · '+fmt(c.x1-c.x0)+' overall':(c.x1-c.x0).toFixed(2)+' × '+fmt(c.h*2)).join(' and ');
      }
      canvas.width=w;canvas.height=h;
      image.onload=()=>canvas.getContext('2d').drawImage(image,u-w/2,v-h/2,w,h,0,0,w,h);
      image.onerror=()=>caption.textContent+=' · Drawing unavailable';
      image.src=(key==='nara-c'?'/alignment/':'/evidence/plans/')+p.file;
      zoom.className='zoom-source';zoom.title='Enlarge '+key;
      zoom.onclick=()=>{card.classList.toggle('enlarged');card.scrollIntoView({block:'nearest'});};
      zoom.append(canvas);card.append(zoom,caption);$('details').append(card);
    }
    const offset=boilers.station(ids[1],'F')-mid;
    $('finding').textContent='Bulkhead '+ids[1]+(offset?' moves '+fmt(Math.abs(offset))+' toward the stern at F':' stays at the same station')+
      ' and ends at E. Before local registration, the largest differences between the plan dividers and the NARA section were '+['C','D','E'].map(d=>fmt(delta(d))+' on '+d).join(', ')+'. The original marks are unchanged. Widths between decks are inferred.';
    dialog.showModal();dialog.scrollTop=0;
  };
  return (row,profile,mode)=>{
    for(const {g,b} of buttons){
      const confirmed=boilers.path.filter(c=>c.n===g.n&&session.answered(c)).length;
      b.textContent='No. '+g.n+' · '+g.ids[0]+'–'+g.ids[2]+'  '+confirmed+'/3';
      b.setAttribute('aria-pressed',String(g===boilers.group));
    }
    for(const b of $('levels').children)b.setAttribute('aria-pressed',String(b.textContent===(profile?'Profile':row.deck)));
    const group=boilers.group;
    const cuts=boilers.picks(row),gap=cuts.length===2?cuts[1].x0-cuts[0].x1:0;
    $('measure-title').textContent='No. '+group.n+' · Rooms '+group.rooms;
    const core=cuts[0].core;
    $('size').textContent=profile?'Bulkhead '+group.ids[1]:cuts.length===2?fmt(gap)+' between':fmt(core[1]-core[0])+' casing';
    $('area').textContent=profile?'Purple · Flue in section only':core?row.deck+' · '+fmt(row.x1-row.x0)+' with fans':row.deck+' · '+row.area.toFixed(1)+' m² '+(gap?'combined':'envelope');
    const roof=bay.geometry.find(g=>g.roof)?.roof;
    const showRoof=profile&&group.n===2&&row.deck==='F';
    if(showRoof){
      $('size').textContent=fmt(roof.drop)+' step';
      $('area').textContent=fmt(roof.pivot-roof.step)+' between G stations';
    }
    $('show').textContent=showRoof?'◎ Zoom to roof':'◎ Show me';
    $('rev').textContent=(session.approval?'Approved':'Proposal')+' · NARA + plates · Rev '+revision;
    document.querySelector('.model .foot').innerHTML='<span><i></i> Deck &nbsp; <i class="gold"></i> Casing &nbsp; <i style="background:#62baff"></i> Fan trunks</span><span>'+
      (mode==='section'?'Slide across rooms '+group.rooms:mode==='all'?'All six boiler rooms · K to D':'Bulkhead '+group.ids[1]+' ends at E · Drag to orbit')+'</span>';
  };
}
