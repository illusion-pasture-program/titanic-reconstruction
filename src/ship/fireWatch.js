import {firing} from './steamPlant.js';
import {LayoutConflict} from './relativeLayout.js';

const unit=v=>Math.max(0,Math.min(1,v));
const smooth=v=>unit(v)**2*(3-2*unit(v));

// Same inclined lip and escape-pipe ends as the exterior mesh.
export function stackPoint(f,t,q,r=0){
  const d=(f.a+r)*Math.cos(q),z=f.z0+(f.z1-f.z0)*t;
  return [f.x-(z-f.z0)*f.rake+d,(f.b+r)*Math.sin(q),z+t*d*f.rake];
}
export const escapePoint=(f,s,t=.89)=>stackPoint(f,t,s<0?Math.PI:0,.31);
export const flueCentre=f=>[f.x-(f.z1-f.z0)*f.rake,0,f.z1];

export function firingAlleys(plant){
  return plant.banks.flatMap(bank=>bank.ends.map(s=>{
    const x=s>0?bank.b:bank.a,limit=s>0?bank.space.b:bank.space.a;
    const path=bank.id+(s>0?'/forward':'/aft');
    if(s*(limit-x)<1.58)throw new LayoutConflict(path+'/pendant','X','Too little room above firing aisle');
    const fires=bank.shells.flatMap(shell=>firing.mouths.map(m=>({
      x,y:shell.y+s*m.y,z:shell.axis+m.z,s,room:bank.room,
      bottom:shell.axis-Math.sqrt(shell.radius**2-m.y**2),top:shell.axis+Math.sqrt(shell.radius**2-m.y**2)
    })));
    const lamps=bank.shells.map(shell=>({x:x+s*1.42,y:shell.y,z:shell.axis-.705,
      d:'tankTop',r:bank.space,watts:1.78}));
    return {x,s,limit,fires,lamps,room:bank.room};
  }));
}

// Barrett Q2001-Q2006 gives the duration in No. 5. Onset is a trial.
export const outage={start:300,end:900};

// Fig. 70 gives a 6–30 minute setting. A brief charging interval passes
// along each row. Independent phases avoid synchronous opening across rooms.
export function furnaceState(f,i,n,t,draft,water=-60){
  const phase=(t/420+i/n+.269*f.room+(f.s<0?.193:0)+.79)%1;
  const gap=Math.min(phase,1-phase)*420;
  const hot=1-smooth((water-f.z+.16)/.19);
  const open=hot*smooth((10-gap)/.63);
  const seed=f.y*32+f.x;
  const flicker=1+.073*Math.sin(6.3*t+seed)+.042*Math.sin(13.7*t-seed*4)+.093*Math.sin(2.7*t+2*seed);
  const heat=hot*(.53+.47*draft)*flicker;
  const quench=smooth((water-f.z+.34)/.21)*(1-smooth((water-f.z-.01)/.25));
  return {heat,open,hot,quench};
}

// Average the *firing ends* served by each uptake, including the single
// ended No. 1 bank. Sample just outside the front, on the working plate.
export function fireWatch(plant){
  const aisles=firingAlleys(plant);
  const fires=aisles.flatMap(a=>a.fires);
  const groups=plant.ducts.map(d=>({n:d.n,rooms:[...new Set(d.branches.map(b=>b.room))].sort((a,b)=>a-b)}));
  const state={dark:false,lift:0};
  function update(clock,flood){
    const {elapsed:t,draft}=clock;
    const since=flood?.collision?flood.pose.time:null;
    state.dark=since!==null&&since>=outage.start&&since<outage.end;
    state.lift=since===null?0:smooth((since-75)/140)*(1-smooth((since-780)/720));
    const systems=flood?.pose?.systems;
    if(systems)state.lift=systems.relief;
    const output=Array(7).fill(0),counts=Array(7).fill(0);
    for(const {fires:row,room} of aisles)for(const [i,f] of row.entries()){
      const level=flood?.water?.('tankTop',f.x+f.s*.43,f.y,f.z,f.top);
      Object.assign(f,furnaceState(f,i,row.length,t,draft,level),{level});
      f.vapour=f.quench;f.vapourZ=level;
      if(since!==null){
        // A cold auxiliary bank in the collision trial. After the lamps
        // return, draw No. 5 in stages. Seek directly from the flood clock.
        const drawing=since-outage.end-i*60;
        const fuel=room===1?0:room===5?1-smooth(drawing/360):1;
        f.hot*=fuel;f.heat*=fuel;f.quench*=fuel;
        // Water thrown on drawn fires (Barrett, British inquiry day 4)
        // and later contact with the hot shell are separate sources.
        // Cooling times and mist densities are estimates. Use ship time
        // so seeking does not reheat the bank or restart the clouds.
        const stored=room===5?Math.exp(-Math.max(0,drawing-180)/3600):fuel;
        const wet=level==null?0:smooth((level-f.bottom)/.23)*(1-smooth((level-f.top+.55)/.55));
        const dousing=room===5?smooth(drawing/60)*Math.exp(-Math.max(0,drawing-210)/540):0;
        f.vapour=Math.max(f.quench,stored*wet*(.64+.36*smooth((f.z+.7-level)/.7)),dousing*(1-smooth(((level??-60)-f.z)/.65)));
        f.vapourZ=Math.max(level??-60,f.bottom-.1);
        if(room===1||room===5&&since>=outage.end||room===6&&since>30)f.open=0;
      }
      if(systems){
        const air=.63+.37*systems.fan;
        f.heat*=air;f.hot*=air;
        f.vapour*=.38+.62*systems.heat[room];
      }
      output[room]+=f.hot;counts[room]++;
    }
    for(const g of groups){
      g.active=g.rooms.map(i=>output[i]/counts[i]);
      g.fraction=g.rooms.reduce((sum,i)=>sum+output[i],0)/60;
    }
  }
  return {aisles,fires,groups,state,update};
}

// The Shipbuilder, Fig. 71 and text (p0257). Diameters are in
// inches. At the tops of the domes, 50½ in high over the branch
// base and 42 in over the sides. Heights of side bells, joints and
// the spacing either side of the centre are read from the plate.
export const whistleSet=[[-16.5,9,33.7],[0,15,50.5],[15,12,44.6]]
  .map(([y,d,h])=>({y:y*.0254,r:d*.0127,h:h*.0254}));

export function whistlePoint(f,y,h){
  const [x,,z]=escapePoint(f,1,f.band);
  return [x+.317,y,z+.125+h];
}
export function whistleJets(f){
  if(!['uptake-1','uptake-2'].includes(f.support.id))return [];
  return whistleSet.map(({y,r})=>whistlePoint(f,y,.404+.258*r));
}
