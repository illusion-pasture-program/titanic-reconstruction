import {ramp} from '../ship/services.js';
import {height} from './structure.js';
import {boatPoint,boatStand,sideSeat,thwarts,thwart,spareOars,gunwaleDepth,thwartDepth,thwartWidth,boardHeight} from './boats.js';

const mix=(a,b,t)=>a+(b-a)*t;
const turn=(a,b,t)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*t;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const unit=x=>clamp(x,0,1);

export function guideStation(b,end){
  return {x:b.x+end*(.245*b.length+.94),y:b.side*(b.edge-.56)};
}

// A queue can start well beyond the davit. Pass inboard of the guide
// before turning to the rail. Lay the soles on this route too, instead of
// sliding the passenger sideways after solving the legs.
function approachRoute(b,start,x,y,scale,ends,lead){
  const way=[start];
  if(b.placement==='inboard'&&b.kind!=='collapsible'){
    // The boat has swung out but both cradles remain. Walk between them,
    // then sidestep along the rail for an outer berth.
    const stand=boatStand(b,1);
    const inner=stand.x-b.x-stand.width/2-.39;
    const aisle=b.side*b.y-stand.span/2-.46;
    if(Math.abs(start.x-b.x)>inner){
      way.push({x:b.x+Math.sign(start.x-b.x)*inner,y:b.side*aisle});
    }
    if(Math.abs(x-b.x)>inner)way.push({x:b.x+Math.sign(x-b.x)*inner,y,shuffle:true});
  }else for(const end of ends){
    const g=guideStation(b,end),dx=x-start.x,dy=y-start.y;
    const u=unit(((g.x-start.x)*dx+(g.y-start.y)*dy)/(dx*dx+dy*dy||1));
    if(Math.hypot(start.x+u*dx-g.x,start.y+u*dy-g.y)<.64)
      way.push({x:g.x,y:g.y-b.side*1.06});
  }
  way.push({x,y});
  const steps=[];
  for(let j=1;j<way.length;j++){
    const a=way[j-1],c=way[j],dx=c.x-a.x,dy=c.y-a.y;
    if(a.shuffle){
      // Open with the outside foot, then close with the inside foot.
      // The last plant at -.81 already closes the stance on one bank.
      const yaw=b.side*Math.PI/2,outside=-b.side*Math.sign(dx);
      steps.at(-1).yaw=yaw;
      const pairs=Math.ceil(Math.abs(dx)/(.31*scale));
      for(let i=1;i<=pairs;i++){
        const footX=a.x+dx*i/pairs,close=i<pairs||outside===lead;
        steps.push({x:close?footX-dx/(2*pairs):footX,y,yaw,footX});
        if(close)steps.push({x:footX,y,yaw,footX});
      }
      continue;
    }
    const n=Math.max(way.length===2?2:1,Math.ceil(Math.hypot(dx,dy)/(.45*scale)));
    const yaw=Math.atan2(dy,dx);
    if(j===1)steps.push({x:a.x,y:a.y,yaw});
    else{
      const last=steps.at(-1);
      last.yaw=turn(last.yaw,yaw,.5);
    }
    for(let i=1;i<=n;i++)steps.push({x:mix(a.x,c.x,i/n),y:mix(a.y,c.y,i/n),yaw});
  }
  return steps;
}

// Poses are random-access in replay time. Each foot holds its own
// contact in ship space until its next swing starts.
function shoe(track,t){
  for(let i=1;i<track.length;i++){
    const a=track[i-1],b=track[i];
    if(t<=b.start)return a;
    if(t>=b.t)continue;
    const u=(t-b.start)/(b.t-b.start),v=ramp((u-b.delay)/(1-b.delay-b.land));
    const apex=Math.max(a.z,b.z,b.clear)+b.lift;
    const z=mix(mix(a.z,apex,ramp(u/b.up)),b.z,ramp((u-b.down)/(1-b.down)));
    const bow=Math.sin(Math.PI*u)**2;
    const arc=b.over?Math.sin(Math.PI*v)**2:bow;
    return {x:mix(a.x,b.x,v)+(b.lateral??0)*bow*(1-(b.release??0)*v),y:mix(a.y,b.y,v)+(b.arc??0)*arc,z,
      pitch:bow*(b.pitch??.09),yaw:turn(a.yaw,b.yaw,v)};
  }
  return track.at(-1);
}

// Limit tangents at each change of direction. Through a continuing
// movement (e.g. sinking into a crouch) carry velocity across the key.
function tangent(a,b,c,k){
  if(!a||!c)return 0;
  const u=(b[k]-a[k])/(b.t-a.t),v=(c[k]-b[k])/(c.t-b.t);
  return u*v>0?2*u*v/(u+v):0;
}

export function boardPath(model,rig,seat,guideEnds=[]){
  const p=seat.person,b=rig.p,dock=rig.loading;
  if(!dock||!p?.endPoint||p.carrier||!Number.isFinite(p.board)||p.board-p.arrive<3)return;
  const {scale,board}=p,sign=b.side,start=p.endPoint;
  const boat={hull:b,dock};
  const seatY=seat.y+dock.y-b.y,seatZ=seat.z+dock.z-b.z;
  const facing=seat.facing,out=sign*Math.PI/2;
  const section=(x,h)=>boatPoint(b,-sign,2*(x-b.x)/b.length,h);
  const floor=x=>section(x,boardHeight)[2]+dock.z-b.z;
  const standX=seat.x+.34*scale*Math.cos(facing);
  const pack=spareOars(b);
  const floorHalf=x=>Math.max(.102*scale,Math.min(Math.abs(section(x,boardHeight)[1]-b.y),
    Math.abs(x-b.x)<pack.end+.17?pack.inside-.035:Infinity)-.077*scale);
  const standY=dock.y+clamp(seatY-dock.y,-floorHalf(standX)+.09*scale,floorHalf(standX)-.09*scale);

  // The canvas-sided boats keep a transfer across the transverse seat.
  // Board at a full-width thwart, including for the auxiliary seats
  // between benches. Descend on the side leading to the assigned place.
  const rows=scale<.73?thwarts.slice(2,-2):thwarts.slice(1,-1);
  const row=rows.reduce((a,t)=>Math.abs(b.x+t*b.length/2-seat.x)<Math.abs(b.x+a*b.length/2-seat.x)?t:a);
  const [x,,h]=thwart(b,row)[0];
  const benchZ=h+dock.z-b.z+thwartDepth/2;
  const dir=standX>=x?1:-1,across=dir>0?0:Math.PI;
  const lead=-sign*dir;
  const lane=x+dir*.105*scale;
  const rail=section(lane,1),rimY=rail[1]+dock.y-b.y,rimZ=rail[2]+dock.z-b.z+gunwaleDepth/2;
  const rigid=b.kind!=='collapsible';
  // The outer bays are entered beyond the blade tips. A passenger
  // bound for an end seat needn't walk through a transverse bench.
  const end=Math.sign(standX-b.x);
  const station=2*Math.abs(standX-b.x)/b.length;
  const outer=rigid&&station>.24;
  const slot=station>.49?2:station>.24?1:0;
  const bay=end<0?2-slot:3+slot;
  const landing=rigid?sideSeat(b,-sign,bay):null;
  const join=b.x+end*.49*b.length/2;
  const entry=outer?join:rigid?(landing.a[0]+landing.b[0])/2:x;
  const edgeY=sign*(b.edge-.18*scale),edgeZ=height(model,'boat',entry,edgeY);
  const route=approachRoute(b,start,entry,edgeY,scale,guideEnds,lead);
  const count=route.length-1;
  const begin=Math.max(p.arrive-board,-count*.46-1.13);
  const left=[],right=[],body=[];
  const sole=(side,t,duration,x,y,z,yaw,opts={})=>{
    (side>0?left:right).push({t,start:t-duration,x,y,z,yaw,clear:z,lift:.077*scale,
      delay:0,land:0,up:.48,down:.48,...opts});
  };
  const key=(t,x,y,z,yaw,hip=.9,lean=.068,shift=0)=>
    body.push({t,x,y,z,yaw,pelvis:z+hip*scale,lean,shift});
  const place=(s,t,d,x,y,z,yaw)=>sole(s,t,d,x-.1*s*scale*Math.sin(yaw),y+.1*s*scale*Math.cos(yaw),z,yaw);
  const period=(-1.13-begin)/count;
  for(let i=0;i<=count;i++){
    const u=i/count,{x:ax,y:ay,yaw:approach}=route[i];
    const az=i?height(model,'boat',ax,ay):start.z;
    const yaw=turn(approach,out,ramp((u-.61)/.39)),t=begin+period*i;
    const side=(count-i)%2?lead:-lead;
    key(t,ax,ay,az,yaw,.905,.06,.023*side);
    if(!i)place(-side,t,0,ax,ay,az,yaw);
    place(side,t,.94*period,route[i].footX??ax,ay,az,yaw);
  }

  place(lead,-.81,.30,entry,edgeY,edgeZ,out);
  key(-.81,entry,edgeY,edgeZ,out,.9,.13,-.029*lead);
  // In the wooden boats board time marks crossing the rim. Land on
  // the clear strip outside the oars, toes turned along the ledge.
  const edge=section(entry,1),lip=edge[2]+dock.z-b.z+gunwaleDepth/2;
  const ledge=outer?thwart(b,.49)[0][2]+thwartDepth/2+dock.z-b.z:rigid?landing.at(entry)[2]+dock.z-b.z:0;
  const ledgeY=outer?edge[1]+dock.y-b.y+sign*.168*scale:dock.y-sign*(pack.outside+.079*scale);
  const clear=pack.top+dock.z-b.z;
  const spread=outer?.095:.158;
  const firstX=entry+dir*spread*scale,lastX=entry-dir*spread*scale;
  const stepYaw=outer?out:across;
  const benchY=dock.y-sign*Math.min(Math.abs(rimY-dock.y)-.51*scale,pack.inside-.26*scale);
  const wideY=benchY+sign*.125*scale,nearY=benchY-sign*.125*scale;
  const dropX=outer?join+end*(slot===2?.37:-.37):rigid?entry:x+dir*Math.max(.275,.34*scale);
  const dropZ=floor(dropX),width=floorHalf(dropX)-.1*scale;
  const dropY=rigid?dock.y-sign*width:dock.y+clamp(benchY+sign*.11*scale-dock.y,-width,width);
  // For shorter legs this is a supported drop. Bring the trailing
  // shoe off the bench sooner so the legs needn't span its full height.
  const short=ramp((((rigid?ledge:benchZ)-dropZ)/scale-1.11)/.33);
  const grip=section(rigid?entry+dir*.26*scale:x+dir*.408*scale,1);
  // A child can brace on the lower, nearer seat edge during the drop.
  const gripY=rigid?dropY-sign*.055:short>.35?nearY-sign*.15*scale:grip[1]+dock.y-b.y;
  const gripZ=rigid?ledge:short>.35?benchZ:grip[2]+dock.z-b.z+gunwaleDepth/2;
  const gripX=outer?join:rigid?(dir>0?landing.b[0]+.034:landing.a[0]-.034):short>.35?x+dir*.095:grip[0];
  if(rigid){
    const high=Math.max(lip,section(firstX,1)[2]+dock.z-b.z+gunwaleDepth/2,
      section(lastX,1)[2]+dock.z-b.z+gunwaleDepth/2);
    sole(lead,.36,1.09,firstX,ledgeY,ledge,stepYaw,
      {clear:high,delay:.29,land:.31,up:.34,down:.71,lift:.078*scale,pitch:-.06});
    const assistStep=outer?ramp((.81-scale)/.315):0;
    sole(-lead,1.23-.20*assistStep,.79,lastX,ledgeY,ledge,stepYaw,
      {clear:high,delay:.24,land:.27,up:.32,down:.65,lift:.077*scale,pitch:.06,
        lateral:-dir*.235*assistStep*scale});
    const over={clear:outer?ledge:clear,over:true,delay:.25,land:.32,up:.27,down:.55,lift:.06*scale,pitch:.035};
    sole(-lead,2.52,.97,dropX-dir*.1*scale,dropY,floor(dropX-dir*.1*scale),out,over);
    sole(lead,2.65-.04*short,.89,dropX+dir*.1*scale,dropY,floor(dropX+dir*.1*scale),out,
      {...over,delay:.29,land:.46,down:.50,lateral:dir*(.239+.15*assistStep)*scale,release:.65*assistStep,arc:sign*(.126-.12*assistStep)*scale});
    const y=u=>mix(edgeY,ledgeY,u);
    key(-.37,entry,y(.13),edgeZ,out,.852,.25,-.046*lead);
    key(0,entry,y(.36),edgeZ,out,.826,.274);
    key(.36,entry,y(.62-.08*assistStep),ledge,out,.887,.24,.03*lead);
    key(.74,entry,y(.945-.17*assistStep),ledge,out,.845,.167,.096*lead);
    key(1.25,entry,ledgeY,ledge,out,.9,.12,.042*lead);
    key(1.55,entry,ledgeY,ledge,out,.851,.189,.058*lead);
    key(1.96,mix(entry,dropX,.2),mix(ledgeY,dropY,.14),ledge,out,.665,.345,.063*lead);
    const crouch=ramp((.70-(ledge-dropZ)/scale)/.14);
    key(2.52,mix(entry,dropX,.75),mix(ledgeY,dropY,.655),dropZ,out,.857-.051*crouch,.37,-.04*lead);
    key(2.84,dropX,dropY,dropZ,out,.873,.31,-.047*lead);
    key(3.21,dropX,dropY,dropZ,out,.889,.11);
    key(3.51,dropX,dropY,dropZ,out,.927,.054);
  }else{
    const benchYaw=turn(out,across,.18);
    sole(lead,0,.76,lane,rimY,rimZ,out,{delay:.33,land:.055,up:.49,down:.78,lift:.061*scale,pitch:-.11,
      lateral:dir*scale*(.088+.118*ramp((.97-scale)/.3))});
    sole(-lead,.91,.79,x,wideY,benchZ,benchYaw,
      {clear:rimZ,delay:.245,land:.11,up:.415,down:.59,lift:.103*scale,pitch:.19});
    sole(lead,1.52,.51,x,nearY,benchZ,across,{land:.19,down:.62,arc:0});
    sole(-lead,2.52,.82,dropX,dropY+sign*.1*scale,dropZ,across,
      {up:.19,down:.36,land:.34,lift:.045*scale});
    sole(lead,3.21-.36*short,.64,dropX,dropY-sign*.1*scale,dropZ,across,
      {up:.14,down:.31,land:.33,lift:.023*scale,arc:sign*(.216+.085*short)*scale,pitch:.17});

    key(-.32,x,mix(edgeY,rimY,.10),edgeZ,out,.868,.265,-.052*lead);
    key(0,x,mix(edgeY,rimY,.34),edgeZ,out,.842,.32,-.031*lead);
    key(.13,x,mix(edgeY,rimY,.45),edgeZ,out,.826,.31);
    key(.56,x,rimY,rimZ,out,.825,.175,.08*lead);
    key(.94,x,mix(rimY,wideY,.57),benchZ,benchYaw,.871,.205);
    key(1.29,x,benchY,benchZ,turn(out,across,.66),.87,.145,-.037*lead);
    key(1.56,x,benchY,benchZ,across,.858,.15);
    // Lower the pelvis over the edge while the rear foot still bears
    // weight. Transfer to the boards, then straighten with both feet down.
    key(1.96,x+dir*.1*scale,benchY,benchZ,across,.58,.47,.046*lead);
    key(2.52,mix(x,dropX,.67),mix(benchY,dropY,.62),dropZ,across,.862,.45,.025*lead);
    key(2.84,dropX,dropY,dropZ,across,.875,.34,-.04*lead);
    key(3.21,dropX,dropY,dropZ,across,.887,.126);
    key(3.51,dropX,dropY,dropZ,across,.928,.054);
  }

  const heading=rigid?out:across;
  const travel=Math.hypot(standX-dropX,standY-dropY);
  const steps=travel<.095?0:Math.max(2,Math.ceil(travel/(.3*scale)));
  const direction=Math.atan2(standY-dropY,standX-dropX);
  for(let i=1;i<=steps;i++){
    const u=i/steps,ax=mix(dropX,standX,u),ay=mix(dropY,standY,u);
    const yaw=steps<=2?turn(heading,facing,ramp(u)):
      turn(turn(heading,direction,ramp(u*3)),facing,ramp((u-.6)/.4));
    const t=3.51+.405*i,side=i%2?-lead:lead;
    key(t,ax,ay,floor(ax),yaw,.896,.09,.021*side);
    place(side,t,.375,ax,ay,floor(ax),yaw);
  }
  const planted=body.at(-1).t+(steps?.37:.15);
  if(steps)place(steps%2?lead:-lead,planted,.34,standX,standY,floor(standX),facing);
  key(planted,standX,standY,floor(standX),facing,.915,.057);
  const sitAt=planted+.19;

  function pose(time){
    const t=time-board;
    let i=0;
    while(i<body.length-1&&body[i+1].t<=t)i++;
    const a=body[i],b=body[i+1]??a;
    const u=a===b?0:unit((t-a.t)/(b.t-a.t));
    const v=ramp(u);
    const sample=k=>mix(a[k],b[k],v)+(b.t-a.t)*u*(1-u)*
      ((1-u)*tangent(body[i-1],a,b,k)-u*tangent(a,b,body[i+2],k));
    const sit=ramp((t-sitAt)/1.12);
    const yaw=turn(a.yaw,b.yaw,v),c=Math.cos(yaw),s=Math.sin(yaw);
    const x=mix(sample('x'),seat.x,sit),y=mix(sample('y'),seatY,sit);
    const z=mix(sample('z'),seatZ,sit);
    const tuck=ramp((sit-.48)/.52);
    const local=(f,j)=>[mix(((f.x-x)*c+(f.y-y)*s)/scale,.34,tuck),
      mix(((f.y-y)*c-(f.x-x)*s)/scale,.096*j,tuck),mix((f.z-z)/scale,-.449,tuck),turn(f.yaw,facing,tuck)-yaw];
    const lf=shoe(left,t),rf=shoe(right,t),l=local(lf,1),r=local(rf,-1);
    const brace=ramp((t+.82)/.98)*ramp((1.81-t)/.67)+ramp((t-1.64)/.72)*ramp((3.5-t)/.96);
    const assist=ramp((t-1.68)/.69)*ramp((3.1-t)/.62);
    const shift=sample('shift')+lead*.036*assist*ramp((scale-.68)/.19);
    const roll=-lead*.20*assist;
    let hip=(mix(sample('pelvis'),seatZ+.033*scale,sit)-z)/scale-.05*assist*ramp((.75*scale-benchZ+dropZ)/.14);
    for(const [foot,j] of [[l,1],[r,-1]]){
      const [fx,fy,fz]=foot;
      hip=Math.min(hip,.075+fz+Math.sqrt(Math.max(.11,.861**2-fx*fx-(fy-shift-j*.095)**2)));
    }
    const stride={left:l,right:r,leftYaw:l[3],rightYaw:r[3],hip,boat,
      leftPitch:lf.pitch,rightPitch:rf.pitch,roll,
      lean:sample('lean')+.095*sit+.28*Math.sin(Math.PI*sit),shift};
    stride.boardTime=t;
    // In the passenger frame, keep the moving fabric clear of the bench.
    if(sit>0&&Number.isInteger(seat.row)){
      stride.seatEdge=((seat.x-x)*c+(seatY-y)*s+thwartWidth*.5)/scale;
      stride.seatTop=(seatZ-z)/scale;
    }
    const dx=(gripX-x)/scale,dy=(gripY-y)/scale;
    const reach={x:dx*c+dy*s,y:dy*c-dx*s,z:(gripZ-z)/scale+.018,
      side:lead,weight:ramp((t-1.65)/.67)*ramp((3.16-t)/.56),grip:true};
    const shoulder=.49*Math.cos(roll)+lead*.198*Math.sin(roll);
    const span=Math.hypot(reach.x-shoulder*Math.sin(stride.lean),
      reach.y-shift-lead*.198*Math.cos(roll)+.49*Math.sin(roll),
      reach.z-hip-shoulder*Math.cos(stride.lean));
    reach.weight*=ramp((.70-span)/.09);
    // Glance towards the next support before turning the shoulders.
    const orient=turn(out,heading,ramp((t-.1)/1.05));
    const glance=steps<=2?facing:turn(direction,facing,ramp((t-planted+1.48)/.68));
    const focus=turn(orient,glance,ramp((t-3.05)/.59));
    const look=clamp(turn(yaw,focus,1)-yaw,-.47,.47)*ramp((t+1.3)/.53);
    const watch=.15+.21*brace+.095*ramp((t+.92)/.3)*ramp((3.34-t)/.43);
    return {x,y,z,d:'boat',look,watch,walk:1-sit,onStair:true,yaw,metres:p.travel.at(-1)+.45*scale*(i+u),
      stride,brace,sit,reach};
  }
  // Share the exact first sole contact with the deckhand at this entry.
  const landingStep=outer?{end,x:firstX,y:ledgeY,z:ledge}:null;
  return {enter:board+begin,end:board+sitAt+1.12,pose,landingStep};
}
