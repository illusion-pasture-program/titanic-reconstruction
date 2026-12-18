import water from '../../data/evidence/water.json' with {type:'json'};
import {currentFrame} from '../../alignment/published-electric.mjs';
import {region,rectangle} from './paperRegions.js';
import {upperDivisions,elevation} from './escapeStudy.js';
import {planArea} from './bays.js';
import {LayoutConflict} from './relativeLayout.js';
import {exposed} from './saloonCeilings.js';
import {standardFrames} from './standardFrames.js';
import {shellBreadth} from './sidelights.js';

const foot=.3048;
// Only the three starboard bath rings which conflict with a channel.
// Keep the original Plate III reading alongside the proposed bay centre.
// Stuart st0343 shows a two-frame rhythm here, particularly at 1945,
// 1978, 2013 and 2048 px. The forward pair is a weaker continuation.
// The opposite side has different accommodation and no exposed bath.
const bathLights=new Map([['F-090',28.5],['F-092',34.5],['F-093',36.5]]);
export function middleLights(ports,frame=currentFrame){
  const division=upperDivisions('F',frame).find(t=>t.id==='F').x;
  const at=standardFrames({frame,d:'F'});
  return ports.map(t=>{
    const bay=t.side===-1&&bathLights.get(t.id);
    if(!bay&&t.id!=='F-085')return t;
    // Plate III centres it just abaft the raised division. The 1912
    // photograph is consistent with that bay but cannot locate the jamb.
    const pitch=at(bay||19.5);
    const x=bay?pitch:Math.min(pitch,division-t.w/2-.076),delta=x-t.x;
    if(bay?(t.x<at(bay-.5)||t.x>at(bay+.5)):Math.abs(delta)>.25)
      throw new LayoutConflict(t.path,'X','Review the frame assignment at F');
    const z=frame.level('F',x)+t.h,y=t.side*shellBreadth(x,z);
    const slope=(shellBreadth(x+.08,z)-shellBreadth(x-.08,z))/.16;
    return {...t,x,y,z,rx:t.w/2/Math.hypot(1,slope),comparison:{pitch,division,delta,original:t},
      status:bay?'inferred between shell channels':'inferred jamb clearance'};
  });
}

// The scale in st0280 measures the tank, not immersion. The six-foot
// mark is about 134 px above the base, with roughly 30 px to the rim
// at 700 px width. Keep the datum at the deep end and preserve freeboard.
export const bathRimDepth=7*foot+4*.0254;
export const bathFreeboard=.21;
export const bathBays=12;
// Shipbuilder pp. 19 and 22. Ten-inch channels from the inside of
// the plating or underside of the deck. Lining hides part of the web.
export const bathBeam={channel:10*.0254,drop:.028,flangeDrop:.111,width:.124,thickness:.021};
export const railSetback=.135,railRadius=.026,railOverhang=.031;
// In 0280 the two white bars meet each pillar, and the thinner
// stanchions share the same line of feet. Only the shell side has
// stair returns. The two distances to the coping are estimates.
export function poolRailLines({lo,hi}){
  return {shell:lo-railSetback,boxes:hi+.211};
}
export function poolPosts(q){
  const {a,length}=q,{boxes:y}=poolRailLines(q);
  return Array.from({length:bathBays/2},(_,i)=>({x:a+(2*i+1)*length/bathBays,y,radius:.046}));
}
export function poolOpening(m,ship,frame=currentFrame,depth){
  const marks=Object.fromEntries(water.marks.map(t=>[t.id,region(m,t,frame)]));
  const {water:crop,tank}=marks,path='F–E/F/swimming bath';
  const casing=ship.cuts.find(t=>t.deck==='G'&&t.name==='Uptake 1');
  const width=14*foot,length=30*foot,x=(crop.x+tank.x)/2;
  // Keep the tank on the outboard side of the G casing. The two
  // rectangles on Plate V include coping and plate, of unknown thickness.
  const hi=Math.min(casing.lo-.14,tank.hi-.091),lo=hi-width;
  const a=x-length/2,b=x+length/2;
  const limits=upperDivisions('F',frame);
  if(a<limits.find(t=>t.id==='F').x+1||b>limits.find(t=>t.id==='E').x-.85)
    throw new LayoutConflict(path,'X','No passage around tank');
  if(Math.max(Math.abs(crop.x-x),Math.abs(tank.x-x),Math.abs(crop.y-(lo+hi)/2))>.38)
    throw new LayoutConflict(path,'XY','Deck readings diverge');
  const outline=rectangle({a,b,hi,lo});
  const rim=outline.map(([x,y])=>elevation(ship,'F',x,y));
  const line=Math.min(...rim)-bathFreeboard;
  const bottom=depth===undefined?rim[1]-bathRimDepth:line-depth;
  depth=line-bottom;
  if(!(depth>1&&bottom>Math.max(...outline.map(([x,y])=>elevation(ship,'G',x,y)))+.12))
    throw new LayoutConflict(path,'Z','Tank depth beyond supporting bay');
  const f=ship.floors.find(t=>t.d==='F');
  const margin=Math.min(...[a,b].map(x=>f.strips.find(t=>x>=t.a&&x<=t.b).width(x)+lo));
  if(!(margin>.78))throw new LayoutConflict(path,'Y','No outboard walk');
  return {a,b,lo,hi,margin,x,y:(lo+hi)/2,outline,rim,line,bottom,length,width,depth,marks,
    name:'Swimming bath',kind:'pool',deck:'F',source:water.source+' · Fig. 88',status:'Depth inferred'};
}

function remove(f,q){
  const sum=()=>f.faces.reduce((s,t)=>s+planArea(t),0);
  const old=sum();
  f.faces=f.faces.flatMap(t=>exposed(t,[q]));
  if(Math.abs(old-sum()-(q.b-q.a)*(q.hi-q.lo))>1e-6)
    throw new LayoutConflict('F/'+q.name,'XY','Opening crosses an existing cut or change of level');
}

// NARA establishes a lowered floor. The old edge was exactly at the
// first tread, making it necessary to step *down* onto the rising flight.
// Keep the approved nosing and level. Give it a real approach on the
// same level, plus a short, inferred two-riser return to the lobby.
export function bathFloors(m,ship,frame=currentFrame){
  const f=ship.floors.find(t=>t.d==='F');
  const pool=poolOpening(m,ship,frame);
  remove(f,pool);
  f.holes.push(pool);
  ship.cuts.push(pool);
  const patch=ship.patches.find(t=>t.name==='F stair foot');
  const {a,b,h}=patch,hi=-h,mid=hi-3*foot,lo=mid-foot;
  const top=x=>elevation(ship,'F',x),half=x=>(top(x)+patch.z(x))/2;
  const landing={a,b,lo,hi,mid,name:'Bath landing',status:'inferred extent and two return risers'};
  remove(f,landing);
  f.joints=f.joints.filter(t=>!t.every(([x,y])=>x>=a&&x<=b&&y===hi));
  const run=f.changes.filter(t=>t[0][0]>=a&&t[1][0]<=b&&t[0][1]===hi);
  if(!run.length)throw new LayoutConflict('F/bath landing','Y','Missing dropped landing');
  for(const [l,u,z,above] of [[mid,hi,patch.z,half],[lo,mid,half,top]]){
    for(const [[x],[v]] of run){
      f.changes.push([[x,l,z(x)],[v,l,z(v)],[v,u,z(v)],[x,u,z(x)]]);
      f.joints.push([[x,l,z(x)],[v,l,z(v)],[v,l,above(v)],[x,l,above(x)]]);
    }
    for(const x of [a,b]){
      if(!(above(x)-z(x)>.1&&above(x)-z(x)<.25))
        throw new LayoutConflict('F/bath landing','Z','Recheck local risers');
      f.joints.push([[x,l,top(x)],[x,u,top(x)],[x,u,z(x)],[x,l,z(x)]]);
    }
  }
  return {pool,landing};
}
