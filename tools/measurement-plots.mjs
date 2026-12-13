// Render measurement plots from numeric readings. None is a facsimile.
import {readFileSync,writeFileSync} from 'node:fs';
import {readings} from '../src/ship/sternReadings.js';
import {launch} from '../src/ship/sternPhoto.js';
import {photoRows} from '../src/ship/rudderFit.js';

const line=(x,y,u,v,stroke='#b9c7ce',w=1)=>
  `<path d="M${x} ${y}L${u} ${v}" stroke="${stroke}" stroke-width="${w}"/>`;
const point=([x,y],r=5,fill='#162b37')=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`;
const label=(x,y,s,size=17)=>`<text x="${x}" y="${y}" fill="#304761" font-size="${size}">${s}</text>`;
function plot(path,w,h,title,content){
  const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" font-family="sans-serif">
<title>${title}</title><rect width="100%" height="100%" fill="#fffdf7"/>
${label(32,44,title,23)}
${content}
</svg>\n`;
  if(process.argv.includes('--write'))writeFileSync(path,svg);
  else if(readFileSync(path,'utf8')!==svg)throw Error('Measurement plot changed at '+path);
}

const ink='#183449',r=readings.book;
let e=line(250,r.waterline,680,r.waterline,'#207291',2)+label(240,695,'LWL');
for(let y=210;y<1350;y+=62.5)e+=line(240,y,680,y);
e+=line(...r.front.flat(),ink,3);
for(const p of [...r.shoulder,...r.blade])e+=point(p,5);
for(const [a,b,c] of [[543,576,610],[681,715,748],[821,854,888],[958,991,1026],[1093,1129,1163],[1236,1270,1304]]){
  e+=line(537,a,591,a,ink,2)+line(537,b,591,b,ink,4)+line(537,c,591,c,ink,2);
  e+=`<rect x="540" y="${a}" width="48" height="${b-a}" fill="#217d79" opacity=".6"/><rect x="540" y="${b}" width="48" height="${c-b}" fill="#b87926" opacity=".6"/>`;
}
e+=label(793,745,'Rib 3 · taper estimate')+'<path d="M812 817L1076 801A20 20 0 1 1 1076 841L812 825Z" fill="#9ac9bc" stroke="#152c35" stroke-width="3"/>'+point([1076,821],8);
plot('evidence/stern/elevation.svg',1220,1420,'Rudder · Davies-Garner p. 41 · measured points, hinge heights and section schematic',e);
let p=line(...launch.post.flat(),ink,3);
for(let y=400;y<980;y+=20)p+=line(1010,y,1360,y);
for(const a of photoRows)p+=line(1120,a[1],a[0],a[1],'#176655',3)+point(a,6);
for(const a of launch.edge)p+=point(a,4);
p+=label(795,630,'Rib centres')+label(795,860,'Lower edge');
plot('evidence/stern/launch.svg',1440,1060,'Titanic · launch photograph, 31 May 1911 · measured rib centres and lower edge',p);
plot('evidence/stern/heel.svg',880,1010,'Heel · schematic after Davies-Garner p. 28 · no scale',
  '<path fill="#a96b2b" d="M580 635h35v207h90v46H510v-39h70Z"/><path fill="#348980" d="M413 685h145v155h-48Z"/>'+
  line(550,694,550,852,ink,8)+line(515,846,578,846,ink,3));
let b='';
for(let j=-8;j<=8;j++)b+=line(1050+j*120,0,1050+j*120,1740);
for(let j=0;j<15;j++)b+=line(0,1680-j*120,2040,1680-j*120);
b+=line(1050,0,1050,1740,ink,2)+line(0,1680,2040,1680,ink,2);
for(const row of Object.values(JSON.parse(readFileSync('data/controls/bodyPlan.json')))){
  row.img.forEach(([x,z],i)=>{if(row.placed[i])b+=point([1050+60*x,1680-60*z],2.6);});
}
plot('evidence/plans/sections.svg',2040,1740,'Hull stations · measured points after H&amp;W via Halpern, Appendix B · grid 2 m',b);

