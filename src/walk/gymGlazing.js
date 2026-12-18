import {along,raise} from './batch.js';
import {halfSteps,moulding,sweep} from './curves.js';

// A common opening seen from either side. H1730 gives a light-painted
// reveal, thin bars and bright obscured glazing. St0400 and Fig.121
// resolve the outside dark sash, including the three-by-three lower grid.
export function gymWindow(b,p,o){
  const r=o.width/2,z=o.sill,h=z+o.height-r;
  const point=(u,t,d)=>{
    const v=raise(along(p[0],p[1],.5+u/o.width),t);
    v[o.axis==='X'?1:0]+=d;
    return v;
  };
  const arc=(a,w,d)=>point(w*Math.cos(a),h+w*Math.sin(a),d);
  const upright=(j,profile,t)=>profile.map(([w,d])=>point(j*(r+w),t,d));
  for(const [k,d,s] of [['gymLight',.001,1],['hammered',-.008,.92]]){
    b.face(k,[point(-r,z,d),point(r,z,d),point(r,h,d),point(-r,h,d)],s);
    const a=point(0,h,d);
    for(let i=0;i<halfSteps;i++)
      b.face(k,[a,arc(i*Math.PI/halfSteps,r,d),arc((i+1)*Math.PI/halfSteps,r,d)],s);
  }
  for(const [key,depth,t,w] of [['dark',-.019,.029,.031],['white',.012,.013,.024]]){
    const runner=(a,c,thick=t)=>b.beam(key,a,c,w,thick);
    for(let j=1;j<=3;j++){
      const v=z+(h-z)*j/3;
      runner(point(-r,v,depth),point(r,v,depth),t*(j===3?1.47:1));
    }
    const fillet=moulding(t,w,.002).map(([a,d])=>[a,d+depth]);
    sweep(b,key,arc,r/3,fillet);
    // Split the uprights at the rails. The two halves of each glazing
    // bar meet in the rebate without doubled faces on the visible side.
    for(const j of [-1,1]){
      const angle=j===1?Math.PI/3:Math.PI*2/3;
      const a=arc(angle,r/3+t/2,depth),c=arc(angle,r-.016,depth);
      b.beam(key,a,c,t,w-.002);
      for(let i=0;i<3;i++){
        const v=point(j*r/3,z+(h-z)*i/3+(i?t/2:0),depth);
        b.beam(key,v,point(j*r/3,z+(h-z)*(i+1)/3-t*(i===2?.735:.5),depth),t,w);
      }
    }
  }

  const inner=[[-.018,-.002],[-.018,.051],[-.013,.057],[.001,.061],[.006,.068],
    [.017,.07],[.02,.065],[.024,.065],[.036,.074],[.046,.074],[.05,.067],[.056,.066],[.058,.035],[.008,.035]];
  const outer=[[-.027,-.002],[-.027,-.039],[-.022,-.044],[.014,-.044],[.023,-.037],[.023,-.003]];
  for(const [key,profile] of [['white',inner],['dark',outer]]){
    for(const j of [-1,1])b.loft(key,upright(j,profile,z),upright(j,profile,h),1,[0,0,1]);
    sweep(b,key,arc,r,profile);
  }
  for(const [key,t,d,u,v] of [['dark',-.003,-.024,.042,.047],['white',-.006,.042,.088,.026],
    ['white',-.021,.065,.076,.009],['gymWood',-.033,.093,.047,.014]]){
    b.beam(key,point(-r-.05,z+t,d),point(r+.05,z+t,d),u,v);
  }
  if(o.axis==='Y'){
    // Aft only. The arch dies into a shaped key below the long beam.
    const gap=o.owner.rise-.11-.266-(h+r);
    let last;
    for(const [lift,w,d] of [[-.012,.049,.09],[.044,.055,.101],[.055,.067,.107],
      [.063,.064,.094],[gap-.058,.072,.102],[gap-.042,.084,.117],
      [gap-.031,.09,.129],[gap-.025,.086,.127],[gap+.005,.094,.153]]){
      const rim=[[-w,.035],[-w,d-.013],[-w+.012,d],[w-.012,d],[w,d-.013],[w,.035]]
        .map(([u,v])=>point(u,h+r+lift,v));
      if(last)b.loft('white',last,rim);
      else b.face('white',rim,.86);
      last=rim;
    }
  }
  // The spandrels above the shoulders belong to the interior paint.
  // Clip the top corner at the fillet. Never bridge the glass itself.
  for(const j of [-1,1]){
    const curve=i=>arc((j>0?0:Math.PI)+j*i*Math.PI/64,r,.037);
    const corner=point(j*r,h+r,.037);
    for(let i=0;i<32;i++)b.face('white',[corner,curve(i),curve(i+1)]);
  }
}
