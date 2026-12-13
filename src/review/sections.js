import {slice} from '../ship/steppedBay.js';
import {deckZ} from '../ship/hull.js';
import {breadth} from '../ship/reviewEdges.js';

export function drawProfile(bay,screen,path,label){
  const [m,l]=bay.rows[0].ends;
  if(bay.boilers){
    for(const {guides} of Object.values(bay.boilers.traces))for(const line of guides)path(line,'#804084',1.5);
  }
  for(const g of bay.geometry){
    for(const [triangles,color,width] of [[g.plates,'#006c56',4],[g.platform,'#1574b8',5],[g.trunks??[],'#166ea0',2],[g.walls,'#ac5304',bay.boilers?2:3],
      [g.ends,'#0b5a61',2],[g.tank,'#0b5a61',4]]){
      for(const line of slice(triangles,1,0))path(line,color,width);
    }
    const left=bay.boilers?bay.boilers.group.limits[0]:m;
    const z=deckZ(g.deck,left);
    const [x,y]=screen([left,z]);
    label(x-20,y,g.deck,'#16534f');
  }
  const [x,y]=screen([bay.boilers?.group.mid??(m+l)/2,1.6]);
  label(x,y+22,'Tank top','#16534f');
}

// Same intersections as the longitudinal overlay, now looking at a frame
// from aft. Port (+y in the plan) appears on the left.
export function sectionView(bay,refresh,hit,locate){
  let [m,l]=bay.rows[0].ends;
  const pane=document.createElement('div');
  pane.id='frame';pane.hidden=true;
  pane.innerHTML='<svg viewBox="0 0 680 420" aria-label="Transverse section, looking forward"></svg>'+
    '<label>M <input type="range" aria-label="Distance from M" min="0" max="1000"> L <output></output></label>';
  document.getElementById('scene').append(pane);
  const label=pane.querySelector('label');
  const slider=pane.querySelector('input'),svg=pane.querySelector('svg');
  const station=x=>Math.max(m+.0001,Math.min(l-.0001,x));
  bay.station=(m+l)/2;
  slider.oninput=()=>{bay.station=station(m+(l-m)*Number(slider.value)/1000);refresh();};
  const unit=bay.boilers?16:19;
  function position(e,click){
    const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse());
    const point=[bay.station,(340-p.x)/unit,(373-p.y)/unit];
    const near=bay.rows.reduce((a,b)=>Math.abs(deckZ(a.deck,bay.station)-point[2])<
      Math.abs(deckZ(b.deck,bay.station)-point[2])?a:b);
    if(click)hit(near.deck,point);
    else locate(near.deck,point);
  }
  svg.onpointermove=e=>position(e,false);
  svg.onpointerleave=()=>locate(null,null);
  svg.onclick=e=>position(e,true);
  function update(deck,on){
    if(bay.boilers){
      const group=bay.boilers.group;
      [m,l]=group.limits;
      label.firstChild.textContent=group.ids[0];
      slider.nextSibling.textContent=group.ids[2];
      slider.setAttribute('aria-label','Distance from '+group.ids[0]);
      if(bay.station<m||bay.station>l)bay.station=group.mid;
    }
    pane.hidden=!on;bay.section=on;
    if(!on)return;
    const x=bay.station;
    slider.value=1000*(x-m)/(l-m);
    pane.querySelector('output').textContent='x '+x.toFixed(2)+' m';
    const lines=[],labels=[];
    const xy=([y,z])=>[(340-unit*y).toFixed(2),(373-unit*z).toFixed(2)];
    function text(y,z,title,color='#bad6da'){
      const [u,v]=xy([y,z]);
      labels.push(`<text x="${u}" y="${v}" fill="${color}">${title}</text>`);
    }
    const mint='#8affd6',gold='#ffc16a';
    for(const g of bay.geometry){
      for(const [faces,color,width] of [[g.hull,'#a3cbd8',3],[g.tank,'#6ebdd2',4],
        [g.plates,g.deck===deck?mint:'#97aeb9',g.deck===deck?5:3],[g.trunks??[],'#65bcff',2],[g.walls,gold,3],[g.platform,'#62baff',5]]){
        const segments=slice(faces,0,x);
        const d=segments.map(([a,b])=>'M'+xy(a)+'L'+xy(b)).join('');
        lines.push(`<path d="${d}" stroke="${color}" stroke-width="${width}" stroke-linecap="round"/>`);
        if(faces===g.plates&&g.deck===deck){
          const points=segments.flat();
          const z=deckZ(deck,x);
          if(slice(g.platform,0,x).length)text(0,z+.8,'Platform inside casing','#88ccff');
          else if(segments.some(([a,b])=>a[0]*b[0]<=0))text(0,z+.8,'Continuous deck',mint);
          else{
            const port=Math.min(...points.filter(p=>p[0]>0).map(p=>p[0]));
            const stbd=Math.max(...points.filter(p=>p[0]<0).map(p=>p[0]));
            text((port+stbd)/2,z+.8,(port-stbd).toFixed(2)+' m open',gold);
            for(const y of [port,stbd]){
              const h=breadth(deck,x);
              text((y+Math.sign(y)*h)/2,z+.8,(h-Math.abs(y)).toFixed(2)+' m',mint);
            }
          }
        }
      }
      text(16,deckZ(g.deck,x),g.deck,g.deck===deck?mint:'#c5d2d7');
    }
    const head=bay.boilers?22:18.7;
    text(0,head,'Looking forward  ·  '+(x-m).toFixed(2)+' m from '+(bay.boilers?.group.ids[0]??'M'));
    text(12,head,'Port');text(-12,head,'Starboard');
    text(0,.45,'Tank top  ·  '+(slice(bay.geometry[0].tank,0,x).flat().reduce((a,p)=>Math.min(a,p[1]),Infinity)).toFixed(2)+' m');
    svg.innerHTML='<path d="M340 36V350" stroke="#63838b" stroke-dasharray="4 5"/>'+lines.join('')+labels.join('');
  }
  return {update,focus(x){if(bay.boilers)[m,l]=bay.boilers.group.limits;bay.station=station(x);}};
}
