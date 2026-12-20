import {mkdirSync,writeFileSync} from 'node:fs';
import {line,mid} from '../src/ship/floodHydro.js';
import {shipTime} from '../src/ship/sinkingTimeline.js';

// Differentiate the saved frames before any display rounding or sampling.
// Positive draft change means settling. Positive heel means port down.
export function auditMotion(run,map,report){
  const {frames,dt}=run;
  const angle=s=>Math.atan(s)*180/Math.PI;
  const openings=['breach','sidelight','rim'].map(kind=>map.links.filter(e=>e.kind===kind).map(e=>run.channels[e.i]).filter(i=>i>=0));
  const rows=frames.map(f=>[f.time,line(f,mid*2,0),line(f,0,0),f.d,angle(f.sx),angle(f.sy),
    ...openings.map(group=>group.reduce((n,j)=>n+(f.rates[j]??0),0))]);
  const names=['Bow draft','Stern draft','Midship draft','Trim','List'];
  const events=names.map((quantity,j)=>{
    const values=rows.map(row=>row[j+1]);
    const diff=a=>a.slice(1).map((v,i)=>(v-a[i])/dt);
    const rate=diff(values),acc=diff(rate);
    const peak=(a,n)=>{
      let best=0;
      for(let i=1;i<a.length;i++)if(Math.abs(a[i])>Math.abs(a[best]))best=i;
      return a[best].toFixed(5)+' at '+shipTime(frames[best+n].time);
    };
    return {quantity,unit:j<3?'m':'deg',min:Math.min(...values).toFixed(3),max:Math.max(...values).toFixed(3),
      fastest:peak(rate,1),acceleration:peak(acc,2)};
  });
  console.log('Full run, '+(frames.length-1)+' intervals. Signed peaks per second and per second squared.');
  console.table(events);
  if(!report)return;
  const out=new URL('../data/reviews/water-motion/',import.meta.url);
  mkdirSync(out,{recursive:true});
  const file=new URL('motion.html',out);
  writeFileSync(file,template.replace('DATA_ROWS',JSON.stringify(rows.map(row=>row.map(x=>+x.toFixed(6))))));
  console.log(file.href);
}

const template=`<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Titanic | Flooding and motion</title>
<style>
body{background:#0e1b25;color:#e1ecf1;max-width:1060px;margin:auto;padding:22px;font:15px/1.5 system-ui}
h1{font:36px Georgia;margin:3px 0 8px}header{color:#a0c6d8;letter-spacing:.13em;font-size:12px}
p{color:#bbced9;max-width:86ch;margin:.6em 0}section{display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap}
a{color:#ffd68b}output{font-variant-numeric:tabular-nums}svg{display:block;width:100%;margin:3px auto 11px;background:#132735}
text{font:12px system-ui;fill:#bed3df}input{width:100%;accent-color:#ffd68b}strong{font-size:18px}
</style>
<header>RMS TITANIC &nbsp; / &nbsp; 14–15 APRIL 1912</header><h1>How the ship settles</h1>
<p>Move over a chart or use the slider to compare motion and water entering the ship at the same second. The clock opens the simulation at that moment.</p>
<section><strong><a id="jump"></a></strong><output id="read"></output></section>
<input aria-label="Seconds after impact" type="range" min="0" step="1">
<main></main><p>Draft is measured above the keel at each perpendicular. A negative stern draft means the aft keel has lifted clear. List is positive to port. Rates use consecutive frames. Shell leakage is an estimate. Deck flow includes seawater above exposed decks.</p>
<script>
const data=DATA_ROWS,slider=document.querySelector('input'),jump=document.querySelector('#jump');
const fmt=t=>new Date((85200+t)*1000).toISOString().slice(11,19);
const colors=['#63d8ed','#ffbd7b','#c5b3ff'];
const charts=[['Draft in metres',['Bow','Stern','Midships'],[1,2,3]],['Change in cm/s',['Bow','Stern','Midships'],[1,2,3],100],['List in degrees',['Port + / Starboard −'],[5]],['Change in degrees/s',['List'],[5],1],['Net inflow in m³/s',['Damage','Shell leakage','Deck edge'],[6,7,8]]];
const last=data.length-1;
slider.max=last;slider.value=Math.min(1710,last);
const X=i=>70+900*i/last;
for(const [label,keys,cols,scale] of charts){
 const arrays=cols.map(c=>data.map((row,i)=>scale?i?scale*(row[c]-data[i-1][c])/(row[0]-data[i-1][0]):0:row[c]));
 const lo=Math.min(0,...arrays.map(a=>Math.min(...a))),hi=Math.max(0,...arrays.map(a=>Math.max(...a)));
 const y=v=>9+90*(hi-v)/(hi-lo||1);
 const panel=document.createElement('article');
 let svg='<svg viewBox="0 0 990 123" role="img" aria-label="'+label+'">';
 for(const v of [hi,0,lo].filter((v,i,a)=>a.indexOf(v)===i)){
   svg+='<path stroke="#39586b" d="M70 '+y(v)+' H970"/><text x="63" y="'+(y(v)+4)+'" text-anchor="end">'+Number(v.toPrecision(3))+'</text>';
 }
 for(let i=0;i<=last;i+=1200)svg+='<text x="'+X(i)+'" y="117" text-anchor="middle">'+fmt(data[i][0]).slice(0,5)+'</text>';
 arrays.forEach((a,j)=>svg+='<polyline fill="none" stroke="'+colors[j]+'" stroke-width="1.55" points="'+a.map((v,i)=>X(i).toFixed(2)+','+y(v).toFixed(2)).join(' ')+'"/>');
 panel.innerHTML='<section><b>'+label+'</b><output></output></section>'+svg+'<line y2="102" stroke="#f9f4cc"/></svg>';
 document.querySelector('main').append(panel);
 const plot=panel.querySelector('svg');
 plot.onpointermove=e=>{slider.value=Math.round(((e.clientX-plot.getBoundingClientRect().left)/plot.getBoundingClientRect().width*990-70)/900*last);update()};
 slider.addEventListener('input',()=>{
   const i=+slider.value;
   panel.querySelector('line').setAttribute('transform','translate('+X(i)+' 0)');
   panel.querySelector('output').innerHTML=keys.map((k,j)=>'<span style="color:'+colors[j]+'">'+k+' '+arrays[j][i].toFixed(scale===1?4:2)+'</span>').join(' &nbsp; ');
 });
}
function update(){slider.dispatchEvent(new Event('input'))}
slider.addEventListener('input',()=>{const row=data[+slider.value];jump.textContent=fmt(row[0]);jump.href='http://localhost:5220/walk.html?flood=ship&seconds='+row[0];document.querySelector('#read').textContent='Trim '+row[4].toFixed(2)+'° down by the bow'});
update();
</script></html>`;
