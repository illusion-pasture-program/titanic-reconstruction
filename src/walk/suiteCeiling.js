import {enamelCornice,fieldDrop} from './enamelCornice.js';
import {LayoutConflict} from '../ship/relativeLayout.js';

export const pendantScale=1.16;

// H1724. Locate the centre of the light and the moulding from the main
// bedroom, excluding the access leg. The proportions are photo estimates.
// St0228 has a square return and a much simpler painted rule.
export function suiteCeiling(r){
  const {inner,outer,s,finish}=r.photoFit;
  const span=outer-inner,octagon=finish==='oak';
  const pale=finish==='garlands';
  // H1728's pendant is centred on the main rectangle, excluding the
  // vestibule. Its footprint also controls the plaster clearance.
  const cx=r.w*(pale?.5:.446),cy=span*(pale?.5:.449);
  if(pale&&(cx<1.43||cy<1.43))throw new LayoutConflict(r.id+'/pendant',cx<1.43?'X':'Y','Swag hits inner cornice');
  const hx=cx-.568,hy=cy-.575,cut=octagon?.462:0;
  if(hx<cut+.41)throw new LayoutConflict(r.id+'/ceiling','X','Short return at the central light');
  if(hy<1.43)throw new LayoutConflict(r.id+'/ceiling','Y','Outer panels overlap the mitres');
  const xy=(u,v)=>[r.a+cx+u,s*(inner+cy+v)];
  // An offset to a 45 degree edge shortens each clipped corner by
  // (2 - sqrt(2)) times that offset. This keeps the fillets parallel.
  const ring=d=>{
    const a=hx-d,b=hy-d,t=cut-(2-Math.SQRT2)*d;
    return octagon?[[-a,-b+t],[-a+t,-b],[a-t,-b],[a,-b+t],
      [a,b-t],[a-t,b],[-a+t,b],[-a,b-t]]:[[-a,-b],[a,-b],[a,b],[-a,b]];
  };
  return {xy,ring,hx,hy,cx,cy,span,octagon,cut,centre:xy(0,0)};
}

// Sections are [distance inwards, drop below the deck, face tone].
// Closed, mitred runs replace the intersecting square-ended beams.
const raised=[[-.056,0],[-.056,.056,.66],[-.051,.064,.89],[-.044,.064,1.06],
  [-.041,.057,.93],[-.036,.057,.68],[-.029,.077,.82],[-.024,.081,1.1],
  [.02,.081,1],[.025,.077,.86],[.027,.069,.68],[.036,.069,1.09],
  [.039,.056,.71],[.043,.048,.82],[.05,.044,.97],[.061,.043,1.12],
  [.064,.038,.72],[.064,0,.67]];
const narrow=[[-.031,0],[-.031,.036,.64],[-.028,.041,.95],[-.023,.041,1.08],
  [-.018,.053,.8],[-.014,.056,1.08],[.014,.056,.98],[.018,.053,.78],
  [.023,.041,.96],[.028,.041,1.09],[.031,.036,.76],[.031,0,.73]];

export function panelledSuite(b,r,at){
  const {xy,ring,hx,hy,cx,cy,span,octagon,cut}=suiteCeiling(r);
  const pt=([u,v],d)=>at(...xy(u,v),d);
  function mould(path,profile,loop){
    let prev;
    for(const [i,z,tone] of profile){
      const pts=path(i).map(p=>pt(p,z));
      if(prev)for(let n=0;n<pts.length-(loop?0:1);n++){
        const j=(n+1)%pts.length;
        b.face('cream',[prev[n],prev[j],pts[j],pts[n]],tone);
      }
      prev=pts;
    }
  }
  function ribbon(path,start,width,key,drop){
    const a=path(start),c=path(start+width);
    for(let i=0;i<a.length;i++){
      const j=(i+1)%a.length;
      const length=Math.hypot(a[i][0]-a[j][0],a[i][1]-a[j][1]);
      const n=Math.max(1,Math.round(length/(width*1.32)));
      b.face(key,[a[i],a[j],c[j],c[i]].map(p=>pt(p,drop)),1,[[0,0],[n,0],[n,1],[0,1]]);
    }
  }
  const rectangle=(x,y,w,h)=>d=>[[x-w+d,y-h+d],[x+w-d,y-h+d],[x+w-d,y+h-d],[x-w+d,y+h-d]];
  const edge=rectangle(r.w/2-cx,span/2-cy,r.w/2-.133,span/2-.133);
  mould(edge,narrow,true);
  mould(ring,raised,true);
  if(octagon){
    ribbon(ring,.096,.029,'suiteLeaves',.012);
    ribbon(ring,.158,.029,'suiteLeaves',.012);
  }else{
    for(const i of [.113,.183])ribbon(ring,i,.006,'suiteRule',.012);
  }
  function flower(p,radius,angle=0,material='suiteBloom'){
    const shape=rectangle(0,0,radius,radius)(0);
    const s=Math.sin(angle),c=Math.cos(angle);
    b.face(material,shape.map(([u,v])=>pt([p[0]+u*c-v*s,p[1]+u*s+v*c],.019)),1,
      [[0,0],[1,0],[1,1],[0,1]]);
  }
  const inner=ring(.141);
  for(let i=0;i<inner.length;i++){
    const [x,y]=inner[i], [u,v]=inner[(i+1)%inner.length];
    if(Math.hypot(u-x,v-y)>.8)flower([(x+u)/2,(y+v)/2],octagon?.059:.032);
  }
  // Each short rib ends at the outside face of the raised frame.
  // The inset rectangular panels carry either a leaf band and a
  // square centre ornament, or small scattered rosettes in st0228.
  for(const transpose of [false,true])for(const side of [-1,1]){
    const local=(u,v)=>transpose?[v,side*u]:[side*u,v];
    const limit=transpose?(side<0?cy:span-cy):(side<0?cx:r.w-cx);
    const start=(transpose?hy:hx)+.056,end=limit-.164;
    const cuts=transpose?[-.175,.175]:[-hy*.608,-hy*.392,hy*.392,hy*.608];
    for(const a of cuts)mould(d=>[local(start,a+d),local(end,a+d)],narrow,false);
    const mid=(start+end)/2;
    if(transpose){
      flower(local(mid,0),.074);
      continue;
    }
    const patch=rectangle(side*mid,0,(end-start)/2-.022,cuts[2]-.056);
    if(octagon){
      ribbon(patch,0,.061,'suiteLeaves',.012);
      ribbon(patch,.078,.009,'suiteRule',.012);
      flower(local(mid,0),.082,Math.PI/4,'suiteRose');
    }else{
      ribbon(patch,0,.008,'suiteRule',.012);
      for(const u of [-1,1])for(const v of [-1,0,1])flower(local(mid+.08*u,v*.408),.033);
    }
    for(const sign of [-1,1]){
      flower(local(mid,sign*hy*.5),.084);
      if(octagon){
        // The return follows the clipped corner between the last
        // transverse rib and the first longitudinal rib.
        const turn=d=>{
          const a=.235+d,c=hy*.608+.063+d;
          const m=end-.036-d,n=(sign<0?cy:span-cy)-.20-d;
          const off=.089+d,t=cut-(Math.SQRT2-1)*off;
          return [[a,hy+off],[hx-t,hy+off],[hx+off,hy-t],[hx+off,c],
            [m,c],[m,n],[a,n]].map(([u,v])=>local(u,sign*v));
        };
        ribbon(turn,0,.039,'suiteLeaves',.012);
        ribbon(turn,.05,.007,'suiteRule',.012);
        flower(local(mid,sign*(hy+.12)),.074,Math.PI/4,'suiteRose');
      }else flower(local(mid,sign*(hy+.079)),.039);
    }
  }
}


export function paleCeiling(b,r,at){
  const {centre}=suiteCeiling(r);
  const [x,y]=centre;
  const radial=(a,v,d)=>at(x+pendantScale*v*Math.cos(a),y+pendantScale*v*Math.sin(a),d+fieldDrop);
  const ring=(radius,z,t,key)=>{
    for(let i=0;i<64;i++){
      const p=(j,v,h)=>radial(j*Math.PI/32,v,h);
      b.face(key,[p(i,radius,z),p(i+1,radius,z),p(i+1,radius+t,z),p(i,radius+t,z)]);
      b.face(key,[p(i,radius,0),p(i+1,radius,0),p(i+1,radius,z),p(i,radius,z)],.8);
      b.face(key,[p(i,radius+t,0),p(i+1,radius+t,0),p(i+1,radius+t,z),p(i,radius+t,z)],.93);
    }
  };
  // H1728. A single scallop between each pair of knots. Build the
  // swag on the actual arc rather than stretching a lintel across it.
  for(const [radius,d,w,key] of [[.146,.014,.005,'suiteRule'],[.153,.023,.012,'white'],
    [.278,.013,.007,'suiteRule'],[.288,.027,.017,'white'],[.306,.02,.026,'cream'],
    [.332,.031,.012,'white'],[.346,.012,.004,'suiteRule'],[.374,.011,.005,'white']])ring(radius,d,w,key);
  const tau=Math.PI*2;
  for(let i=0;i<128;i++){
    const a=tau*i/128;
    b.beam('white',radial(a,.306,.022),radial(a+.018,.33,.022),.009,.009);
  }
  for(let i=0;i<16;i++){
    const pos=(t,f=0,z=.012)=>radial(tau*(i+t)/16,.396+.061*Math.sin(t*Math.PI)**.75+f,z);
    for(let j=0;j<24;j++){
      const t=j/24,dir=j%2?1:-1;
      b.beam('suiteRule',pos(t),pos((j+1)/24),.003,.003);
      b.face('nickel',[pos(t),pos(t+.018,.007*dir,.017),pos(t+.04,.009*dir),pos(t+.031,.002*dir,.013)]);
    }
    for(const t of [0,.5]){
      const [a,c,z]=pos(t);
      for(let j=0;j<6;j++){
        const p=u=>[a+.011*Math.cos(u),c+.011*Math.sin(u),z];
        b.face('suiteRule',[[a,c,z-.005],p(j*tau/6-.35),p(j*tau/6+.35)]);
      }
    }
  }
  enamelCornice(b,r,at);
  // The lamp in the access leg sits in a separate shallow panel.
  // Keep the opening to the sleeping space under the full-width return.
  const {inner,s}=r.photoFit;
  const jamb=r.ring.find(([x,y])=>x>r.a+.01&&Math.abs(y-s*inner)<.001);
  if(jamb){
    const a=jamb[0],c=r.b,end=s===1?r.lo:-r.hi;
    const frame=(d,h)=>[[a+d,end+d],[c-d,end+d],[c-d,inner-d],[a+d,inner-d]].map(([x,y])=>at(x,s*y,h));
    let edge=frame(.008,.006);
    b.face('white',edge,.31);
    for(const [d,h,t] of [[.089,.007,.65],[.098,.022,.94],[.11,.022,.72],[.115,.012,.19],[.133,.007,.82]]){
      const next=frame(d,h);
      b.loft('white',edge,next,t);
      edge=next;
    }
  }
}

export function dutchCeiling(b,r,at){
  const {inner,outer,s}=r.photoFit;
  // H1725. Narrow rails terminate at the broad transverse bearers.
  const y=[inner+.154,(outer+inner)/2,outer-.154];
  const ends=[r.a+.081,r.b-.081];
  for(const v of y){
    for(const [w,d,h] of [[.177,.031,.062],[.158,.081,.045],[.164,.113,.022]])
      b.beam('oak',at(ends[0],s*v,d),at(ends[1],s*v,d),w,h);
  }
  const count=Math.round(r.w/.46);
  for(let j=0;j<count;j++){
    const x=r.a+(j+.5)*r.w/count;
    for(const [a,c] of [[y[0],y[1]],[y[1],y[2]]]){
      for(const [w,d,h] of [[.071,.028,.056],[.079,.06,.012],[.057,.073,.014]])
        b.beam('oak',at(x,s*(a+.087),d),at(x,s*(c-.087),d),w,h);
    }
  }
}
