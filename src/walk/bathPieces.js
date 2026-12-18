import {cushion,turned} from './cabinetry.js';
import {polygon} from './batch.js';

const sides=[-1,1];
function electric(b,open){
  for(const i of sides){
    const x=.838*i;
    for(const s of sides){
      const y=s*.328;
      b.box('walnut',x,y,0,.062,.07,.792);
      b.box('gold',x,y,.067,.071,.074,.039);
      b.beam('walnut',[x,y,.183],[x,-y,.183],.034,.067);
      if(i===1)b.beam('walnut',[-x,y,.148],[x,y,.148],.038,.061);
    }
    b.box('walnut',0,.35*i,.397,1.751,.065,.372);
    for(const j of sides){
      b.box('dark',.42*j,.381*i,.447,.782,.026,.265);
      b.box('mahogany',.42*j,.396*i,.472,.736,.013,.214);
    }
  }
  b.box('oak',0,0,.743,1.784,.812,.059);
  b.box('linen',0,0,.798,1.733,.743,.074);
  b.beam('linen',[-.681,0,.866],[-.961,0,1.011],.516,.076);
  b.beam('walnut',[-.642,0,.809],[-.997,0,.989],.577,.053);
  if(open){
    b.box('walnut',0,-.39,.814,1.784,.082,.805);
    b.box('china',0,-.341,.858,1.684,.026,.697);
    b.box('dark',0,-.197,1.548,1.778,.519,.081);
    for(const x of [-.848,.848])b.box('mahogany',x,-.19,.86,.048,.492,.709);
    for(let i=-3;i<=3;i++)for(let j=0;j<3;j++){
      const x=i*.206,z=1.006+j*.187;
      b.rod('brass',[x,-.34,z],[x,-.275,z],.035,10,.029,1,true);
      b.rod('frosted',[x,-.283,z],[x,-.224,z],.032,10,.042);
      b.rod('china',[x,-.224,z],[x,-.189,z],.042,10,.016,1,true);
    }
  }else{
    const ring=(x,r)=>Array.from({length:25},(_,i)=>[x,r*Math.cos(i*Math.PI/24),.858+r*1.41*Math.sin(i*Math.PI/24)]);
    const l=ring(-.675,.397),r=ring(.86,.397);
    // The hood encloses a semi-cylinder above the couch.
    for(let i=1;i<l.length;i++)b.face('leather',[l[i-1],l[i],r[i],r[i-1]]);
    for(const [i,a] of [l,r].entries()){
      const inner=ring(a[0][0],i?.027:.211);
      for(let k=1;k<a.length;k++){
        b.face('walnut',[a[k-1],a[k],inner[k],inner[k-1]]);
        b.beam('brass',a[k-1],a[k],.013);
      }
    }
    for(const s of sides){
      b.box('brass',.167,.386*s,.904,.386,.045,.29);
      b.box('pane',.167,.412*s,.934,.328,.012,.238);
    }
  }
  for(const x of [-.58,.605])for(const s of open?[1]:sides){
    const y=.421*s;
    b.rod('iron',[x,y,.687],[x,y,1.173],.065,12,.063,1,true);
    b.rod('silver',[x,y,.709],[x,y,1.093],.057,10,.058,1,true);
    b.rod('brass',[x,y,1.077],[x,y,1.095],.067,10,.067);
  }
}

// Hinged teak panels in st0278. Keep the zig-zag and its hinges
// within the same rectangular envelope that reserves floor space.
function bathScreens(b,d,h){
  const point=(j,z)=>[j%2?.242:-.241,(d-.126)*(j/6-.5),z];
  for(let j=0;j<=6;j++){
    const [x,y]=point(j,0);
    turned(b,'walnut',x,y,.004,[[0,.036],[.087,.029],[.108,.043],
      [h-.111,.036],[h-.091,.049],[h-.027,.047]],10);
    for(const t of [.427,.586,1.142,1.679])b.rod('brass',point(j,t),point(j,t+.104),.041,10);
    if(j===6)continue;
    const rail=(z,w,t,k)=>b.beam(k,point(j,z),point(j+1,z),w,t);
    rail(.441,.038,.623,'walnut');rail(1.348,.035,1.083,'mahogany');
    for(const z of [.123,.728,.81,h-.075]){
      rail(z,.072,.064,'walnut');rail(z-.043,.062,.016,'oak');
    }
    const p=(t,z)=>{
      const a=point(j,z),c=point(j+1,z);
      return a.map((v,i)=>v+(c[i]-v)*t);
    };
    for(const u of [.099,.901])b.beam('walnut',p(u,.829),p(u,1.688),.052,.048);
    const arch=i=>p(.5+.402*Math.cos(Math.PI*i/12),1.68+.198*Math.sin(Math.PI*i/12));
    for(let i=0;i<12;i++)b.beam('walnut',arch(i),arch(i+1),.055,.047);
  }
}
function canvasChair(b){
  for(const s of sides){
    const x=.288*s;
    b.beam('walnut',[x,.342,.021],[x,-.41,.842],.036,.042);
    b.beam('walnut',[x,-.29,.021],[x,.364,.485],.041,.049);
    b.rod('brass',[x,.003,.232],[x*1.108,.003,.232],.027,8,.027,1,true);
    const pt=t=>[x,.291*Math.cos(t)+.043,.526+.081*Math.sin(t)-.043*Math.cos(t)];
    for(let i=0;i<16;i++)b.beam('walnut',pt(i*.239),pt((i+1)*.239),.06,.036);
    b.rod('walnut',[x,.202,.347],[x,.263,.545],.016);
    b.rod('walnut',[x,-.188,.57],[x,-.21,.466],.014);
  }
  for(const [y,z] of [[.363,.461],[-.408,.824],[-.284,.041]])
    b.rod('walnut',[-.29,y,z],[.29,y,z],.019,9);
  const cloth=(i,x)=>{
    const t=i/26;
    return [x,.371-.778*t,.471+.358*t-.33*Math.sin(t*Math.PI)+.009*(x/.265)**2];
  };
  for(let i=0;i<26;i++)for(const [a,c,k] of [[-.272,-.242,'canvas'],[-.242,-.221,'inlay'],
    [-.221,.221,i===2||i===23?'inlay':'canvas'],[.221,.242,'inlay'],[.242,.272,'canvas']])
      b.face(k,[cloth(i,a),cloth(i,c),cloth(i+1,c),cloth(i+1,a)]);
}
function turkishDivan(b,w,d){
  for(const s of sides)for(const j of sides){
    const x=s*(w/2-.06),y=j*(d/2-.052);
    turned(b,'walnut',x,y,0,[[0,.024],[.03,.032],[.051,.018],[.226,.029],[.257,.036],[.319,.036]],8);
    b.box('inlay',x,y,.227,.088,.094,.122);
  }
  b.box('inlay',0,0,.29,w-.012,d-.013,.14);
  b.box('walnut',0,0,.281,w,d,.026);
  b.box('rush',0,0,.415,w,d,.021);
  cushion(b,'damask',0,0,.437,w-.021,d-.03,.055,.019);
  for(const s of sides){
    b.box('inlay',0,s*(d*.5-.045),.489,w-.023,.051,.008);
    b.box('inlay',s*(w*.5-.045),0,.489,.051,d-.118,.008);
  }
  const x=-w/2+.152;
  b.rod('linen',[x,-d/2+.022,.539],[x,d/2-.022,.539],.065,18,.065,1,true,true);
  for(const s of sides)b.rod('canvas',[x,s*(d/2-.083),.539],[x,s*(d/2-.073),.539],.066,18);
}

export function bathPiece(b,kind,w,d,h){
  if(kind==='bathScreens')bathScreens(b,d,h);
  else if(kind==='cabinetClosed'||kind==='cabinetOpen')electric(b,kind==='cabinetOpen');
  else if(kind==='arabesque'){
    b.box('walnut',0,0,0,.149,.149,h);
    for(const s of sides){
      b.box('inlay',.075*s,0,.125,.004,.129,h-.164);
      b.box('inlay',0,.075*s,.125,.129,.004,h-.164);
    }
    for(const z of [.074,.135,h-.12,h-.067])b.box('gold',0,0,z,.156,.156,.021);
  }else if(kind==='damascus'){
    const disc=(z,r)=>polygon(0,0,z,r,r,8);
    b.loft('inlay',disc(.039,.191),disc(.491,.191));
    for(const [x,y] of disc(0,.191))b.rod('walnut',[x,y,0],[x,y,.536],.012,6);
    for(const [z,l,k,r] of [[.04,.021,'gold',.199],[.487,.021,'brass',.212],[.51,.044,'walnut',.236],[.554,.005,'inlay',.229]])
      b.prism(k,disc(z,r),l);
    b.rod('brass',[0,0,.556],[0,0,.563],.113,16,.119,1,true);
    b.rod('china',[0,0,.563],[0,0,.605],.033,10,.044,1,true);
  }else if(kind==='sling')canvasChair(b);
  else if(kind==='divan')turkishDivan(b,w,d);
  else if(['plinth','slats','pegSeat'].includes(kind)){
    const y=d/2-.061,x=w/2-.063,slat=kind==='slats'||kind==='pegSeat';
    const level=slat?h-.056:h-.127;
    for(const i of sides)for(const j of sides){
      b.box('walnut',i*x,j*y,0,.059,.063,level);
      b.box('brass',i*x,j*y,.061,.065,.068,.022);
    }
    b.box('walnut',0,0,level-.12,w-.043,d-.044,.12);
    if(slat){
      const n=Math.round(d/.063);
      for(let i=0;i<n;i++)b.box('oak',0,d*((i+.5)/n-.5),level,w,d/n-.006,.051);
    }else{
      b.box('china',0,0,level,w-.004,d-.004,.12);
      b.box('cream',0,0,level+.021,w,d,.027);
    }
  }else if(kind==='stall'){
    b.box('china',0,-.119,.231,.461,.062,.861);
    const bowl=(z,r)=>polygon(0,.002,z,r*1.471,r,12);
    b.loft('china',bowl(.316,.051),bowl(.593,.15));
    b.loft('china',bowl(.593,.15),bowl(.439,.117));
    b.rod('silver',[0,-.109,1.091],[0,-.109,1.289],.02);
    b.rod('silver',[0,0,0],[0,0,.38],.035);
  }else if(kind==='radiator'){
    for(let i=-6;i<=6;i++){
      const x=.107*i;
      b.box('paint',x,0,.107,.063,.327,1.431);
      b.rod('silver',[x,-.173,.174],[x,.173,.174],.037);
    }
    for(const z of [.18,1.453])b.rod('copper',[-.737,0,z],[.737,0,z],.052,10,.047,1,true);
    for(const x of [-.606,.606])b.box('gunmetal',x,0,0,.062,.406,.15);
  }else if(kind==='bubbler'){
    b.box('ivory',0,-.093,0,w,.133,h);
    b.box('faience',0,-.012,.83,w-.102,.057,.944);
    b.box('china',0,.015,.847,.383,.021,.772);
    b.rod('gold',[0,.02,1.171],[0,.112,1.171],.042,12,.026,1,true);
    b.rod('brass',[0,.109,1.171],[0,.109,1.103],.021,10,.016);
    const bowl=(z,k)=>polygon(0,.038,z,k*1.45,k,16);
    b.loft('china',bowl(.71,.044),bowl(.887,.131));
    b.loft('china',bowl(.887,.131),bowl(.862,.113));
    b.face('silver',bowl(.862,.113));
    b.box('cream',0,.011,0,.178,.072,.745);
  }else return false;
  return true;
}
