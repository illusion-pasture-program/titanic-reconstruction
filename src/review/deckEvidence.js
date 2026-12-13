const $=id=>document.getElementById(id);
const cm=v=>v==null?'—':(v*100).toFixed(1);
const gap=x=>cm(Math.abs(x))+' cm';
const pair=a=>a.map(cm).join(' → ');
function node(tag,text){const el=document.createElement(tag);el.textContent=text;return el;}
export function evidence(step,{before:a,trial:b}){
  const diff=id=>gap(b.controls[id].error)+' '+(b.controls[id].error<0?'aft':'forward');
  const span=o=>(2*o.r.y1).toFixed(2)+' m';
  const rows={
    casing:[['G opening width',span(a.bays.G)+' → '+span(b.bays.G)],
      ['L omitted · F / G / Orlop / Tank top',['F','G','orlop','tankTop'].map(d=>cm(b.sheets[d].fit.loo.find(([name])=>name==='bulkhead L')[1])).join(' / ')+' cm'],
      ['G platform to L',gap(b.bays.G.t.platformEnd-b.bays.G.t.x1)],
      ...['E','F','G'].map(d=>[d+' · worst gap at test sections',pair([a,b].map(r=>Math.max(...r.bays[d].gaps.map(Math.abs))))+' cm'])],
    landing:[['Wall at stair vs M',pair([a,b].map(r=>r.sheets.D.landingWall))+' cm'],
      ['Landing edge vs M',diff('ink.second.D.0')],['Same check on C',diff('ink.second.C.0')],['Same check on E',diff('ink.second.E.0')]],
    grand:[['Turn on E',diff('ink.grand.E.1')],['Aft edge on F',diff('ink.grand.F.0')],['Forward edge on F',diff('ink.grand.F.1')]],
    forward:['C','D','E','F','G'].map(d=>[d+' · starboard midpoint',diff('ink.forward-third.'+d+'.0')])
  };
  $('title').textContent=step.title;$('explain').textContent=step.detail;
  $('metrics').replaceChildren(...rows[step.id].map(([label,value])=>{
    const r=node('div',label);r.append(node('b',value));return r;
  }));
  $('limit').textContent=step.id==='casing'?'A seam crosses all four lower drawings. Leaving L out predicts it 30–52 cm forward on each. The visible bulkhead and its documented station take priority over that interpolation.':step.id==='grand'?'There is also an unresolved height difference at F beside the bunker. This question is only about the horizontal position.':'The trial uses one centreline and transverse scale per sheet. Stair readings cannot pull the paper into position. All four answers concern the printed evidence only.';
  $('evidence').showModal();
}
export function audit({sheets,trial:b,before:a,hull,changes}){
  const rows=$('rows');rows.replaceChildren();
  const checks=Object.values(b.controls);
  $('summary').textContent=checks.filter(o=>Math.abs(o.error)>.25).length+' of '+checks.length+
    ' stair and hatch readings miss their model target by over 25 cm. Several readings can describe one structure. The four questions cover the clearest conflicts.';
  function details(d,r){
    for(const row of rows.children)row.classList.toggle('active',r===row);
    const m=$('more'),f=b.sheets[d].fit;
    m.replaceChildren(node('h3',d+' · '+(f.direct===f.stations.length?'Bulkhead stations':f.direct?'Mixed stations':'Transferred stations')));
    m.append(node('p',f.stations.map(([,x,label])=>label+' '+x.toFixed(2)+' m').join(' · ')));
    const limit=d==='lowerOrlop'?'Only two stations. Breadth scale borrowed from F and G.':
      'Middle beam check '+cm(f.beam)+' cm. '+(f.direct<2?'Uptake centres transfer the profile scale. The ends are less certain.':'');
    m.append(node('p',limit+' End shifts at the first and last centre marks are '+sheets[d].endShift.map(gap).join(' and ')+'.'));
    function section(title,values){
      if(!values.length)return;
      const el=node('details','');el.append(node('summary',title),node('p',values.join(' · ')));m.append(el);
    }
    section('Comparisons in cm',f.checks.map(([name,e])=>name+' '+cm(e)).concat(
      b.transitions.filter(t=>t.d===d).map(t=>'Uptake '+t.n+' inner edges '+t.gaps.map(cm).join(' / '))));
    section('Boiler openings · edge changes in cm',changes.filter(o=>o.deck===d).map(o=>o.feature+' '+o.shift.map(cm).join(' / ')));
    section('Interior stations left out one at a time in cm',f.loo.map(([label,e])=>label+' '+cm(e)));
    section('Review readings by gap in cm',checks.filter(o=>o.d===d).sort((x,y)=>Math.abs(y.error)-Math.abs(x.error))
      .map(o=>o.origin+' '+o.name+' '+(o.axis?'Y':'X')+' '+cm(o.error)));
    section('Existing marks by maximum shift in cm',sheets[d].moved.map(o=>o.name+' '+cm(o.model)));
  }
  for(const [d,info] of Object.entries(sheets)){
    const s=b.sheets[d],f=s.fit,row=node('tr',''),btn=node('button',d),td=node('td','');
    td.append(btn);row.append(td);row.onclick=()=>details(d,row);
    for(const val of [f.direct+' / '+f.stations.length,f.scale.toFixed(2),pair([a.sheets[d].bow,s.bow]),
      info.hull[0]==null?'—':pair(info.hull),info.beyond+' / '+info.total,cm(info.moved[0]?.model)])row.append(node('td',val));
    rows.append(row);
    if(d==='G')details(d,row);
  }
  $('validation').textContent='The trial holds '+b.links+' shared walls and rebuilds '+b.cuts.length+
    ' boiler openings. Minimum sampled machinery clearance is '+gap(b.machinery.clearance)+
    '. The largest change to a boiler opening is '+gap(Math.max(...changes.flatMap(c=>c.shift.map(Math.abs))))+
    '. Firemen’s shaft clearance changes from '+gap(a.fire.shaft)+' to '+gap(b.fire.shaft)+
    '. This tight margin needs a follow-up before publication. Hull RMS across '+hull.count+' dashed hull marks changes from '+gap(hull.rms[0])+' to '+gap(hull.rms[1])+' between stations 10 and 248 m. These marks helped shape the hull. The 92 ft beam is a proxy where the outer stroke may be a rail. Bend measures departure from a 4 m chord. Lower bend alone cannot establish accuracy.';
  $('sheets').showModal();
}