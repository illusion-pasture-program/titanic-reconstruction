import {LayoutConflict} from '../ship/relativeLayout.js';

// H1728. The section is traced from the inboard mitre. Ordered pairs
// give setback from the partition and drop below the soffit, in mm.
// The trace estimates a section, not a set of yard dimensions.
const cove=Array.from({length:17},(_,j)=>{
  const a=j*Math.PI/32;
  return [99+91*(1-Math.cos(a)),139-58*Math.sin(a),1.31-.54*Math.sin(a)];
});
export const fieldDrop=.03;
export const enamelProfile=[
  [2,0],[2,290],[33,290,.71],[35,287],[35,282],[39,280,1.09],
  [40,282],[40,275,.75,'enamelBeads'],[39,269],[36,268,.72],
  [36,214,1.04],[39,212],[41,207],[45,205],[46,201],[49,201,1.45],
  [51,198,.12],[54,196,.045],[56,194,.06],[57,189],[61,188],[62,185],
  [61,172],[65,172],[65,166,.78,'enamelBeads'],[68,164],[68,148,.94],
  [76,148,.81],[81,146,1.22],[83,144,.38],[95,144,1.32],[96,140,.56],
  ...cove,[194,81],[195,84,.69],[203,83,1.67],[205,84,.18],[210,84,1.55],[213,81],
  [216,81,.4],[218,84],[225,84,1.7],[227,82,.15],[231,83,.29],[233,85,1.65],[239,85,1.5],[240,80,.44],
  // Recessed outer panels. Raised borders and corner bosses fit below.
  [529,80,.84],[532,84],[541,84,1.41],[544,82],[545,78,.82],[549,76],
  [550,76,.21],[568,76,.87,'enamelBeads'],[570,76,.33],[575,71,1.3],[581,70],
  [584,69,.71],[586,68,1.65],[588,68],[590,65],[597,65,1.65],[600,61,.72],
  [608,61,1.6],[610,59],[674,53,.88],[677,55],[680,56,.045],[689,56,.02],
  [690,55],[788,55,.78],[793,59,.63],[798,62,1.18],[804,63],
  [811,67,.81],[820,69,1.25],[827,67,.58],[831,65,1.14],[834,61,.8],
  [831,59],[834,56,1.21],[831,53,.61],[834,51],[834,45,1,'enamelBeads'],[834,40],[851,40,.59],[854,39,1.26],[856,35,.42],
  [861,35,.09],[863,33,.1],[866,33,1.56],[868,fieldDrop*1000,1.54]
];
const tau=2*Math.PI;
export function enamelCornice(b,r,at){
  const {s,inner,outer}=r.photoFit;
  const W=r.w*1000,H=(outer-inner)*1000;
  for(const [axis,length] of [['X',W],['Y',H]]){
    if(length<2*1060)throw new LayoutConflict(r.id+'/cornice',axis,'Overlapping corner panels');
  }
  const point=(u,v,z)=>at(r.a+u*.001,s*(inner+v*.001),z*.001);
  const loop=(i,h)=>[[i,i],[W-i,i],[W-i,H-i],[i,H-i]].map(([x,y])=>point(x,y,h));
  let last;
  for(const [i,h,t=1,key='white'] of enamelProfile){
    const row=loop(i,h);
    if(last)for(let j=0;j<4;j++){
      const k=(j+1)%4,count=Math.round(((j%2?H:W)-2*i)/45);
      // More window light reaches the transverse walls, while the
      // side wall is parallel to the incoming light. Fade the effect
      // across the quarter-round as the surface turns horizontal.
      const wash=h<=86?1:j%2?.94:(1+1.28*Math.min(1,(h-81)/50));
      b.face(key,[last[j],last[k],row[k],row[j]],t*wash,key==='white'?null:[[0,0],[count,0],[count,1],[0,1]]);
    }
    last=row;
  }
  b.face('white',last,.96);
  // Rings in a horizontal plane. Each successive bevel lands on the
  // previous ring. Corner frames are single mitred runs, not four beams.
  function rect(p,x,y,w,d,section,key='white'){
    let last;
    for(const [i,z,t] of section){
      const a=w/2-i,c=d/2-i;
      const pts=[p(x-a,y-c,z),p(x+a,y-c,z),p(x+a,y+c,z),p(x-a,y+c,z)];
      if(last)b.loft(key,last,pts,t);
      last=pts;
    }
  }
  function disk(p,x,y,r,z,h,key,n=32){
    const circle=(ratio,lift)=>Array.from({length:n},(_,j)=>
      p(x+ratio*r*Math.cos(tau*j/n),y+ratio*r*Math.sin(tau*j/n),z+lift));
    const a=circle(1,0),c=circle(.93,h);
    b.loft(key,a,c,.71);
    b.face(key,c);
  }
  function rose(p,x,y,r,z,dark){
    disk(p,x,y,r,z,3,'white');
    disk(p,x,y,r*.94,z+3,2,dark?'nickel':'paint');
    const key='white';
    for(let j=0;j<16;j++){
      const leaf=(u,w,h)=>{
        const a=tau*(j+w)/16;
        return p(x+r*u*Math.cos(a),y+r*u*Math.sin(a),z+h);
      };
      const scale=r/184;
      const petal=(t,side)=>{
        const swell=Math.sin(t*Math.PI);
        return leaf(.17+.71*t,side*(.03+.4*swell)+.09*swell,5.5+scale*(side?1:3+6*swell));
      };
      for(let i=0;i<5;i++)for(const side of [-1,1]){
        const a=i/5,c=(i+1)/5;
        b.face(key,[petal(a,0),petal(c,0),petal(c,side),petal(a,side)],(j+Number(side===1))%2?(dark?1.15:1.7):(dark?.22:.66));
      }
    }
    // A small wreath of overlapping inner leaves hides the radial joints.
    for(let j=0;j<16;j++){
      const pt=(offset,rho,h)=>{
        const a=tau*(j+offset)/16;
        return p(x+r*rho*Math.cos(a),y+r*rho*Math.sin(a),z+6+r*h);
      };
      const a=pt(.5,.1,.068),c=pt(.5,.5,.05),d=pt(.5,.36,.093);
      for(const u of [0,1]){
        const rim=pt(u,.31,.044);
        b.face(key,[a,rim,d],u?.58:1.34);
        b.face(key,[c,rim,d],u?.39:1.16);
      }
    }
    disk(p,x,y,.17*r,z+5,r*.11+1,key,16);
  }
  const rim=[[0,80],[0,83,.49],[4,85,1.76],[10,85,1.73],[14,83,1.28],[16,80,.59]];
  const bevel=[[0,55],[0,60,.66],[4,63],[8,63],[13,56,.72]];
  for(const x of [false,true])for(const y of [false,true]){
    const p=(i,j,h)=>point(x?W-i:i,y?H-j:j,h);
    rect(p,408,408,207,207,rim);
    rose(p,408,408,61,80,true);
    rect(p,730,730,91,91,[[0,55],[0,61,.5],[4,62],[6,62],[9,56,.75]],'suiteRule');
    rose(p,730,730,35,55,false);
    // The thin inner fillet steps in at each corner.
    rect(p,890,890,74,74,[[0,30],[0,38,.54],[5,39,1.6],[8,35,.37]]);
    rose(p,890,890,27,31,true);
    rose(p,203,203,14,84,true);
  }
  for(const across of [false,true])for(const near of [false,true]){
    const length=across?W:H,D=across?H:W;
    const p=(u,v,h)=>across?point(u,near?v:D-v,h):point(near?v:D-v,u,h);
    const line=(a,c,v,z,w,d,k='white',tone=1)=>b.beam(k,p(a,v,z),p(c,v,z),w/1000,d/1000,tone);
    const end=length-544;
    // Inset rectangular panels between the large square corner blocks.
    rect(p,length/2,410,end-544,213,rim);
    for(const j of [571,700,length-571,length-700])disk(p,j,343,8,80,3,'suiteRule',10);
    rose(p,length/2,404,86,80,true);
    // Each repeat consists of one round-ended tablet in a recessed
    // channel and the raised flower between it and the next tablet.
    const a=853,c=length-a,n=Math.max(1,Math.round((c-a)/320)),pitch=(c-a)/n;
    rect(p,length/2,735,c-a+66,93,bevel);
    line(a-41,c+41,685,57,6,3,'suiteRule',.55);
    for(let j=0;j<=n;j++){
      const mid=a+j*pitch;
      rose(p,mid,735,33,55,false);
      if(j===n)break;
      const left=mid+72,right=mid+pitch-72;
      const stadium=(radius,z)=>{
        const pts=[];
        for(const [u,offset] of [[left,.25],[right,.75]])for(let i=0;i<=12;i++){
          const angle=tau*(offset+i/24);
          pts.push(p(u+radius*Math.cos(angle),735+radius*Math.sin(angle),z));
        }
        return pts;
      };
      let prev=stadium(43,55);
      for(const [radius,z,tone] of [[42,61,.42],[40,61,1.5],[38,58,.51],[34,58,1.4],[30,55,.72]]){
        const next=stadium(radius,z);
        b.loft('white',prev,next,tone);
        prev=next;
      }
      // Narrow dark bindings wrap the reeds, offset from the flowers.
      for(const f of [-1,0,1]){
        const x=mid+pitch/2+f*10-(across?38:2);
        for(const [v,z,u,h] of [[835,54,836,60],[836,60,832,68]]){
          b.face('suiteRule',[p(x-4,v,z),p(x+4,v,z),p(x+4,u,h),p(x-4,u,h)]);
        }
      }
    }
    for(const v of [797,803,810])line(815,length-815,v,v===810?66:62,3,4,'white',1.25);
  }
}
