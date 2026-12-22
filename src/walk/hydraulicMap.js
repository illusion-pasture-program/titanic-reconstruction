// A vertical sweep of the compiled wall arrangement. Each face is a
// trapezoid. Only a positive shared length can make a hydraulic contact.
// Coordinates are ship metres. X forward, Y port, Z above the keel.
import {grandFeatures} from './grand.js';
import {guardCurb,guardPoint} from './crewWindings.js';
import {height} from './structure.js';
import {edges,inside} from '../ship/partitions.js';
import {LayoutConflict} from '../ship/relativeLayout.js';
import {halfBreadth,hullTop} from '../ship/hull.js';
import {platingTop} from '../ship/platingTop.js';
import {damageCases,bayAt} from '../ship/floodHydro.js';
import {doorTimeline} from '../ship/floodDoors.js';
import {levels} from '../ship/envelope.js';

// Effective hydraulic areas, not surveyed tears. Calibrated against the
// early inquiry readings. Keep the original nominal areas available for
// the comparison in tools/audit-hydraulics.mjs.
export const effectiveDamage={A:.016,B:.124,C:.47,D:.184,E:.205,F:.0033};
// Fraction of gross tank-top volume available to floodwater. Above
// the passage roof use the same hold value as in the lower wings.
const permeability={hold:.8625,boilers:.92,bunker:.828};
const eps=1e-5;
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const knots=xs=>xs.sort((a,b)=>a-b).filter((x,i)=>!i||x-xs[i-1]>eps);
const between=(x,a,b)=>x>=a-eps&&x<=b+eps;
const on=(r,x,y)=>between(x,r.a,r.b)&&between(y,r.lo,r.hi)&&inside([x,y],r.ring);
const key=(x,y,p)=>Math.floor(x/p)*100+Math.floor(y/p);
const root=f=>f.parent?f.parent=root(f.parent):f;
function join(a,b){
  a=root(a);b=root(b);
  if(a===b)return;
  if(b.size>a.size)[a,b]=[b,a];
  b.parent=a;a.size+=b.size;
}
const at=(e,x)=>e.y+(x-e.a)*e.m;
function sweep(d,strips,lines,pitch,make,seam){
  const vertical=new Map(),runs=[],xs=strips.flatMap(s=>[s.a,s.b]);
  const column=x=>Math.round(x*1000);
  for(const l of lines){
    let {p:[a,y],q:[b,v]}=l;
    if(b<a){[a,b]=[b,a];[y,v]=[v,y];}
    xs.push(a,b);
    if(b-a<eps){
      const k=column(a);
      if(!vertical.has(k))vertical.set(k,[]);
      vertical.get(k).push({...l,a,lo:Math.min(y,v),hi:Math.max(y,v)});
    }else runs.push({...l,a,b,y,m:(v-y)/(b-a)});
  }
  // Clip diagonal returns at intersections before ordering the bands.
  for(const r of runs)if(r.m)for(const t of runs){
    const a=Math.max(r.a,t.a),b=Math.min(r.b,t.b);
    if(b-a<eps||t.m===r.m)continue;
    const x=a+(at(t,a)-at(r,a))/(r.m-t.m);
    if(x>a+eps&&x<b-eps)xs.push(x);
  }
  for(let i=-5;i<270/pitch;i++)xs.push(i*pitch);
  const cuts=knots(xs);
  let last=[];
  for(let j=1;j<cuts.length;j++){
    const a=cuts[j-1],b=cuts[j],x=(a+b)/2;
    const s=strips.find(s=>x>=s.a&&x<=s.b);
    if(!s){last=[];continue;}
    const w=s.width(x);
    if(!(w>eps)){last=[];continue;}
    const left=s.width(a+eps*.1),right=s.width(b-eps*.1);
    const ys=[{v:-w,l:-left,r:-right,lines:[]},{v:w,l:left,r:right,lines:[]}];
    for(let i=Math.ceil(-w/pitch);i*pitch<w;i++)ys.push({v:i*pitch,l:i*pitch,r:i*pitch,lines:[]});
    for(const t of runs)if(x>=t.a&&x<=t.b){
      const v=at(t,x);
      if(v>-w+eps&&v<w-eps)ys.push({v,l:clamp(at(t,a),-left,left),r:clamp(at(t,b),-right,right),lines:[t]});
    }
    ys.sort((p,q)=>p.v-q.v);
    const marks=[];
    for(const y of ys){
      const prev=marks.at(-1);
      if(prev&&y.v-prev.v<eps){prev.lines.push(...y.lines);continue;}
      if(prev){y.l=Math.max(y.l,prev.l);y.r=Math.max(y.r,prev.r);}
      marks.push(y);
    }
    const next=[];
    let prev;
    for(let k=1;k<marks.length;k++){
      const l=marks[k-1],h=marks[k],y=(l.v+h.v)/2,area=(b-a)*(h.l+h.r-l.l-l.r)/2;
      const f=area>1e-8&&make({d,a,b,x,y,lo:l.l,hi:h.l,lo1:l.r,hi1:h.r,
        size:area,area,tile:key(x,y,pitch),edge:k===1?-1:k===marks.length-1?1:0},s);
      if(f){
        if(prev)seam(prev,f,x,l.v,Math.hypot(b-a,l.r-l.l),l.lines,0,1);
        next.push(f);
      }
      prev=f;
    }
    const divs=(vertical.get(column(a))??[]).filter(t=>Math.abs(t.a-a)<2*eps);
    for(const u of last)for(const v of next){
      const l=Math.max(u.lo1,v.lo),h=Math.min(u.hi1,v.hi);
      if(h-l<eps)continue;
      const bars=divs.filter(t=>t.lo<h&&t.hi>l);
      const split=knots([l,h,...bars.flatMap(t=>[t.lo,t.hi]).filter(y=>l<y&&y<h)]);
      for(let i=1;i<split.length;i++){
        const y=(split[i]+split[i-1])/2;
        seam(u,v,a,y,split[i]-split[i-1],bars.filter(t=>between(y,t.lo,t.hi)),1,0);
      }
    }
    last=next;
  }
}

export function hydraulicMap(model,panels,hull,scenario='ship',{pitch=4,side=-1,historical=scenario==='ship',damage=scenario==='ship'?effectiveDamage:damageCases[scenario].holes,shut=new Set(),sealed=new Set()}={}){
  const tank=model.houses.tankTop,layout=hull.layout,gates=doorTimeline(layout,scenario);
  const faces=[],contacts=[],cells=[],links=[],holes=[],issues=[],decks=new Map(),blocks=[];
  const leaves=new Map(model.doors.leaves.map(t=>[t.o,t]));
  const visited=new Set(),held=new Map();
  function issue(d,name,reason,x,y){issues.push({d,name,reason,x,y});}
  const stairRims=[],guards=grandFeatures(model);
  // The walking strip ends at the inner edge of a separately built
  // waterway. Use its full run and width for both the surface and the
  // deckhead below, on both sides of the ship.
  const floors=model.ship.floors.map(f=>{
    const edge=model.weather?.[f.d];
    if(!edge?.outer)return f;
    return {...f,strips:f.strips.map(s=>s.a===edge.a&&s.b===edge.b
      ?{...s,waterway:edge,width:()=>edge.lip}:s)};
  });
  const lowest=tank.div.A,peakEnd=floors.find(f=>f.d==='orlop').strips.at(-1).b;
  const peak={a:lowest,b:peakEnd,width:x=>halfBreadth(x,height(model,'orlop',x)-1.55),
    z:(x,y)=>Math.max(.6,.6+(x-lowest)*.22+Math.abs(y)*.95),peak:true};
  const boxes=layout.throats.map(t=>({...t,b:tank.throats.find(s=>t.ref===s.ref).b}));
  const crossD={ref:'D',x:tank.div.D,a:tank.fire.entry,b:tank.div.D,lo:-tank.fire.q.h,hi:tank.fire.q.h};
  const tunnels=tank.fire.q;
  const wallGates=new Map();
  for(const p of panels.filter(p=>p.door&&!p.door.transit)){
    const gate=gates.find(g=>g.d===p.d&&Math.abs(g.x-p.a[0])<eps&&Math.abs(g.y-(p.a[1]+p.b[1])/2)<eps);
    if(!gate)throw new LayoutConflict(p.id,'XY','Unmatched sliding plate');
    wallGates.set(p,gate);
  }
  const lids=new Map(model.cargo.hatches.map(q=>[q.path,q]));
  for(const {d,strips,holes:cuts} of floors){
    const plan=model.houses[d],idx=levels.indexOf(d),isTank=d==='tankTop';
    const apertures=cuts.slice();
    const local=[],lines=[],data={d,faces:local,lines,apertures,plan};
    decks.set(d,data);
    function wall(p,q,kind,detail){lines.push({p,q,kind,detail});}
    for(const w of plan.walls)wall(w.p,w.q,w.opening?.type==='door'||w.opening?.type==='loading'?'door':'wall',w.opening??w);
    for(const p of panels)if(p.d===d&&p.kind!=='sill'){
      const g=wallGates.get(p);
      wall(p.a,p.b,g?'gate':p.door?.transit?'transit':'steel',g??p);
    }
    for(const l of model.lifts)if(l.levels[0]===d&&!cuts.some(q=>q.kind==='lift'&&Math.abs(l.a-q.a)<eps))
      apertures.push({name:l.n===1?'stern elevator':'bow elevator',kind:'lift',a:l.a,b:l.b,lo:l.l,hi:l.h,pit:true,
        outline:[[l.a,l.l],[l.b,l.l],[l.b,l.h],[l.a,l.h]]});
    // A stair end omitted from a room outline for access can extend
    // beyond the actual cut. Keep the jamb to the next partition.
    for(const q of apertures.filter(t=>t.kind==='stairs'))for(const r of plan.rooms){
      for(const i of r.shellEdges??[]){
        const [a,b]=edges(r.ring)[i];
        if(Math.abs(a[0]-b[0])>eps||Math.abs(a[0]-q.b)>eps||Math.abs(Math.min(a[1],b[1])-q.lo)>eps)continue;
        if(Math.max(a[1],b[1])>q.hi+eps)wall([q.b,q.hi],[q.b,Math.max(a[1],b[1])],'wall');
      }
    }
    for(const q of apertures)for(const [a,b] of edges(q.outline))wall(a,b,'cut',q);
    if(isTank){
      for(const [p,q] of edges(tunnels.run))if(p[0]!==q[0]||p[0]!==tunnels.entry)wall(p,q,'steel');
      for(const [p,q] of tank.stern.divisions)wall(p,q,'steel');
      for(const t of [...boxes,crossD]){
        for(const y of [t.lo,t.hi])wall([t.a,y],[t.b,y],'steel');
        for(const x of [t.a,t.b]){
          wall([x,-16],[x,t.lo],'steel');wall([x,t.hi],[x,16],'steel');
          if(x===t.b&&t!==crossD)wall([x,t.lo],[x,t.hi],'transit');
        }
        // The side coal spaces do not communicate through the throat.
        if(t!==crossD)wall([t.a,0],[t.b,0],'steel');
      }
    }
    const higher=floors.slice(idx+1).flatMap(f=>f.strips);
    const rooms=plan.rooms.filter(r=>!r.noWalls||r.zone).sort((a,b)=>a.w*a.h-b.w*b.h);
    const nearby=new Map();
    function make(f,s){
      const {x,y}=f;
      const bin=Math.floor(x/4);
      if(!nearby.has(bin))nearby.set(bin,rooms.filter(r=>r.a<bin*4+4&&r.b>bin*4));
      const hole=apertures.find(q=>between(x,q.a,q.b)&&between(y,q.lo,q.hi)&&inside([x,y],q.outline));
      const room=nearby.get(bin).find(r=>on(r,x,y));
      const shaft=isTank&&layout.shaft.find(t=>x>=t.a&&x<t.b&&Math.abs(y)<t.w);
      const cross=isTank&&boxes.find(t=>x>=t.a&&x<t.b);
      const throat=cross&&y>cross.lo&&y<cross.hi;
      const bunker=cross&&!throat?cross:isTank&&!shaft&&x>crossD.a&&x<crossD.b?crossD:null;
      const lid=hole?.kind==='cargo'?lids.get(d+'/'+hole.name):null;
      const lift=(lid?.head??room?.floorRise??0)+.006;
      const base=s.z(x,y);
      if(base==null)return;
      const bed=(shaft?tunnels.floor:throat?tank.fire.floor:base)+lift;
      const roof=higher.find(t=>x>t.a&&x<t.b&&Math.abs(y)<t.width(x)+.01);
      const top=shaft?shaft.top:throat?cross.top:roof?.z(x,y)??bed+3;
      if(!(top>bed+.001))return;
      const b=bayAt(hull,x,bed+.05,y);
      const bay=hull.bays[b],kind=bunker?'bunker':bay.use;
      const lower=(historical?permeability[kind]:null)??(bunker?.72:bay.perm);
      const perm=isTank?lower:d==='orlop'||d==='lowerOrlop'?5/6:hole?.88:.92;
      const tag=shaft?'Firemen’s passage':throat?'Passage '+cross.ref:bunker?'Coal bunker '+bunker.ref:
        hole?.name??room?.name??(s.peak?'Forepeak tank':isTank?hull.bays[b].name:'Open floor');
      // An uncovered deck shares the open sea once awash. Retain the
      // hydraulic storage underneath and exclude enclosed deckhouses.
      const weather=!roof&&!room&&idx>=levels.indexOf('C');
      Object.assign(f,{s,roof,room,hole,tag,bed,top,perm,shaft,bunker,throat,bay:b,idx,lift,weather});
      local.push(f);faces.push(f);
      return f;
    }
    function seam(a,b,x,y,width,bars,nx,ny){
      const gate=bars.find(q=>q.kind==='gate')?.detail;
      const door=bars.find(q=>q.kind==='door')?.detail;
      const transit=bars.some(t=>t.kind==='transit');
      const solid=bars.some(q=>q.kind==='steel'||q.kind==='wall');
      if(solid&&!gate)return;
      let kind='floor',sill=0,h=12,detail;
      if(gate){kind='plate';sill=gate.sill;h=gate.height;detail=gate;}
      else if(transit){kind='passage';sill=bars.find(t=>t.kind==='transit').detail?.door?.base??0;}
      else if(door){
        kind=door.cargoPort?'loading':'door';detail=door;
        const leaf=leaves.get(door),closed=shut.has(door.owner.id)||sealed.has(door.owner.id);
        if(leaf)held.set(leaf,closed?0:1);
        sill=height(model,d,x,y)+Math.max(door.sill,.015);
        h=closed?Math.max(0,(leaf?.low??sill+.007)-sill):door.height;
        if(closed)kind='gap';
      }else if(a.hole!==b.hole){
        const cut=a.hole??b.hole;
        if(a.hole&&b.hole||!['stairs','cargo'].includes(cut.kind))return;
        if(cut.kind==='stairs'){
          // Preserve every exposed rim, including those with no flight.
          stairRims.push({well:a.hole?a:b,floor:a.hole?b:a,x,y,width,nx,ny});
          const flights=model.report.climbs.filter(c=>c.to===d).flatMap(c=>c.flights);
          if(!flights.some(f=>Math.hypot(x-f.finish[0],y-f.finish[1])<.5+width*.5&&
            Math.abs((x-f.finish[0])*nx+(y-f.finish[1])*ny)<.35)){
            // Open ironwork over a timber curb at both Grand stairs.
            // Intersect the actual runs with the unobstructed seam. A
            // panelled return or the back of the well is not a drain.
            const hall=guards.find(g=>g.hole===cut);
            // The two-flight turn has no curved gallery. Its bare
            // sides terminate at the opening or the first solid wall.
            if(!hall&&['grand','aftGrand'].includes(cut.name)&&ny){
              contacts.push({a,b,x,y,d,kind:'landing',curb:true,nx,ny,width,
                sill:height(model,d,x,y)+.006,h:1.95});
            }
            if(hall)for(const run of hall.runs)for(let k=1;k<run.length;k++){
              const [u,v]=run[k-1],[r,s]=run[k];
              if(Math.max(Math.abs((x-u)*nx+(y-v)*ny),Math.abs((x-r)*nx+(y-s)*ny))>.18)continue;
              const a0=(u-x)*ny-(v-y)*nx,b0=(r-x)*ny-(s-y)*nx;
              const l=Math.max(-width/2,Math.min(a0,b0)),h=Math.min(width/2,Math.max(a0,b0));
              if(h-l<.04)continue;
              const px=x+ny*(l+h)/2,py=y-nx*(l+h)/2;
              contacts.push({a,b,x:px,y:py,d,kind:'landing',curb:true,nx,ny,width:h-l,
                sill:height(model,d,px,py)+.145,h:1.95});
            }
            return;
          }
        }
        kind=cut.kind==='stairs'?'landing':'coaming';
        sill=height(model,d,x,y)+(kind==='landing'?.006:lids.get(d+'/'+cut.name).head+.006);detail=cut;
      }else if(a.bunker!==b.bunker||!!a.shaft!==!!b.shaft||!!a.throat!==!!b.throat)return;
      if(kind==='floor'&&a.tile===b.tile){join(a,b);return;}
      contacts.push({a,b,x,y,width,h,sill,kind,detail,nx,ny,d});
    }
    sweep(d,isTank?[...strips,peak]:strips,lines,isTank?pitch*1.5:pitch,make,seam);
    for(const l of lines)if(l.kind==='wall'||l.kind==='steel')blocks.push({...l,d});
  }

  // Consolidate only across genuinely open floor. Preserve both sides
  // of every opening, even when the return wall is very short.
  for(const e of contacts)if(e.kind==='floor'&&Math.min(root(e.a).size,root(e.b).size)<.55)join(e.a,e.b);
  const bins=new Map();
  for(const f of faces){
    const r=root(f);
    if(!r.group){
      r.group={i:cells.length,d:f.d,name:r.tag,faces:[],edges:[],area:0,cap:0,x:0,y:0,bed:0,zone:0};
      cells.push(r.group);
    }
    // Include the flared wings between the tank-top margin and the
    // underside of the next deck. Their storage opens to this same
    // space, never into a cabin on the deck above.
    let margin=0;
    if(f.edge&&f.d==='tankTop'&&!f.s.peak){
      const y=halfBreadth(f.x,(f.bed+f.top)/2);
      margin=Math.max(0,y-f.s.width(f.x))*(f.b-f.a);
    }
    const c=f.cell=r.group,a=(f.area+margin)*f.perm;
    c.faces.push(f);c.area+=a;c.x+=a*f.x;c.y+=a*f.y;c.bed+=a*f.bed;c.cap+=a*(f.top-f.bed);
    for(let j=Math.floor(f.a);j<=Math.floor(f.b);j++){
      const id=f.d+'/'+j;
      if(!bins.has(id))bins.set(id,[]);
      bins.get(id).push(f);
    }
  }
  for(const c of cells){
    c.x/=c.area;c.y/=c.area;c.bed/=c.area;c.top=c.bed+c.cap/c.area;
    c.weather=c.faces.every(f=>f.weather);
    c.waterway=c.faces.some(f=>f.edge&&f.s.waterway);
    c.enclosed=c.faces.some(f=>f.room&&!f.weather&&!f.hole);
    c.zone=2*bayAt(hull,c.x,c.bed,c.y)+(c.y>0?1:0);
    if(!(c.cap>0&&Number.isFinite(c.bed)))throw new LayoutConflict(c.d+'/'+c.name,'Z','Invalid flood capacity');
  }
  function locate(d,x,y){
    for(const f of bins.get(d+'/'+Math.floor(x))??[]){
      if(!between(x,f.a,f.b))continue;
      const u=(x-f.a)/(f.b-f.a);
      if(between(y,f.lo+(f.lo1-f.lo)*u,f.hi+(f.hi1-f.hi)*u))return f;
    }
  }
  const merged=new Map();
  function link(a,b,kind,d,x,y,width,sill,h,extra={}){
    if(!b||a===b||width<eps)return;
    if(!(Number.isFinite(sill)&&h>=0&&Number.isFinite(width)))throw new LayoutConflict(d+'/'+kind,'Z','Invalid hydraulic opening');
    const id=[kind,a?.i,b.i,extra.gate?.id,extra.nx,extra.ny].join('/');
    const old=merged.get(id);
    if(old&&!extra.curved&&!old.curved&&old.door===extra.door&&kind!=='breach'&&kind!=='plate'&&(extra.vertical||Math.hypot(x-old.x,y-old.y)<(old.width+width)/2+.01)){
      const t=width/(old.width+width);
      old.width+=width;old.x+=(x-old.x)*t;old.y+=(y-old.y)*t;old.sill+=(sill-old.sill)*t;
      return old;
    }
    const l={i:links.length,a:a?.i??-1,b:b.i,kind,d,x,y,width,sill,h,nx:0,ny:0,...extra};
    merged.set(id,l);links.push(l);a?.edges.push(l);b.edges.push(l);
    return l;
  }
  for(const e of contacts){
    const {a,b,x,y,d,kind,width,h,detail,nx,ny}=e;
    if(a.cell===b.cell)continue;
    const gate=kind==='plate'?detail:null,door=['door','gap','loading'].includes(kind)?detail:null;
    if(gate||door)visited.add(detail);
    if(gate)for(const w of decks.get(d).plan.openings)if(w.axis==='Y'&&Math.abs(w.k-x)<eps&&between(y,w.start,w.end))visited.add(w);
    const sill=e.sill||Math.max(a.bed,b.bed);
    const inferred=door?.status==='inferred'||!!gate||kind==='coaming';
    if(door&&sealed.has(door.owner.id))continue;
    link(a.cell,b.cell,kind,d,x,y,width,sill,h,{gate,door,nx,ny,inferred:inferred||!!e.curb,curb:e.curb});
  }
  // Storage above the intact roof of the firemen’s passage. The
  // transverse divisions still separate the two cargo holds.
  const crowns=[];
  for(const [a,b] of [[tank.div.D,tank.div.C],[tank.div.C,tunnels.a]]){
    const count=Math.ceil((b-a)/pitch),w=tunnels.w;
    let prev;
    for(let j=0;j<count;j++){
      const l=a+(b-a)*j/count,r=a+(b-a)*(j+1)/count,x=(l+r)/2;
      const bed=tunnels.roof,top=height(model,'orlop',x),area=(r-l)*2*w*(historical?permeability.hold:.75);
      const c={i:cells.length,d:'tankTop',name:'Cargo above passage',x,y:0,bed,top,area,cap:area*(top-bed),
        edges:[],faces:[],zone:2*bayAt(hull,x,bed)};
      const f={cell:c,d:c.d,tag:c.name,x,y:0,a:l,b:r,lo:-w,hi:w,lo1:-w,hi1:w,bed,top,area,perm:1,crown:true};
      cells.push(c);crowns.push(f);faces.push(f);c.faces.push(f);
      for(const sign of [-1,1]){
        const wing=locate('tankTop',x,sign*(w+.02));
        if(wing&&!wing.shaft)link(wing.cell,c,'over trunk','tankTop',x,sign*w,r-l,bed,top-bed,{ny:-sign});
      }
      if(prev)link(prev,c,'floor','tankTop',l,0,2*w,bed,top-bed,{nx:1});
      prev=c;
    }
  }
  for(const g of gates)if(!visited.has(g))issue(g.d,g.id,'No contact at sliding plate',g.x,g.y);
  // Vertical connections require a cut in the receiving deck. Machinery
  // wells can continue only into the matching lower casing or its room.
  for(const {d,plan,apertures,faces:local} of decks.values()){
    for(const o of plan.openings)if(o.type!=='window'&&!visited.has(o))issue(d,o.owner.id,'Obstructed threshold',...o.p);
    for(const q of apertures){
      if(q.pit||q.kind==='pool'||q.kind==='light')continue;
      const lid=q.kind==='cargo'?lids.get(d+'/'+q.name):null;
      if(lid?.upper)continue;
      // No flow through intact weather covers. Removable lower hatch
      // boards have explicit joint leakage. Pressure can unseat a board.
      const joints=lid?(lid.divisions-1)*.003/lid.w:0;
      let n=0;
      for(const f of local)if(f.hole===q){
        const {x,y,idx}=f;
        let lower;
        for(let i=idx-1;i>=0&&!lower;i--)lower=locate(levels[i],x,y);
        if(!lower)continue;
        if(['well','shaft','lift'].includes(q.kind)&&lower.hole?.name!==q.name&&
          !(lower.d==='tankTop'&&!lower.bunker&&!lower.throat&&
            (q.kind==='shaft'?lower.shaft:!lower.shaft))&&q.name!=='Squash court'&&!(q.kind==='shaft'&&lower.d==='D'&&q.name.includes('steer')))continue;
        if(q.kind==='cargo'&&lower.d==='tankTop'&&lower.shaft){
          lower=crowns.find(c=>between(x,c.a,c.b)&&between(y,c.lo,c.hi));
          if(!lower)continue;
        }
        if(lower.hole&&q.kind!=='stairs'&&lower.hole.name!==q.name)continue;
        const area=f.area*(lid?joints:q.kind==='stairs'?.58:q.kind==='well'?.48:.82);
        link(lower.cell,f.cell,q.kind,d,x,y,area,f.bed,1,{vertical:true,label:q.name,inferred:true,lid:!!lid});
        n++;
      }
      if(!n)issue(d,q.name,'No matching floor below',(q.a+q.b)/2,(q.lo+q.hi)/2);
    }
  }
  // The top exit is a horizontal landing sector in its own right.
  // Without it D forms a blind standpipe above the last side exit.
  for(const r of tank.runs)for(const gate of [...r.gates,r.headGate]){
    // Above the curb the bars are open. Integrate separate chords so
    // list and trim can start an overflow on just the low side.
    const sweep=gate.a+2*Math.PI-gate.b,n=Math.ceil(sweep/(Math.PI/4));
    for(let j=0;j<=n;j++){
      const theta=j?gate.b+(j-.5)*sweep/n:(gate.a+gate.b)/2;
      const [x,y]=gate.at(theta),[ax,ay]=gate.at(theta,r.radius-.11),[bx,by]=gate.at(theta,r.radius+.11);
      const a=locate(gate.d,ax,ay),b=locate(gate.d,bx,by);
      if(a?.hole?.kind!=='shaft'||!b||b.hole){issue(gate.d,r.id,'Check spiral landing',x,y);continue;}
      const width=2*r.radius*Math.sin((j?sweep/n:gate.b-gate.a)/2);
      const sill=j?guardPoint(model,r,gate,theta)[2]+guardCurb:height(model,gate.d,x,y)+.006;
      const nx=Math.cos(theta),ny=r.s*Math.sin(theta);
      link(a.cell,b.cell,'winding',gate.d,x,y,width,sill,2,{nx,ny,inferred:true,curb:j>0});
      stairRims.push({well:a,floor:b,x,y,width,nx,ny});
    }
  }
  for(const g of model.engineStair.gates){
    const a=locate(g.d,g.x,g.y+.04),b=locate(g.d,g.x,g.y-.04);
    if(a?.hole&&b&&!b.hole)link(a.cell,b.cell,'engine access',g.d,g.x,g.y,g.b-g.a,g.z+.06,2,{ny:-1,inferred:true});
    else issue(g.d,'Engine access','Check casing doorway',g.x,g.y);
  }
  for(const l of model.lifts)for(const car of l.cars)for(const {d,z} of car.landings){
    const x=l.front,y=car.y,a=locate(d,x-.08*l.sign,y),b=locate(d,x+.08*l.sign,y);
    if(a?.hole?.kind==='lift'&&b&&!b.hole)
      link(a.cell,b.cell,'lift grille',d,x,y,.75,z+.05,1.95,{nx:l.sign,inferred:true});
    else issue(d,l.id,'Landing does not meet lift',x,y);
  }
  for(const f of model.fidleys)for(const {d,lo,hi,a,b} of f.floors){
    const x=d==='E'?f.door.x:(a+b)/2,y=hi;
    const u=locate(d,x,y-.04),v=locate(d,x,y+.04);
    if(u?.hole?.kind==='well'&&v&&!v.hole)
      link(u.cell,v.cell,'fidley',d,x,y,.64,v.bed+.08,1.85,{ny:1,inferred:true});
    else issue(d,f.id,'Check casing landing',x,y);
  }
  // A deck edge can wet only its exposed walking surface. Intact
  // shell plating, glazed windows and closed scuttles have no sea edge.
  for(const f of faces)if(f.edge&&f.idx>=levels.indexOf('C')&&!f.hole&&!f.room){
    const {x,bed,d}=f;
    // The deck datum identifies an exposed edge even where the
    // returning plate raises its local sill above the standard rail.
    if(bed<hullTop(x)-1.12)continue;
    // A single midpoint can close a whole panel when only its end is
    // high. Integrate the local crest in strips along the return.
    const rising=u=>platingTop(u)>hullTop(u)+.001;
    if(d==='C'&&(rising(f.a+.001)||rising(f.b-.001)||rising(x))){
      const n=Math.ceil((f.b-f.a)/.14),width=(f.b-f.a)/n;
      for(let j=0;j<n;j++){
        const u=f.a+(j+.5)*width;
        link(null,f.cell,'rim',d,u,f.edge*f.s.width(u),width,Math.max(bed+.12,platingTop(u)),2,
          {ny:-f.edge,inferred:true,curved:true});
      }
      continue;
    }
    const rim=platingTop(x);
    const y=f.edge*f.s.width(x);
    link(null,f.cell,'rim',d,x,y,f.b-f.a,f.weather&&d==='B'?bed+.02:Math.max(bed+.12,rim),2,{ny:-f.edge,inferred:true});
  }
  // Working coal doors. Wilding 20233–34 distinguishes these from
  // the watertight sliding plates in the enclosing passages.
  const aftBunker=boxes.find(t=>t.ref==='E');
  for(const wall of tank.bunkers)if(wall.port){
    const {x,y,nx,burst,width,height:h,sill}=wall.port;
    const t=wall.t.ref==='D'?crossD:boxes.find(q=>q.ref===wall.t.ref);
    const sign=Math.sign(y);
    const a=locate('tankTop',x-nx*.03,y),b=locate('tankTop',x+nx*.03,y);
    if(!a?.bunker||!b||b.bunker)throw new LayoutConflict('Bunker '+t.ref,'XY','Coal door misses stokehold');
    link(a.cell,b.cell,'coal door','tankTop',x,y,width,sill,h,
      // Estimated yield before overflow through the shared uptake above E.
      {nx,burst:burst?(historical?3.18:3.25):0,inferred:true});
    // Upper bunker to its own cross-bunker. No connection across the
    // watertight division or through the walls of the passage.
    const u=(x+t.x)/2,v=sign*8.5,upper=locate('G',u,v),bottom=locate('tankTop',u,v);
    if(bottom?.bunker===t&&upper&&!upper.hole&&!upper.room)
      link(bottom.cell,upper.cell,'coal chute','G',u,v,.62,upper.bed,1,{vertical:true,inferred:true});
  }
  if(historical){
    // Water was seen rising under the forward plates of No. 4. Its
    // route is unknown. Model a small pressure-driven bilge connection
    // to No. 5, independent of the seated F door and the bunker.
    const stokehold=n=>cells.filter(c=>c.d==='tankTop'&&!c.bunker&&
      c.faces.some(f=>f.room?.id==='boiler-room-'+n)&&c.y<0&&c.y>-5);
    const src=stokehold(5).sort((a,b)=>a.x-b.x)[0];
    const dest=stokehold(4).sort((a,b)=>b.x-a.x)[0];
    if(!src||!dest)throw new LayoutConflict('No. 4 / bilge','XY','Missing stokehold');
    link(src,dest,'bilge','tankTop',dest.x,dest.y,.018,Math.max(src.bed,dest.bed),.018,
      {nx:-1,burst:3.1,inferred:true});
  }
  for(const [ref,area] of Object.entries(damage)){
    const bay=hull.bays.find(b=>b.aft===ref);
    const x=ref==='F'?(aftBunker.a+aftBunker.x)/2:(bay.x0+bay.x1)/2;
    const column=decks.get('tankTop').faces.filter(f=>between(x,f.a,f.b)&&f.edge===side);
    const f=column[0];
    if(!f||ref==='F'&&!f.bunker)throw new LayoutConflict('Flood / '+ref,'XY','Breach misses shell');
    const z=Math.max(f.bed+.18,ref==='F'?tank.fire.floor+.61:3.05),y=side*halfBreadth(x,z);
    const e=link(null,f.cell,'breach','tankTop',x,y,area,z,1,{ny:-side,ref,inferred:true});
    holes.push({zone:{b:bay},x,y,z,area,link:e});
  }
  // Distributed downflooding hypothesis. Use surveyed shell openings
  // as area and sill references. No gangway is assumed open. Fractions
  // model aggregate leakage, not the condition of individual panes.
  if(historical)for(const p of model.ports){
    if(p.d!=='E'||p.kind==='box')continue;
    const fraction=.12;
    const f=decks.get(p.d).faces.find(f=>f.edge===p.side&&p.x>=f.a&&p.x<=f.b);
    if(!f)continue;
    const width=fraction*Math.PI*.5*p.rx;
    link(null,f.cell,'sidelight',p.d,p.x,p.y,width,p.z-p.rz,2*p.rz,
      {ny:-p.side,label:'Inferred shell leakage · '+p.id,inferred:true});
  }
  for(const f of faces)delete f.parent;
  for(const e of stairRims){
    const c=e.well.cell;
    const rims=c.rims??=[],other=e.floor.cell.i;
    const last=rims.find(r=>r.other===other&&r.nx===e.nx&&r.ny===e.ny&&
      Math.abs((r.x-e.x)*e.nx+(r.y-e.y)*e.ny)<eps&&
      Math.abs(Math.hypot(r.x-e.x,r.y-e.y)-(r.width+e.width)*.5)<eps);
    if(last){
      last.x+=(e.x-last.x)*e.width/(e.width+last.width);
      last.y+=(e.y-last.y)*e.width/(e.width+last.width);
      last.width+=e.width;
    }else rims.push({x:e.x,y:e.y,width:e.width,nx:e.nx,ny:e.ny,other});
  }
  const map={crowns,cells,links,gates,holes,decks,faces,blocks,held,issues,locate,scenario,historical,
    climbs:model.report.climbs};
  map.audit=connectivity(map);
  return map;
}

export function connectivity({cells,links,decks}){
  const reached=new Set(),covered=new Set(),all=new Set(),wettable=new Set();
  for(const e of links)if(e.a<0)reached.add(e.b);
  for(const i of reached)for(const e of cells[i].edges){
    if(e.h>0&&e.a>=0)reached.add(e.a===i?e.b:e.a);
  }
  for(const {plan,faces} of decks.values()){
    for(const r of plan.rooms)all.add(r.id);
    for(const f of faces)if(f.room){
      covered.add(f.room.id);
      if(reached.has(f.cell.i))wettable.add(f.room.id);
    }
  }
  return {reached,unmapped:[...all].filter(id=>!covered.has(id)),isolated:[...covered].filter(id=>!wettable.has(id))};
}
