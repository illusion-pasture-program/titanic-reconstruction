import {footprint} from './partitions.js';
import {roofHeight} from './weatherFront.js';
import {LayoutConflict} from './relativeLayout.js';

// The occupied envelope locates the compass, not the individual shoes.
// Keep the after pair clear of the lounge light's projecting edge trim.
export function compassLegs(c,dome){
  const radius=.14,clearance=radius+.0355+.01;
  const aft=Math.max(c.x-c.w*.46,dome.b+clearance);
  if(aft>=c.x-.64)throw new LayoutConflict('Compass platform / after shoes','X','No splay clear of lounge light');
  const legs=[];
  for(const i of [-1,1])for(const j of [-1,1]){
    legs.push({foot:[i<0?aft:c.x+c.w*.46,c.y+j*c.h*.46],radius,
      top:[c.x+i*.64,c.y+j*.65],brace:[c.x-i*.64,c.y+j*.65]});
  }
  return legs;
}

// Raise the two public room ceilings above the promenade. Their outlines
// retain the flared lounge ends. The casing faces, not a second estimate
// of their width, determine the inboard returns.
export function raisedRoofs(plan){
  const {smokeRoof:s,loungeRoof:l,uptake:[,fore,aft]}=plan;
  const turbine=plan.ids.get('turbine-top');
  const roofs=[],stairs=[];
  const roof=(q,name,points)=>{
    const result={...footprint(q.id,points),d:'boat',name,rise:roofHeight(q.id)};
    roofs.push(result);
    return result;
  };
  const w=s.h/2;
  const smoke=roof(s,'Smoking room roof',[[s.a,w-.44],[s.a+.4,w],[s.b-.4,w],[s.b,w-.44],
    [s.b,turbine.hi],[turbine.b,turbine.hi],[turbine.a,turbine.hi],[turbine.a,turbine.lo],
    [turbine.b,turbine.lo],[s.b,turbine.lo],[s.b,-w+.44],[s.b-.4,-w],[s.a+.4,-w],[s.a,-w+.44]]);
  // Lift the floor of the fan room forward of the turbine as well.
  const deckhouse=roof(s,'Fan room floor',{a:turbine.b,b:s.b,lo:turbine.lo,hi:turbine.hi});
  deckhouse.id='fan-floor';deckhouse.interior=true;
  const notch=l.ring[18][0],tip=l.b,ind=l.a;
  const rim=8.5,ext=9.57;
  const lounge=roof(l,'Lounge roof',[[ind,aft.hi],[ind,rim-.37],[ind+.37,rim],
    [l.ring[3][0],rim],[l.ring[4][0],ext],[l.ring[5][0],ext],[l.ring[6][0],rim],
    [l.ring[7][0],rim],...l.ring.slice(8,12),[l.ring[12][0],rim],[tip-.39,rim],[tip,rim-.39],
    [tip,fore.hi],[fore.a,fore.hi],[fore.a,-4.8],[notch,-4.8],[notch,-rim+.39],
    [notch-.39,-rim],[l.ring[6][0],-rim],[l.ring[5][0],-ext],[l.ring[4][0],-ext],
    [l.ring[3][0],-rim],[ind+.29,-rim],[ind,-rim+.29],[ind,aft.lo],[aft.b,aft.lo],[aft.b,aft.hi]]);
  if(!(ind<aft.b&&notch<fore.a&&fore.a<tip))throw new LayoutConflict(l.id,'X','Lost roof returns');
  function access(r,key,i,x,y,dx,dy){
    const id='boat-'+key+'-roof-up-stair-'+i;
    const q=plan.measured.get(id);
    const steps=Math.ceil(r.rise/.22),run=Math.max(steps*.20,dx?q.w:q.h);
    const width=Math.max(.72,dx?q.h:q.w);
    const finish=[x??q.x,y??q.y];
    const at=(u,v)=>[finish[0]+dx*u-dy*v,finish[1]+dy*u+dx*v];
    const corner=(u,s)=>at(u,s*width*.5);
    const treads=Array.from({length:steps},(_,j)=>{
      const a=-run+j*run/steps,b=-run+(j+1)*run/steps;
      return {ring:[corner(a,-1),corner(b,-1),corner(b,1),corner(a,1)],lift:(j+1)*r.rise/steps};
    });
    stairs.push({id,name:r.name,source:q,start:at(-run,0),finish,dx,dy,run,width,treads,rise:r.rise});
  }
  access(smoke,'smoking',1,s.a,null,1,0);
  access(smoke,'smoking',2,s.a,null,1,0);
  access(smoke,'smoking',3,s.b,null,-1,0);
  access(smoke,'smoking',4,s.b,null,-1,0);
  access(lounge,'lounge',1,null,rim,0,-1);
  access(lounge,'lounge',2,null,-rim,0,1);
  access(lounge,'lounge',3,notch,null,-1,0);
  access(lounge,'lounge',4,tip,null,-1,0);
  // The after end of the compass stair is drawn directly on the lower
  // raised light. Heights here are provisional. Both terminations share
  // the surfaces underneath, keeping the top step flush with the platform.
  const c=plan.compass;
  const compassTop={id:'compass-platform',name:'Compass platform',d:'boat',
    ...footprint('compass-platform',{a:c.x-.895,b:c.x+.895,lo:c.y-.9,hi:c.y+.9}),
    rise:lounge.rise+2.49,openBelow:true};
  const light=plan.loungeLight;
  const dome={...footprint('lounge-crown',light),name:'Lounge crown',d:'boat',
    rise:lounge.rise+.19,start:lounge.rise};
  const run=2.05,base=dome.rise,rise=compassTop.rise-base;
  const finish=[compassTop.a,c.y],start=[compassTop.a-run,c.y];
  if(start[0]<light.a||start[0]>light.b)throw new LayoutConflict('Compass stair','X','No lower approach');
  const n=Math.ceil(rise/.218),width=.762;
  const treads=Array.from({length:n},(_,i)=>{
    const a=start[0]+i*run/n,b=a+run/n;
    return {ring:[[a,c.y-width/2],[b,c.y-width/2],[b,c.y+width/2],[a,c.y+width/2]],
      lift:base+(i+1)*rise/n};
  });
  stairs.push({id:'boat-standard-compass',name:compassTop.name,source:c,start,finish,dx:1,dy:0,
    run,width,treads,rise,base,open:true});
  roofs.push(compassTop,dome);
  const afterLight={a:plan.smokeRoof.b+2.62,b:plan.engineRooms[1].a,lo:-3.05,hi:3.05};
  const rails=[...roofRails(smoke,stairs,[[9,4]]),...roofRails(lounge,stairs,[[0,15],[17,27]])];
  return {platforms:roofs,stairs,compassTop,compassLegs:compassLegs(c,dome),dome,afterLight,rails};
}

// st0367/0369 and st0393/0394. Only run around the free edges.
// The guard ends at each top tread and joins the swept handhold.
// Ranges run from one casing return to the next around the ring.
export function roofRails(r,stairs,ranges){
  const result=[],here=stairs.filter(t=>t.name===r.name);
  const assigned=new Set();
  for(const [a,b] of ranges)for(let i=a;i!==b;i=(i+1)%r.ring.length){
    const [x,y]=r.ring[i],[u,v]=r.ring[(i+1)%r.ring.length];
    const length=Math.hypot(u-x,v-y);
    const dx=(u-x)/length,dy=(v-y)/length;
    const pt=t=>[x+dx*t,y+dy*t];
    const gaps=[];
    for(const q of here){
      const [p,k]=q.finish;
      const at=(p-x)*dx+(k-y)*dy;
      if(at<0||at>length||Math.abs((p-x)*dy-(k-y)*dx)>.001)continue;
      if(Math.abs(q.dx*dx+q.dy*dy)>.001)throw new LayoutConflict(q.id,'XY','Stair points along railing');
      assigned.add(q);
      gaps.push([at-q.width/2,at+q.width/2]);
    }
    let start=0;
    for(const [end,next] of [...gaps.sort((u,v)=>u[0]-v[0]),[length,length]]){
      if(end-start<.1)throw new LayoutConflict(r.id,'XY','Insufficient end post clearance');
      result.push({a:pt(start),b:pt(end),rise:r.rise,id:r.id+'/rail',n:Math.ceil((end-start)/1.97)});
      start=next;
    }
  }
  if(assigned.size!==here.length)throw new LayoutConflict(r.id,'XY','Stair not on roof perimeter');
  return result;
}
