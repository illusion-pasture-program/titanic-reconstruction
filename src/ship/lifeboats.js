import weather from '../../data/evidence/weather-decks.json' with {type:'json'};
import {macroFrame,LayoutConflict} from './relativeLayout.js';
import {region,bounds,stationPoint,position} from './paperRegions.js';
import {SHIP} from './shipDef.js';
import {macroReceipt,interpolate} from '../../alignment/profile-datum.mjs';

// The Shipbuilder, 1911 p0214. An extra foot on either side of the 92 ft
// beam. The approved promenade strips stop inboard of the outer plating.
export const overhang=.3048;
export const upperEdge=SHIP.beam/2+overhang;
// British report, printed p.25. The two cutter beams differ by an inch.
// The report does not assign the wider hull to a side.
const inch=.0254;
export function boatSize(kind,side){
  const [length,beam,depth,seats]=kind==='lifeboat'?[360,109,48,65]:
    kind==='cutter'?[302,side===-1?86:85,36,40]:[329,96,36,47];
  return {length:length*inch,beam:beam*inch,depth:depth*inch,seats};
}

export function planOutline({length,beam,x,y}){
  const edge=Array.from({length:25},(_,i)=>{
    const u=i/12-1;
    return [x+length*.5*u,beam*.5*Math.max(.012,1-Math.pow(Math.abs(u),2.08))];
  });
  return [...edge.map(([x,v])=>[x,y-v]),...edge.reverse().map(([x,v])=>[x,y+v])];
}

// Native pixels between davit standards, Plate III p0316. Check the
// intervals against the two banks in Titanic broadside st0386. The
// outline of 7/8 on NARA overlaps the space outside the gym door in
// st0400. Preserve the symbol readings independently for comparison.
const davitPairs=[[2995,3358],[3377,3740],[3758,4124],[4149,4518],
  [6722,7084],[7107,7476],[7498,7867],[7890,8235]];
export const davitX=(p,end)=>p.x+end*(p.length/2+(p.kind==='cutter'?.692:.206));
// The breastwork ends at each bank, visible in st0313, 338, 386
// and 397. A solid side between a boat and the sea would obstruct it.
export function boatRails(boats){
  const stops=['15','9','7','1'].map((key,i)=>{
    const q=boats.find(t=>t.id===key);
    if(!q)throw new LayoutConflict('Boat deck/rails/'+key,'X','Missing davit');
    const s=i%2?1:-1;
    return davitX(q,s)+s*.135;
  });
  if(stops.some((x,i)=>!Number.isFinite(x)||i&&x<=stops[i-1]))
    throw new LayoutConflict('Boat deck/rails','X','Overlapping davit banks');
  return stops;
}

export function boatMarks(model){
  const marks=weather.nara.filter(q=>q.d==='boat'&&q.id.includes('-symbol-'))
    .map(q=>region(model,q,macroFrame()));
  const result=[];
  for(let i=0;i<9;i++){
    const kind=i<7?'lifeboat':i===7?'cutter':'collapsible';
    const pair=marks.filter(m=>m.id.includes(kind+'-symbol-')&&(i>=7||m.id.endsWith('-'+(i+1))));
    if(pair.length!==2||pair[0].y*pair[1].y>=0||Math.abs(pair[0].x-pair[1].x)>.35)
      throw new LayoutConflict('Boat deck/'+kind+' '+i,'X','Expected port and starboard counterparts');
    const symbol=(pair[0].x+pair[1].x)*.5;
    const ink=davitPairs[Math.min(7,i)];
    const [a,b]=ink.map(u=>interpolate(macroReceipt.calibrated.profileIII.stations,u));
    result.push({kind,pair,symbol,ink,ref:stationPoint((a+b)/2),first:15-2*i});
  }
  return result;
}

// Once compiled this supplies the plan, fittings, obstacles and 3-D hulls.
// No lateral offset from an earlier rendering survives a change to the edge.
export function lifeboats(marks,{frame=macroFrame(),edge=upperEdge,roofWidth=7.05,roofRise=2.84}={}){
  const boats=[];
  for(const {kind,pair,ref,first,symbol,ink} of marks){
    const x=position(ref,frame,'Boat deck/'+kind);
    for(const side of [-1,1]){
      const q=pair.find(t=>Math.sign(t.y)===side);
      const dim=boatSize(kind,side),{length,beam}=dim;
      const stowed=kind==='collapsible',cutter=kind==='cutter';
      const id=stowed?(side<0?'C':'D'):String(first+(side>0?1:0));
      const path='Boat deck/'+ref.aft+'–'+ref.fore+'/boat '+id;
      const y=side*(cutter?edge+.20+beam/2:edge-beam/2-(stowed?.97:.38));
      const placement=cutter?'outboard':stowed?'on deck':'inboard';
      const z=frame.level('boat',x)+(cutter?1.06:.36);
      const complete=spec=>{
        const ring=planOutline(spec);
        boats.push({...spec,ring,box:bounds(ring)});
      };
      if(!(edge>=10+beam+(stowed?.97:.38)))throw new LayoutConflict(path,'Y','No room for side passage');
      if(!Number.isFinite(z))throw new LayoutConflict(path,'Z','Missing support');
      const spec={id,x,y,z,side,kind,placement,path,source:q.id,ref,symbol,ink,edge,...dim};
      complete(spec);
      if(stowed){
        // Only the location on the officers' roof is documented. Keep the
        // assembly by the same casing, clear of the raised uptake trunk.
        const ry=roofWidth-.28-beam/2;
        if(!(ry-beam/2>3.1))throw new LayoutConflict(path,'Y','Roof raft meets casing');
        if(!(roofRise>2.1))throw new LayoutConflict(path,'Z','Check officers’ roof');
        const id=side<0?'A':'B';
        const roofX=frame.station('E')-.62;
        complete({...spec,id,path:'Officers’ roof/boat '+id,placement:'roof',source:null,ink:null,symbol:null,
          ref:{station:'E',offset:-.62},x:roofX,y:ry*side,z:frame.level('boat',roofX)+roofRise+.22});
      }
    }
  }
  for(let i=0;i<boats.length;i++)for(const b of boats.slice(i+1)){
    const a=boats[i];
    if(a.side===b.side&&a.kind!=='collapsible'&&b.kind!=='collapsible'&&davitX(b,-1)-davitX(a,1)<.39)
      throw new LayoutConflict(a.path+'/davits','X','Winding gear overlaps boat '+b.id);
    if(Math.abs(a.z-b.z)>1.7)continue;
    if(Math.abs(a.x-b.x)<(a.length+b.length)*.5+.08&&Math.abs(a.y-b.y)<(a.beam+b.beam)*.5)
      throw new LayoutConflict(a.path,'X','Stowage overlaps '+b.id);
  }
  return boats.sort((a,b)=>a.id.localeCompare(b.id,'en',{numeric:true}));
}
