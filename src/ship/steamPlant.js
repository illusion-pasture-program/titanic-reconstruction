import state from '../../data/alignment-workspace.json' with {type:'json'};
import {plateVI} from './plateVI.js';
import {halfBreadth} from './hull.js';
import {tankTopZ} from './structures.js';
import {rectangle} from './paperRegions.js';
import {LayoutConflict} from './relativeLayout.js';
import {elevation} from './escapeStudy.js';

// The Shipbuilder, 1911, p.44 gives the diameter, furnace bore and both
// lengths. Use those rather than treating line thickness as shell thickness.
const ft=.3048;
export const scotch={radius:15.75*ft/2,short:11.75*ft,long:20*ft,bore:3.75*ft};
const lerp=(a,b,t)=>a+(b-a)*t;
const avg=p=>p.reduce((a,b)=>a+b)/p.length;
const stop=(id,axis,why)=>{throw new LayoutConflict('Boilers / '+id,axis,why);};


// Fig. 44, first whole boiler (823,2497), R≈222 px. Outer mouths
// (706,2592) and (940,2592), lower (823,2650). Check the separation
// against st0157 and the lower edge of the box on Plate VI. Dimensions
// relative to the barrel axis. All 53 firing ends use the same pattern.
export function firingFace(dim=scotch){
  const mouths=[-1,0,1].map(i=>({y:i*1.27,z:i?-1.006:-1.646,r:dim.bore/2+.076}));
  for(const [j,q] of mouths.entries()){
    if(Math.hypot(q.y,q.z)+q.r>dim.radius-.042)
      stop('Firing face / '+j,'YZ','Mouth runs beyond end plate');
    if(j&&Math.hypot(q.y-mouths[j-1].y,q.z-mouths[j-1].z)<2*q.r+.035)
      stop('Firing face / '+j,'Y','Mouth rims clash');
  }
  const stays=[8,6,4].flatMap((count,k)=>Array.from({length:count},(_,i)=>({
    y:(i-(count-1)*.5)*.454,z:1.055+k*.404
  })));
  const tubes=[];
  // Group boundaries and approximate pitch only. In the works view the
  // middle group extends lower and the outer rows stop above the arches.
  for(const i of [-1,0,1])for(let j=0;j<(i?12:16);j++)for(let k=i?-6:-4;k<=(i?6:4);k++){
    const y=1.308*i+k*.1016,z=.767-.1016*j;
    if(mouths.every(q=>Math.hypot(y-q.y,z-q.z)>q.r+.127))tubes.push({y,z,i});
  }
  return {mouths,stays,tubes};
}
export const firing=firingFace();

// In the yard the tube sheet is exposed. On board the sides of the
// smokebox run from the sheet to the sloping access face. VI elevation
// u≈1373–1493 at v4256, narrowing to u≈1429 at v4554. The box dips
// further between furnaces in section (Fig. 44, centre of the page).
export function smokeBox({shell,s,x,base}){
  const h=base[0][2]-shell.axis,u=s>0?base[1][0]:base[0][0],reach=s*(u-x);
  const w=(base[3][1]-base[0][1])/2;
  if(reach<.68||reach>1.04)stop(shell.id+'/smokebox','X','Lost uptake depth');
  if(w<2.08||w>2.46)stop(shell.id+'/smokebox','Y','Uptake misses tube sheet');
  if(h<.845||h>.976)stop(shell.id+'/smokebox','Z','Check tube field and top stays');
  const depth=z=>reach*(1-.52*(h-z)/(h+.828));
  const pt=(v,z,d=depth(z))=>[x+s*d,shell.y+v,shell.axis+z];
  const half=[[0,-.828],[.46,-.828],[.52,-.801],[.574,-.745],[.62,-.612],
    [.695,-.506],[.785,-.418],[.931,-.329],[1.074,-.276],[1.27,-.254],
    [1.47,-.276],[1.652,-.322],[1.966,-.322],[2.022,-.297],[2.056,-.18]];
  const outline=half.slice(1).reverse().map(([u,v])=>[-u,v]).concat(half);
  const front=outline.map(([y,z])=>pt(y,z)),back=outline.map(([y,z])=>pt(y,z,0));
  front.unshift(pt(-w,h));back.unshift(pt(-w,h,0));
  front.push(pt(w,h));back.push(pt(w,h,0));
  const faces=[];
  const row=front.map(([_,y])=>pt(y-shell.y,h));
  // Close the two small overhangs where the box projects beyond the
  // round shoulder. Keep the return just behind the tube plate.
  for(const sign of [-1,1])faces.push([pt(sign*2.005,h,-.009),
    pt(sign*w,h,-.009),pt(sign*2.056,-.18,-.009),pt(sign*2.005,-.18,-.009)]);
  for(let j=0;j<front.length-1;j++){
    const a=front[j],b=front[j+1],c=row[j+1],d=row[j];
    faces.push([a,b,back[j+1],back[j]]);
    if(j)faces.push([a,c,d]);
    if(j+2<front.length)faces.push([a,b,c]);
  }
  return {faces,front,h,pt};
}

export function bankFromPlate(m,tank,vi,room){
  const marks=tank.details.filter(t=>t.id.startsWith('tank-boiler-'+room+'-')).sort((a,b)=>b.y-a.y);
  const count=room===6?4:5,short=room===1;
  if(marks.length!==count)stop(room,'Y','Incomplete boiler row');
  const {radius}=scotch,len=short?scotch.short:scotch.long;
  const bank=vi.banks[short?0:1];
  const {pitch}=vi;
  const x=room<3?(bank.l+bank.r)/2:avg(marks.map(t=>t.x));
  const a=x-len/2,b=x+len/2;
  const space=tank.roomsByNumber[room-1];
  const row=space.id;
  if(!(a-space.a>(short?.82:1.82)&&space.b-b>1.82&&pitch>radius*2+.32))
    stop(row,'XY','Loses firing or transverse clearance');
  const axis=vi.axis+tankTopZ(x)-tankTopZ(vi.axes.x[3]);
  const fractions=bank.seats.map(u=>(vi.axes.elev.read(u)-bank.l)/(bank.r-bank.l));
  const ends=short?[1]:[-1,1];
  const shells=marks.map((t,j)=>{
    const y=((count-1)/2-j)*pitch,id=t.id,lo=y-radius,hi=y+radius;
    const gap=Math.hypot(t.x-x,t.y-y);
    if(gap>.36)stop(id,'XY','Check centre against Plate V before moving this bank');
    let margin=Infinity;
    for(const u of [a,x,b])for(let k=0;k<96;k++){
      const h=y+radius*Math.cos(k*Math.PI/48),z=axis+radius*Math.sin(k*Math.PI/48);
      margin=Math.min(margin,halfBreadth(u,z)-Math.abs(h),z-(tankTopZ(u,h)??0));
    }
    if(!(margin>.07))stop(id,'YZ','Boiler shell clashes with hull or inner bottom');
    const feet=fractions.map(f=>{
      const u=lerp(a,b,f),z=tankTopZ(u,y);
      if(!(z&&axis-z>radius+.16))stop(id,'Z','Saddle lost its support');
      return {x:u,z};
    });
    const ring=rectangle({a,b,lo,hi});
    return {id,room,x,y,a,b,len,lo,hi,axis,radius,short,ends,feet,ring,gap,margin,mark:t};
  });
  return {room,id:row,a,b,x,axis,pitch,shells,count,ends,space};
}

function sheet(out,a,b,c,d){
  out.push([a,b,c],[a,c,d]);
}
function stitch(out,bottom,top){
  for(let j=0;j<bottom.length;j++){
    const k=(j+1)%bottom.length;
    sheet(out,bottom[j],bottom[k],top[k],top[j]);
  }
}
function box(x,z,dx,y,w){
  return [[x-dx,y-w,z],[x+dx,y-w,z],[x+dx,y+w,z],[x-dx,y+w,z]];
}
const fanName=n=>'Uptake '+n;
function collect(n,axis,half,z,top,width,branches){
  // Web plates join all the separate legs. Leave the collector open to
  // the oval flue, with identical edge vertices on adjoining sections.
  const parts=branches.flatMap(t=>t.runs.map(v=>v.rings.at(-1)));
  const edges=(i)=>[...new Set(parts.map(r=>r[i][0]))].sort((a,b)=>a-b);
  const xs=[...edges(0),...edges(1)].sort((a,b)=>a-b);
  const ys=[...new Set(parts.flatMap(r=>[r[0][1],r[3][1]]))].sort((a,b)=>a-b)
    .filter((v,j,a)=>!j||v-a[j-1]>.00001);
  // Subdivide the last leg face where the 4-wide and 5-wide banks
  // meet. This gives one continuous surface even at different pitches.
  for(const leg of branches){
    for(const r of leg.runs){
      const u=r.rings.at(-1),p=r.rings.at(-2);
      const split=ys.filter(y=>y>u[0][1]+1e-5&&y<u[3][1]-1e-5);
      if(!split.length)continue;
      r.faces.splice(-8);
      for(let j=0;j<4;j++){
        const k=(j+1)%4;
        const mid=split.map(y=>[u[k][0],y,z]);
        const div=j===1?mid:j===3?mid.reverse():[];
        const line=[u[j],...div,u[k]];
        r.faces.push([p[j],p[k],u[k]]);
        for(let a=0;a<line.length-1;a++)r.faces.push([p[j],line[a+1],line[a]]);
      }
    }
    leg.faces=leg.runs.flatMap(t=>t.faces);
  }
  const faces=[];
  for(let i=0;i<xs.length-1;i++)for(let j=0;j<ys.length-1;j++){
    const a=xs[i],b=xs[i+1],l=ys[j],h=ys[j+1];
    if(parts.some(p=>p[0][0]===a&&p[0][1]<=l+1e-5&&p[3][1]>=h-1e-5))continue;
    sheet(faces,[a,l,z],[a,h,z],[b,h,z],[b,l,z]);
  }
  const rim=[...xs.map(x=>[x,ys[0],z]),...ys.slice(1).map(y=>[xs.at(-1),y,z]),
    ...xs.slice(0,-1).reverse().map(x=>[x,ys.at(-1),z]),...ys.slice(1,-1).reverse().map(y=>[xs[0],y,z])];
  const flare=rim.map(([x,y])=>[x,y,z+.41]);
  const oval=flare.map(([x,y])=>{
    const t=Math.atan2(y/width,(x-axis)/half);
    const u=axis+half*Math.cos(t);
    return [u,width*Math.sin(t),top(u)];
  });
  stitch(faces,rim,flare);stitch(faces,flare,oval);
  return {n,faces,rim:oval};
}

// Rooms 3–6 are not on VI. Interpolate between the actual ports in
// successive decks. Each aft and fore end has its own array of legs.
// Stay on its side of the transverse WT division up to the E-deck cap.
function forwardGroup(m,tank,vi,n,banks){
  const {ship}=m;
  const item=m.study.cases.find(t=>t.id===fanName(n));
  const centre=avg(item.core.map(t=>t[0]));
  const ref=n===1?'E':'G';
  const wt=m.workingDivisions('F').find(t=>t.id===ref).x;
  const head=elevation(ship,'E',wt,0)+.941;
  const width=vi.box,half=(item.core[1][0]-item.core[0][0])*.357;
  const branches=[];
  for(const [i,bank] of banks.entries()){
    const k=i?1:-1;
    const get=d=>ship.cuts.filter(t=>t.deck===d&&t.name===item.id).sort((a,b)=>a.a-b.a)[i];
    const g=get('G'),f=get('F');
    const count=bank.count;
    for(const [j,s] of bank.ends.entries()){
      const dx=.384,face=s<0?bank.a:bank.b,x=face+s*dx;
      const openX=g.a+(g.b-g.a)*(j?.806:.194);
      const fX=f.a+(f.b-f.a)*(j?.805:bank.room===6?.286:.195);
      const topX=centre+half*(2*(i*2+j)-3)*.25;
      const zz=vi.foot+bank.axis-vi.axis;
      const gz=elevation(ship,'G',openX),fz=elevation(ship,'F',fX);
      const ez=elevation(ship,'E',wt);
      const ports=[
        [zz,x,dx,bank.pitch,vi.branches[j+1].h-vi.pitch*2],
        [zz+.48,x,dx,bank.pitch,vi.branches[j+1].h-vi.pitch*2],
        [bank.axis+scotch.radius+.065,x,dx,bank.pitch*.866,(vi.branches[j+1].h-vi.pitch*2)*.867],
        [gz-.22,openX,.596,(g.hi-.18)*2/count,(g.hi-.18)/count-.092],
        [fz-.25,fX,.701,(f.hi-.196)*2/count,(f.hi-.196)/count-.084],
        [ez-.4,wt+k*(i===j?3.089:1.208),.724,2*width/count,width/count-.044],
        [head,topX,half*.24,2*width/count,width/count-.042]
      ];
      const runs=bank.shells.slice().reverse().map((shell,l)=>{
        const rings=ports.map(([z,u,w,p,h])=>box(u,z,w,(l-(count-1)/2)*p,h));
        const faces=[];
        sheet(faces,...rings[0].slice().reverse());
        for(let j=1;j<rings.length;j++)stitch(faces,rings[j-1],rings[j]);
        return {k:l-(count-1)/2,rings,faces};
      });
      branches.push({room:bank.room,s,runs,faces:runs.flatMap(t=>t.faces)});
    }
  }
  const crown=collect(n,centre,half,head,x=>elevation(ship,'C',x),width,branches);
  return {n,branches,rim:crown.rim,faces:[...branches.flatMap(t=>t.faces),...crown.faces],inferred:true};
}
// Plate VI shows a second horizontal stroke near the underside of the
// barrels, above the feet and piping. Fig. 44 shows the double bottom
// underneath. Use the existing firemen's passage level through the firing
// alleys (Barrett Q2042). Extent, seams and the step at K are inferred.
export function stokeholdPlates(tank,banks){
  const z=tank.fire.floor,plates=[];
  const gate=tank.doors.find(d=>d.ref==='K');
  const {base,x,y,width}=gate;
  const rise=(z-base)/2,lo=y-width/2-.21,hi=y+width/2+.21;
  if(!(rise>0&&rise<=.226))stop('K / working floor','Z','Recheck step from the engine room');
  const step=x+.23,end=step+.285;
  if(end+.25>=banks[0].a)stop('K / working floor','X','Step conflicts with boiler backs');
  const add=(id,ring,height=z,step=false)=>plates.push({id,ring,z:height,step});
  const edge=u=>halfBreadth(u,z)-.038;
  add('K / step',rectangle({a:step,b:end,lo,hi}),base+rise,true);
  for(const bank of banks){
    const {space,id,axis}=bank;
    if(!(axis-scotch.radius-z>0&&axis-scotch.radius-z<.21))
      stop(id+' / working floor','Z','Check plates against the barrel and furnace mouths');
    const a=bank.room===1?end:space.a;
    if(bank.room===1){
      add(id,[[x,-edge(x)],[end,-edge(end)],[end,lo],[x,lo]]);
      add(id,[[x,hi],[end,hi],[end,edge(end)],[x,edge(x)]]);
    }
    const n=Math.ceil((space.b-a)/1.2);
    for(let j=0;j<n;j++){
      const u=lerp(a,space.b,j/n),v=lerp(a,space.b,(j+1)/n);
      add(id,[[u,-edge(u)],[v,-edge(v)],[v,edge(v)],[u,edge(u)]]);
    }
  }
  for(const {ref,a,b,lo,hi,floor} of tank.throats){
    if(floor!==z)stop(ref+' / working floor','Z','Bunker passage misses the stokehold');
    add('Bunker passage '+ref,rectangle({a,b,lo,hi}));
  }
  return plates;
}

export function compileSteam(m,tank){
  if(m.report.revision!==state.revision)stop('Plate VI','scope','Realign the plan and elevation to the current envelope');
  const vi=plateVI({boilers:{groups:[{limits:[tank.div.K]}]},rows:[]},state);
  const banks=tank.roomsByNumber.map((_,j)=>bankFromPlate(m,tank,vi,j+1));
  const aft={n:3,branches:vi.branches.slice(0,3).map((t,j)=>({...t,room:j?2:1,s:j===1?-1:1})),
    rim:vi.collar.rings.at(-1),faces:vi.ducts.flatMap(t=>t.faces),inferred:false};
  const ducts=[aft,forwardGroup(m,tank,vi,2,banks.slice(2,4)),forwardGroup(m,tank,vi,1,banks.slice(4))];
  const shells=banks.flatMap(t=>t.shells);
  const fronts=shells.flatMap(t=>t.ends.map(s=>({id:t.id,s,x:s>0?t.b:t.a,y:t.y,z:t.axis,d:'tankTop',angle:s>0?0:Math.PI})));
  const sleeves=[];
  for(const duct of ducts)for(const leg of duct.branches){
    const targets=banks[leg.room-1].shells;
    for(const [i,run] of leg.runs.entries()){
      const shell=targets.at(-i-1),s=leg.s,base=run.rings[0];
      const lip=s>0?0:1,x=s>0?shell.b:shell.a;
      if(Math.abs(shell.y-(base[0][1]+base[3][1])/2)>.001||Math.abs(x-base[lip][0])>.145)
        stop(shell.id,'X','Check furnace end against uptake mouth');
      const sleeve={shell,s,x,base};
      sleeves.push({...sleeve,box:smokeBox(sleeve)});
    }
  }
  return {banks,shells,ducts,fronts,sleeves,vi,plates:stokeholdPlates(tank,banks)};
}

export function connectStacks(m,plant){
  for(const duct of plant.ducts){
    const stack=m.funnels.stack[4-duct.n],{a,b,x,z0,support}=stack;
    if(support.id!=='uptake-'+duct.n)stop(duct.n,'X','Mismatched funnel');
    const ring=Array.from({length:56},(_,i)=>{
      const q=i*2*Math.PI/56;
      return [x+a*Math.cos(q),b*Math.sin(q),z0];
    });
    const base=duct.rim;
    const mid=avg(base.map(t=>t[0]));
    const width=Math.max(...base.map(t=>t[0]))-mid;
    const index=p=>Math.atan2(p[1]*width,(p[0]-mid)*plant.vi.box);
    const start=base.findIndex(p=>index(p)>=0&&index(p)<.25);
    if(start<0)stop(duct.n,'XY','Missing flue datum');
    const bottom=base.slice(start).concat(base.slice(0,start));
    const bridge=ring.map(([u,v])=>[u,v,elevation(m.ship,'boat',u,v)+support.rise-.21]);
    // Stitch dissimilar resolutions without tiny slivers or incomplete rings.
    const faces=[];
    let i=0,j=0;
    const L=bottom.length,R=ring.length;
    for(;i<L||j<R;){
      const point=bottom[i%L],other=bridge[j%R];
      const q=index(bottom[(i+1)%L]);
      const t=i===L?Infinity:i+1===L?2*Math.PI:q<0?q+Math.PI*2:q;
      if(t<=(j+1)*2*Math.PI/R)faces.push([point,bottom[++i%L],other]);
      else faces.push([point,bridge[++j%R],other]);
    }
    stitch(faces,bridge,ring);
    duct.pipe={faces,ring,stack};
  }
}

export function bunkers(m,tank){
  const {ship}=m;
  const result=[];
  for(const t of [...tank.throats,{a:tank.fire.entry,b:tank.div.D,ref:'D',lo:-tank.fire.q.h,hi:tank.fire.q.h,top:tank.fire.roof}]){
    const ends=t.ref==='D'?[t.a]:[t.a,t.b];
    for(const x of ends){
      const z=tankTopZ(x),h=elevation(ship,'G',x);
      const w=Math.max(halfBreadth(x,h),halfBreadth(x,z));
      const gap=[t.lo,t.hi];
      for(const [l,r,k] of [[-w,gap[0],z],[gap[0],gap[1],t.top],[gap[1],w,z]]){
        const edge=(y,v)=>[x,Math.sign(y)*Math.min(Math.abs(y),halfBreadth(x,v)),v];
        const face=[edge(l,k),edge(r,k),edge(r,h),edge(l,h)];
        const sign=x===t.a?-1:1;
        // Select the working chute from the row actually visible in
        // the stokehold. Leave the upper lintel over the passage intact.
        const n=Math.floor((r-l-.19)/1.45);
        const y=Array.from({length:n-1},(_,i)=>l+(r-l)*(i+1)/n)
          .filter(y=>Math.abs(y)>1).sort((a,b)=>Math.abs(a)-Math.abs(b))[0];
        const port=y==null||k!==z?null:{x,y,nx:sign,width:.67,height:.82,sill:tank.fire.floor+.372,
          burst:t.ref==='E'&&sign===-1&&y<0};
        result.push({face,t,x,l,r,z:k,h,sign,port});
      }
    }
  }
  return result;
}
