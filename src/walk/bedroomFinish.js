import {panelledSuite,paleCeiling,dutchCeiling} from './suiteCeiling.js';
import {oakRoom,oakSuite} from '../ship/suiteBedrooms.js';
import {oakLining,readingPair,periodLining} from './suiteJoinery.js';
import {foldedPocket,pocketPins,railPocket} from './bedroomPieces.js';
import {cabinLining} from './stateroom.js';
import {silkLining,silkRoom} from './silkJoinery.js';
import {ceilingAt} from './joinery.js';
import {length} from '../ship/partitions.js';
import {roundRail} from './curves.js';
import {oval} from './cabinetry.js';

// The common feature is the size and disposition of the furniture.
// Identified rooms keep their own schemes. The other suites use an inferred lining.
export function scheme(r){
  const k=r.photoFit?.finish??(r.photoFit?'suite':null);
  if(!k&&!r.browne)return null;
  const timber=['dutch','oak','oakPanel'].includes(k)||r.browne;
  const wood=r.browne||k==='suite'?'walnut':timber?'oak':k==='figured'?'walnut':'white';
  const fabric=r.browne?'enamel':k==='dutch'?'claret':timber?'chestnut':
    k==='suite'?'suiteGround':k==='canopy'?'silkPaper':k==='garlands'?'swagSilk':'pearl';
  return {k,timber,wood,fabric,rail:r.browne?.932:oakRoom(k)?oakSuite.dado:timber?1.284:.679};
}

export function bedroomLining(b,r,w,p){
  const {k,wood,fabric,rail,timber}=scheme(r),o=w.opening;
  const l=length(w.p,w.q);
  if(l<.027)return;
  // Keep the visible sill and drapery at glazed openings. Bedrooms
  // without a recorded scheme use only the common joinery courses.
  if(k==='suite'&&o?.type==='window')return cabinLining(b,w,p);
  if(k==='canopy')return silkLining(b,r,w,p,l);
  if(k==='garlands'||k==='dutch'){
    const {s,inner}=r.photoFit;
    const roomWall=Math.min(s*w.p[1],s*w.q[1])>=inner-.001;
    const headWall=w.axis==='Y'&&Math.abs(w.p[0]-r.a)<.001&&Math.abs(w.p[1]*s-inner)<.001;
    const bedWall=w.axis==='X'&&Math.abs(w.p[1]*s-inner)<.001&&Math.abs(w.p[0]-r.a)<.001;
    const benchWall=w.axis==='Y'&&Math.abs(w.p[0]-r.a)<.001&&Math.abs(w.q[1]*s-r.photoFit.outer)<.001;
    return periodLining(b,p,l,o,k==='dutch',roomWall,headWall,bedWall,benchWall);
  }
  if(oakRoom(k))return oakLining(b,p,l,o);
  const bar=(z,key=wood,depth=.065,h=.047,off=.038)=>b.beam(key,p(0,z,off),p(1,z,off),depth,h);
  const rect=(u,v,z,h,d=.03,t=.027,key=wood)=>{
    for(const x of [u,v])b.beam(key,p(x,z,d),p(x,h,d),t,.021);
    for(const y of [z,h])b.beam(key,p(u,y,d),p(v,y,d),.021,t);
  };
  const face=(key,z,h,repeat)=>{
    const pts=[p(0,z,.021),p(1,z,.021),p(1,h,.021),p(0,h,.021)];
    const uv=repeat?[[0,0],[repeat,0],[repeat,1],[0,1]]:null;
    b.face(key,pts,k==='figured'&&key===fabric?.58:1,uv,null,[0,0,1]);
  };
  for(const [z,h,d] of [[-.059,.106,.087],[-.146,.075,.114],[-.199,.031,.084]])
    bar(z,k==='suite'&&z===-.199?'walnut':'cream',d,h);
  if(o){
    if(r.browne&&o.type==='door'){
      // The reflected entrance in st0375 has pale jambs and a
      // recessed panel between the lintel and cornice.
      const h=o.height+o.sill;
      face('white',h,-.009);
      rect(.068,.932,h+.086,-.247,.042,.027,'white');
      bar(h+.028,'white',.081,.063);
      for(const t of [0,1])b.beam('white',p(t,.072,.044),p(t,-.164,.044),.073,.091);
      return;
    }
    face(wood,o.sill+o.height,-.009);
    for(const t of [0,1])b.beam(wood,p(t,.072,.042),p(t,-.164,.042),.067,.108);
    if(o.type==='door'){
      if(k==='suite'){
        const z=o.sill+o.height;
        bar(z+.042,wood,.061,.075,.056);
        bar(z+.083,'cream',.073,.014,.064);
        bar(z+.109,wood,.077,.025,.068);
      }
      return;
    }
    face(wood,.008,o.sill);
    bar(o.sill,wood,.129,.069);
  }else{
    // Four narrower wall bays project behind the chair in H1728.
    const seenThrough=k==='figured'&&w.axis==='X'&&Math.abs(w.p[1]*r.photoFit.s-r.photoFit.inner)<.001&&Math.abs(w.p[0]-r.a)<.001;
    const n=r.browne?Math.max(1,Math.round(l/.59)):seenThrough?4:Math.max(1,Math.round(l/(timber?.415:.752)));
    face(wood,.005,rail);
    face(r.browne?'white':fabric,rail,-.144);
    bar(rail,wood,.093,.064);
    bar(rail-.05,wood,.071,.031);
    if(l/n>.21)for(let j=0;j<n;j++){
      const a=j/n,c=(j+1)/n,u=a+.044/l,v=c-.044/l;
      if(timber){
        for(const [z,h] of r.browne?[[.17,rail-.088]]:[[.157,.916],[.996,1.167]]){
          rect(u,v,z,h,.039,.034);
          rect(u+.016/l,v-.016/l,z+.031,h-.029,.051,.012,'walnut');
        }
        b.beam(wood,p(a,.051,.034),p(a,rail,.034),.046,.049);
        if(r.browne){
          rect(u,v,rail+.071,-.264,.033,.018,'white');
          rect(u+.012/l,v-.012/l,rail+.084,-.277,.035,.007,'cream');
          b.beam('white',p(a,rail,.042),p(a,-.206,.042),.068,.061);
        }else{
          if(k!=='dutch'&&j%2===0)b.beam('mahogany',p(a,rail,.044),p(a,-.206,.044),.035,.036);
        }
      }else{
        rect(u,v,.159,rail-.116,.041,.032);
        const frame=k==='figured'?.073:.052;
        b.beam(wood,p(a,rail,.038),p(a,-.187,.038),frame,.052);
        rect(u,v,rail+.061,seenThrough?-.407:-.292,.038,.019);
        const high=seenThrough?-.407:-.313;
        for(const [i,f] of [[u,1],[v,-1]]){
          if(k==='figured'){
            // The pair of curved shoulders under the head rail is
            // visible through the open connecting door in H1728.
            const corner=p(i,high,.048);
            const edge=t=>p(i+f*Math.min(.145/l,(v-u)/2)*(1-Math.cos(t)),high-.112*(1-Math.sin(t)),.048);
            for(let j=0;j<12;j++){
              const a=edge(j*Math.PI/24),c=edge((j+1)*Math.PI/24);
              b.face(wood,[corner,a,c]);
              b.beam(wood,a,c,.024,.023);
            }
          }else if(k==='suite'){
            // Restrained stepped fillets, no room-specific ornament.
            b.beam('cream',p(i,rail+.062,.051),p(i,high,.051),.007,.007);
          }else b.beam(wood,p(i,high-.094,.036),p(i+.089*f/l,high,.036),.033,.027);
          if(k!=='suite')b.beam(wood,p(i,rail+.152,.036),p(i+.089*f/l,rail+.061,.036),.032,.021);
        }
      }
    }
  }
  bar(.081,wood,.078,.133);
}

function sconce(b,x,y,z,shade){
  b.rod('brass',[x-.049,y,z],[x+.013,y,z],.061,16,.037,1,true);
  oval(b,'brass',x,y,z-.239,.023,.023,.031);
  b.rod('brass',[x,y,z-.241],[x,y,z+.083],.019,10,.012);
  for(const s of [-1,1]){
    b.rod('brass',[x,y,z-.071],[x+.128,y+.084*s,z-.052],.008);
    b.rod('brass',[x+.128,y+.084*s,z-.052],[x+.128,y+.084*s,z+.037],.012);
    b.rod(shade,[x+.128,y+.084*s,z+.004],[x+.128,y+.084*s,z+.095],.068,12,.031,1,true);
    oval(b,'opal',x+.128,y+.084*s,z+.016,.038,.038,.044,10);
  }
}

function garlandLamp(b,bed,side){
  const x=bed.x-bed.length/2,y=bed.y+side*bed.breadth*.27,z=bed.z+1.928;
  b.rod('brass',[x-.047,y,z],[x+.085,y,z],.047,16,.027);
  b.rod('brass',[x,y,z-.248],[x,y,z+.112],.009);
  for(const [offset,r] of [[-.245,.012],[-.212,.021],[-.181,.015],[.112,.018]])
    oval(b,'brass',x,y,z+offset,r,r,r*1.4);
  for(const s of [-1,1]){
    const path=Array.from({length:17},(_,i)=>[x+.066+.12*i/16,y+s*.092*i/16,z+.049*Math.sin(Math.PI*i/16)-.071*i/16]);
    roundRail(b,'brass',path,.009,8);
    const [a,c,h]=path.at(-1);
    b.rod('brass',[a,c,h-.027],[a,c,h+.021],.026,12,.012);
    b.rod('shadeSilk',[a,c,h-.157],[a,c,h-.025],.091,24,.036,1,true);
    b.rod('nickel',[a,c,h-.16],[a,c,h-.154],.092,32,.09);
    oval(b,'opal',a,c,h-.122,.042,.042,.039);
  }
}
export function bedroomDetails(b,up,m,r){
  const {wood,k}=scheme(r);
  const bed=r.furnishings.find(q=>q.kind==='bedstead');
  if(bed){
    const {s}=r.photoFit;
    if(oakRoom(k))readingPair(b,bed);
    else if(k==='garlands')garlandLamp(b,bed,s);
    else if(k!=='dutch'&&k!=='canopy'&&k!=='suite')sconce(b,r.a+.056,bed.y,bed.z+1.712,'opal');
    if(k==='dutch'){
      const x=bed.x-.162,y=s*(r.photoFit.inner+.045),h=bed.z+1.646;
      b.rod('brass',[x,y,h-.187],[x,y+s*.142,h-.14],.012);
      b.rod('brass',[x,y+s*.142,h-.14],[x,y+s*.142,h+.012],.013);
      b.rod('linen',[x,y+s*.142,h-.028],[x,y+s*.142,h+.085],.081,16,.041,1,true);
      oval(b,'opal',x,y+s*.142,h-.016,.041,.041,.053);
    }
    const sofa=r.furnishings.find(q=>q.kind==='suiteSofa');
    if(k==='canopy')return silkRoom(b,up,r,(x,y,h)=>[x,y,ceilingAt(m,r,x,y)-h],sofa,bed);
    if(sofa&&['dutch','figured'].includes(k))sconce(b,r.a+.063,sofa.y,sofa.z+1.756,'opal');
  }
  if(r.browne){
    // St0375 crops through a flared shade directly above the mirror.
    // Arm, suspension height and the opposite hand are reconstructed.
    const table=r.furnishings.find(q=>q.kind==='toiletTable');
    const x=table.x-.223,y=table.y+.033*r.browne.s,z=table.z+1.887;
    b.rod('brass',[r.a+.017,y,z+.151],[r.a+.077,y,z+.151],.049,12,.022,1,true);
    b.rod('brass',[r.a+.075,y,z+.151],[x,y,z+.151],.01,9);
    b.rod('brass',[x,y,z+.151],[x,y,z+.091],.016,10);
    const rim=a=>[x+.081*Math.cos(a),y+.081*Math.sin(a),z-.008+.006*Math.cos(10*a)];
    for(let j=0;j<60;j++){
      const a=j*Math.PI/30,c=(j+1)*Math.PI/30;
      const cap=t=>[x+.032*Math.cos(t),y+.032*Math.sin(t),z+.097];
      b.face('green',[rim(a),rim(c),cap(c),cap(a)]);
    }
    oval(b,'opal',x,y,z+.014,.041,.041,.036);
    // The supply and small plates sit between the glass and headpost.
    const h=y-r.browne.s*.516;
    for(const level of [1.015,1.296])
      b.rod('white',[r.a+.018,h,table.z+level],[r.a+.08,h,table.z+level],.037,12,.027,.85,true);
  }
  const a=r.a+.081,c=r.browne?r.browne.end-.04:r.b-.081;
  const low=r.browne?r.lo+.082:r.photoFit.s>0?r.photoFit.inner+.066:r.lo+.071;
  const high=r.browne?r.hi-.082:r.photoFit.s<0?-r.photoFit.inner-.066:r.hi-.071;
  const at=(x,y,h)=>[x,y,ceilingAt(m,r,x,y)-h];
  if(oakRoom(k)){
    panelledSuite(up,r,at);
    // The narrow access leg has a separate ceiling panel and a globe
    // visible beyond the wardrobe in H1724.
    const {inner,s}=r.photoFit;
    const x0=r.ring.find(([x,y])=>x>r.a+.01&&Math.abs(y-s*inner)<.001)?.[0];
    if(x0!==undefined){
      const x=(x0+r.b)/2,y=s*(inner-.882);
      const [,,z]=at(x,y,.006);
      up.rod('brass',[x,y,z-.03],[x,y,z],.079,24,.095,1,true);
      oval(up,'opal',x,y,z-.096,.071,.071,.079,18);
      for(const u of [x0+.092,r.b-.092])up.beam('oak',at(u,s*inner,.049),at(u,s*(inner-1.73),.049),.052,.064);
      for(const v of [inner,inner-1.73])up.beam('oak',at(x0+.092,s*v,.049),at(r.b-.092,s*v,.049),.052,.064);
    }
    return;
  }
  if(k==='dutch')return dutchCeiling(up,r,at);
  if(k==='garlands')return paleCeiling(up,r,at);
  for(const [inset,d,w] of [[.201,.047,.119],[.304,.026,.059],[.356,.046,.024]]){
    const x=a+inset,u=c-inset,y=low+inset,v=high-inset;
    const bevel=.098;
    const corners=[[x,y+bevel],[x+bevel,y],[u-bevel,y],[u,y+bevel],
      [u,v-bevel],[u-bevel,v],[x+bevel,v],[x,v-bevel]];
    corners.forEach(([x,y],j)=>up.beam('cream',at(x,y,d),at(...corners[(j+1)%8],d),w,.056));
  }
}

// Screws and brackets bridge the setback of the bed to its parent
// partition. Avoid hundreds of individual meshes for the shared beds.
export function berthWall(b,r){
  for(const q of r.furnishings){
    if(!q.upper)continue;
    const {sign,reach,lift}=q.upper;
    const ux=Math.cos(q.angle),uy=Math.sin(q.angle);
    const point=(u,v,z)=>[q.x+u*ux+uy*sign*v,q.y+u*uy-ux*sign*v,q.z+z+.007];
    // The pocket, like the folded case, bears on the partition.
    const {x,z,setback}=foldedPocket(lift);
    for(const pin of pocketPins)
      b.rod('brass',point(x+pin,q.breadth/2-setback+.028,z),point(x+pin,reach-.014,z),.008,7);
    for(const x of [-.786,.786]){
      b.beam('walnut',point(x,reach-.031,1.235+lift),point(x,reach-.031,1.925+lift),.109,.044);
      for(const h of [1.272+lift,1.882+lift])b.beam('brass',point(x,.32,h),point(x,reach-.025,h),.097,.048);
    }
  }
  if(!r.single&&!r.tandem)return;
  if(r.tandem?.kind==='outer')return;
  const bed=r.furnishings.find(q=>q.kind==='bed'),{angle,x,y,z}=bed;
  const s=r.single?.toward??r.tandem.v,wall=s>0?r.lo:r.hi;
  // Two-bay luggage rack, two knees and an open wire pocket. The
  // lamps and their cords sit at the end nearest the dressing glass.
  const at=(u,v,h)=>[x+u*Math.cos(angle),wall+s*v,z+h];
  for(const x of [-.5,0,.5]){
    b.beam('walnut',at(x,.032,1.466),at(x,.22,1.587),.022,.027);
    b.beam('walnut',at(x,.039,1.404),at(x,.039,1.776),.028,.034);
    b.beam('walnut',at(x,.033,1.76),at(x,.283,1.76),.024,.026);
    b.beam('walnut',at(x,.273,1.602),at(x,.273,1.772),.025,.025);
  }
  b.beam('mahogany',at(-.52,.16,1.599),at(.52,.16,1.599),.26,.029);
  for(const h of [1.62,1.726,1.767])b.beam('walnut',at(-.52,.279,h),at(.52,.279,h),.018,.021);
  for(let j=0;j<15;j++)b.rod('brass',at((j-7)*.068,.28,1.618),at((j-7)*.068,.28,1.736),.004,5);
  railPocket(b,(u,v,h)=>at(u,.046+v,1.077+h));
  const base=at(-.942,.841,1.272),top=at(-.812,.841,1.322);
  b.rod('brass',at(-1.017,.841,1.272),base,.038,10);
  b.rod('brass',base,top,.013,9);
  b.rod('green',at(-.747,.841,1.213),top,.107,18,.037,1,true,true);
  oval(b,'opal',...at(-.741,.841,1.208),.043,.043,.045,9);
  for(const u of [-.02,.02]){
    const cord=t=>at(-.93+.024*Math.sin(2*Math.PI*t)+u,.841+.073*t,1.272-.311*t);
    for(let j=0;j<8;j++)b.rod('dark',cord(j/8),cord((j+1)/8),.003,5);
    oval(b,'brass',...cord(1),.012,.012,.019,8);
  }
}
