import {macroReceipt,interpolate} from '../../alignment/profile-datum.mjs';
import {macroFrame,LayoutConflict} from './relativeLayout.js';
import {stationPoint,position} from './paperRegions.js';
import {funnels} from './sailingFit.js';
import {deckZ} from './hull.js';
import {davitX} from './lifeboats.js';

// Six distinct slopes per funnel traced on p0316, Plate III. Crop X is
// native. The remaining coordinates are in a 0.76 rendering from y=950.
// Each [u,v,x,y] is at the collar then near the last visible stroke.
// A draughtsman's line stops at the rail or behind a boat. Extend its
// slope to the deck rather than using the rail top as a deck tie.
export const traces=[
  [2950,[[482,131,183,535],[510,128,392,564],[549,120,572,557],[586,115,655,567],[613,110,916,521],[650,104,1127,557]]],
  [4350,[[432,116,231,598],[467,111,405,598],[506,105,495,598],[542,101,639,598],[578,96,765,595],[610,91,927,594]]],
  [5800,[[390,116,145,590],[408,114,349,590],[442,108,494,590],[474,104,577,590],[513,99,690,590],[549,93,881,538]]],
  [7250,[[316,121,153,534],[350,116,240,533],[386,110,384,514],[419,105,506,478],[455,99,671,534],[483,94,800,553]]]
];
const {stations,keel,scale}=macroReceipt.calibrated.profileIII;
const xyz=(x,y)=>[interpolate(stations,x),(interpolate(keel,x)-y)/scale];
// Plate III gives stations and slopes in profile only. Off the side of
// a boat the wire must run inboard of its hull. In a clear bay the foot
// can run out to the waterway instead (st0393, 394 and 400). A single
// offset down the ship sent stays diagonally across the gym windows.
export function guySeat(id,x,head,z,boats,edge){
  const local=boats.filter(t=>t.placement!=='roof'&&t.side===Math.sign(head[1]));
  const bank=local.filter(t=>t.kind!=='cutter');
  if(!Number.isFinite(edge)||edge<11.13)throw new LayoutConflict(id,'Y','No room between houses and boats');
  const inside=t=>Math.abs(t.y)-t.beam/2;
  const yAt=(v,h)=>v+(Math.abs(head[1])-v)*h/(head[2]-z);
  const xAt=h=>x+(head[0]-x)*h/(head[2]-z);
  const clear=v=>local.every(t=>{
    // Keep the inclined stay clear of the neighbouring davit and its
    // winding gear, even if the foot is in the gap between two boats.
    const a=Math.abs(t.x-x),l=t.length/2;
    if(a>l+4.5)return true;
    if(t.kind!=='collapsible')for(const s of [-1,1]){
      const u=davitX(t,s);
      for(const h of [0,.21,.61,1,1.29,1.6,2.2,3,4.5]){
        if(yAt(v,h)<t.edge-2.65)continue;
        if(Math.abs(xAt(h)-u)<(h===0?.28:.227))return false;
      }
    }
    if(t.kind==='cutter')return true;
    for(let j=0;j<=25;j++){
      const h=j/10,d=Math.max(0,Math.abs(xAt(h)-t.x)-.188)/l;
      if(d>=1.014)continue;
      if(yAt(v,h)+.165>Math.abs(t.y)-t.beam/2*Math.max(.02,1-d**2.08))return false;
    }
    return true;
  });
  const inboard=bank.reduce((v,t)=>Math.abs(x-t.x)<t.length/2+2?Math.min(v,inside(t)-.284):v,edge-.16);
  for(const v of new Set([edge-.16,inboard,Math.min(11.08,inboard),10.604,10.37])){
    if(v>10.11&&clear(v))return v;
  }
  throw new LayoutConflict(id,'Y','No seat clear of boat hulls and davits');
}
export function funnelPlan(plan,frame=macroFrame(),edge=13.78,boats=[]){
  const stack=funnels(),stays=[];
  for(const [i,f] of stack.entries()){
    const [offset,segments]=traces[i];
    const convert=(u,v)=>[offset+u/.76,950+v/.76];
    const at=(x,y,t)=>[x,y,frame.level('boat',x)+t];
    const original=f.x,ref=stationPoint(original);
    f.x=position(ref,frame,f.id);
    const dz=frame.level('boat',f.x)-deckZ('boat',original);
    f.z0+=dz;f.z1+=dz;f.collar+=dz;
    if(f.z0>=f.z1-1)throw new LayoutConflict(f.id,'Z','Funnel base above cap');
    const parent=i===0?plan.ids.get('turbine-top'):plan.uptake[3-i];
    f.support=parent;
    // No. 4 straddles more than one room in the deckhouse. Never continue
    // an oval down through the occupied fan room to the promenade.
    const a=i===0?plan.ids.get('deck-store').a:parent.a;
    if(f.x-f.a<a||f.x+f.a>parent.b)throw new LayoutConflict(f.id,'X','Foot exceeds supporting deckhouse');
    if(f.b>parent.hi)throw new LayoutConflict(f.id,'Y','Foot overhangs supporting deckhouse');
    const marks=segments.map(([u,v,x,y])=>{
      const head=convert(u,v),base=convert(x,y);
      const [hx,hz]=xyz(...head),[fx,fz]=xyz(...base);
      let projected=fx;
      for(let j=0;j<4;j++)projected=fx+(deckZ('boat',projected)-fz)*(fx-hx)/(fz-hz);
      const station=stationPoint(projected);
      return {head,base,hx,hz,fx,fz,projected,station};
    });
    // Recover each bracket's angle on the paper ellipse before
    // carrying it to the lower collar on the same inclined axis.
    f.drawingCollar=marks.reduce((sum,p)=>sum+p.hz,0)/marks.length;
    const paperCentre=f.x-(f.drawingCollar+dz-f.z0)*f.rake;
    const centre=f.x-(f.collar-f.z0)*f.rake;
    for(const [j,ink] of marks.entries()){
      const x=position(ink.station,frame,f.id);
      const cosine=(position(stationPoint(ink.hx),frame,f.id)-paperCentre)/f.a;
      if(Math.abs(cosine)>.985)throw new LayoutConflict(f.id+'/stay '+j,'X','Shackle misses collar');
      for(const side of [-1,1]){
        const id=f.id+' / stay '+(j+1)+(side>0?' port':' starboard');
        const head=[centre+(f.a+.08)*cosine,side*(f.b+.08)*Math.sqrt(1-cosine*cosine),
          f.collar+(f.a+.08)*cosine*f.rake*f.band];
        const seat=guySeat(id,x,head,frame.level('boat',x),boats,edge);
        const foot=at(x,side*seat,0);
        stays.push({id,number:4-i,foot,head,ink,side,mirror:side>0});
      }
    }
  }
  return {stack,stays};
}
