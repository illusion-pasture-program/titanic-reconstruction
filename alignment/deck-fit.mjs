import {interpolate,macroReceipt} from './profile-datum.mjs';
import {SHIP} from '../src/ship/shipDef.js';

// Native pixels, top and bottom ink centres. Outer two windows set the
// scale, the middle is a repeatability check. These are beam proxies,
// especially on upper decks where rails need not coincide with the shell.
const spans={
  boat:[[3032,4131],[3032,4127.5],[3031.5,4127.5]],
  A:[[4315,5421.5],[4311.5,5415.5],[4310.5,5408.5]],
  B:[[451,1533.5],[446,1531.5],[442.5,1529.5]],
  C:[[1766.25,2838.75],[1762.75,2838.25],[1759.75,2835.75]],
  D:[[2979.25,4050.5],[2975.5,4046.75],[2970.25,4042.25]],
  E:[[4281.75,5343.5],[4279.75,5337],[4278.75,5332]],
  F:[[492.75,1571.75],[492.25,1563.25],[489.5,1557.5]],
  G:[[1794.25,2867.25],[1789,2865.5],[1787.75,2862]],
  orlop:[[3060,4126.5],[3059.25,4120.75],[3058.25,4116]],
  tankTop:[[4382.5,5466.75],[4378.75,5464.5],[4377.5,5459]],
  'nara-boat':[[4346,5505.5],[4344.5,5510],[4352,5517.5]],
  'nara-a':[[5903.5,7084.5],[5906.5,7087],[5918.25,7077.5]],
  'nara-b':[[7520.25,8640.25],[7520,8645.75],[7520.75,8648.5]],
  'nara-c':[[9086.25,10221.5],[9090.5,10230.25],[9091,10228.25]]
};
// Casing proper, excluding vents. Middle casing never fits the axis.
const inner={
  D:[[4886.5,5294.5],[6225.5,6626],[7579.5,7973.5]],
  'nara-boat':[[5942,6358.5],[7394,7802.5],[8840,9243.5]],
  'nara-a':[[5958,6360],[7393,7806],[8850.5,9253.5]],
  'nara-b':[[5931.5,6349],[7380,7787],[8843.5,9250]],
  'nara-c':[[5924,6346.5],[7373,7779],[8826,9238]]
};
export const engine={
  G:[[3710,2003.5,2661.5],[3860,2003.5,2660.5],[4075,2003.5,2658.5],[4291,2004,2657.5]],
  F:[[3710,742.5,1354.5],[3860,741.5,1354],[4075,740,1351.5],[4291,738,1351]],
  E:[[3855,4558.5,5081.5],[4005,4558.5,5081.5],[4220,4556.5,5081],[4436,4557,5080]]
};
const mean=a=>a.reduce((s,v)=>s+v,0)/a.length;
const mid=a=>{const b=a.slice().sort((x,y)=>x-y);return (b[Math.floor(b.length/2)]+b[Math.floor((b.length-1)/2)])/2;};
const sort=(a,b)=>a[0]-b[0];
const width=([a,b])=>b-a;
function beamScale(d){
  const r=spans[d];
  return r?mean([width(r[0]),width(r[2])])/SHIP.beam:mean(['F','G'].map(beamScale));
}
export function wallAt(d,u,edge){
  const a=engine[d];
  return interpolate([a[0],a.at(-1)].map(r=>[r[0],r[edge]]),u);
}
export function correctWall(o){
  if(!engine[o.deck]||o.feature!=='engine casing'||o.hold)return o;
  const c=mean(o.points.map(p=>p[1]));
  return {...o,points:o.points.map(([u,v])=>[u,wallAt(o.deck,u,v<c?1:2)])};
}
// Fit broad trends in the marked centre stroke, never a local tie field.
// Anchor knots are in pixels. Linear end extrapolation is explicitly tested.
function smooth(points){
  const a=points[0][0],b=points.at(-1)[0],n=Math.ceil((b-a)/1100);
  return Array.from({length:n+1},(_,i)=>{
    const u=a+(b-a)*i/n;
    let W=0,X=0,Y=0,XX=0,XY=0;
    for(const [x,y] of points){
      const t=(x-u)/900,w=Math.exp(-t*t/2);
      W+=w;X+=t*w;Y+=w*y;XX+=w*t*t;XY+=w*t*y;
    }
    return [u,(Y*XX-X*XY)/(W*XX-X*X)];
  });
}
export function project(f,[u,v]){
  const dv=v-interpolate(f.centre,u);
  return [interpolate(f.stations,u-dv*f.skew),-dv/f.scale];
}
export function fitDeck({observations},d){
  const rows=observations.filter(o=>o.deck===d&&!o.hold);
  const marks=rows.find(o=>o.center).points.slice().sort(sort);
  // The tank top's last two saved centreline points are 104 m apart.
  // Three long ink runs between them. Leave 8360 and 8990 unused.
  if(d==='tankTop')marks.push([7800,4913],[8750,4909],[9660,4904]);
  marks.sort(sort);
  const centre=smooth(marks),scale=beamScale(d);
  const walls=rows.filter(o=>o.anchor?.axis===0&&/^bulkhead /.test(o.feature));
  const slants=walls.map(({points:[[x,y],[u,v]]})=>(u-x)/(v-y));
  const skew=slants.length>=2?mid(slants):(centre[0][1]-centre.at(-1)[1])/(centre.at(-1)[0]-centre[0][0]);
  const along=points=>mean(points.map(([u,v])=>u-skew*(v-interpolate(centre,u))));
  const knots=walls.map(o=>[along(o.points),o.anchor.value,o.feature]);
  // Plate IV, both intact runs of M either side of the stair gap (Review 03).
  if(d==='D')knots.push([along([[3234.332,3212.167],[3243.816,3861.879]]),64.008,'bulkhead M']);
  const checks=[];
  function transfer(feature,range,fit){
    const mark=rows.find(o=>o.feature===feature);
    if(!range&&!mark)return;
    const ref=observations.find(o=>o.deck==='profile'&&!o.hold&&o.feature===feature);
    const u=range?mean(range):along(mark.points);
    const x=interpolate(macroReceipt.calibrated.profile.stations,mean(ref.points.map(p=>p[0])));
    (fit?knots:checks).push([u,x,feature]);
  }
  for(const i of [1,2,3]){
    const proper=inner[d]||rows.some(o=>o.feature==='uptake '+i+', casing proper');
    // E shows a sloping transition. Test it against the corresponding
    // section at E in the replay, never against a whole trunk centroid.
    if(d==='E')continue;
    transfer('uptake '+i+(proper?', casing proper':''),inner[d]?.[3-i],walls.length<2&&i!==2);
  }
  // Full transverse break. Use the independently marked station instead of
  // extrapolating 90 m aft from the last two boiler enclosures.
  if(d==='B'){
    const o=rows.find(o=>o.feature==='poop, forward end');
    knots.push([along(o.points),o.anchor.value,o.feature]);
    transfer('bridge deck, forward end',null,false);
  }
  const hatch=d==='nara-c'?{1:[11004,11153],2:[10310,10520],3:[10048,10201],5:[2855,3005],6:[2510,2629]}:d==='nara-b'?{1:[11010,11159]}:{};
  for(const i of [1,2,3,5,6])transfer('No. '+i+' hatch',hatch[i],walls.length<2&&(i===6||i===1));
  const stations=knots.sort(sort);
  if(stations.length<2||stations.some(([u,x],i)=>i&&!(u>stations[i-1][0]&&x>stations[i-1][1]))||
    !centre.every(p=>p.every(Number.isFinite)))throw Error('Invalid axes on '+d);
  const fit={centre,skew,scale,stations};
  const loo=stations.slice(1,-1).map(([u,x,label],i)=>[label,interpolate(stations.filter((_,j)=>j!==i+1),u)-x]);
  return {...fit,direct:stations.filter(s=>s[2].startsWith("bulkhead")).length,loo,checks:checks.map(([u,x,label])=>[label,interpolate(stations,u)-x]),
    beam:spans[d]?width(spans[d][1])/scale-SHIP.beam:null,
    centreError:Math.max(...marks.map(p=>Math.abs(project(fit,p)[1])))};
}