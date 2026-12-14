import {network,distance} from './routes.js';
import {unpackGrid,generateGrid} from './routeGrid.js';
import {eyeHeight} from './navigation.js';
import {ladderView} from './rigging.js';

export const tours=[
  ['cabin','From cabin to dinner','Leave C-98, walk forward to the Grand Staircase and descend to reception on D before entering the dining saloon.',
    'cabin-c-98','grand-C','d-reception','d-dining'],
  ['grand','Down to dinner','Descend three decks through the Grand Staircase and cross the reception room to the first-class saloon.',
    'grand-A','d-reception','d-dining'],
  ['sun','From the wheel to the dome','Leave the wheelhouse, walk the Boat deck and descend to the writing room on A.',
    'wheelhouse','bridge','dome','a-reading'],
  ['suite','A private promenade','Visit the B deck parlour suite, then follow the corridor to the restaurant and Café Parisien.',
    'b-starboard-private-promenade-by-b51-b53-b55','cabin-b-51','b-reception','b-restaurant','b-cafe'],
  ['baths','Below the saloon','Take the stairs from reception to F. Look into the cooling room and the swimming bath.',
    'd-reception','f-turkish-cooling','f-swimming'],
  ['second','Second class','Walk between the second-class saloon, library and smoking room.',
    'd-second','c-library','b-second-smoke'],
  ['stern','Out on deck','From the after Grand Staircase to the poop and the docking bridge.',
    'aftGrand-B','stern','docking'],
  ['watch','To the crow’s nest','Cross the forward well deck and climb inside the mast to the lookout.',
    'cargo-3','ladder','lookout'],
  ['engineers','Above the engines','From the chief engineer’s cabin, slip past the aft cylinder and climb the trial stair inside the casing to E deck.',
    'f-chief-engineer-quarters','engine-gallery-F','e-engineers-mess-room'],
  ['crew','Change of watch','Start among the leading firemen on G. Follow a spiral to the third watch on F and continue up to the trimmers on E. Trial exits.',
    'g-leading-firemen-quarters','f-watch-three','e-trimmers-quarters-forward-group'],
  ['power','The machinery spaces','Pass the generators, turbine and reciprocating engines. Continue through the watertight doors to the boilers.',
    'electrical-engine-room','turbine-engine-room','reciprocating-engine-room','boiler-room-2'],
  ['fire','The firemen’s way','Descend six turns to the tunnel, then walk past the boilers from No. 6 to No. 1.',
    'fire-spiral-port-D','tank-firemen-tunnel','boiler-room-6','boiler-room-1']
];

export async function loadNetwork(model,nav,list,report){
  let grid;
  try{
    const res=await fetch('./data/walk-grid.gz');
    if(res.ok){
      // Vite sends Content-Encoding. Plain file servers may not.
      const bytes=new Uint8Array(await res.arrayBuffer());
      const data=bytes[0]===31&&bytes[1]===139?
        await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).json():
        JSON.parse(new TextDecoder().decode(bytes));
      grid=unpackGrid(nav,data);
    }
  }catch{/* A cache miss only costs computation. */}
  if(!grid){
    const gen=generateGrid(nav);
    let clock=performance.now();
    for(;;){
      const {value,done}=gen.next();
      if(done){grid=value;break;}
      if(performance.now()-clock>80){
        report(value);
        await new Promise(r=>setTimeout(r,0));clock=performance.now();
      }
    }
  }
  return network(model,nav,grid,list);
}

// Replay with identical samples to nav.move. The camera interpolates only
// between consecutive valid samples. It cannot cut a corner to keep time.
export function itinerary(model,nav,route){
  const start=route[0].p;
  const samples=[{p:start,at:0,metres:0}],changes=[];
  let p=start,at=0,metres=0;
  const append=(q,via,dt)=>{
    const gap=distance(p,q);
    metres+=gap;
    at+=dt??gap/(via?1.03:1.47);
    samples.push({p:q,via,at,metres});p=q;
  };
  for(const {p:q,via} of route.slice(1)){
    if(via)changes.push({at,via});
    if(via?.kind==='fidley'){
      const path=via.reverse?via.route.path.slice().reverse():via.route.path;
      for(let j=1;j<path.length;j++){
        const a=path[j-1],b=path[j],delta=b.map((v,i)=>v-a[i]);
        const len=Math.hypot(...delta),n=Math.ceil(len/.035);
        for(let i=1;i<=n;i++){
          const [x,y,z]=a.map((v,k)=>v+delta[k]*i/n);
          const d=z>=via.route.head[2]-.01?'boat':z>=via.route.runs[2].a?'A':z>=via.route.runs[1].a?'C':'E';
          append(i===n&&j===path.length-1?q:{d,x,y,z,id:via.route.id,kind:'step'},via,len/n/(Math.abs(delta[2])>.2?.682:.54));
        }
      }
    }else if(via?.kind==='spiral'){
      const {path}=via.route;
      const deckAt=z=>{
        const stops=[['tankTop',model.houses.tankTop.fire.floor],...model.houses.tankTop.runs[0].gates.map(t=>[t.d,t.z]),['D',model.houses.tankTop.runs[0].head[2]]];
        return stops.reduce((q,a)=>Math.abs(z-a[1])<Math.abs(z-q[1])?a:q)[0];
      };
      for(let i=1;i<path.length;i++){
        const [x,y,z]=path[via.reverse?path.length-1-i:i];
        append(i===path.length-1?q:{...start,d:deckAt(z),kind:'step',id:via.route.id,x,y,z},via,32.2/97);
      }
    }else if(via?.kind==='mast'){
      for(let i=1;i<=180;i++){
        const [x,y,z]=ladderView(model,via.reverse?1-i/180:i/180);
        append(i===180?q:{...p,id:'foremast',kind:'step',x,y,z:z-eyeHeight},via,8/180);
      }
    }else{
      let dx=q.x-p.x,dy=q.y-p.y;
      const n=Math.max(1,Math.ceil(Math.hypot(dx,dy)/.045));
      dx/=n;dy/=n;
      for(let i=0;i<n;i++){
        const next=nav.next(p,p.x+dx,p.y+dy);
        if(!next)throw Error('Obstruction on '+p.d+' at '+p.x.toFixed(2)+' m');
        append(next,via);
      }
      if(distance(p,q)>.0001)throw Error('Support changed at '+p.x.toFixed(2)+' m');
      p=q;
    }
  }
  function sample(time){
    let lo=0,hi=samples.length-1;
    if(time<=0||!hi)return samples[0];
    if(time>=at)return samples[hi];
    while(hi-lo>1){
      const j=(hi+lo)>>1;
      if(samples[j].at>time)hi=j;else lo=j;
    }
    const a=samples[lo],b=samples[hi],f=(time-a.at)/(b.at-a.at);
    const between=(x,y)=>x+(y-x)*f;
    return {p:f<.5?a.p:b.p,via:b.via,x:between(a.p.x,b.p.x),y:between(a.p.y,b.p.y),
      z:between(a.p.z,b.p.z),metres:between(a.metres,b.metres)};
  }
  function look(t){
    const a=sample(t),{p,via}=a;
    const ahead=sample(t+.72),behind=sample(t-.115);
    const dx=(ahead.x??ahead.p.x)-(behind.x??behind.p.x),dy=(ahead.y??ahead.p.y)-(behind.y??behind.p.y);
    const dz=ahead.p.z-behind.p.z;
    const z=(sample(t-.1).p.z+sample(t+.1).p.z+2*(a.z??p.z))/4;
    let yaw=Math.atan2(dy,dx),pitch=Math.max(-.8,Math.min(.41,Math.atan2(dz,Math.hypot(dx,dy))*.77-.117));
    if(via?.kind==='fidley'&&Math.abs(dz)>.094){yaw=Math.PI/2;pitch=via.reverse?-1.362:1.288;}
    if(via?.kind==='mast'){yaw=Math.PI;pitch=via.reverse?-.98:1.08;}
    if(via?.kind==='spiral')pitch=via.reverse?-1.08:.51;
    return {p,x:a.x??p.x,y:a.y??p.y,z,yaw,pitch,via,left:metres-a.metres};
  }
  return {route,look,samples,changes,duration:at,metres};
}
