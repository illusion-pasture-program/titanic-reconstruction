import {pleats,looseCushion,gathered} from './textiles.js';
import {chairs,ovalTop,bedRails,standTop} from '../ship/photoSuite.js';
import {browneGlassTilt,highHinge,oakRoom,oakSuite} from '../ship/suiteBedrooms.js';
import {roundRail} from './curves.js';
import {cushion,oval,turned} from './cabinetry.js';
import {bedding,firstBed} from './stateroom.js';

const signs=[-1,1],pi=Math.PI;
export const toiletMirror={width:.469,height:.657,y:-.163,depth:.014,z:1.054};

// Browne st0375. The plate and its live reflection share this opening.
// The small clipped corners are separate mouldings in front of the glass.
function lookingFrame(b,tilt){
  const {width,height,y,depth,z}=toiletMirror;
  const top=z+height,half=width/2,front=y+.026;
  b.box('walnut',0,y-.034,.971,.573,.042,.775);
  // Incline the physical silvering about its side pivots. The live
  // plate uses exactly this plane and remains behind the corner beads.
  const edge=(s,h)=>[s*half,y+depth/2-h*Math.sin(tilt),z+height/2+h*Math.cos(tilt)];
  b.face('mirror',[edge(-1,-height/2),edge(1,-height/2),edge(1,height/2),edge(-1,height/2)]);
  b.box('walnut',0,y,1.004,.585,.052,.05);
  b.box('walnut',0,y,top,.581,.061,.064);
  // Swept cornice with projecting ends. A solid back closes the old
  // gap between the head mouldings and the looking glass.
  b.box('walnut',0,y,top+.06,.474,.091,.074);
  for(const s of signs){
    const x=s*(half+.039);
    b.box('walnut',x,y,.986,.078,.076,.777);
    b.box('mahogany',x,y+.039,1.037,.049,.007,.685);
    for(const u of [-1,1])b.box('walnut',x+.027*u,y+.044,1.027,.009,.011,.702);
    b.rod('nickel',[s*half,y+.037,1.421],[s*half,y+.055,1.421],.009,10,.009,1,true);
    const shoulder=t=>[s*(.231+.121*(1-Math.cos(t*pi/2))),y+.012,1.834-.074*Math.sin(t*pi/2)];
    for(let i=0;i<14;i++){
      const p=shoulder(i/14),q=shoulder((i+1)/14);
      b.beam('walnut',p,q,.114,.031);
      const lower=([x,v,h])=>[x,v-.005,h-.037];
      b.beam('mahogany',lower(p),lower(q),.096,.047);
    }
    for(const end of [0,1]){
      const h=end?top:z,sign=end?-1:1;
      const arc=t=>[s*(half-.058+.058*Math.cos(t)),front,h+sign*(.058-.058*Math.sin(t))];
      for(let i=0;i<9;i++){
        const p=arc(i*pi/18),q=arc((i+1)*pi/18);
        b.face('walnut',[[s*half,front,h],p,q]);
        b.beam('walnut',p,q,.013,.014);
      }
    }
    b.box('walnut',s*half,front,z+.057,.012,.012,height-.114);
  }
  for(const h of [z,top])b.box('walnut',0,front,h-.007,width-.115,.013,.014);
  b.box('walnut',0,y+.012,1.819,.466,.114,.034);
  b.box('mahogany',0,y+.012,1.844,.474,.117,.01);
}

function dressingTable(b,style){
  const panel=(x,y,z,w,h)=>{
    b.box('walnut',x,y,z,w,.017,h);
    b.box('mahogany',x,y+.009,z+.017,w-.034,.005,h-.034,.78);
    for(const s of signs){
      b.box('walnut',x+s*(w/2-.015),y+.013,z+.013,.009,.008,h-.026);
      b.box('walnut',x,y+.013,z+h/2+s*(h/2-.013)-.004,w-.023,.008,.008);
    }
  };
  const gallery=(x,y,z,w,h)=>{
    const n=Math.ceil(w/.011);
    for(let i=0;i<=n;i++){
      const u=x+w*(i/n-.5);
      b.rod('brass',[u,y,z],[u,y,z+h],.0016,4);
    }
    b.rod('brass',[x-w/2,y,z+h],[x+w/2,y,z+h],.0023,6);
  };
  for(const s of signs){
    for(const j of signs){
      const x=s*.373,y=j*.17;
      turned(b,'walnut',x,y,.002,[[0,.021],[.041,.029],[.059,.018],[.375,.024],[.424,.036],
        [.465,.023],[.489,.033],[.499,.024],[.521,.033],[.569,.036]],14);
      for(let i=0;i<10;i++){
        const a=i*pi/5,at=(h,r)=>[x+r*Math.cos(a),y+r*Math.sin(a),h];
        b.rod('walnut',at(.091,.018),at(.417,.035),.0028,5,.004,.72);
      }
    }
    // Two raised drawers over open bays on turned feet, flanking
    // the lower shelf. Keep the writing surface visible underneath.
    const x=s*.286;
    for(const j of signs)for(const v of [-.173,.006])
      turned(b,'walnut',x+.086*j,v,.797,[[0,.013],[.01,.017],[.026,.008],[.073,.01],[.081,.016],[.093,.013]],8);
    b.box('walnut',x,-.095,.886,.217,.206,.122);
    panel(x,.008,.902,.192,.092);
    oval(b,'nickel',x,.037,.952,.011,.013,.01,9);
    b.box('walnut',x,-.093,1.005,.226,.219,.019);
    gallery(x,.008,1.024,.209,.022);
    for(const j of signs){
      const u=x+j*.108;
      b.beam('walnut',[u,-.163,1.021],[x,-.163,1.096],.073,.027);
    }
    panel(x,-.135,.804,.182,.079);
  }
  b.box('walnut',0,-.016,.578,.835,.407,.172);
  for(const s of [-1,0,1]){
    const x=.302*s,z=s?.572:.606;
    panel(x,.195,z,s?.21:.373,.736-z);
    const at=t=>[x+.039*Math.cos(t),.215+.008*Math.sin(t),z+.077-.017*Math.sin(t)];
    roundRail(b,'nickel',Array.from({length:15},(_,j)=>at(pi*j/14)),.0044,7);
    for(const t of [0,pi])oval(b,'nickel',...at(t),.012,.008,.012,8);
    oval(b,'nickel',...at(pi/2),.011,.006,.006,8);
  }
  b.box('dark',0,0,.747,.863,.451,.025);
  b.box('walnut',0,0,.771,.872,.459,.025);
  gallery(0,.219,.796,.838,.011);
  b.box('walnut',0,-.103,.898,.367,.196,.023);
  gallery(0,-.01,.921,.291,.022);
  lookingFrame(b,style==='pivoted'?browneGlassTilt:0);
  for(let i=0;i<3;i++)b.box('linen',-.215,.104,.797+.0014*i,.198,.142,.001,1,.033*i);
  const basketX=style==='pivoted'?-.044:.079;
  turned(b,'wicker',basketX,-.034,.004,[[0,.099],[.019,.109,.21],[.039,.101,.17],[.26,.126,.24],[.284,.13,.17],[.284,.116,.18],[.034,.084,.086]],24);
  for(const z of [.032,.041,.211,.243,.277]){
    const r=.1+.102*z;
    turned(b,'walnut',basketX,-.034,z,[[0,r],[.004,r+.003],[.008,r]],24);
  }
}

function lampTable(b,style){
  const round=style==='garlands';
  if(round){
    const edge=(z,a,d)=>Array.from({length:48},(_,i)=>[a*Math.cos(i*pi/24),d*Math.sin(i*pi/24),z]);
    const {a,d,z,shelf}=ovalTop;
    const rim=edge(z-.004,a-.002,d-.002);
    b.loft('walnut',edge(z-.052,a-.003,d-.003),rim);
    const lip=edge(ovalTop.z,ovalTop.a,ovalTop.d);
    b.loft('dark',rim,lip);
    b.face('polishedTable',lip);
    for(const s of signs)for(const j of signs){
      const x=s*ovalTop.legs[0],y=j*ovalTop.legs[1];
      b.rod('walnut',[x,y,.018],[x,y,z-.044],.014,10,.022);
      for(const z of [ovalTop.z-.085,ovalTop.z-.069])b.rod('nickel',[x,y,z],[x,y,z+.004],.023,12);
      b.rod('brass',[x,y,.002],[x,y,.031],.016,9);
    }
    const contour=(h,inset)=>signs.flatMap(s=>signs.map(j=>[s*(shelf[0]-inset),s*j*(shelf[1]-inset),h]));
    const lower=contour(.145,0);
    b.face('walnut',lower);
    b.loft('walnut',contour(.123,.004),lower);
  }else{
  for(const s of signs)for(const j of signs)
    turned(b,'walnut',s*.212,j*.274,.002,[[0,.017],[.037,.022],[.488,.018],[.569,.026],[.652,.026]],9);
  b.box('mahogany',0,0,.596,.462,.571,.069);
  const {a,d,z,thickness}=standTop;
  cushion(b,'polishedTable',0,0,z-thickness,2*a,2*d,thickness);
  }
  // H1724, H1726 and st0223 show a gimballed brass table lamp.
  const x=round?0:.054,y=round?0:-.115;
  const metal=round?'silver':'brass';
  turned(b,metal,x,y,round?ovalTop.z:standTop.z,[[0,.09],[.009,.092],[.023,.079],[.033,.053],
    [.041,.034],[.055,.033],[.071,.044],[.087,.029]],24);
  const rise=round?ovalTop.base-.956:0;
  for(const s of signs){
    const curve=Array.from({length:17},(_,i)=>{
      const t=i/16;
      return [x+s*(.027+.052*Math.sin(t*pi)+.022*t),y,.775+rise+.189*t];
    });
    roundRail(b,metal,curve,.008,8);
    b.rod(metal,[x+s*.015,y,.956+rise],[x+s*.065,y,.956+rise],.008,10);
  }
  turned(b,metal,x,y,.82+rise,[[0,.01],[.024,.028],[.056,.032],[.09,.019],[.102,.017],[.119,.024],[.159,.019]],18);
  oval(b,'opal',x,y,.997+rise,.042,.042,.066);
  if(round){
    pleats(b,x,y,ovalTop.base,.113,.074,ovalTop.top-ovalTop.base,32,'shadeSilk','linen');
    return;
  }
  // H1725 and H1726 have simpler flares than H1724's tiered shade.
  if(style==='dutch'||style==='figured'){
    const dark=style==='figured';
    pleats(b,x,y,.935,dark?.113:.124,dark?.073:.069,.151,36,dark?'damask':'linen','brass');
    return;
  }
  turned(b,'linen',x,y,.977,[[0,.143],[.011,.142],[.067,.096],[.076,.096],[.113,.053],[.124,.019]],36);
  turned(b,'brass',x,y,1.101,[[0,.019],[.007,.017],[.012,.009],[.029,.008]],12);
  const shade=(i,hem)=>{
    const a=i*pi/48,r=hem?.181+.008*Math.sin(a*20):.141;
    return [x+r*Math.cos(a),y+r*Math.sin(a),hem?.901+.011*Math.cos(20*a):.986];
  };
  for(let i=0;i<96;i++){
    b.face('linen',[shade(i,0),shade(i+1,0),shade(i+1,1),shade(i,1)],.81+.16*Math.sin(i*20*pi/48));
    if(i%2===0)b.rod('rush',shade(i,0),shade(i,1),.002,5);
  }
  for(const z of [.985,1.048])roundRail(b,'rush',Array.from({length:49},(_,j)=>{
    const r=z<1?.142:.096;
    return [x+r*Math.cos(j*pi/24),y+r*Math.sin(j*pi/24),z];
  }),.004,6);
}

// H1728. Low bench under the framed silk, with loose trellis cushions.
function suiteBench(b,w){
  for(const s of signs)for(const t of signs)
    turned(b,'walnut',s*(w/2-.068),t*.191,.002,[[0,.019],[.042,.025],[.293,.031],[.336,.037]],9);
  b.box('walnut',0,0,.325,w-.04,.456,.047);
  cushion(b,'lozengeSeat',0,0,.369,w-.024,.464,.109);
  for(const s of signs){
    const x=s*(w/2-.396);
    // Loose square cushion. The upper seam rests against the lining,
    // the lower seam sits forward on the bench.
    const pillow=(u,v,t)=>{
      const swell=Math.pow(Math.max(0,(1-u*u)*(1-v*v)),.37);
      return [x+.19*u-.03*s*v,-.07-.032*v+t*(.016+.091*swell),.667+.19*v-.023*s*u+.01*swell];
    };
    for(const t of signs)for(let i=-9;i<9;i++)for(let j=-9;j<9;j++){
      const a=i/9,c=(i+1)/9,l=j/9,h=(j+1)/9;
      const pts=[pillow(a,l,t),pillow(c,l,t),pillow(c,h,t),pillow(a,h,t)];
      b.face('wovenCheck',pts,1.15,pts.map(([x,y,z])=>[x,z]));
    }
    for(const swap of [false,true])for(const k of signs){
      const q=(u,t)=>swap?pillow(k,u,t):pillow(u,k,t);
      b.face('wovenCheck',[q(-1,1),q(1,1),q(1,-1),q(-1,-1)]);
      roundRail(b,'linen',Array.from({length:16},(_,i)=>q(i/7.5-1,1)),.005,5);
    }
    for(const y of [-.198,.198]){
      const a=s*(w/2-.044);
      b.rod('walnut',[a,y,.333],[a,y,.607],.022,9);
      b.rod('brass',[a,y,.608],[a,y,.631],.025,10,.01);
    }
    b.rod('walnut',[s*(w/2-.044),-.198,.599],[s*(w/2-.044),.198,.599],.022);
  }
}
// H1728. A shield-shaped centre on five slim splats. Use the same
// construction for the two armless chairs, omitting the side galleries.
function shieldChair(b,w,sideChair,vase=false){
  const wood='suiteChair';
  const {front,back:x,d,h,seat,rake,heel,pad,rail,arm:armHeight}=chairs[vase?'far':sideChair?'side':'arm'];
  // Sweep an eased rectangular section. Its wide faces should catch
  // the light as one continuous rail, even on the recurved leg.
  const sweep=(point,axis,n=24)=>{
    let last;
    for(let i=0;i<=n;i++){
      const [a,c,z,r,h]=point(i/n);
      const row=[[-.8,-1],[.8,-1],[1,-.8],[1,.8],[.8,1],[-.8,1],[-1,.8],[-1,-.8]].map(([u,v])=>
        axis==='x'?[a,c+u*r,z+v*h]:axis==='z'?[a+u*r,c+v*h,z]:[a+u*r,c,z+v*h]);
      if(last)b.loft(wood,last,row,1.34,row[0].map((v,j)=>v-last[0][j]));
      if(!i||i===n)b.face(wood,row,1,null,[0,1,2,0,2,3,0,3,4,0,4,5,0,5,6,0,6,7]);
      last=row;
    }
  };
  const rear=z=>z<=seat?-d-heel*(1-z/seat)**2:-d-rake*(z-seat)/(h-seat);
  const back=(u,z)=>[x*u,rear(z)-.029*(1-u*u),z+.016*(1-u*u)];
  for(const s of signs){
    sweep(t=>[...back(s,.002+(h-.002)*t),.014+.005*t,.013+.005*Math.sin(pi*t)],'z');
    sweep(t=>[s*front,d-(sideChair?.024:0)*(1-t),.002+(seat+.006)*t,.012+.008*t,.012+.008*t],'z',6);
    b.beam(wood,[s*x,-d,seat-.037],[s*front,d,seat-.037],.032,.059);
    if(sideChair)continue;
    const side=t=>s*(front+(x-front)*t);
    sweep(t=>[s*front,d-.035*Math.sin(pi*t)**2,seat-.008+(armHeight+.008-seat)*t,.015,.018],'z');
    const end=rear(armHeight+.139);
    const arm=t=>[side(t),d+(end-d)*t,armHeight+.043*t+.096*t**6,.017,.014];
    sweep(arm,'y',32);
    b.rod(wood,[s*front-.019,d,armHeight],[s*front+.019,d,armHeight],.019,16,.019,1,true,true);
    const lower=t=>[side(t),d-.018-(2*d-.018)*t,seat+pad+.054+.012*Math.sin(pi*t),.012,.009];
    sweep(lower,'y');
    for(let j=1;j<=6;j++){
      const [a,c,z]=lower(j/7);
      b.beam(wood,[a,c,z],[a,c,arm((c-d)/(end-d))[2]],.009,.011);
    }
  }
  // Upholstery follows the taper between the two pairs of uprights.
  b.box(wood,0,0,seat-.04,2*Math.min(x,front),2*d,.052);
  b.box(wood,0,d,seat-.035,2*front,.029,.054);
  // Rebate the tapered seat for the rear stiles. Only the armchair
  // continues the front posts above the seat, curving towards the pad.
  const edge=(gap,z)=>{
    const side=[[x-.019-gap,-d+gap],[x-.019-gap,-d+.02+gap],[x-gap,-d+.02+gap]];
    if(sideChair)side.push([front-gap,d-gap]);
    else side.push([front-gap,d-.045-gap],[front-.017-gap,d-.045-gap],[front-.017-gap,d-gap]);
    return [...side,...side.slice().reverse().map(([u,v])=>[-u,v])].map(([u,v])=>[u,v,z]);
  };
  let last=edge(.005,seat+.012);
  b.face('lozengeSeat',last);
  for(const [a,t] of [[0,.16],[0,.68],[.009,.88],[.027,1]]){
    const row=edge(a,seat+t*pad);
    b.loft('lozengeSeat',last,row);
    last=row;
  }
  b.face('lozengeSeat',last);
  for(const height of [rail,h])sweep(f=>{
    const u=2*f-1;
    const [a,c,z]=back(u,height);
    return [a+u*.018,c,z,.016,height===h?.022:.012];
  },'x');
  if(vase){
    // Curved, pierced back visible in the adjacent bedroom in H1728.
    // The legs and frame are inferred from the nearer side chairs.
    const half=t=>.032+.037*(1-t)**6+.036*t**3+.011*Math.sin(2*Math.PI*t);
    sweep(t=>{
      const [a,c,z]=back(0,rail+(h-rail)*t);
      return [a,c,z,half(t),.011];
    },'z',32);
    for(const s of signs){
      const bead=Array.from({length:33},(_,j)=>{
        const t=j/32,[,c,z]=back(0,rail+(h-rail)*t);
        return [s*(half(t)-.006),c+.011,z];
      });
      roundRail(b,wood,bead,.0035,6);
    }
    return;
  }
  for(let j=-2;j<=2;j++)sweep(f=>{
    const t=rail+(h-rail)*f;
    return [...back(j*.112,t),.005,.006];
  },'z',14);
  const [a,c,z]=back(0,(h+rail)/2);
  oval(b,wood,a,c+.008,z,.046,.013,.057,20);
  roundRail(b,wood,Array.from({length:33},(_,i)=>[.043*Math.cos(i*pi/16),c+.017,z+.054*Math.sin(i*pi/16)]),.004,6);
}
function suiteSeat(b,sofa,w,style){
  const r=w/2;
  for(const s of signs){
    for(const j of signs)turned(b,'walnut',s*(r-.055),.198*j,.003,
      [[0,.02],[.069,.017],[.262,.021],[.284,.027],[.35,.023]],9);
    b.rod('walnut',[s*(r-.049),-.213,.319],[s*(r-.049),-.233,.809],.022);
    b.rod('mahogany',[s*(r-.049),.154,.344],[s*(r-.049),.154,.609],.018);
    const arm=Array.from({length:13},(_,i)=>{
      const t=i/12;
      return [s*(r-.049),.177-.405*t,.602+.047*t+.106*t**4];
    });
    roundRail(b,'walnut',arm,.019,8);
  }
  b.box('walnut',0,0,.314,w-.052,.468,.079);
  cushion(b,oakRoom(style)?'suiteWeave':'floral',0,0,.386,w-.131,.42,.086);
  if(sofa){
    cushion(b,'floral',0,-.193,.434,w-.114,.162,.436);
    for(const s of signs)looseCushion(b,'damask',s,{x:r-.281,y:-.018,z:.637,w:.177,d:.096,h:.17,lean:.088});
  }else{
    const crest=t=>[t*(r-.04),-.229+.032*t*t,.886-.036*t*t];
    for(let j=-2;j<=2;j++){
      const x=.037*j;
      b.beam('walnut',[x,-.203,.45],[x,-.228,.871],.018,.024);
    }
    for(let i=-10;i<10;i++){
      const a=crest(i/10),c=crest((i+1)/10);
      b.beam('walnut',a,c,.032,.077);
      for(const q of [a,c])q[2]-=.254;
      b.beam('walnut',a,c,.026,.025);
    }
    b.rod('brass',[0,-.255,.887],[0,-.207,.887],.029,14,.031,1,true);
  }
}
export function bedroomPiece(b,k,w,style){
  if(k==='salonStand')lampTable(b,style);
  else if(k==='suiteBench')suiteBench(b,w);
  else if(k==='suiteSideChair'||k==='salonChair'&&style==='garlands')shieldChair(b,w,k==='suiteSideChair',style==='figured');
  else if(k==='toiletTable')dressingTable(b,style);
  else if(k==='salonChair'||k==='suiteSofa')suiteSeat(b,k==='suiteSofa',w,style);
  else return false;
  return true;
}

function curtain(b,x,d,side,material,hem){
  // H1725, shorter drops and a low narrow band under the oak tester.
  gathered(b,material,(u,v,f,z)=>{
    const width=.079+.235*Math.max(0,1-v/.83)**.72+.046*Math.max(0,(v-.83)/.17);
    return [x*(.966-u*width),side*(d/2-.054+f+.016*Math.sin(v*pi)),2.154-z];
  },{drop:2.154-hem,width:.315,depth:.024,trim:'brass',folds:6,rows:18,tie:.83});
}
function framedBed(b,w,d,style){
  const x=w/2-.047,y=d/2-.039,dutch=style==='dutch';
  const bright=style==='oak'||style==='garlands',wood=bright?'white':dutch?'oak':'walnut';
  const raised=bright||style==='oakPanel',top=style==='garlands'?oakSuite.bedTop-.026:raised?oakSuite.bedTop:.635;
  b.box('walnut',0,0,top-.247,w-.081,d-.131,.077);
  // H1724 and B-58. Flat white posts with dark urns, a pierced
  // foot rail and small turned collars on groups of slender spindles.
  if(bright){
    for(const side of signs){
      const a=x*side,h=style==='garlands'?(side<0?bedRails.head:bedRails.foot):oakSuite.foot+(side<0?.036:0);
      for(const s of signs){
        b.box('white',a,s*y,.012,.049,.049,h-.012);
        b.box('white',a,s*y,.003,.063,.063,.022);
        turned(b,'gunmetal',a,s*y,h,[[0,.023],[.008,.023],[.013,.013],[.022,.012],
          [.03,.023],[.052,.024],[.057,.021],[.059,.009],[.069,.008],[.07,.001]],14);
      }
      for(const z of [.154,.267,h-.097,h-.012])b.box('white',a,0,z-.012,.034,2*y,.024);
      for(let i=-2;i<=2;i++)for(const j of [-1,0,1]){
        const u=y*(i*.385+j*.088);
        b.rod('white',[a,u,.16],[a,u,h-.09],.009,8);
        for(const z of [.301,.58-.053*Math.abs(i),h-.136])
          turned(b,z===h-.136?'gunmetal':'white',a,u,z-.023,[[0,.01],[.012,.015],[.024,.018],[.04,.012],[.05,.009]],8);
      }
      if(side<0&&style==='garlands')continue;
      b.box('white',a,0,h-.09,.031,2*y,.069);
      for(const z of [h-.078,h-.034])b.box('dark',a+side*.017,0,z,.004,2*y-.04,.007);
      b.rod('brass',[a,0,h-.055],[a+side*.029,0,h-.055],.034,16,.023,1,true);
    }
    if(style==='garlands'){
      // H1728. Swept dark cheek boards rise beside the pillows.
      for(const s of signs){
        const pt=(t,i,dz=0)=>{
          const z=.614+.192/(1+Math.exp(19*(t-.84)))-.016*t;
          return [-x+.79*t,s*(y+.012+i),z+dz];
        };
        for(let j=0;j<32;j++){
          const a=j/32,c=(j+1)/32;
          for(const i of [0,.019]){
            const u=pt(a,i),v=pt(c,i);
            b.face('dark',[u,v,[v[0],v[1],.555],[u[0],u[1],.555]],.66,null,null,[1,0,0]);
          }
          b.face('walnut',[pt(a,0),pt(a,.019),pt(c,.019),pt(c,0)]);
          for(const dz of [-.018,-.027])b.beam('walnut',pt(a,.02,dz),pt(c,.02,dz),.003);
        }
        const t=pt(1,.019);
        b.face('dark',[pt(1,0),t,[t[0],t[1],.555],[t[0],s*(y+.012),.555]]);
      }
    }
    // In H1728 the pillows still reach the head rail over a lower quilt.
    bedding(b,w,d,'eider','linen',{top,layers:2,pillowLift:.105+oakSuite.bedTop-top,quilt:true});
    return;
  }
  for(const side of signs){
    const a=x*side,h=raised?.94:side===-1?.92:.811;
    for(const s of signs){
      turned(b,wood,a,s*y,.002,[[0,.027],[.048,.035],[.081,.021],[.37,.026],[.437,.035],[h,.023],
        [h+.037,.03],[h+.059,.023]],12);
      if(dutch){
        turned(b,wood,a,s*y,h+.049,[[0,.029],[.066,.035],[.111,.021],[1.98-h,.026],[2.025-h,.036],[2.103-h,.03]],14);
      }else oval(b,'brass',a,y*s,h+.092,.035,.035,.036,12);
    }
    if(dutch){
      b.box(wood,a,0,.047,.069,d-.051,.501);
      for(let j=0;j<4;j++){
        const u=-y+(j+.5)*y*.5;
        const p=t=>[a,u+y*.25*Math.cos(t),.716+.146*Math.sin(t)];
        b.box(wood,a,u-y*.25,.507,.061,.027,.219);
        for(let i=0;i<12;i++)b.rod(wood,p(i*pi/12),p((i+1)*pi/12),.016,8);
      }
    }else if(style==='figured'||style==='oakPanel'){
      b.box(wood,a,0,.291,.046,d-.079,h-.291);
      b.box(style==='oakPanel'?'oak':'mahogany',a+.029,0,.366,.009,d-.176,h-.396);
      for(const s of signs)b.box(wood,a+.035,s*(y-.068),.309,.019,.032,h-.319);
    }else{
      const count=Math.round(d/.119);
      for(let j=1;j<count;j++){
        const u=y*(2*j/count-1);
        turned(b,wood,a,u,.214,[[0,.012],[.063,.013],[.129,.026],[.181,.018],[h-.263,.017],[h-.222,.022]],9);
      }
      b.box(wood,a,0,.157,.051,d-.069,.065);
    }
    b.box(wood,a,0,h-.021,.054,d-.07,.048);
    b.box('brass',a,0,h+.027,.038,d-.077,.009);
    if(dutch){
      b.box(wood,a,0,2.063,.071,d-.018,.151);
      curtain(b,a,d,-1,'velvet',.618);
    }
  }
  if(dutch){
    b.box('oak',0,0,2.171,w-.022,d-.026,.047);
    for(const s of signs){
      b.box(wood,0,s*y,2.046,w-.019,.052,.133);
      b.box(wood,0,s*y,2.184,w-.005,.075,.056);
      // H1725. Recessed frieze between turned posts, with a
      // rounded return to the lower bead at each end.
      const bead=(i,z)=>[(i/32-1)*(x-.036),s*(y+.029),z];
      for(const z of [2.158,2.079]){
        for(let i=0;i<64;i++){
          const p=j=>bead(j,z-(z<2.1?.028:0)*Math.abs(j/32-1)**16);
          b.rod('walnut',p(i),p(i+1),.007,6);
          if(z>2.1)b.rod('brass',bead(i+.5,2.136),bead(i+.5,2.107),.005,6);
        }
      }
      b.box('walnut',0,s*y,.402,w-.05,.048,.191);
      b.rod('brass',[-.5,s*y,.487],[-.5,s*(y+.031),.487],.018,9);
    }
  }
  const quilt=raised||style==='figured';
  bedding(b,w,d,raised?'eider':'damask','linen',{top,layers:quilt?2:1,quilt,fullPillow:dutch});
}

// The rear of the oval pivots on two small lugs. H1728 shows the
// mounting centres and the shallow net in side view. H1724 and st0228
// show the net nearly flat against the panelling, seen face on.
export const pocketPins=[-.069,.069];
const lowPocket={x:.055,z:1.047,setback:.063};
const highPocket={x:-.056,z:1.083,setback:.063};
export const foldedPocket=lift=>lift?highPocket:lowPocket;
export function railPocket(b,pt,raised=false){
  const rim=(a,h)=>{
    const scale=1-.32*h-.68*h**5;
    const x=.119*Math.cos(a)*scale,v=.079*(1+Math.sin(a)*scale);
    return raised?pt(x,.022,v):pt(x,v,-.086*h);
  };
  for(const x of pocketPins){
    const pin=pt(x,raised?.022:.015,raised?.015:0);
    b.rod('brass',pt(x,-.038,0),pin,.008,8);
    b.rod('brass',pt(x,-.028,0),pt(x,-.018,0),.016,10,.016,1,true);
  }
  if(raised){
    // In the upright position the mesh lies in two layers. Carry
    // both diagonal families across the oval instead of fanning
    // everything into a single spoke at the middle.
    const knot=(u,v,h)=>pt(.119*u,.022+h*(1-u*u-v*v),.079*(1+v));
    for(const h of [.01,.029])for(const s of signs)for(let j=-10;j<=10;j++){
      const c=j/11,t=Math.sqrt(1-c*c);
      const at=i=>knot((c+i)*Math.SQRT1_2,s*(c-i)*Math.SQRT1_2,h);
      for(let i=-2;i<2;i++)b.rod('dark',at(t*i/2),at(t*(i+1)/2),.0016,4);
    }
  }
  const step=pi/10;
  for(let i=0;i<20;i++){
    const t=i*step;
    b.rod('brass',rim(t,0),rim(t+step,0),.005,6);
    if(raised)continue;
    for(let j=0;j<4;j++){
      const a=t+j*step/2,h=j/4;
      for(const s of j===3?[1]:signs)
        b.rod('nickel',rim(a,h),rim(a+s*step/2,h+.25),.0016,4);
    }
  }
}
// Mount plates and brackets join the visible wires to the lining.
// All repeated fittings use one instanced prototype per profile.
export function berthDetail(b,kind){
  if(kind==='wirePocket'||kind==='raisedPocket'){
    const raised=kind==='raisedPocket';
    railPocket(b,(u,v,z)=>[u,.058+v,z],raised);
    return true;
  }
  if(kind!=='readingPair'&&kind!=='readingLight')return false;
  const pair=kind==='readingPair';
  b.rod('brass',[0,.015,0],[0,.083,0],.058,16,.037,1,true);
  b.rod('brass',[0,.081,0],[0,.187,0],.012,10);
  for(const s of pair?signs:[0]){
    const x=s*.106;
    if(pair)b.rod('brass',[0,.187,0],[x,.187,0],.011,10);
    turned(b,'brass',x,.187,0,[[-.087,.039],[-.066,.039],[-.057,.023],[-.033,.017],[-.01,.021],[.018,.018],[.039,.006]],12);
    oval(b,'opal',x,.187,-.123,.043,.043,.051,10);
    b.rod(pair?'opal':'green',[x,.187,-.153],[x,.187,-.078],.089,20,.038,1,false,true);
    b.rod('brass',[x,.187,-.155],[x,.187,-.15],.09,20);
  }
  const line=t=>[.015*Math.sin(t*pi),.078+.028*t,-.027-.284*t];
  roundRail(b,'dark',Array.from({length:10},(_,j)=>line(j/9)),.003,5);
  oval(b,'brass',...line(1),.01,.01,.019,8);
  return true;
}
function pullman(b,w,d,s,ordinary){
  const lift=ordinary?0:highHinge,pocket=foldedPocket(lift);
  const y=-s*(d/2-pocket.setback);
  if(ordinary)firstBed(b,w,d);
  else{
    bedding(b,w,d,'linen','damask',{top:.744,berth:true,layers:2,pillowLift:.139});
    b.box('walnut',0,0,.367,w-.095,d-.137,.092);
  }
  // Face of the folded berth is the underside of the upper when
  // lowered. The stowed rail and brass shoes run along the lower edge.
  b.box('walnut',0,y,lift+1.264,w-.037,.085,.692);
  b.box('mahogany',0,y+s*.041,lift+1.337,w-.14,.018,.523);
  for(let j=-1;j<=1;j++)b.box('walnut',j*.677,y+s*.051,lift+1.296,.054,.018,.602);
  for(const x of [-.786,.786])b.box('brass',x,y+s*.041,lift+1.252,.105,.033,.053);
  for(const v of [lift+1.316,lift+1.881]){
    b.box('walnut',0,y+s*.052,v,w-.044,.021,.036);
    b.box('oak',0,y+s*.055,v+.034,w-.046,.011,.007);
  }
  for(const i of signs){
    b.box('walnut',i*.894,y+s*.047,lift+1.288,.071,.026,.629);
    const a=i*.786;
    b.rod('brass',[a-.068,y+s*.048,lift+1.265],[a+.068,y+s*.048,lift+1.265],.017,9,.017,1,true);
    b.box('brass',a,y+s*.057,lift+1.289,.035,.012,.068);
    for(const v of [lift+1.314,lift+1.343])b.rod('gunmetal',[a,y+s*.057,v],[a,y+s*.068,v],.004,6,.003,1,true);
  }
  railPocket(b,(u,v,z)=>[pocket.x+u,y+s*v,pocket.z+z],!ordinary);
  if(ordinary)return;
  // St0375 and the oblique st0376. A high headboard carries the
  // socket. The turned guard is on the aisle side of the lower bed.
  const near=s*(d/2-.027),head=-.886;
  b.box('walnut',head,0,.037,.074,d-.075,1.019);
  b.box('walnut',.89,0,.037,.076,d-.075,.746);
  for(const i of signs){
    const v=i*(d/2-.04);
    turned(b,'walnut',head,v,.962,[[0,.033],[.084,.034],[.108,.021],[.123,.03],[.131,.02],[.14,.021]],12);
    oval(b,'brass',head,v,1.112,.026,.027,.018);
    oval(b,'brass',.89,v,.797,.033,.033,.045);
  }
  b.box('walnut',head,0,1.038,.066,d-.065,.038);
  b.box('walnut',-.54,near,.327,.734,.044,.156);
  for(let j=0;j<6;j++){
    const a=-.807+.079*j;
    turned(b,'walnut',a,near,.468,[[0,.024],[.07,.012],[.157,.02],[.223,.013],[.269,.023],[.307,.022]],10);
  }
  const at=(x,z)=>[x,near,z];
  b.box('walnut',-.607,near,.755,.572,.048,.048);
  roundRail(b,'walnut',Array.from({length:25},(_,i)=>{
    const a=i/24*pi*1.68,r=.053-i*.0014;
    return at(-.325+r*Math.sin(a),.726+r*Math.cos(a));
  }),.018,9);
  roundRail(b,'walnut',Array.from({length:17},(_,i)=>{
    const t=i/16;
    return at(-.318+.133*(t*t*(3-2*t)),.705-.244*t);
  }),.018,9);
  // The shade points down across the bed. Drooping flex returns to
  // the upright, clear of the pillows. The hidden connection is inferred.
  const lamp=(x,y,z)=>[x,s*y,z];
  b.rod('brass',lamp(-.894,.08,1.05),lamp(-.872,.08,1.23),.012,9);
  b.rod('brass',lamp(-.872,.08,1.23),lamp(-.773,.04,1.285),.011,9);
  b.rod('green',lamp(-.796,-.002,1.18),lamp(-.773,.04,1.285),.108,24,.028,1,true,true);
  oval(b,'nickel',...lamp(-.773,.04,1.285),.027,.027,.026,10);
  oval(b,'opal',...lamp(-.791,.006,1.197),.046,.046,.037,12);
  roundRail(b,'dark',Array.from({length:81},(_,j)=>{
    const t=j/80,a=t*pi*9;
    return lamp(-.872+.069*Math.sin(a),.08+.084*Math.sin(pi*t)+.042*Math.sin(2*a),1.217-.177*t+.047*(Math.cos(a)-1));
  }),.0038,5);
}
function rolledSofa(b,w,d){
  const l=w/2-.067,y=-d/2+.068;
  for(const s of signs){
    for(const v of signs)turned(b,'walnut',l*s,v*(d/2-.061),0,
      [[.001,.028],[.047,.032],[.081,.024],[.213,.044],[.268,.04]],10);
    const curve=t=>[s*l,y+.021+(d-.223)*t,.864-.262*Math.sin(t*1.75)];
    const scroll=t=>[s*l,d/2-.134+(.086-.052*t)*Math.sin(t*1.878*pi),.516+(.086-.052*t)*Math.cos(t*1.878*pi)];
    b.box('walnut',l*s,0,.263,.07,d-.123,.178);
    for(let i=0;i<18;i++){
      const a=curve(i/18),c=curve((i+1)/18);
      b.rod('walnut',a,c,.043,10);
      b.face('floral',[a,c,[c[0],c[1],.374],[a[0],a[1],.374]]);
      b.rod('walnut',scroll(i/18),scroll((i+1)/18),.031,9);
    }
  }
  b.box('mahogany',0,0,.212,w-.044,d-.032,.109);
  cushion(b,'floral',0,.026,.32,w-.172,d-.086,.143);
  cushion(b,'floral',0,y,.424,w-.14,.135,.455);
  for(const h of [.257,.283,.899])b.box('walnut',0,h>.4?y:d/2-.025,h,w-.059,.044,.026);
  for(let j=1;j<14;j++)oval(b,'brass',(j/14-.5)*(w-.146),d/2-.011,.242,.006,.008,.006,6);
}
export function specialBed(b,k,w,d,style){
  if(style==='suite'&&(k==='bedstead'||k==='bed'))firstBed(b,w,d,true);
  else if(k==='bedstead'&&style)framedBed(b,w,d,style);
  else if(k==='bunk'&&style)pullman(b,w,d,style==='a37'?-1:1,style==='folded');
  else if((k==='sofa'||k==='settee')&&style==='single')rolledSofa(b,w,d);
  else return false;
  return true;
}
