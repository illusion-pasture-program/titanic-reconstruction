import {Vector3} from 'three';
import {fittingPose} from './fittingPose.js';
import {along} from './batch.js';
import {turned,oval} from './cabinetry.js';

const tau=Math.PI*2,sides=[-1,1];
// The left face on the photographs has the exposed output, the right
// face a dark chaincase. Local forward is +x, into the indicator wall.
export const racer={axle:[.247,0,.314],output:.119,drop:.022,crank:[-.133,0,.312],stanchion:.268,join:.491};

export function line(b,key,path,r,n=8){
  for(let i=1;i<path.length;i++)b.rod(key,path[i-1],path[i],r,n,r,1,false,true);
}
export function curve(b,k,start,corner,end,r,n=7){
  const path=Array.from({length:n+1},(_,i)=>{
    const t=i/n;
    return along(along(start,corner,t),along(corner,end,t),t);
  });
  line(b,k,path,r);
}
export function hub(b,k,p,r,d,n=24){
  const [x,y,z]=p;
  b.rod(k,[x,y-d/2,z],[x,y+d/2,z],r,n,r,1,true,true);
}
export function ring(b,k,x,y,z,r,width,thick,n=32){
  const edge=(d,u)=>Array.from({length:n},(_,i)=>[x+u*Math.cos(i*tau/n),y+d,z+u*Math.sin(i*tau/n)]);
  const l=edge(-thick/2,r),h=edge(thick/2,r);
  const li=edge(-thick/2,r-width),hi=edge(thick/2,r-width);
  b.loft(k,l,h);b.loft(k,li,hi,.74);b.loft(k,l,li);b.loft(k,h,hi);
}
export function socket(b,x,y,z,r=.021){
  turned(b,'iron',x,y,z,[[0,r],[.005,r],[.007,.89*r],[.011,.6*r],[.031,.55*r],[.031,0]]);
  for(const i of sides)turned(b,'silver',x+i*.759*r,y,z+.005,[[0,.003],[.005,.003],[.005,0]],6);
}

function leatherSeat(b){
  // Narrow bicycle nose, wide rear with a double spring and saddle rails.
  const profile=[[-.411,.038,.89],[-.398,.081,.891],[-.371,.096,.886],
    [-.346,.093,.879],[-.276,.038,.865],[-.22,.026,.865],[-.173,.021,.873],[-.16,.004,.871]];
  let prior;
  for(const [x,w,h] of profile){
    const loop=Array.from({length:16},(_,i)=>{
      const t=i*tau/16;
      return [x,w*Math.cos(t),h+.017*Math.sin(t)];
    });
    if(prior)b.loft('rubber',prior,loop,.92);
    else hub(b,'rubber',[x,0,h],.017,w*2);
    prior=loop;
  }
  for(const s of sides){
    const y=s*.056;
    const wire=Array.from({length:34},(_,i)=>{
      const t=i*tau/10;
      return [-.369+.023*Math.cos(t),y+.022*Math.sin(t),.798+.00197*i];
    });
    line(b,'gunmetal',wire,.003,5);
    b.rod('silver',[-.386,y,.796],[-.279,s*.019,.812],.005);
    b.rod('gunmetal',[-.282,s*.024,.812],[-.184,s*.012,.86],.005);
    b.rod('silver',[-.38,y,.861],[-.273,s*.022,.852],.005);
  }
  hub(b,'silver',[-.294,0,.812],.014,.073,14);
}

function caseSide(b){
  const {crank,axle}=racer;
  const end=(p,y,r,side)=>Array.from({length:13},(_,i)=>{
    const a=(i/12-.5)*Math.PI;
    return [p[0]+side*r*Math.cos(a),y,p[2]+r*Math.sin(a)];
  });
  // Traverse the rear arc top to bottom to close the guard without a twist.
  const shape=y=>[...end(axle,y,.069,1),...end(crank,y,.099,-1).reverse()];
  const inner=shape(-.036),outer=shape(-.062);
  b.loft('iron',inner,outer);
  for(const face of [inner,outer]){
    for(let i=2;i<face.length;i++)b.face('iron',[face[0],face[i-1],face[i]]);
  }
  line(b,'gunmetal',outer.concat([outer[0]]),.0034,5);
  for(const u of [axle,crank])hub(b,'iron',[u[0],-.066,u[2]],.023,.014,16);
}

export function cycle(b){
  // Low rectangular plate on two transverse runners. H1730 and SFA022806855
  // both show the roll at the very end of the base and the round sockets.
  b.box('iron',0,0,.028,.925,.347,.026);
  b.box('gunmetal',0,0,.054,.933,.354,.006);
  for(const s of sides){
    // H1730 lower right. Long flat bearing, quarter-round shoulders.
    // The flat end face points along the bicycle, across the thin plate.
    const foot=x=>Array.from({length:22},(_,i)=>{
      const a=(i<11?i:i-1)*Math.PI/20;
      return [x,(i<11?.171:-.171)+.033*Math.cos(a),.031*Math.sin(a)];
    });
    const ends=[foot(s*.411),foot(s*.467)];
    b.loft('gunmetal',...ends);
    for(const edge of ends)for(let i=2;i<edge.length;i++)b.face('gunmetal',[edge[0],edge[i-1],edge[i]]);
    for(const j of sides)turned(b,'silver',s*.446,j*.151,.06,[[0,.006],[.002,.006],[.003,0]],8);
  }
  const {axle,crank,output}=racer;
  const [x,,z]=axle;
  hub(b,'iron',axle,.212,.045,56);
  hub(b,'silver',axle,.196,.053,56);
  ring(b,'gunmetal',x,0,z,.214,.013,.057,56);
  hub(b,'iron',axle,.029,.159);
  hub(b,'silver',[x,.082,z],.021,.018,18);
  hub(b,'gunmetal',[x,.104,z],.013,.046,14);
  hub(b,'brass',[x,output,z],.024,.015,20);
  hub(b,'iron',[x,output+.01,z],.009,.01,6);
  // A small offset takeoff is visible against the disc in SFA022806855.
  // The two bearing collars and the link below are seen in silhouette.
  const out=z-racer.drop;
  hub(b,'gunmetal',[x+.021,output,out],.016,.034,14);
  hub(b,'silver',[x+.021,output+.018,out],.008,.005,6);
  b.beam('gunmetal',[x,output,z],[x+.021,output,out],.018,.018);
  b.rod('iron',[x+.023,output,out],[racer.join,output,out],.0076,10);
  b.rod('gunmetal',[x+.03,output,out],[x+.089,output,out],.011,10);
  // Beneath the wheel H1730 resolves the small low lever, a fulcrum
  // and pale tip. Keep the short arm clear of the moving pedal.
  turned(b,'iron',.176,0,.06,[[0,.014],[.028,.009],[.032,.009]]);
  b.rod('gunmetal',[.238,0,.102],[.034,0,.067],.004,8);
  hub(b,'silver',[.176,0,.091],.006,.033,10);
  b.rod('silver',[.035,0,.067],[.012,0,.064],.008,12,.008,1,true);
  for(const s of sides){
    const y=s*.082;
    const low=[racer.stanchion,y,.06],fork=[racer.stanchion,y,.481],head=[x+.021,s*.009,.562];
    socket(b,low[0],y,low[2],.03);
    b.rod('iron',low,fork,.0135,12);
    curve(b,'iron',fork,[x+.02,y,.546],head,.013);
    b.rod('iron',[x,y,z],along(low,fork,.602),.017);
    b.rod('gunmetal',[x,y,z],[x,y*1.16,z],.014,10);
    // Curved top returning into the two rear stays, beneath the saddle.
    const post=[-.359,y*.844,.06],p=[-.359,y*.844,.632],q=[-.315,s*.012,.723];
    socket(b,post[0],post[1],post[2],.029);
    b.rod('iron',post,p,.012,10);
    curve(b,'iron',p,[-.359,y*.844,.7],q,.012);
    b.rod('gunmetal',[-.121,s*.021,.06],[-.121,s*.021,.311],.009,10);
    socket(b,-.121,s*.021,.06,.018);
  }
  const stem=[x+.021,0,.556],seat=[-.316,0,.719];
  b.rod('iron',crank,seat,.0145,12);
  b.rod('iron',crank,[stem[0],0,.641],.014,12);
  b.rod('iron',stem,[stem[0],0,.921],.016,14);
  b.rod('silver',[stem[0],0,.913],[stem[0],0,1.077],.0125,12);
  hub(b,'silver',[stem[0],0,1.077],.018,.064,14);
  b.rod('silver',seat,[-.292,0,.819],.0125,14);
  for(const p of [seat,[stem[0],0,.918]])turned(b,'gunmetal',p[0],0,p[2]-.012,[[0,.018],[.024,.018],[.024,.012]]);
  leatherSeat(b);
  caseSide(b);
  hub(b,'iron',crank,.023,.148,22);
  hub(b,'silver',crank,.021,.194,18);
  ring(b,'iron',crank[0],.033,crank[2],.096,.009,.012,36);
  for(let j=0;j<6;j++){
    const a=j*tau/6;
    b.rod('iron',[crank[0],.033,crank[2]],[crank[0]+.088*Math.cos(a),.033,crank[2]+.088*Math.sin(a)],.005);
  }
  // The exposed face of the bright disc is uninterrupted in st0292.
  // The drive on the far side disappears inside the guard.
  for(const s of sides){
    const p=[crank[0]+.082*s,.099*s,crank[2]-.131*s];
    b.beam('silver',[crank[0],p[1],crank[2]],p,.019,.011);
    hub(b,'silver',[p[0],s*.147,p[2]],.008,.113,10);
    for(const v of sides){
      b.box('rubber',p[0]+v*.023,s*.149,p[2]-.011,.018,.088,.023);
      b.box('silver',p[0],s*.149+v*.044,p[2]-.008,.072,.006,.016);
    }
    // High swept nickel handlebars with turned ebonite grips.
    const a=[stem[0],0,1.077],c=[stem[0],s*.124,1.077],d=[stem[0]-.05,s*.224,1.121];
    b.rod('silver',a,c,.011,10);
    curve(b,'silver',c,[stem[0],s*.223,1.115],d,.011);
    b.rod('silver',d,[d[0]-.033,d[1],d[2]],.013,10);
    b.rod('rubber',[d[0]-.028,d[1],d[2]],[d[0]-.142,d[1],d[2]+.008],.018,14,.021,1,true,true);
  }
}

// Transform the local flywheel takeoff with the fitting, including the
// 90° installation turn. A pair of fine cords passes over each low sheave.
// What happens inside the painted indicator case is not visible.
export function drivePoint(m,c,x=racer.axle[0],y=racer.output,z=racer.axle[2]){
  return new Vector3(x,y,z).applyMatrix4(fittingPose(m,c)).toArray();
}
export function dialDrive(b,m,r,x,y,z,base){
  const foot=r.furnishings.filter(q=>q.kind==='cycle').sort((a,c)=>a.x-c.x);
  for(const [i,c] of foot.entries()){
    const a=drivePoint(m,c,racer.join,racer.output,racer.axle[2]-racer.drop),u=a[0],v=y-.096,h=a[2],root=base(u,v);
    const centre=[u,v,h];
    b.rod('iron',a,centre,.0076,9);
    socket(b,u,v,root+.007,.031);
    b.rod('iron',[u,v,root+.01],centre,.008,10);
    // Cords leave tangentially on opposite sides of the small drum.
    // Two separate flanges and a nickel boss cover the low spindle.
    for(const d of [-.009,.009])b.rod('iron',[u,v+d-.003,h],[u,v+d+.003,h],.033,22,.033,1,true);
    b.rod('gunmetal',[u,v-.006,h],[u,v+.006,h],.025,22,.025,1,true);
    b.rod('silver',[u,v-.017,h],[u,v+.018,h],.012,14,.012,1,true);
    for(const s of sides){
      // In the 2157px plate the upper cords enter at x ≈ 68/142
      // and 263/342. Each pair spreads towards the lower case edge.
      const to=[x+(i?.155:-.155)+s*.062,y+.003,z-.725];
      b.rod('gunmetal',[u+s*.025,v,h],to,.0026,6);
      b.rod('brass',[to[0],to[1],to[2]-.06],to,.005,8);
    }
  }
}

// H1730: two different paddles, one just below 330, the other above it.
// These are snapshots of a distance race. The alternative photograph
// catches the pointers elsewhere on the same scale.
export function dialPointers(b,x,y,z,racing=false){
  // SFA022806855 catches the white paddle above the 110 mark.
  // The black arm points a little above 330. Allow for foreshortening.
  const angles=racing?[70,283]:[257,317];
  for(const [i,deg] of angles.entries()){
    const t=deg*Math.PI/180,delta=i?.061:.035;
    const p=[x,y-delta,z],q=[x+.62*Math.sin(t),y-delta,z+.62*Math.cos(t)];
    const ink=i?'iron':'china';
    b.beam(ink,p,q,.009,.01);
    b.rod(ink,q,[q[0],q[1]-.013,q[2]],.064,32,.065,1,true);
    b.rod('gunmetal',[q[0],q[1]+.001,q[2]],q,.067,28,.067,1,true);
  }
  b.rod('gunmetal',[x,y,z],[x,y-.068,z],.026,16,.022,1,true);
  b.rod('brass',[x,y-.067,z],[x,y-.08,z],.016,12,.013,1,true);
}
