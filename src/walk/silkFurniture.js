// Port suite, H&W H1729. Local fitting coordinates, metres. The
// hidden legs, dyes, folds behind the ties and back faces are inferred.
import {silkTop,testerHeight} from '../ship/photoSuite.js';
import {cushion,fittedSeat,oval,turned} from './cabinetry.js';
import {looseCushion,pleats} from './textiles.js';
import {bedding} from './stateroom.js';
import {roundRail} from './curves.js';
const pi=Math.PI,signs=[-1,1],wood='silkWood',cord='silkPiping';
const points=(n,fn)=>Array.from({length:n+1},(_,i)=>fn(i/n));
const rail=(b,key,fn,r,n=24)=>roundRail(b,key,points(n,fn),r,7);

// Rows are tied to one post. The two returns overlap at the outside
// fold. The fringe and band use the same cloth section as the fall.
function hang(b,end,x,y){
  const foot=end>0,join=foot?.736:.68;
  const phase=(u,t)=>2*pi*(u*5.35+.19*t+.09*Math.sin(7*u+4*t)+
    .058*Math.sin(13*t-6*u)+.071*t*Math.sin(26*t+11*u));
  function pt(u,t,outer=0){
    const pinch=Math.min(1,Math.abs(t-join)/join);
    const fullness=Math.sin(pi*Math.min(t/join,1));
    const width=.084+.19*pinch**.78+.069*fullness+.038*Math.max(0,t-join)*3;
    const angle=phase(u,t);
    // Two joined faces wrap the corner. Keep every fold behind the
    // valance, including its underside, at the narrowest section.
    const fold=outer?0:(.005+.011*pinch)*Math.cos(angle)+.003*Math.sin(angle*2);
    const sweep=(u-.51)*2,curve=Math.sqrt((outer?.09:.032)+sweep*sweep);
    // More fabric falls along the aisle than across the footboard.
    const a=(width+.067*fullness+.099+.145*pinch)*(sweep+curve)*.49,c=width*(curve-sweep)*.51;
    const drape=.011*Math.cos(6*t)+.028*Math.sin(pi*t*1.38)*Math.sin(pi*u);
    return [end*(x+.017+fold+outer-a+drape*.25),
      y+.016+fold+outer-c-.004*Math.sin(5*t)+.005*fullness,
      2.084-2.043*t+(outer?0:.012*t*Math.cos(27*u))-.157*(u-.5)*Math.sin(t*pi)];
  }
  const surface=(key,fn,rows,tone)=>{
    for(let j=0;j<rows;j++)for(let i=0;i<56;i++){
      const v=[[i,j],[i+1,j],[i+1,j+1],[i,j+1]].map(([a,c])=>[a/56,c/rows]);
      b.face(key,v.map(p=>fn(...p)),v.map(p=>tone(...p)),v.map(([u,t])=>[u*.65,2.042*(1-t)]));
    }
  };
  surface('silkCurtain',pt,48,(u,t)=>{
    const a=phase(u,t);
    return (1.06+.93*Math.sin(a)+.16*Math.cos(a*2))*(.46+1.64*u)*(.62+.4*Math.sin(pi*t));
  });
  const band=(u,v)=>pt(u,join+.032*(v-.5)-.025*(u-.5),.015);
  surface('silkPleat',band,3,()=>1);
  for(const v of [0,.22,.78,1])rail(b,cord,u=>band(u,v),.003,56);
  rail(b,cord,u=>pt(u,1),.003,56);
}
function border(b,fn,breaks){
  for(let j=1;j<breaks.length;j++){
    const a=breaks[j-1],d=breaks[j]-a;
    const hem=(u,v=0,k=0)=>fn(a+d*u,1.962-(d>.17?.045:.023)*Math.sin(pi*u)**.68+v,k);
    for(let i=0;i<24;i++){
      const t=i/24,v=(i+1)/24;
      b.face('silkHem',[fn(a+d*t,2.093),fn(a+d*v,2.093),hem(v),hem(t)]);
      b.face(wood,[hem(t),hem(v),hem(v,-.017),hem(t,-.017)],.76);
      b.rod(cord,hem(t,-.014),hem(t,-.023),.002,5);
    }
    for(const dz of [0,.01,.029,.036])rail(b,cord,t=>hem(t,dz,.003),.0025);
    if(j<breaks.length-1){
      oval(b,cord,...hem(1,.058,.003),.0049,.0049,.0039,8);
      for(const s of signs)rail(b,cord,t=>{
        const r=.014*(1-.72*t),u=t*5.8;
        return fn(a+d+s*(.017-r*Math.cos(u)),1.994+r*Math.sin(u),.004);
      },.0026,14);
    }
  }
  for(const z of [2.066,2.077])b.rod(cord,fn(0,z,.004),fn(1,z,.004),.0025);
}
function silkBed(b,w,d,hung){
  // The post of the second bed rises behind the sofa in H1729.
  // Its lower panelling repeats the larger bed by analogy.
  // Keep the bed posts and boards under the overhanging tester,
  // inside the channel occupied by the tiebacks.
  const inset=hung?.108:.059,x=w/2-inset,y=d/2-inset;
  b.box(wood,0,0,.419,x*2+.041,y*2+.031,.146);
  bedding(b,2*x+.066,2*y+.105,'silkQuilt','linen',{top:.813,layers:2,quilt:true});
  // The ceiling frames continue through the space above the pillows.
  // Only the foot and aisle carry the scalloped pelmet.
  for(const s of signs){
    const h=s>0?.905:1.338;
    b.box(wood,s*x,0,.103,.067,2*y+.069,h-.103);
    for(const side of signs){
      b.box(wood,s*x,side*y,.012,.071,.072,h+.055);
      oval(b,wood,s*x,side*y,h+.091,.041,.041,.04);
      for(const k of signs){
        const a=s*(x+.034*k);
        for(const step of [0,.021]){
          const u=side*(.046+step),v=side*(y-.061-step);
          for(const j of [u,v])b.rod(cord,[a,j,.182+step],[a,j,h-.12-step],.0028,6);
          for(const z of [.182+step,h-.12-step])b.rod(cord,[a,u,z],[a,v,z],.0028,6);
        }
      }
    }
    b.box(wood,s*x,0,h-.023,.082,2*y+.071,.041);
    b.box(wood,s*x,0,h+.019,.082,2*y+.07,.011);
    b.box(wood,0,s*(y+.027),.381,2*x+.049,.042,.183);
    if(!hung)continue;
    b.box(wood,s*(w/2-.043),0,testerHeight-.038,.075,d,.038);
    b.box(wood,0,s*(d/2-.044),testerHeight-.038,w-.017,.079,.038);
    hang(b,s,w/2-.044,d/2-.045);
    if(s<0)continue;
    // Broad scallops separated by short, shallow ones.
    border(b,(u,z,o=0)=>[s*(w/2-.008+o),(u-.5)*(d-.01),z],[0,.181,.26,.511,.589,.816,.886,1]);
    border(b,(u,z,o=0)=>[(u-.5)*(w-.007),s*(d/2-.008+o),z],[0,.18,.24,.44,.5,.7,.76,.944,1]);
  }
}

function stand(b){
  const {a,d,z,shelf}=silkTop;
  for(const [h,x,y,depth] of [[z,a,d,.061],[shelf,a*.76,d*.86,.015]]){
    const rim=(u,k=0)=>points(64,t=>[(x-k)*Math.cos(2*pi*t),(y-k)*Math.sin(2*pi*t),u]).slice(0,64);
    b.loft(wood,rim(h-depth,.005),rim(h));
    b.face(wood,rim(h-depth,.005));
    b.face(h===z?'polishedTable':wood,rim(h));
    for(const dz of [0,-depth+.004])rail(b,cord,t=>[(x-.002)*Math.cos(2*pi*t),(y-.002)*Math.sin(2*pi*t),h+dz],.002,64);
  }
  for(const s of signs)for(const j of signs){
    const x=s*.132,y=j*.211;
    turned(b,wood,x,y,.002,[[0,.009],[.018,.012],[.54,.018],[.56,.022],[.632,.022]],12);
    for(const t of [.006,.552,.569,.612])b.rod(cord,[x,y,t],[x,y,t+.006],t<.01?.014:.023,12);
  }
  // Square stepped foot and an open lyre. Radii follow the pleated
  // shade edges and blocked top opening at x 5890–6323 on the plate.
  const metal='silver';
  for(const [h,size] of [[0,.13],[.011,.12],[.019,.098]])b.box(metal,0,0,z+h,size,size,.012,1,.15);
  turned(b,metal,0,0,z,[[.028,.051],[.043,.043],[.056,.019],[.064,.012],[.083,.019],[.1,.011],[.166,.007],[.172,.018],[.181,.016],[.187,.006]],24);
  for(const s of signs){
    rail(b,metal,t=>[0,s*(.047*Math.sin(t*2.59)+.017*t),z+.17+.116*t**1.55],.0055);
    for(let i=0;i<6;i++)oval(b,metal,.026*Math.cos(i*pi/3),.026*Math.sin(i*pi/3),z+.048,.011,.009,.009,7);
  }
  turned(b,metal,0,0,z,[[.212,.003],[.224,.017],[.255,.031],[.261,.036],[.275,.031],[.309,.026]],24);
  oval(b,'opal',0,0,z+.323,.029,.029,.043);
  rail(b,'dark',t=>[-.033*Math.sin(pi*t),.136*t*t,z+.22*(1-t)**2+.003],.0035);
  pleats(b,0,0,z+.245,.099,.054,.133,56);
}

// The arms sweep continuously round a hollow back. The cross section
// is taller at the crest than beside the seat.
export function bowedChair(b,side,figured=false){
  const seatCover=figured?'damask':'silkSeat';
  const radius=side?.202:.249,root=side?.18:.181;
  for(const s of signs)for(const j of signs){
    const x=s*root,y=j*(side?root:.151);
    const leg=t=>[x*(1+.063*(1-t)),y+j*(j===1?.025:side?.049:.064)*(1-t)**2,.006+.379*t];
    const edge=t=>{
      const [a,c,z]=leg(t),r=.011+.008*t;
      return [[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v])=>[a+r*u,c+r*v,z]);
    };
    for(let i=0;i<12;i++)b.loft(wood,edge(i/12),edge((i+1)/12));
    for(const z of [.293,.315])b.box(wood,x,y,z,.043,.044,.004);
  }
  if(side){
    cushion(b,wood,0,0,.331,.432,.425,.066);
    fittedSeat(b,'silkSeat',{half:.213,rear:-.213,front:.213,z:.397,h:.071,
      corner:{inner:root-.017,forward:-root+.017}});
    for(const s of signs){
      // Keep the flat faces parallel to the seat rails as the upright
      // rakes in two directions. A rotated beam exposes a diagonal corner.
      const section=(x,y,z)=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v])=>[s*x+.016*u,y+.016*v,z]);
      const foot=section(root,-root,.385),head=section(.201,-.225,.971);
      b.loft(wood,foot,head,1,[0,0,1]);
      b.face(wood,head);
      b.beam(wood,[s*.088,-.214,.574],[-s*.088,-.225,.921],.017,.021);
      b.beam(wood,[s*.088,-.214,.574],[s*.088,-.225,.921],.015,.017);
    }
    for(const z of [.561,.948,.76])b.box(wood,0,z>.8?-.224:-.214,z-.015,z===.76?.18:.421,.034,z===.76?.012:.037);
    b.rod(wood,[0,-.24,.76],[0,-.197,.76],.03,12,.027,1,true);
    return;
  }
  const arc=(t,h,r=radius)=>[r*Math.cos(pi*t),-.011-r*Math.sin(pi*t),h+.023*Math.sin(pi*t)];
  const seat=(h,r)=>points(48,t=>[r*Math.cos(2*pi*t),r*Math.sin(2*pi*t),h]).slice(0,48);
  for(const [key,h,z,a,d] of [[wood,.329,.388,.247,.249],[seatCover,.388,.453,.249,.251],[seatCover,.453,.482,.251,.221]]){
    b.loft(key,seat(h,a),seat(z,d));b.face(key,seat(z,d));
  }
  for(const h of [.394,.456])rail(b,cord,t=>[.25*Math.cos(2*pi*t),.25*Math.sin(2*pi*t),h],.0021,48);
  const section=t=>[[.232,.745],[.264,.745],[.264,.793],[.232,.793]].map(([r,h])=>arc(t,h,r));
  for(let i=0;i<40;i++)b.loft(wood,section(i/40),section((i+1)/40));
  for(const t of [.247,.5,.753])b.beam(wood,arc(t,.413,.208),arc(t,.78),.052,.019);
  if(figured){
    // H1726 has a lower gallery and two broad curved splats.
    for(const t of [.247,.753]){
      const [x,y,z]=arc(t,.614);
      oval(b,wood,x,y,z,.047,.025,.08,10);
    }
    for(let i=0;i<40;i++)b.beam(wood,arc(i/40,.668),arc((i+1)/40,.668),.017,.022);
  }
  for(const s of signs){
    // Level arm, then a bowed support returning to the leg.
    const at=t=>{
      const k=Math.max(0,(t-.35)/.65);
      return [s*(.248-.079*k**1.34),.002+.169*(1-(1-t)**2)-.052*Math.sin(pi*k)**2-.013*(1-t),.768-.402*k**1.06];
    };
    const arm=t=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v])=>{
      const [x,y,z]=at(t),q=at(t+.0001),a=Math.atan2(z-q[2],q[1]-y);
      return [x+u*.012,y+v*.023*Math.sin(a),z+v*.023*Math.cos(a)];
    });
    for(let j=0;j<32;j++)b.loft(wood,arm(j/32),arm((j+1)/32));
    rail(b,wood,t=>arm(t)[s>0?2:3],.0035,32);
  }
}
function lounge(b,w){
  for(const s of signs)for(const j of signs)
    turned(b,wood,s*.718,j*.233,.005,[[0,.018],[.043,.021],[.26,.029],[.306,.034]],12);
  cushion(b,wood,0,0,.265,w,.575,.089);
  cushion(b,'silkSeat',0,.015,.346,w-.053,.551,.142);
  cushion(b,'silkSeat',0,-.22,.426,w-.045,.144,.401);
  for(const s of signs){
    cushion(b,'silkSeat',s*.739,0,.397,.147,.572,.32,.061);
    b.rod(wood,[s*.713,-.25,.737],[s*.713,.279,.737],.034,12,.038,1,true);
    b.box(wood,s*.714,.253,.347,.059,.051,.391);
    looseCushion(b,s<0?'silkQuilt':'silkCurtain',s);
  }
}
export function silkPiece(b,kind,w,d){
  if(kind==='bedstead'||kind==='bed')silkBed(b,w,d,kind==='bedstead');
  else if(kind==='salonStand')stand(b);
  else if(kind==='salonChair'||kind==='suiteSideChair')bowedChair(b,kind==='suiteSideChair');
  else if(kind==='suiteSofa')lounge(b,w);
  else return false;
  return true;
}
