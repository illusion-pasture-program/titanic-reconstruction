// Independent trial against the accepted inventory. All model coordinates
// come from the current envelope. Strip readings never enter its registration.
import {divisions,compileBays,surfaceAt} from './bays.js';
import {levels} from './envelope.js';
import {halfBreadth} from './hull.js';
import {plateAxes} from './plateVI.js';
import {escapeFits} from './escapeFits.js';
import {project} from '../../alignment/deck-fit.mjs';
import {LayoutConflict} from './relativeLayout.js';
import receipt from '../../data/accepted/interdeck.json' with {type:'json'};

const index=d=>levels.indexOf(d);
const fail=(id,axis,msg)=>{throw new LayoutConflict('Escape study / '+id,axis,msg);};
export const surveyScope=receipt.scope;
export const returns={
  B:{from:'G',dx:-2.31,readings:[['G',7221,483],['F',7227,479],['E',7216,473],['D',7239,478],['profile',7225,1816]]},
  A:{from:'orlop',dx:3.80,readings:[['G',7831,483],['F',7822,480],['E',7809,476],['D',7839,480],['profile',7826,1816],['profileIII',7823,1796]]}
};
export function upperDivisions(d,frame,room){
  return divisions(d,frame,room).map(ref=>{
    const step=returns[ref.id];
    return step&&ref.active&&index(d)>=index(step.from)?{...ref,x:ref.x+step.dx}:ref;
  });
}
export function elevation(ship,d,x,y=0){
  const t=ship.floors.find(f=>f.d===d)?.strips.find(s=>s.a<=x&&x<=s.b);
  if(!t)fail(d,'X','No parent surface at '+x);
  return t.z(x,y);
}
const boxes={
  O:[['tankTop',1159,414],['orlop',1203,402],['G',1226,409],['F',1218,412]],
  N:[['tankTop',1652,395],['orlop',1696,397],['G',1713,408],['F',1716,398]],
  D:[['orlop',6254,400],['G',6282,423],['F',6285,415]]
};
// Measured jamb pairs on the port wall, aft to forward. The curved
// swing projects into the working passage outside the casing outline.
const doors={3:[[3612,380],[3910,380]],2:[[4644,377],[4959,377]],1:[[5706.5,381],[6004.5,381]]};
const groups={3:'KJH',2:'HGF',1:'FED'};
const mean=p=>p.reduce((v,n)=>v+n,0)/p.length;
const span=(a,b)=>levels.slice(index(a),index(b)+1);
const side=(x,w)=>x<w?'aft':'forward';
export function escapeStudy(s,r,identity,frame){
  if(receipt.parent!==identity.parent||receipt.scope!==identity.scope||receipt.revision!==r.revision)fail('Inventory','scope','Parent changed');
  const {ship}=s.preview;
  const net=compileBays(ship,r,frame,undefined,upperDivisions);
  const wall=(id,d='F',old=false)=>(old?divisions:upperDivisions)(d,frame).find(w=>w.id===id).x;
  const xyz=(d,x,y)=>[x,y,elevation(ship,d,x,y)];
  const get=(name,d)=>ship.cuts.filter(c=>c.name===name&&c.deck===d);
  const read=([sheet,u,v])=>{
    const p=s.maps[sheet].world([u,v]);
    if(!p)fail(sheet,'XY','Unregistered pixel '+u+' / '+v);
    const result={sheet,raw:[u,v],p};
    if(r.sheets[sheet]){
      const {fit,plan:{toScan:[a,b,c,e,f,g]}}=r.sheets[sheet];
      result.native=[a*u+b*v+c,e*u+f*v+g];
      result.prior=project(fit,result.native);
      result.shift=Math.hypot(...p.map((x,j)=>x-result.prior[j]));
    }
    return result;
  };
  const cases=[];
  const add=(id,data)=>{
    const row={id,marks:[],lines:[],...data};
    cases.push(row);return row;
  };
  for(const id of ['B','A']){
    const def=returns[id],x=wall(id),base=wall(id,'F',true);
    const marks=def.readings.map(read);
    const shafts=['port','starboard'].map(side=>get('engineer bow stairs '+side,'F')[0]);
    if(id==='B'&&shafts.some(c=>c.a<=x||c.b>=base))fail(id,'X','Return must clear both spiral rims');
    if(id==='A'&&x<=base)fail(id,'X','Chain locker has no length');
    const points=marks.map(m=>m.p[0]);
    const ends=id==='A'?[['F',7837,480],['G',7846,483],['E',7825,476],['D',7855,480]].map(read):[];
    // The published orlop stops at A. A prospective tank lid projects
    // forward from that edge. It is a trial flat, never a floor contact.
    const foot=(u,y)=>[u,y,elevation(ship,def.from,id==='A'?base:u,y)];
    const lines=[];
    for(const u of [base,x]){
      const rows=span(def.from,'D').map(deck=>{
        const pos=y=>deck===def.from?foot(u,y):xyz(deck,u,y);
        const strip=ship.floors.find(f=>f.d===deck).strips.find(t=>t.a<=u&&u<=t.b);
        const width=strip?strip.width(u):halfBreadth(u,pos(0)[2]);
        if(!(width>0))fail(id,'Y','Wall outside shell on '+deck);
        return [pos(-width),pos(width)];
      });
      for(let j=1;j<rows.length;j++){
        const [a,b]=rows[j-1],[c,d]=rows[j];
        lines.push({role:u===base?'old':'wall',p:[a,b,d,c,a]});
      }
    }
    lines.push({role:'wall',p:[foot(base,0),foot(x,0)]});
    add(id==='B'?'B-A':'A-bow',{x,base,marks,ends,lines,levels:span(def.from,'D'),focus:[(base+x)/2,0],
      maxError:Math.max(...points.map(p=>Math.abs(p-x))),offset:x-base,
      clearance:id==='B'?Math.min(...shafts.map(c=>c.a-x)):undefined,
      shafts:id==='B'?shafts.map(c=>c.outline):[]});
  }
  const stern=[['F',543,482],['E',521,484],['D',489,482],['C',571,483]].map(read);
  const p=wall('P');
  const after=add('stern-P',{marks:stern,x:p,levels:span('G','C'),focus:[stern[0].p[0],0],
    drift:Math.abs(stern[3].p[0]-stern[0].p[0]),lines:[]});
  // A separate dashed vertical boundary at P in the profile is forward
  // of this strip of stores. Do not join the two ends by nearest distance.
  after.tunnel=[['profile',719,1785],['F',689,482],['tankTop',647,480]].map(read);
  for(const m of stern)after.lines.push({role:'spot',p:[xyz(m.sheet,...m.p)]});

  // Compare the whole bank to a standing wall, never classify a route
  // from the centre of a detector rectangle. Keep the two ends distinct.
  const h=wall('H'),width=20*.3048;
  const dining=[['F',4246.5,487],['F',4322,487],['E',4247.5,469],['E',4328,469]].map(read);
  const limits=[h-1.78,h+.85];
  const lanes=Array.from({length:4},(_,j)=>[width*(j/4-.5),width*((j+1)/4-.5)]);
  const hLines=lanes.map(([a,b])=>({role:'band',p:[xyz('F',limits[0],a),xyz('F',limits[1],a),
    xyz('F',limits[1],b),xyz('F',limits[0],b),xyz('F',limits[0],a)]}));
  const clashes=[limits,[...limits].reverse()].map(([start,end])=>{
    if(side(start,h)===side(end,h))fail('Dining','X','Expected opposed feet');
    const fraction=(h-start)/(end-start);
    return {from:side(start,h),fraction,z:elevation(ship,'F',start)*(1-fraction)+elevation(ship,'E',end)*fraction};
  });
  add('H-G',{marks:dining,limits,lanes,width,x:h,clashes,levels:['F','E'],focus:[h,0],lines:hLines,
    approaches:limits.map((x,i)=>({bay:i?'H-G':'J-H',supported:net.cells.some(c=>c.id===(i?'H-G/F':'J-H/F')&&surfaceAt(c,x,0)!=null)}))});

  // A secondary reconstruction gives a stepped, sloped return on the
  // port side only. Test its dimensions separately from the 1911 strokes.
  const d=wall('D'),lower=d+7.5*.3048,upper=d+15*.3048;
  // The last vertical at 6484 is a tread. The three horizontal lines
  // carry on to 6493. Preserve that projection as a separate conflict.
  const pair=[['F',6416,278],['F',6498,278],['E',6413,279],['E',6484,279],['E',6493,279]].map(read);
  const band=[d+1.87,d+4.35],ys=[5.78,6.68,7.58];
  const court=s.preview.court.cut;
  if(ys[0]<=court.hi||upper>=wall('C'))fail('Port bank','XY','Return conflicts with court or C');
  const ramps=ys.slice(1).map((b,i)=>({role:'band',p:[xyz('F',band[0],ys[i]),xyz('E',band[1],ys[i]),
    xyz('E',band[1],b),xyz('F',band[0],b),xyz('F',band[0],ys[i])]}));
  ramps.push({role:'wall',p:[xyz('F',lower,ys[0]),xyz('E',upper,ys[0]),xyz('E',upper,ys[2]),xyz('F',lower,ys[2]),xyz('F',lower,ys[0])]});
  const approaches=['F','E'].map((deck,j)=>{
    const x=band[j]+(j ? .05 : -.05);
    return ys.every(y=>net.cells.some(c=>c.d===deck&&surfaceAt(c,x,y)!=null));
  });
  const railGap=upper-pair[4].p[0];
  const shift=pair[0].p[1]-pair[2].p[1];
  add('E-D',{x:d,marks:pair,levels:['F','E'],focus:[d+2.4,6.8],lower,upper,band,ys,lines:ramps,
    railGap,shift,approaches,reverseMargin:lower-band[1],
    margins:[lower-band[0],upper-band[1]],wing:s.items.get('wing-1').stations[0].pos[0]-wall('E'),
    observedMargins:[lower-pair[0].p[0],upper-pair[3].p[0]]});

  // Plate VI shows longitudinal ladder stations in the elevation of
  // rooms 1 and 2. These are not plan widths or transverse positions.
  const axes=plateAxes({boilers:{groups:[{limits:[wall('K','G')]}]}});
  const detail=[[1495,1110,2010],[3050,1110,2000],[1635,2020,2530],[2920,2020,2480]].map(([u,v,w])=>({
    u,v,w,x:axes.elev.read(u),top:axes.z.read(v),bottom:axes.z.read(w)
  }));
  // Screen a 0.70 m test band on the E floor only. No promise of headroom
  // or passage through partitions. Retain failures, including at the stair.
  const portStair=s.items.get('stewards').marks.find(m=>m.d==='E'&&m.p[0][1]>0).p[0];
  const rim=get('Uptake 3','E')[0];
  const laneY=rim.hi+1.25;
  const deck=net.cells.filter(c=>c.d==='E');
  function passage(door,stair=portStair){
    const [x,y]=door;
    const path=[[x,y+.1],[x,laneY],[stair[0],laneY],stair];
    const segments=path.slice(1).map(([a,b],j)=>{
      const [u,v]=path[j],len=Math.hypot(a-u,b-v),n=Math.ceil(len/.15);
      const crosses=upperDivisions('E',frame).filter(w=>w.active&&(a-w.x)*(u-w.x)<0).map(w=>w.id);
      let missing=0;
      for(let k=0;k<=n;k++)for(const side of [-.35,0,.35]){
        const X=u+(a-u)*k/n-(b-v)*side/len,Y=v+(b-v)*k/n+(a-u)*side/len;
        if(!deck.some(c=>X>=c.x[0]&&X<=c.x[1]&&surfaceAt(c,X,Y)!=null))missing++;
      }
      return {samples:3*(n+1),missing,crosses};
    });
    return {path,segments,stairMargin:rim.a-stair[0],destination:'stewards'};
  }
  for(const n of [3,2,1]){
    const id='Uptake '+n,letters=groups[n],divider=wall(letters[1],'G');
    const marks=doors[n].map(p=>read(['E',...p]));
    const [opening]=get(id,'E');
    const core=s.items.get('core-'+n).marks.find(m=>m.d==='boat').p;
    const routes=marks.map((m,j)=>{
      const room=7-2*n+j,[x,y]=m.p;
      const a=wall(letters[j],'G'),b=wall(letters[j+1],'G');
      if(!(a<x&&x<b&&opening.a<x&&x<opening.b))fail(id,'X','Door outside its room or casing');
      const door=xyz('E',x,opening.hi);
      const slices=span('G','boat').map(deck=>{
        const t=get(id,deck).find(c=>Math.min(c.b,b)>Math.max(c.a,a));
        if(!t)fail(id+' / '+deck,'X','Casing is interrupted');
        return {deck,a:Math.max(t.a,a),b:Math.min(t.b,b),lo:t.lo,hi:t.hi};
      });
      const l=Math.max(...slices.map(c=>c.a)),h=Math.min(...slices.map(c=>c.b));
      return {room,a,b,door,gap:y-opening.hi,slices,overlap:h-l,coreGap:x-core[j?2:0][0],walk:passage(door),
        // The 1911 C treads sit half a metre behind the rim. Test this
        // alternative on E without changing the original stair reading.
        alternate:passage(door,[rim.a-.50,portStair[1]]),
        floor:net.cells.some(c=>c.d==='E'&&surfaceAt(c,x,opening.hi+.10)!=null)};
    });
    const lines=routes.map(({door:[x,y,z]})=>({role:'door',p:[[x-.34,y,z],[x-.34,y,z+1.78],[x+.34,y,z+1.78],[x+.34,y,z]]}));
    add(id,{marks,levels:span('G','boat'),focus:[divider,0],x:divider,core,routes,lines,detail:n===3?detail:[]});
  }
  for(const id of ['Turbine','engine casing']){
    const turbine=id==='Turbine',decks=span('G','boat');
    const rings=decks.map(d=>get(id,d)[0]);
    const a=Math.max(...rings.map(c=>c.a)),b=Math.min(...rings.map(c=>c.b));
    // Use only the unnotched starboard half when testing the common
    // vertical projection. This checks deck cuts, not machinery clearance.
    const lo=Math.max(...rings.map(c=>c.lo)),hi=0;
    if(!(b>a&&hi>lo))fail(id,'XY','No common projection');
    const lines=rings.map(c=>({role:'band',p:[...c.outline,c.outline[0]].map(p=>xyz(c.deck,...p))}));
    add(id,{levels:decks,focus:[(a+b)/2,0],a,b,lo,hi,lines,
      marks:(turbine?[['nara-boat',2705,468],['boat',2654,480]]:[['nara-boat',3325,472],['boat',3278,481]]).map(read),
      published:r.cuts.filter(c=>c.name===id).map(c=>c.deck),rings:rings.map(c=>({deck:c.deck,p:c.outline}))});
  }
  const trunks=Object.entries(boxes).map(([id,raw])=>{
    const marks=raw.map(read),base=id==='D'?r.passage.run[0][0]:wall(id,'tankTop');
    const x=base+({O:.42,N:.40,D:.36})[id];
    const y=mean(marks.map(m=>m.p[1]));
    const errors=marks.map(m=>[m.p[0]-x,m.p[1]-y]);
    const support=marks.map(m=>net.cells.some(c=>c.d===m.sheet&&surfaceAt(c,x,y)!=null));
    const lines=marks.map((m,i)=>{
      const [u,v]=m.p;
      const z=elevation(ship,m.sheet,id==='D'&&m.sheet==='orlop'?wall('D','orlop'):u,v);
      return {role:support[i]?'spot':'gap',p:[[u,v,z]]};
    });
    return {id,marks,x,y,errors,support,lines,
      maxX:Math.max(...errors.map(e=>Math.abs(e[0]))),spread:Math.max(...errors.map(e=>e[1]))-Math.min(...errors.map(e=>e[1]))};
  });
  add('Firemen’s passage',{trunks,levels:['tankTop','orlop','G','F','E'],marks:trunks.flatMap(t=>t.marks),
    focus:[trunks[0].x,trunks[0].y],lines:trunks[0].lines});
  const expected=[...receipt.unassignedStartsFtoE,...receipt.openEscapePaths];
  if(expected.length!==cases.length||expected.some(id=>!cases.some(c=>c.id===id)))fail('Inventory','scope','Case list changed');
  // Preserve documentary endpoints independently of any geometric trial.
  // No proposed edge enters the published traversable network.
  const links=[];
  const link=(group,from,to,via,evidence)=>links.push({group,from,to,via,evidence,traversable:false});
  for(const i of cases.filter(c=>c.routes))for(const q of i.routes){
    const room='Boiler room '+q.room;
    link(i.id,room,'Boat','Fidley '+q.room,'Wilding 19919');
    link(i.id,room,'E passage','Fidley '+q.room,'Wilding 19920');
  }
  link('Uptake 3','E passage','Boat','stewards','Inquiry · crew');
  link('engine casing','Reciprocating engines','Boat','Engine skylight','Wilding 19921');
  link('engine casing','Reciprocating engines','E passage','Engine doors','Wilding 19921');
  link('Turbine','Turbine room','Boat','Dummy funnel base','Wilding 19922');
  link('Firemen’s passage','Electric room','E passage','Aft end','Wilding 19923');
  link('Firemen’s passage','Shaft tunnel','E passage','After end of passage','Wilding 19924');
  link('Firemen’s passage','Aftmost tunnel','Steering gear house','Tunnel escape','Wilding 19925');
  link('Firemen’s passage','Forward pipe tunnel','E passage',null,'Inquiry · crew');
  return {cases,ship,net,wall,links,fits:escapeFits(cases,ship,read,s.items.get('tower').comparisons)};
}

