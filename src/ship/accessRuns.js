// Unwarped strip readings [sheet, aft, forward, port, starboard].
// These bracket the drawn tread banks, not necessarily the opening.
import {runs as lips} from './wellLadders.js';
import {project} from '../../alignment/deck-fit.mjs';

const banks={
  "bridge-low-0":[["nara-b",6246,6316,179,203],["nara-a",6263,6324,174,197]],
  "bridge-low-1":[["nara-b",6239,6296,809,837],["nara-a",6263,6319,785,811]],
  "bridge-up-0":[["nara-a",6162,6225,172,195],["nara-boat",6160,6222,175,204]],
  "bridge-up-1":[["nara-a",6155,6220,784,810],["nara-boat",6162,6210,792,819]],
  "amid-0":[["nara-a",3717,3789,288,316],["nara-boat",3714,3786,291,319]],
  "amid-1":[["nara-a",3720,3790,661,687],["nara-boat",3715,3789,656,686]],
  "fire-p":[["nara-c",7203,7280,377,416]],
  "fire-s":[["nara-c",7224,7297,658,698]],
  'wing-3':[['F',3614,3696,268,303],['E',3627,3705,256,286]],
  'wing-2':[['F',4792,4874,276,302],['E',4807,4876,259,296]],
  'wing-1':[['F',5774,5856,295,321],['E',5801,5874,274,302]],
  'second-g':[['G',1487,1572.5,405.5,438],['F',1494,1556,391.5,441.5]]
};
Object.assign(banks,{
  "stores-d":[["E",2274,2367,153,180],["D",2280,2348,152,185]],
  "beside-grand":[["E",5334,5400,259,302],["D",5327,5392,274,305]],
  "service-fwd":[["E",6216,6290,611,638],["D",6229,6307,612,643]],
  "office":[["F",2883.5,2943.5,173.5,195.5],["E",2877,2947,166,194]],
  "stores-g":[["G",2178,2260,186,210],["F",2162,2255,190,221]],
  "stores-e":[["F",2162,2255,158,190],["E",2181,2243,156,183]],
  "stores-o":[["orlop",2160,2234,186,216],["G",2178,2260,186,210]],
  "mail-o":[["orlop",6435,6510,612,651],["G",6468,6535,628,662]],
  "mail-f":[["G",6468,6535,583,619],["F",6493,6574,581,610]],
  "court-side":[["F",6356,6430,583,613],["E",6346.5,6427.5,567,598.5]],
  "aft-ef":[["F",1508,1588,275,315.5],["E",1492,1563,298,338]],
  "aft-gf":[["G",1512,1596,212,249],["F",1508,1588,198.5,240]]});
banks['fire-p'].unshift(['D',7252,7305,330,366]);
banks['fire-s'].unshift(['D',7249,7301,605,636]);

function measure(s,r,[sheet,a,b,v,w]){
  const raw=[[a,v],[b,v],[b,w],[a,w]];
  const {fit,plan:{toScan:[i,j,k,l,m,n]}}=r.sheets[sheet];
  const native=raw.map(([u,v])=>[i*u+j*v+k,l*u+m*v+n]);
  const prior=native.map(p=>project(fit,p)),p=raw.map(s.maps[sheet].world);
  return {sheet,raw,native,p,prior,shift:Math.max(...p.map(([x,y],j)=>Math.hypot(x-prior[j][0],y-prior[j][1])))};
}

function compareCorners(m,corners){
  const gap=p=>Math.max(...p.map(([u,v],i)=>Math.max(Math.abs(u-corners[i][0]),Math.abs(v-corners[i][1]))));
  m.gap=gap(m.p);m.before=gap(m.prior);
  return m;
}

// A later observation is evidence, never an edit to an already signed trial.
// NARA 5722336: the rail centrelines are around rows 9472 and 9525 in
// the source. The inside rail was previously placed on the passage wall.
export function observedAccess(runs,s,r){
  return runs.map(q=>q.id!=='fire-p'?q:{...q,readings:q.readings.map(m=>{
    if(m.sheet!=='nara-c')return m;
    const measured=measure(s,r,[m.sheet,7202.5,7280,370.5,410]);
    return {...compareCorners(measured,q.corners),supersedes:m,
      note:'Remeasured both rails in NARA C. Orange follows the treads. Blue retains the accepted opening.'};
  })});
}

export function accessRuns(s,study,r){
  const rows=[];
  // The lower and upper bridge runs share a landing, not a shaft.
  // Fixed widths and lengths are hypotheses. Longitudinal dimensions
  // follow a named station rather than being refitted to each deck.
  function add(id,group,from,to,x,y,length,width,sign,parent,reason,source=banks[id],across=false){
    const key=id.startsWith('stewards-')?'stewards':id.split('/')[0],item=s.items.get(key);
    const readings=source.map(raw=>measure(s,r,raw));
    const dx=(across?width:length)/2,dy=(across?length:width)/2;
    const a=x-dx,b=x+dx,lo=y-dy,hi=y+dy;
    const corners=[[a,hi],[b,hi],[b,lo],[a,lo]];
    for(const m of readings){
      compareCorners(m,corners);
      if(key.startsWith('open-')&&key!=='open-s'&&m.sheet==='E'){
        // E combines treads from above and below. Only the perimeter
        // can be traced directly. The lane-specific corners are hypotheses.
        m.bank=[[6577,248],[6624,248],[6624,266.5],[6659.5,266.5],
          [6659.5,336.5],[6592,336.5],[6592,318],[6577,318]];
        m.trace=m.bank.map(s.maps.E.world);
      }
    }
    const title=item.name+(id.includes('/')?' · '+id.split('/')[1]:'');
    rows.push({id,key,across,title,group,from,to,x,y,a,b,lo,hi,length,width,sign,parent,reason,readings,corners,
      edge:!!item.run,count:item.run?12:14,hypothesis:!item.run&&!['Forward bridge','Firemen','No. 3 funnel'].includes(group)});
  }
  for(const i of s.list.filter(i=>i.run)){
    const q=i.run,[,,b,c]=lips[i.id];
    const evidence=i.id==='bridge-fore'?[['nara-c',6494,6538,408.5,440],['nara-b',6513,6562,380.5,412]]:
      [c,b].map(([u,t,v,w],j)=>[j?'nara-b':'nara-c',Math.min(u,t),Math.max(u,t),v,w]);
    add(i.id,'Well decks','C','B',(q.footX+q.topX)/2,q.y,q.length,q.width,Math.sign(q.topX-q.footX),q.parent,
      'The C arrow climbs to the raised B edge. The well is already open. No second hole belongs behind the lip.',
      evidence);
  }
  const station=id=>study.wall(id,'D');
  for(const [j,side] of [1,-1].entries()){
    const y=side*10.31;
    add('bridge-low-'+j,'Forward bridge','B','A',station('D')-2.56,y,2.02,.84,-1,'D',
      'The UP arrow on B points aft. The flight reaches the forward end of the open landing on A.');
    add('bridge-up-'+j,'Forward bridge','A','boat',station('D')-5.81,y,2.06,.84,-1,'D',
      'The DOWN arrow on Boat points forward. The second climb starts aft of the landing on A.');
    add('amid-'+j,'No. 3 funnel','A','boat',station('J')-.16,j?-6.72:5.65,2.39,.92,1,'J',
      'The A arrow points forward. The two sides sit at different distances from centre, beside different deckhouse walls.');
    add(j?'fire-s':'fire-p','Firemen','D','C',station('B')-(j?.96:1.62),side*4.67,2.47,1.19,-1,'B',
      'The C arrow descends forward. D has a shorter symbol. Use the Titanic C length as a trial and keep the round shaft separate.');
  }
  // Three service flights. The F openings and the clear spaces on E
  // imply opposite directions at the two ends of the boiler range.
  for(const [n,w,dx,y,sign] of [[3,'J',-3.02,6.86,-1],[2,'G',1.55,6.80,-1],[1,'E',-1.59,6.15,1]]){
    add('wing-'+n,'Wings','F','E',study.wall(w,'F')+dx,y,2.46,.98,sign,w,
      n===1?'The door is aft on F and forward on E. The landing beside E needs a side approach.':
      'The stair opens forward on F and the small lobby is aft on E. The approach is tested against the casing and the transverse wall.');
  }
  const upper=r.climbs.find(c=>c.from==='F'&&c.name==='aftSecond').flights.find(f=>f.finish[1]>0);
  add('second-g','Second class','G','F',upper.finish[0]-.75,upper.finish[1],2.84,1.15,1,'Aft second · F',
    'G shows one long port flight. F also depicts the stair above it. Test an arrival toward the bow under the published port return. The turn is uncertain.');
  // Doorway and landing trials. These lack direction arrows. Test the
  // opposite rise independently before treating a turn as established.
  const service=[
    ['stores-o','Stores','orlop','G','M',-2.08,9.32,2.66,.86,1,'The ice cream store door is at the forward end on G. Test one straight bank below the inner flight.'],
    ['stores-g','Stores','G','F','M',-2.08,9.32,2.66,.86,1,'The G flight sits over the orlop flight. The F platform links the inner and outer lanes.'],
    ['stores-e','Stores','F','E','M',-2.08,10.32,2.66,.86,-1,'The outer lane returns toward the aft door on E. Its E symbol is shorter than the bank on F.'],
    ['stores-d','Stores','E','D','M',2.04,10.39,2.33,.92,1,'The D opening faces forward beside the H mark. The hoist stays outside the stair.'],
    ['mail-o','Mail','orlop','G','D',4.85,-5.18,2.36,1.07,1,'The G door is forward of the outer lane. The little square aft is separate.'],
    ['mail-f','Mail','G','F','D',4.85,-3.82,2.36,1.04,-1,'The inner run returns aft. The F drawing sits about a metre forward of the G run. Hold the G turn fixed for this test.'],
    ['court-side','Service','F','E','D',1.47,-3.84,2.49,.96,-1,'The end beside the pantry looks closed on E. Test an aft arrival alongside the court.'],
    ['office','Service','F','E','L',3.96,9.97,2.17,.82,-1,'The E door is aft of the stair. Test a climb away from the forward partition.'],
    ['service-fwd','Service','E','D','D',-3.43,-4.98,2.5,.93,1,'The D door swing is at the forward end. S on E is a separate space.'],
    ['beside-grand','Service','E','D','F',.58,6.36,2.15,1.08,1,'The E approach is beside the door aft. There is no clear direction arrow.'],
    ['aft-gf','After pair','G','F','N',-5.08,8.54,2.73,1.19,1,'The outer F lane has a door at its forward end. The inner lane leads up again.'],
    ['aft-ef','After pair','F','E','N',-5.20,5.83,2.49,1.19,-1,'This trial returns aft. The transverse offset between the F and E symbols is unresolved.']
  ];
  for(const [id,group,from,to,w,dx,y,l,b,sign,reason] of service)
    add(id,group,from,to,station(w)+dx,y,l,b,sign,w,reason);
  // Same axis beside the narrowest casing edge, with the outer landings
  // left open. The short B bank is a comparison, not a change of axis.
  const serviceBank=[['E',3516,3545,433,510],['D',3508,3539,435,540],
    ['nara-c',3498,3530,460,551],['nara-b',3514,3534,467,513],
    ['nara-a',3522,3552,412,504],['nara-boat',3511,3540,427,516]];
  const decks=['E','D','C','B','A','boat'];
  add('gallery','Gallery','G','F',study.wall('D','F')-.55,1.6,2.78,.92,-1,'D',
    'The run sits immediately aft of D. The F outline is open toward the centreline. Keep the G court floor intact.',
    [['G',6327.5,6356,395,473.5],['F',6328,6360.5,392.5,483.5]],true);
  add('service-s','Aft service','F','E',study.wall('M','F')+.60,-9.91,2.23,.65,1,'M',
    'The narrow E enclosure is closed at its outboard end. Test an arrival toward the centreline, just forward of M.',
    [['F',2289.5,2305,749,817],['E',2283.5,2305,740.5,807]],true);
  // Keep the mirrored D banks distinct from the fore pair already
  // published. E port has overlapping marks for two successive rises.
  const hatch=study.ship.cuts.find(c=>c.name==='No. 3 hatch'&&c.deck==='F');
  for(const side of [1,-1])for(const outer of [true,false]){
    const port=side>0;
    const split=([d,a,b,h,mid,l])=>[d,a,b,...(outer===port?[h,mid]:[mid,l])];
    const raw=port?[['E',6577,6659.5,248,282.5,318],['D',6586.5,6671,247,288,325.5]]:
      [['E',6571.5,6647,627,665,702.5],['D',6586,6668,633,677,718]];
    add((port?'open-p':'open-s')+(outer?'/outer':'/inner'),'Promenade','E','D',hatch.a-.56,
      side*(outer?7.06:5.80),2.64,1.18,1,'No. 3 hatch',
      'D has a closed aft end and the rails open forward. The port plan on E combines several marks. The division into lanes there is provisional.',
      raw.map(split));
  }
  add('open-f','Promenade','F','E',hatch.a-.41,6.40,2.60,.91,1,'No. 3 hatch',
    'Only the upper row on F is assigned here. The row closer to the court may serve baggage below. E has overlapping marks and the turn is uncertain.',
    [['F',6585,6663,280,308],['E',6577,6659.5,266.5,301.5]]);
  const rim=Math.min(...study.ship.cuts.filter(c=>c.name==='Uptake 3'&&decks.includes(c.deck)).map(c=>c.a));
  for(let j=1;j<decks.length;j++){
    add('stewards-'+decks[j],'Stewards',decks[j-1],decks[j],rim-.55,0,2.94,.98,-1,'Uptake 3',
      'Boat shows a door at the starboard end. Test repeated descents from starboard and a walk around the aft side on each intermediate deck. B has a shorter symbol.',
      serviceBank.slice(j-1,j+1),true);
  }
  return rows;
}
