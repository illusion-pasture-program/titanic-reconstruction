import {turned} from './cabinetry.js';
import {raise} from './batch.js';
import {height} from './structure.js';
import {inside} from '../ship/partitions.js';
const signs=[-1,1];

function crate(b,x,y,z,w,d,h,wood='teak'){
  b.box('dark',x,y,z+.03,w-.055,d-.047,h-.055);
  b.box(wood,x,y,z+h-.032,w-.034,d-.027,.032);
  for(const s of signs){
    for(const k of signs){
      b.box('oak',x+s*(w/2-.022),y+k*(d/2-.019),z,.043,.037,h);
      b.box('oak',x+s*w*.317,y,z+h-.019,.061,d,.019);
    }
    for(let i=0;i<4;i++){
      b.box(wood,x,y+s*(d/2-.014),z+i*h/4,w-.054,.027,h*.236,.85+i*.046);
      b.box(wood,x+s*(w/2-.016),y,z+i*h/4,.028,d-.074,h*.236);
    }
    b.rod('ink',[x,y+s*(d/2-.007),z+h*.624],[x,y+s*d/2,z+h*.624],h*.082,12,h*.082,1,true);
  }
}
function vat(b,x,y,z,h,r,k='oak'){
  turned(b,k,x,y,z,[[0,r*.85],[h*.36,r],[h*.66,r],[h,r*.86],[h,0]],18);
  for(const [at,w] of [[.042,.89],[.215,.96],[.734,.996],[.926,.92]])
    turned(b,'iron',x,y,z,[[at*h,r*w],[(at+.049)*h,r*w]],18);
}
function workbench(b,w,d,lathe){
  for(const s of signs){
    const x=(w/2-.237)*s;
    b.box(lathe?'iron':'walnut',x,0,0,.195,d-.131,.837);
    b.box('gunmetal',x,0,0,.293,d-.034,.048);
  }
  b.box(lathe?'gunmetal':'oak',0,0,.757,w,d-.047,.086);
  if(!lathe){
    b.box('teak',0,-.319,.843,w-.077,.073,.914);
    b.box('dark',0,-.229,.945,w-.092,.052,.073);
    for(let i=0;i<12;i++){
      const x=(i-5.5)*.126,z=1.375+Math.cos(i)*.131;
      b.rod(i<6?'walnut':'iron',[x,-.226,.893],[x,-.226,z],.024,7,.017);
      if(i<6)b.box('gunmetal',x,-.227,z-.035,.09,.053,.053);
      else b.rod('silver',[x,-.231,z],[x,-.208,z],.047,10,.047,1,true);
    }
    b.box('iron',.54,.194,.844,.14,.192,.196);
    b.box('steel',.543,.19,1.027,.167,.234,.031);
    b.rod('silver',[.54,.194,.939],[.54,.369,.939],.027,8);
    b.rod('brass',[.54,.354,.851],[.54,.354,1.134],.012,8);
    return;
  }
  b.box('green',0,0,.845,w-.05,.438,.142);
  const shaft=(k,l,u,y,z,r)=>b.rod(k,[l,y,z],[u,y,z],r,16,r,1,true);
  for(const s of signs)shaft('silver',-1.204,1.204,s*.188,.994,.031);
  shaft('brass',-1.188,1.188,.238,.858,.019);
  for(const x of [-.971,.846]){
    b.box('green',x,0,.926,.293,.469,.303);
    shaft('gunmetal',x-.156,x+.166,0,1.223,.165);
  }
  shaft('iron',-1.136,.996,0,1.219,.046);
  for(let i=0;i<3;i++)shaft('copper',-1.196+i*.089,-1.108+i*.089,0,1.22,.213-i*.041);
  shaft('silver',-.837,-.717,0,1.218,.142);
  b.box('green',.114,.048,.91,.346,.611,.13);
  b.box('iron',.138,.077,1.035,.202,.185,.16);
  for(const x of [.061,.744]){
    const t=i=>[x+.099*Math.cos(i*Math.PI/8),.419,.898+.099*Math.sin(i*Math.PI/8)];
    b.rod('brass',[x,0,.898],[x,.439,.898],.029,8,.024,1,true);
    for(let i=0;i<16;i++){
      b.rod('iron',t(i),t(i+1),.011,6);
      if(i%4===0)b.rod('brass',[x,.419,.898],t(i),.009,5);
    }
  }
}

export function storePiece(b,k,w,d,h){
  if(k==='strongbox'){
    b.box('iron',0,-.028,.021,w-.06,d-.08,h-.068);
    b.box('gunmetal',0,.274,.152,w-.142,.059,h-.297);
    for(const s of signs){
      b.box('iron',0,0,s<0?0:h-.071,w,d-.042,.071);
      b.rod('brass',[.333,.296,h*.5+s*.443],[.333,.296,h*.5+s*.443+.091],.035,10,.035,1,true);
    }
    b.rod('brass',[.09,.302,.858],[.09,.33,.858],.074,16,.068,1,true);
    b.rod('iron',[.09,.33,.858],[.09,.337,.858],.051,16,.05,1,true);
    b.rod('brass',[-.236,.317,.538],[-.236,.317,.723],.017,8);
    for(const z of [.538,.723])b.rod('brass',[-.236,.285,z],[-.236,.317,z],.014,6);
  }else if(k==='bottles'){
    b.box('dark',0,-.236,.108,w-.018,.034,h-.137);
    for(const s of signs)b.box('teak',s*.713,0,0,.049,d,h);
    for(let i=0;i<=4;i++){
      const z=.045+i*.438;
      b.box('oak',0,0,z,w,d,.038);
      if(i===4)continue;
      b.box('brass',0,.238,z+.163,w-.062,.021,.022);
      for(let j=0;j<9;j++){
        const x=(j-4)*.151;
        const start=z+.039;
        turned(b,i%3?'green':'morocco',x,.067,start,[[0,.059],[.233,.059],[.274,.032],[.286,.021],[.358,.021]],8);
        turned(b,i%2?'canvas':'cream',x,.067,start,[[.076,.061],[.188,.061]],8);
        turned(b,i===2?'brass':'velvet',x,.067,start,[[.302,.022],[.343,.026],[.37,.025],[.37,0]],8);
      }
    }
  }else if(k==='cable'){
    for(let i=0;i<7;i++)for(let j=0;j<7;j++){
      const z=.034+i*.087,x=(j-3)*.156;
      const pt=k=>[x+.116*Math.cos(k*Math.PI/5),.213*Math.sin(i+j*2)+.047*(j%2?0:Math.sin(k*Math.PI/5)),z+.048*(j%2?Math.sin(k*Math.PI/5):0)+.049];
      for(let n=0;n<10;n++)b.rod('iron',pt(n),pt(n+1),.022,5);
    }
  }else if(k==='luggage'){
    for(const [i,x,z,a,c,t] of [[0,0,0,1.222,.627,.618],[1,-.081,.618,.968,.581,.311],[2,.067,.929,.738,.482,.23]]){
      const cover=['morocco','leather','canvas'][i];
      b.box(cover,x,0,z+.008,a,c,t-.019);
      b.box('dark',x,0,z+t*.704,a+.005,c+.012,.014);
      for(const s of signs){
        b.box('leather',x+s*a*.318,0,z+.004,.047,c+.018,t-.008);
        for(const side of signs){
          const l=x+s*(a/2-.019),y=side*c*.5;
          for(const o of [.006,t-.044])b.box('brass',l,y,z+o,.05,.019,.038);
          b.box('brass',x+s*a*.318,y,z+t*.707-.028,.051,.027,.057);
        }
        b.box('brass',x,s*(c/2+.013),z+t*.33,.172,.031,.042);
      }
      b.box('linen',x+a*.19,c/2+.002,z+t*.399,.112,.004,.071);
    }
  }else if(k==='mailbags'){
    for(const s of signs){
      const x=s*.286,y=-s*.065,scale=s===1?.842:1;
      turned(b,'canvas',x,y,0,[[0,.218],[.18,.251],[.463,.262],[.825,.22],[.935,.079],[1.088,.143],[1.119,.078],[1.09,0]]
        .map(([z,r])=>[z*scale,r]),11);
      for(const z of [.918,.942])turned(b,'rope',x,y,0,[[z*scale,.103],[(z+.023)*scale,.103]],12);
      b.rod('rope',[x,y+.085,.934*scale],[x+.052,y+.229,.776*scale],.007,6);
      b.box('cream',x+.06,y+.244,.697*scale,.118,.011,.115);
    }
  }else if(k==='sorting'){
    b.box('oak',0,0,.859,w,d,.06);
    b.box('dark',0,-.33,.91,w-.033,.029,h-.932);
    for(const s of signs){
      b.box('teak',s*.867,0,0,.066,d-.047,.86);
      b.box('oak',s*.899,-.15,.917,.037,.421,h-.917);
    }
    for(let i=0;i<=5;i++){
      const z=.939+i*.196;
      b.box('teak',0,-.151,z,w-.052,.413,.024);
      for(let j=0;j<7;j++){
        const x=(j-3)*.252;
        if(j!==0&&i<5)b.box('oak',x-.126,-.174,z,.015,.336,.215);
        if(i===5)continue;
        b.box('brass',x,.057,z,.081,.012,.024);
        const n=(i*29+j*17)%5;
        for(let m=0;m<n;m++)b.box(m%3?'linen':'cream',x+.016*Math.sin(i+m),-.091,z+.025+.023*m,
          .185,.254,.021,.765+.212*Math.sin(i+j+m));
      }
    }
    b.box('linen',.043,.193,.92,.223,.147,.044);
    b.box('rope',.043,.193,.954,.008,.15,.014);
    b.box('ink',.253,.22,.919,.039,.039,.066);
  }else if(k==='boxes'){
    crate(b,0,0,0,1.129,.707,.429);
    for(const s of signs)crate(b,s*.278,0,.43,.54,.674,.483,'pine');
  }else if(k==='produce'){
    for(const i of signs)for(const j of signs)b.box('oak',i*.72,j*.286,0,.052,.057,h);
    for(let i=0;i<4;i++){
      const z=.206+i*.344;
      b.box('teak',0,0,z-.035,w,d,.035);
      for(const s of signs)b.box('walnut',0,s*.301,z,w,.036,.087);
      for(let j=0;j<10;j++)for(let a=0;a<3;a++){
        const x=(j-4.5)*.133,y=(a-1)*.16;
        const mat=['mast','leaf','red','gold'][(i+(j>5?1:0))%4];
        b.rod(mat,[x,y,z+.008],[x,y,z+.077],.037,7,.067);
        b.rod(mat,[x,y,z+.077],[x,y,z+.136],.067,7,.029,1,true);
      }
    }
  }else if(k==='provisions'){
    for(const i of signs)for(const j of signs)b.box('oak',i*.804,j*.262,0,.049,.052,h);
    for(let i=0;i<4;i++){
      const z=.099+i*.429;
      b.box('teak',0,0,z-.029,w,d,.043);
      if(i===1||i===3){
        for(const s of signs)crate(b,s*.387,0,z+.014,.721,.459,.339);
      }else for(let j=-3;j<=3;j++){
        const x=.22*j;
        if(i===2)turned(b,j%2?'green':'ink',x,.027,z+.014,[[0,.072],[.209,.072],[.25,.032],[.354,.032],[.356,0]],8);
        else vat(b,x,0,z+.014,.312,.093,'paint');
      }
    }
  }else if(k==='sacks'){
    for(let j=0;j<2;j++)for(let i=-1;i<=1;i++){
      const x=i*.389,y=.15*j-.078;
      turned(b,'canvas',x,y,j*.396,[[0,.116],[.034,.164],[.119,.19],[.285,.188],[.35,.138],[.391,.044],[.392,.082],[.438,.074],[.446,0]],10,1.467);
      b.rod('rope',[x,y,j*.398+.377],[x,y,j*.398+.401],.069,8,.061);
    }
  }else if(k==='hanging'){
    for(const i of signs){
      b.rod('gunmetal',[.859*i,0,0],[.859*i,0,1.83],.032);
      b.box('iron',.859*i,0,0,.096,.685,.05);
    }
    b.rod('steel',[-.909,0,1.803],[.909,0,1.803],.039);
    for(let i=-2;i<=2;i++){
      const x=i*.316,y=.038*Math.sin(i);
      b.rod('iron',[x,0,1.805],[x,y,1.452],.014,6);
      turned(b,'linen',x,y,0,[[.214,.017],[.338,.114],[.889,.148],[1.205,.126],[1.519,.067],[1.605,.027],[1.645,.047],[1.676,0]],12,1.55);
      for(const z of [.414,1.289,1.595])b.rod('rope',[x-.019,y-.231,z],[x+.019,y+.231,z],.009,6);
    }
  }else if(k==='tubs'){
    for(const s of signs)vat(b,s*.313,0,0,1.124,.287);
  }else if(k==='tools'||k==='lathe')workbench(b,w,d,k==='lathe');
  else if(k==='oilCell'||k==='iceCans'){
    const oil=k==='oilCell';
    b.box(oil?'green':'steel',0,0,.049,w-.044,d-.044,h-.204);
    for(const z of [.042,h*.49,h-.184]){
      b.box('gunmetal',0,0,z,w,d,.048);
      for(let i=-4;i<=4;i++)b.rod('brass',[i*w/10,d/2-.03,z+.022],[i*w/10,d/2,z+.022],.011,6,.011,1,true);
    }
    if(oil){
      turned(b,'iron',0,0,h-.149,[[0,.236],[.071,.237],[.072,.256],[.091,.256],[.093,0]],20);
      for(const s of signs)b.rod('copper',[.386*s,.244,h-.167],[.386*s,.244,h-.006],.062);
      b.box('brass',0,.429,.973,.323,.031,.112);
    }else{
      for(let i=0;i<6;i++)for(const s of signs){
        const x=(i-2.5)*.259;
        b.box('silver',x,s*.219,h-.144,.21,.387,.093);
        b.rod('iron',[x-.067,s*.218,h-.031],[x+.067,s*.218,h-.031],.015);
      }
    }
  }else return false;
  return true;
}

// Galvanized brine loops in the cold chambers. Pitch and distribution
// are illustrative. The short turn at either end stays inside the room.
export function coldPipes(b,m,r){
  if(!r.cold)return;
  const n=Math.floor(r.h/.23);
  for(let j=0;j<n;j+=2){
    const y=r.lo+.12+j*.23;
    const pass=x=>inside([x,y],r.ring)&&inside([x,y+.174],r.ring);
    let l=r.a+.165,u=r.b-.165;
    while(l<u&&!pass(l))l+=.12;
    while(u>l&&!pass(u))u-=.12;
    if(u-l<.349)continue;
    if(Array.from({length:16},(_,i)=>l+(u-l)*i/15).some(x=>!pass(x)))continue;
    const v=(x,y)=>[x,y,height(m,r.top,x,y)-.218];
    const p=v(l,y),q=v(u,y),c=v(l,y+.174),d=v(u,y+.174);
    for(const [a,t] of [[p,q],[c,d],[q,d]]){
      b.rod('steel',a,t,.027,7);
      b.rod('gunmetal',a,raise(a,.126),.034,7);
    }
  }
}
