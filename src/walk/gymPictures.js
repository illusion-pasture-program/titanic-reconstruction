import coast from '../../data/evidence/chart-coast.json' with {type:'json'};
import {deckZ,xAft,xFwd,halfBreadth,hullTop} from '../ship/hull.js';

// The glass is almost twice as wide as it is high. Work in the finished
// aspect ratio, independent of the square GPU backing. The printed art
// is an interpretation. No part of a source photograph is used as a map.
const paint=['#af6554','#639895','#ad7d3d','#9b6541','#3f746f','#b58646','#55677f','#a95c47','#cba559','#416f76','#a35947'];
function plate(g,n){
  g.scale(n/2000,n/1050);
  const base=g.createLinearGradient(0,0,0,1050);
  for(const [t,k] of [[0,'#c6ad87'],[.073,'#f3e5cf'],[.78,'#f4e4c9'],[.964,'#e7d2af'],[1,'#b79e80']])base.addColorStop(t,k);
  g.fillStyle=base;g.fillRect(0,0,2000,1050);
  g.strokeStyle='#774527';
  for(const [d,w] of [[13,4],[23,1.5],[37,1]]){
    g.lineWidth=w;g.strokeRect(d,d,2000-d*2,1050-d*2);
  }
  const path=(p,k,fill,w=1)=>{
    g.beginPath();
    for(const v of p)g.lineTo(...v);
    if(fill){g.closePath();g.fillStyle=fill;g.fill();}
    if(k){g.lineWidth=w;g.strokeStyle=k;g.stroke();}
  };
  const label=(t,x,y,f,c='#35261a',a='center')=>{
    g.textAlign=a;g.fillStyle=c;g.font=f+'px Georgia';g.fillText(t,x,y);
  };
  return {path,label};
}

export function gymMap(g,n){
  const {path,label}=plate(g,n);
  // Frame the navigable routes as in the plate. The northern edge
  // cuts through Greenland. Omit Antarctica including its peninsula.
  const north=75,south=-58;
  const map=([x,y])=>[1000+x*5.28,43+919*(north-y)/(north-south)];
  g.fillStyle='#e1dbbf';g.fillRect(48,42,1904,954);
  g.save();g.beginPath();g.rect(46,43,1907,919);g.clip();
  for(const ring of coast.rings){
    if(!ring.some(([,y])=>y>=south)||!ring.some(([,y])=>y<=north))continue;
    const a=ring[0][0];
    const k=a< -10?'#9c8760':a>100?'#977758':'#858061';
    path(ring.map(map),'#392d23',k,2);
  }
  for(let x=-180;x<=180;x+=10){
    path([[x,-93],[x,90]].map(map),'#50452d66',null,x%30?.8:1.5);
    if(x>=south&&x<=north)path([[-180,x],[180,x]].map(map),'#50452d66',null,x%30?.8:1.5);
  }
  // Schematic service tracks. Pp. 5–6 of the 1911 special number
  // distinguish the principal service and the Liverpool–Canada one.
  // Tracks and colours beyond the legible points are illustrative.
  const tracks=[
    [[-1,51],[-1.6,49.7],[-6,49],[-8.3,51.8],[-14,51],[-28,47],[-48,41.4],[-63,40.2],[-74,40.7]],
    [[-3,53.4],[-5,54.7],[-8,55.6],[-18,56],[-35,55],[-51,51.8],[-57,51],[-61,48],[-65,49],[-71,46.8]],
    [[-71,42],[-66,41],[-52,39],[-35,36],[-17,35],[-5,36],[2,38],[9,43],[9,44.2]],
    [[-1,51],[-7,48],[-12,40],[-17,32],[-18,26],[-23,15],[-22,5],[-13,-10],[5,-26],[18,-34],[22,-37],[66,-45],[99,-42],[119,-36],[138,-35],[144,-39],[150,-39],[152,-34]],
    [[151,-34],[156,-40],[165,-44],[174,-41],[180,-44]],
    [[-180,-44],[-125,-55],[-82,-56],[-66,-56],[-55,-49],[-47,-31],[-39,-23],[-31,-5],[-25,17],[-17,32]]
  ];
  for(const track of tracks)path(track.map(map),'#952c1e',null,3.5);
  for(const [x,y,s] of [[-111,50,'NORTH AMERICA'],[-61,-12,'SOUTH AMERICA'],[19,6,'AFRICA'],[71,53,'ASIA'],
    [135,-25,'AUSTRALIA'],[23,57,'EUROPE']])label(s,...map([x,y]),'bold 17','#2c251c');
  for(const [x,y,s] of [[-130,12,'PACIFIC'],[-32,17,'ATLANTIC'],[73,-18,'INDIAN OCEAN']])
    label(s,...map([x,y]),'italic 18','#555143');
  for(const [x,y,s,j] of [[-1,51,'Southampton',1],[-3,53.4,'Liverpool',-1],[-8.3,51.8,'Queenstown',-1],
    [-74,40.7,'New York',-1],[18,-34,'Cape Town',1],[151,-34,'Sydney',1]]){
    const [u,v]=map([x,y]);
    g.beginPath();g.arc(u,v,5,0,Math.PI*2);g.fillStyle='#752615';g.fill();
    label(s,u+j*9,v+(s==='Liverpool'?-16:12),'bold 16','#2a2016',j<0?'right':'left');
  }
  for(let x=-160;x<=160;x+=20)label(String(Math.abs(x)),map([x,0])[0],984,'16');
  g.fillStyle='#e8dcc2d9';g.fillRect(940,821,634,121);
  label('TRACKS',1257,858,'bold 27');
  label('OF',1257,882,'17');
  label('WHITE STAR LINE STEAMERS',1257,918,'bold 29');
}

export function sectionDiagram(g,n,m){
  const {path,label}=plate(g,n);
  label('W H I T E    S T A R    L I N E',1001,105,'bold 57','#ac8d5e');
  label('W H I T E    S T A R    L I N E',1000,102,'bold 57');
  const project=([x,z])=>[112+(x+9)*6.56,561-z*6.35];
  const draw=(p,c='#442f20',fill=null,w=1.7)=>path(p.map(project),c,fill,w);
  // Keel and stern use the actual offsets. Fill each strip between its
  // deck and the next, carrying the sheer of each right to the ends.
  const side=Array.from({length:45},(_,i)=>i*.52);
  const sheer=Array.from({length:272},(_,i)=>[260-i,hullTop(260-i)]);
  draw([...side.map(z=>[xFwd(z),z]),...sheer,...[...side].reverse().map(z=>[xAft(z),z])],'#382513','#3d3a30',2.7);
  const stripPoints=(s,h)=>Array.from({length:72},(_,i)=>{
    const x=s.a+(s.b-s.a)*i/71;
    return [x,s.z(x,0)+h];
  });
  for(const [j,f] of m.ship.floors.entries())for(const s of f.strips){
    const h=f.d==='boat'?.6:f.d==='tankTop'?3.67:2.54;
    draw([...stripPoints(s,0),...stripPoints(s,h).reverse()],'#3c3226',paint[j%paint.length],1.35);
  }
  for(const cell of m.net.cells){
    const x=cell.x[0],z=deckZ(cell.d,x);
    if(Number.isFinite(z))draw([[x,z],[x,z+2.46]],'#f4c87d',null,1.7);
  }
  for(const r of m.houses.boat.rooms){
    if(!r.rise||r.parent||r.w<3||r.noWalls)continue;
    draw([[r.a,deckZ('boat',r.a)],[r.b,deckZ('boat',r.b)],[r.b,deckZ('boat',r.b)+r.rise],
      [r.a,deckZ('boat',r.a)+r.rise]],'#543a24','#d8bd86',1.7);
  }
  for(const s of m.funnels.stack){
    const row=(z,j)=>[s.x-(z-s.z0)*s.rake+j*s.a,z];
    for(const [a,b,k] of [[s.z0,s.collar,'#a25821'],[s.collar,s.z1,'#2a221b']])
      draw([row(a,-1),row(a,1),row(b,1),row(b,-1)],'#301b0d',k);
    for(const j of [-1,1])draw([row(s.collar-.71,j),[s.x+12*j,28]],'#61492b');
  }
  for(const t of Object.values(m.poles)){
    const h=t.top-8;
    draw([[t.base,t.z0],[t.station(t.top),t.top]],'#372016',null,3);
    for(const j of [-1,1])draw([[t.station(h),h],[t.base+27*j,t.z0+3]],'#684626',null,1.2);
  }
  const poles=Object.values(m.poles).map(t=>[t.station(t.top-4),t.top-4]);
  draw(poles,'#684626',null,1.2);
  for(let j=0;j<3;j++){
    for(let i=0;i<75;i++){
      const x=21+i*2.98;
      const [u,v]=project([x,deckZ('C',x)-.89-2.77*j]);
      g.fillStyle='#f7db93';g.fillRect(u,v,3.6,3.7);
    }
  }
  // St0231 shows multiple separate transverse views under the profile.
  // Use the compiled hull at five example stations. Their historical
  // station numbers and compartment colour key cannot be read.
  for(const [j,x] of [32,77,129,177,224].entries()){
    const transverse=([y,z])=>[1000+(j-2)*306+y*6.33,812-z*6.21];
    const side=Array.from({length:64},(_,i)=>[halfBreadth(x,i*.355),i*.355]);
    path([...side,...side.map(([y,z])=>[-y,z]).reverse()].map(transverse),'#382819','#605447',3);
    for(const [i,f] of m.ship.floors.entries()){
      const s=f.strips.find(t=>x>=t.a&&x<=t.b);
      if(!s)continue;
      const z=s.z(x,0),half=halfBreadth(x,z);
      if(half<.1)continue;
      path([[-half,z],[half,z],[half,z+2.35],[-half,z+2.35]].map(transverse),'#3d311c',paint[i%paint.length]);
      for(const k of [-.65,-.34,0,.34,.65])path([[half*k,z],[half*k,z+2.3]].map(transverse),'#e2ca9f');
    }
  }
  label('“ O L Y M P I C ”    &    “ T I T A N I C ”',1000,910,'bold 44');
  label('W H I T E    S T A R    L I N E',1000,968,'25');
}

// H1730 and SFA022806855 give a plain broad track, four inward
// pennants and two differently coloured mechanical paddles. There
// are two smaller marks before the 110-yard point in the close view.
export function raceDial(g,n,rand){
  g.translate(n/2,n/2);g.scale(n/1000,n/1000);
  const paint=g.createLinearGradient(-438,-497,316,507);
  for(const [f,k] of [[0,'#252320'],[.49,'#39332a'],[1,'#292721']])paint.addColorStop(f,k);
  g.fillStyle=paint;g.fillRect(-501,-501,1002,1002);
  g.strokeStyle='#e1d5b9';g.lineWidth=80;
  g.beginPath();g.arc(0,0,424,0,Math.PI*2);g.stroke();
  for(const [i,k] of ['440 YDS','110','220','330'].entries()){
    g.save();g.rotate(i*Math.PI*.5);
    g.fillStyle='#e1d5b9';g.beginPath();g.moveTo(-11,-386);g.lineTo(11,-386);g.lineTo(0,-357);g.fill();
    g.translate(0,-342);g.rotate(-i*Math.PI*.5);g.font='bold 27px Georgia';g.textAlign='center';g.textBaseline='middle';
    g.fillText(k,0,0);g.restore();
  }
  for(const y of [25,50,75]){
    g.save();g.rotate(y*Math.PI/220);
    g.fillStyle='#e1d5b9';g.fillRect(-3,-385,6,13);
    g.font='bold 18px Georgia';g.textAlign='center';g.fillText(String(y),0,-352);g.restore();
  }
  g.fillStyle='#b1966852';
  for(let i=0;i<2600;i++)g.fillRect(rand()*1000-500,rand()*1000-500,rand()*19,.54);
}
