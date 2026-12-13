import {box} from './accommodation.js';
import {fullSpan} from './shellRooms.js';
import {design} from './endFurniture.js';
import {LayoutConflict} from './relativeLayout.js';

const source='Shipbuilder 1911 · Plate IV, Figs. 112–114';
const opt={skin:'oak',finish:'lino',panelling:'walnut',source};
const sides=[-1,1];

// The published 71 ft is the centre run. At the quarters the side
// steps twice, keeping both No. 4 openings aft of the dining area.
export function secondSaloon(p,kitchen){
  const b=kitchen.end,a=b-71*.3048;
  const v=p.enclosure('No. 4 port'),w=p.enclosure('No. 4 starboard');
  const x=Math.min(v.a,w.a)-.041,y=Math.max(v.b,w.b)+.057;
  const low=Math.min(v.lo,-w.hi)-.057,high=Math.max(v.hi,-w.lo)+.059;
  const step=p.hole('second'),lift=p.enclosure('stern elevator');
  const run=lift.a-3.094,returnX=run-.96,h=step.hi+.103;
  if(y-x>3.3||low<6.81||x-a<1.22)throw new LayoutConflict('D/second-class saloon','X','Check wing hatches');
  const q=fullSpan(p,x,b,
    [[x,high],[y,high],[y,low],[a,low],[a,-low],[y,-low],[y,-high],[x,-high]],
    [[b,-h],[returnX,-h],[returnX,h],[b,h]]);
  const room=p.space('d-second','Second-class dining saloon','second-class dining saloon',q.shape,
    {...opt,...q.opt,view:[.654,.27,2.68,-.053],
      note:'71 ft long. 394 places reported in the 1911 description. Long tables, revolving chairs and oak panelling visible in Fig. 113. Individual positions inferred.'});
  p.door(room,'aft',0,1.721,true,{height:2.23});
  for(const s of sides)for(const t of [4.071,6.82])p.door(room,'fore',s*t,.918,true);
  const hall=p.space('d-second-hall','Second-class entrance','second-class stair and lift lobby',box(run,b,-h,h),opt);
  for(const s of sides)p.door(hall,s===1?'port':'starboard',run+.893,1.111,true);
  const wc=p.space('d-second-wc','Second-class lobby WC','water closet',box(returnX,run,-1.428,1.428),
    {...opt,finish:'tile',contents:[{kind:'wc',side:'starboard'}]});
  p.door(wc,'fore',.792,.723,false);
  for(const [i,s] of sides.entries())p.space('d-vent'+(2-i),'Lobby vent · '+(s>0?'port':'starboard'),
    'ventilation trunk',box(returnX,run,1.428,h,s),{...opt,finish:null});
  placeTables(room);
  return {a,b,room,hall,x,y,low,high};
}

// Long tables with narrow fixed pedestal seats. The two broad cross
// aisles serve all bays from the hatch passage and the stair hall.
export const tableStep=.637;
export const tableLengths=[5,6,7,8,10];
export const lengths=Object.fromEntries(tableLengths.map(n=>['service'+n,[n*tableStep,.878,1.18]]));
lengths.serviceHead=lengths.service6;
function placeTables(r){
  const put=design(r,source+' · proposed table layout');
  for(const s of sides){
    const seat=(kind,x,y,t=0)=>put(kind,x,r.h/2+s*y,t,0);
    const table=(x,y,n,head=false)=>{
      const l=tableStep*n;
      seat(head?'serviceHead':'service'+n,x+l/2,y);
      for(const f of sides)for(let i=0;i<n;i++)
        seat('swivel',x+(i+.5)*tableStep,y+f*.714,s*f===1?2:0);
    };
    table(1.589,1.59,5);table(7.24,1.59,6,true);
    for(const y of [4.093,6.04]){
      table(1.114,y,8);table(7.24,y,7);table(r.w-5.286,y+.065,6);
    }
    for(const y of [8.53,10.48,12.43]){
      table(6.339,y,10);table(r.w-4.846,y,5);
    }
    if(s===1){
      for(const y of [-1.59,1.59])seat('swivel',7.24+6*tableStep+.285,y,1);
    }
    for(const y of [3.067,7.343]){
      for(const x of [6.489,13.433,16.012]){
        if(y<4&&x>12)continue;
        seat('pier',x,y);
      }
    }
  }
}
