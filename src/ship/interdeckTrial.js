// A separate, disposable compilation. No receipt, marks or published surfaces
// are changed. No detector rectangle becomes a hole.
import {compileEnvelope,levels,cutOutline} from './envelope.js';
import {connections} from './shipSections.js';
import {compileBays,divisions,surfaceAt} from './bays.js';
import {LayoutConflict} from './relativeLayout.js';

export function courtLimits(wall,hatch){
  const width=20*.3048,nominal=30*.3048;
  if(!(hatch>wall))throw new LayoutConflict('Inter-deck / Court / F','X','No room ahead of D');
  const available=hatch-wall;
  // A span between parents, not a resized 30 ft playing floor.
  const residual=available-nominal;
  if(Math.abs(residual)>.05)throw new LayoutConflict('Inter-deck / Court / F','X','Recheck 30 ft span against D and hatch 3');
  return {nominal,width,available,residual,cut:{a:wall,b:hatch,lo:-width/2,hi:width/2,
    deck:'F',kind:'well',name:'Squash court'}};
}
export function trial(report){
  const base=report.cuts.find(c=>c.name==='Turbine'&&c.deck==='D');
  // Mean of four Titanic hubs relative to the published shaft, rounded
  // to cm. One axis for all openings, with the original physical bore.
  const dx=-.11,dy=-.03;
  const cuts=report.cuts.map(c=>c.name==='steer engineer stair port'?
    {...c,a:c.a+dx,b:c.b+dx,lo:c.lo+dy,hi:c.hi+dy}:c);
  // Both A sheets show a second line about 0.7 m inside the envelope
  // on the aft and side edges. The forward wall and spiral stay put.
  const ledge=.70;
  const additions=['C','B','A','boat'].map(deck=>({...base,deck,
    // Both C drawings have a wider pocket. Use Titanic's return on C.
    ...(deck==='C'?{corner:{...base.corner,x:base.corner.x-.36,y:base.corner.y-.14}}:{}),
    ...(deck==='A'?{a:base.a+ledge,hi:base.hi-ledge,lo:base.lo+ledge}:
      deck==='B'?{hi:base.hi-.60}:{})}));
  const court=courtLimits(divisions('F').find(b=>b.id==='D').x,
    report.cuts.find(c=>c.deck==='F'&&c.name==='No. 3 hatch').a);
  const study={...report,cuts:[...cuts,...additions,court.cut]};
  const bore=cuts.find(c=>c.deck==='C'&&c.name==='steer engineer stair port');
  for(const c of [base,...additions]){
    if(bore.a<=c.corner.x||bore.lo<=c.corner.y)
      throw new LayoutConflict('Inter-deck / Turbine / '+c.deck,'XY','Spiral crosses casing return');
  }
  const ship=compileEnvelope(study);
  if(ship.issues.length)throw Error('Inter-deck preview · '+JSON.stringify(ship.issues[0]));
  ship.spans=connections(study,ship);
  const tower=ship.cuts.filter(c=>c.name==='Turbine'&&levels.indexOf(c.deck)>=levels.indexOf('D'))
    .sort((a,b)=>levels.indexOf(a.deck)-levels.indexOf(b.deck));
  const rim=c=>c.outline.map(([x,y])=>{
    const strip=ship.floors.find(f=>f.d===c.deck).strips.find(t=>x>=t.a&&x<=t.b);
    return [x,y,strip.z(x,y)];
  });
  for(const [j,c] of tower.slice(1).entries()){
    // A and B ledges sit inside the vertical envelope. Interpolate only
    // the return between deck rims. No extra mid-deck control.
    const wallRim=t=>rim({...tower[0],deck:t.deck,outline:cutOutline({...tower[0],corner:t.corner})});
    const full=wallRim(tower[j]),high=wallRim(c);
    const walls=full.map((p,i)=>{
      const k=(i+1)%full.length;
      return [p,full[k],high[k],high[i]];
    });
    ship.spans.push({name:'Turbine',from:tower[j].deck,to:c.deck,walls,trunks:[],kind:'well',trial:true});
  }
  const net=compileBays(ship,study);
  // The spiral stops on D. Prove the landing on actual clipped faces
  // before adding the missing span. This does not punch a hole in D.
  const shaft=ship.cuts.find(c=>c.deck==='C'&&c.name==='steer engineer stair port');
  const floor=net.cells.filter(c=>c.d==='D');
  const landing=([x,y])=>{
    const z=floor.map(cell=>surfaceAt(cell,x,y)).find(Number.isFinite);
    if(z==null)throw new LayoutConflict('Inter-deck / Restaurant spiral / D','XY','Missing landing');
    return [x,y,z];
  };
  const bottom=shaft.outline.map(landing),top=rim(shaft);
  const centre=landing([(shaft.a+shaft.b)/2,(shaft.lo+shaft.hi)/2]);
  const walls=bottom.map((p,j)=>{
    const k=(j+1)%bottom.length;
    if(top[j][2]<=p[2])throw new LayoutConflict('Inter-deck / Restaurant spiral','Z','Invalid rise');
    return [p,bottom[k],top[k],top[j]];
  });
  const spiral={name:shaft.name,from:'D',to:'C',kind:'shaft',trial:true,base:bottom,centre,walls,trunks:[]};
  ship.spans.push(spiral);
  return {ship,tower,court,ledge,spiral,net};
}

// Strip pixels: return corner, then spoke hub. The 1911 sheets are
// comparisons, not extra votes for the position of Titanic's shaft.
export const pocketReadings=[
  ['nara-c',2734.1,470.8,2765.5,441.5],['nara-b',2742,447,2764,418],
  ['nara-a',2752,425,2781,397],['nara-boat',2756,431,2779,409],
  ['C',2739,449,2768,421],['B',2746,456,2772,430],
  ['A',2681,470,2705,441],['boat',2701,445,2721,418],['D',2737,446,2767,416]
];

// Independent edge readings from the drawing strips. B and A include
// adjoining light & air trunks. Compare the combined boundary on each.
export const upperEdges=[
  ['nara-c',2624,2793,409,596],['nara-b',2636,2794,412,579],
  ['nara-a',2660,2809,390,541],['nara-boat',2637,2805,382,554],
  ['C',2629,2795,386,573],['B',2643,2799,424,590],
  ['A',2593,2732,434,582],['boat',2584,2750,390,578]
];
