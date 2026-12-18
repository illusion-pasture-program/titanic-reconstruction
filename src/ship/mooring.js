import {macroReceipt} from '../../alignment/profile-datum.mjs';
import {footprint,length} from './partitions.js';
import {LayoutConflict} from './relativeLayout.js';

const signs=[-1,1];
const mean=(a,b)=>(a+b)/2;
const mirrored=([a,b])=>[mean(a[0],b[0]),Math.abs(a[1]-b[1])/2];
const disk=(x,y,r)=>Array.from({length:20},(_,j)=>[x+r*Math.cos(j*Math.PI/10),y+r*Math.sin(j*Math.PI/10)]);
const centred=(x,y,w,h)=>({a:x-w/2,b:x+w/2,lo:y-h/2,hi:y+h/2});
const path='B/Docking bridge';

// The centre protrusion overhangs the two skylights. NARA shows the
// extent of the stair and the outline of the platform on the same sheet.
// Use its elevation for the rise and the model reference for the notch.
export function dockingBridge(poop,t){
  const w=t['aft-deckhouse'],stair=t['aft-step'];
  const {a,b}=w;
  const half=Math.min(w.h/2,poop.width(a)+.571);
  const gap=stair.h*.42,s=stair.y;
  const side=s-gap,inner=s+gap;
  const project=1.394,wing=2.366;
  const start=stair.a-.375,end=b-.813;
  if(w.w<1.212||half<7.4||side< -half||inner> -wing||gap<.32||end-start<1.48)
    throw new LayoutConflict(path,w.w<1.212||end-start<1.48?'X':'Y','Stair or outboard platform cannot fit');
  const route=[[a,side],[end,side],[end,inner],[a,inner],[a,half-.23],[b,half],
    [b,wing],[b+project,wing],[b+project,-wing],[b,-wing],[b,-half],[a,-half+.23]];
  const base=poop.z(start,s);
  const z=poop.z(w.x,0)+(2960-2857)/macroReceipt.calibrated.profile.scale;
  const n=12,rise=(z-base)/n;
  if(rise<.135||rise>.231)throw new LayoutConflict(path,'Z','Stair rise outside bounds');
  const treads=Array.from({length:n},(_,j)=>{
    const x=i=>start+(end-start)*i/n;
    const low=base+j*rise;
    return {...footprint('Docking stair '+j,{a:x(j),b:x(j+1),lo:side,hi:inner}),low,z:low+rise};
  });
  const supports=[];
  for(const sign of signs){
    for(const y of [wing-.119,half*.67,half-1.632]){
      for(const x of [a+.134,b-.134])supports.push([x,y*sign]);
    }
  }
  const fittings=[['wheel',b+.21,0],['compass',b+project-.236,0],['telephone',a+.101,.34]];
  for(const sign of signs)fittings.push(['telegraph',b+.341,sign*1.563]);
  const rails=route.map((p,i)=>[p,route[(i+1)%route.length]]).filter((_,i)=>i!==1);
  return {...footprint(path,route),z,side,inner,wing,half,start,end,treads,rails,supports,fittings,
    centre:w.x,front:b};
}

export function moorings(ship,cargo){
  const t=cargo.traces,items=[],lines=[];
  const B=ship.floors.find(f=>f.d==='B'),poop=B.strips[0],fore=B.strips.at(-1);
  const bridge=dockingBridge(poop,t);
  const add=(kind,shape,data={})=>{
    const id='B/'+kind+' '+(items.length+1);
    const q={...footprint(id,shape),kind,...data};
    const deck=q.x<poop.b?poop:fore;
    q.z=deck.z(q.x,q.y);
    for(const [x,y] of q.ring){
      if(x<deck.a||x>deck.b||Math.abs(y)>deck.width(x)+.001)
        throw new LayoutConflict(id,x<deck.a||x>deck.b?'X':'Y','Base leaves deck');
    }
    items.push(q);
    return q;
  };
  const line=(kind,p,q,h,r)=>{
    const id='B/'+kind+' '+(lines.length+1);
    if(length(p,q)<.25)throw new LayoutConflict(id,'XY','Short run');
    lines.push({kind,p,q,h,r,id});
  };
  for(const key of ['poop-capstan','fore-capstan']){
    const points=t[key].ring;
    for(const j of [0,2]){
      const [x,l]=mirrored(points.slice(j,j+2)),r=key==='poop-capstan'?.698:.578;
      for(const s of signs)add('capstan',disk(x,s*l,r),{r,s});
    }
  }
  const skylights=['port','starboard'].map(k=>t['b-poop-skylight-'+k+'-footprint']);
  const sky=key=>mean(...skylights.map(q=>Math.abs(q[key])));
  const [drum,y]=mirrored(t.windlass.ring),[pipe,yp]=mirrored(t.windlass.ring.slice(2));
  const [x1,y1]=mirrored([t.chain.ring[0],t.chain.ring[2]]);
  const [x2,y2]=mirrored([t.chain.ring[1],t.chain.ring[3]]);
  const lid=cargo.hatches.find(q=>q.n===1&&q.upper);
  const bow=t.anchor;
  const pivot=bow.a;
  const vee=mirrored([t.breakwater.ring[0],t.breakwater.ring[3]]);
  if(!(x2-x1>5&&drum<pipe&&pipe<x1&&bow.w>4))throw new LayoutConflict('B/Chain races','X','Reversed chain run');
  for(const s of signs){
    add('skylight',centred(sky('x'),s*sky('y'),sky('w'),sky('h')),{s});
    const tyre=s*y;
    add('windlass',centred(drum+.272,tyre,1.923,1.864),{s,drum});
    add('pipe',centred(pipe,s*yp,.812,.747),{s});
    const driver=lid.b+1.697;
    add('valve',centred(driver,tyre,.528,.49),{s});
    line('shaft',[driver,tyre],[drum-.566,tyre],.182,.044);
    line('chain',[drum,tyre-s*.535],[x2,s*y2],.527,.16);
    add('compressor',centred(x2-2.347,s*(y2-.129),.91,.673),{s});
    add('hawse',centred(x2,s*y2,.968,.758),{s});
    line('screen',[lid.a,s*lid.h/2],[vee[0],s*(fore.width(vee[0])-.164)],1.027,.043);
    // Relative arrangement of the bitts is an interpretation of the deck
    // photograph and the model drawings, unlike the marked capstan centres.
    for(const x of [drum-.638,drum+2.41,drum+6.431,drum-5.519]){
      const out=x===drum-.638?y+2.411:fore.width(x)-1.085;
      add('bitts',centred(x,s*out,1.921,.641),{s});
    }
    for(const x of [bridge.a-3.014,bridge.front+4.995,poop.b-6.725])
      add('bitts',centred(x,s*(poop.width(x)-.899),1.954,.682),{s});
  }
  const recess=signs.flatMap(s=>[[pivot+.26,s*.638],[pivot+1.213,s*1.931],[bow.b+.239,s*.302]]);
  const anchor=add('reserve anchor',[...recess.slice(0,3),...recess.slice(3).reverse()],{pivot,tail:bow.b});
  add('derrick',disk(pivot,0,.336),{r:.336});
  add('ensign staff',disk(poop.a+.96,0,.198),{r:.198});
  for(const s of signs){
    // The upper row of four short cowls is visible from both
    // corners of the after terrace. Keep clear of both steps.
    const crane=cargo.gear.find(q=>q.kind==='crane'&&q.s===s&&q.n===6);
    const outer=Math.abs(crane.y)-2.958;
    if(outer<3.96||poop.b-crane.x<3.151)throw new LayoutConflict(crane.path,'XY','Cowl obstructs poop crane');
    for(const v of [outer,2.456]){
      const r=v===outer?.356:.421;
      add('poop cowl',disk(poop.b-1.016,s*v,r*1.207),{s,r:r*1.207,pipe:r,head:2.266});
    }
    add('covered fitting',centred(poop.b-.839,s*(poop.width(poop.b)-2.058),1.189,1.337),{s,head:1.455});
  }
  // Smaller rear group, seen above the crossed jibs in st0402.
  // Centres follow the gap between the skylights and seat banks.
  const x=bridge.front+5.944;
  for(const s of [-1,0,1])add('poop cowl',disk(x,s*4.052,.393),{s,r:.393,pipe:.32,head:2.127});
  return {bridge,items,lines,anchor};
}
