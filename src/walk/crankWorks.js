import * as T from 'three';
import {rodLength,movement,valveMotion,strapSpan,eccentricRod,stationNames,tau,cylinderCycle} from '../ship/engineMotion.js';
import {patterns,place,batch,turn,up,fore,port,bolts,pipe,torus,add,flange,rim} from './plantParts.js';

const origin=[0,0,0];
const cyl=(b,key,z,h,r,end=r,n=28)=>turn(b,key,origin,up,z,h,r,end,n);
const ax=(b,key,x,w,r,end=r,n=28,z=0)=>turn(b,key,[0,0,z],fore,x,w,r,end,n);
function webs(b,r){
  // Two round-ended webs as on Shipbuilder fig. 59, split either side
  // of the big end. No hidden straight shaft through the moving rod.
  for(const k of [-1,1]){
    const x=k*.546;
    b.box('blued',x,0,0,.314,.927,r);
    for(const z of [0,r]){
      ax(b,'blued',x-.156,.312,.4635,.4635,32,z);
      ax(b,'machined',x+k*.156,k*.012,.377,.377,32,z);
    }
    ax(b,'blued',x+k*.167,k*.117,.31);
    ax(b,'bearing',x+k*.167,k*.014,.092,.085,8,r);
  }
  ax(b,'machined',-.396,.792,.343,.343,32,r);
}
function bigEnd(b){
  ax(b,'bearing',-.356,.712,.414);
  ax(b,'gunmetal',-.326,.652,.488);
  ax(b,'blued',-.314,.628,.492);
  b.box('machined',0,0,-.13,.669,1.19,.221);
  b.box('bearing',0,0,.093,.673,1.2,.018);
  b.box('blued',0,0,.116,.64,1.184,.108);
  for(const k of [-1,1])for(const j of [-1,1]){
    const p=[j*.193,k*.511,.215];
    turn(b,'machined',p,up,-.444,.749,.044);
    for(const z of [-.422,.013])turn(b,'gunmetal',p,up,z,.125,.083,.083,6);
    turn(b,'bearing',p,up,.145,.017,.056,.051,8);
  }
  cyl(b,'machined',.383,.319,.34,.232);
  cyl(b,'silver',.693,rodLength-1.28,.232,.169,32);
  cyl(b,'machined',rodLength-.59,.315,.169,.296);
  ax(b,'blued',-.314,.628,.332,.332,28,rodLength);
  ax(b,'bearing',-.368,.736,.261,.261,28,rodLength);
  pipe(b,'copper',[[0,.4,.216],[0,.4,.399],[0,.243,.73],[0,.184,rodLength-.61],[0,.294,rodLength-.24]],.016,7);
}
function slipper(b,piston){
  b.box('blued',0,0,-.246,1.418,.717,.494);
  ax(b,'machined',-.805,1.61,.216);
  for(const k of [-1,1]){
    b.box('casting',k*.599,0,-.38,.285,.886,.781);
    for(const j of [-1,1]){
      b.box('bearing',k*.599,j*.454,-.363,.32,.045,.737);
      b.box('machined',k*.599,j*.481,-.382,.324,.013,.775);
      for(const z of [-.212,.211])turn(b,'bearing',[k*.599,0,z],port,.48*j,.014*j,.038);
    }
    ax(b,'blued',k*.774,k*.064,.146);
    ax(b,'bearing',k*.833,k*.043,.086,.086,6);
    turn(b,'bearing',[k*.6,0,.403],up,0,.13,.056,.072);
  }
  cyl(b,'blued',.16,.237,.345,.265);
  cyl(b,'machined',.39,.071,.257);
  cyl(b,'bearing',.461,.034,.244);
  cyl(b,'silver',.495,piston-.495,.152,.152,32);
}
function pistonHead(b,r){
  cyl(b,'machined',-.106,.212,r-.008,r-.008,48);
  for(const z of [-.081,-.042,.021,.06])cyl(b,'blued',z,.021,r-.003,r-.003,48);
  for(const s of [-1,1])cyl(b,'blued',s*.103,s*.06,r-.12,.247,36);
  cyl(b,'bearing',.14,.059,.211,.208,8);
  bolts(b,[0,0,.102],up,r-.078,20,.022);
}
function eccentricStrap(b){
  ax(b,'blued',-.086,.172,.515,.515,40);
  ax(b,'bearing',-.088,.176,.478,.478,36);
  ax(b,'machined',-.093,.186,.443,.443,36);
  b.box('blued',0,0,-.054,.178,1.18,.108);
  for(const k of [-1,1]){
    const p=[0,k*.548,.038];
    turn(b,'machined',p,up,-.154,.271,.025);
    turn(b,'bearing',p,up,.016,.042,.047,.047,6);
  }
  cyl(b,'blued',.41,.246,.139,.062);
  cyl(b,'machined',.641,eccentricRod-.776,.065,.052,14);
  cyl(b,'blued',eccentricRod-.14,.137,.063,.09);
  ax(b,'bearing',-.08,.16,.094,.094,16,eccentricRod);
}
function link(b){
  ax(b,'blued',.129,.196,.068);
  b.box('blued',.201,0,-.144,.071,.081,.288);
  for(const k of [-1,1]){
    for(const j of [-1,1]){
      b.box('machined',k*.126,0,j*.115-.029,.077,strapSpan*2,.058);
      b.box('blued',k*.126,j*strapSpan,-.142,.082,.134,.284);
    }
    for(const j of [-1,1])turn(b,'bearing',[0,j*strapSpan,0],fore,0,k*.255,.049);
  }
}
function valveSpindle(b,q){
  const top=q.bottom-q.z-eccentricRod+.51;
  b.box('bearing',0,0,-.08,.167,.174,.16);
  ax(b,'machined',-.233,.466,.047);
  for(const k of [-1,1])b.box('blued',k*.198,0,-.081,.054,.159,.301);
  cyl(b,'machined',.138,1.18,.072);
  cyl(b,'bearing',1.217,.176,.119,.119,10);
  cyl(b,'silver',1.39,top-1.39,.061);
  if(q.n===2)b.box('blued',0,0,top-.746,.189,1.605,.134);
  for(let j=0;j<q.n;j++){
    const p=[0,(j-(q.n-1)/2)*1.38,top-.68];
    turn(b,'silver',p,up,0,3.01,.054);
    turn(b,'bearing',p,up,-.132,.278,.101,.101,8);
    if(q.type==='LP')b.box('blued',0,p[1],top+.093,.169,.542,1.57);
    else for(const z of [.21,1.66])turn(b,'blued',p,up,z+.68,.238,q.type==='HP'?.411:.382);
  }
}
function cog(b,n,r,w,thickness){
  const step=tau/n,polar=(x,t,r)=>[x,r*Math.cos(t),r*Math.sin(t)];
  for(let i=0;i<n;i++){
    const t=i*step;
    const profile=x=>[[t-step*.5,r-.033],[t-step*.282,r-.033],[t-step*.17,r+.027],
      [t+step*.17,r+.027],[t+step*.282,r-.033],[t+step*.5,r-.033],
      [t+step*.5,r-thickness],[t-step*.5,r-thickness]].map(([u,l])=>polar(x,u,l));
    const a=profile(-w/2),c=profile(w/2);
    for(const p of [a,c]){
      b.face('blued',[p[0],p[5],p[6],p[7]]);
      b.face('machined',[p[1],p[2],p[3],p[4]]);
    }
    for(const j of [0,1,2,3,4,6])b.face(j===6?'blued':'machined',[a[j],a[j+1],c[j+1],c[j]]);
  }
  for(const k of [-1,1])torus(b,'machined',[k*w/2,0,0],fore,r-thickness*.725,.014,n,6);
}
function turningMotor(root,palette,s,wing){
  // The small steam engine is illustrative. The 100:20 reduction and
  // the sliding pinion are functional, never engaged under main steam.
  const y=s*1.5984;
  const shaft=batch(root,palette,'Turning engine foundation',b=>{
    b.box('blued',-.173,y,-1.759,.814,.899,.165);
    // Keep the foot clear of both rotating tooth envelopes.
    b.box('casting',-.142,y+s*.095,-1.594,.726,.633,1.135);
    b.box('edge',-.142,y+s*.095,-.459,.729,.707,.112);
    b.box('casting',.052,y,-.351,.278,.439,.354);
    turn(b,'casting',[0,y,0],fore,-.089,.283,.249);
    turn(b,'bearing',[0,y,0],fore,-.122,.041,.177);
    turn(b,'machined',[0,y,0],fore,-.691,.879,.083);
    turn(b,'blued',[0,y,0],fore,-.703,.021,.096);
    const p=[.354,y,.754];
    turn(b,'casting',p,up,0,.642,.206);
    for(const v of [0,.61])flange(b,add(p,up,v),up,.204,12);
    for(const j of [-1,1]){
      turn(b,'blued',[.354,y+j*.224,0],up,-.331,1.11,.042);
      b.beam('casting',[.354,y+j*.224,-.29],[.137,y+j*.211,-.532],.095);
    }
    b.box('casting',.354,y,.681,.332,.553,.082);
    turn(b,'bearing',p,up,-.166,.175,.077);
    pipe(b,'copper',[[.354,y,1.193],[.354,y+s*.391,1.193],[.354,y+s*.391,-.281]],.038);
    turn(b,'brass',[.354,y+s*.391,.731],fore,-.215,.26,.036);
    torus(b,'oxideRed',[.124,y+s*.391,.731],fore,.091,.013);
    for(const q of rim([.124,y+s*.391,.731],fore,.091,5))b.rod('oxideRed',[.124,y+s*.391,.731],q,.008);
  });
  const pinion=batch(root,palette,'Sliding pinion',b=>{
    cog(b,20,.2664,.169,.103);
    ax(b,'casting',-.083,.166,.178);
    ax(b,'bearing',-.101,.202,.113);
    bolts(b,[-.084,0,0],[-1,0,0],.141,10,.016);
  });
  const crank=batch(root,palette,'Turning crank',b=>{
    ax(b,'blued',-.153,.083,.121);
    b.box('blued',-.108,0,0,.083,.201,.111);
    ax(b,'machined',-.114,.203,.049,.049,16,.111);
  });
  const rod=batch(root,palette,'Turning engine rod',b=>{
    cyl(b,'machined',0,.453,.028);
    for(const z of [0,.453])ax(b,'bearing',-.057,.114,.064,.064,16,z);
  });
  const piston=batch(root,palette,'Turning engine crosshead',b=>{
    cyl(b,'machined',0,.494,.038);
    b.box('blued',0,0,-.051,.144,.415,.105);
  });
  return ()=>{
    const t=s*wing.pinion+Math.PI/20;
    pinion.position.set(-.523+.288*wing.mesh,y,0);pinion.rotation.x=t;
    crank.position.set(.354,y,0);crank.rotation.x=t;
    const dy=-.111*Math.sin(t),z=.111*Math.cos(t);
    rod.position.set(.354,y+dy,z);rod.rotation.x=Math.asin(dy/.453);
    piston.position.set(.354,y,z+Math.sqrt(.453**2-dy**2));
  };
}
// Welch H1711 (st0156), port engine on the erecting floor. Eight cored
// panels, with raised ribs between, and ten holes on the shaft coupling.
// Keep the meshing radius and reduction of the running gear. The tooth
// count, thickness of the casting and depth of the recesses are estimates.
export function turningWheel(b){
  const polar=(a,r)=>[Math.cos(a)*r,Math.sin(a)*r];
  const circle=(r,n,x=0,y=0)=>Array.from({length:n},(_,i)=>{
    const [u,v]=polar(i*tau/n,r);
    return [x+u,y+v];
  });
  function pierced(material,start,end,outer,holes){
    const vectors=row=>row.map(p=>new T.Vector2(...p));
    const faces=T.ShapeUtils.triangulateShape(vectors(outer),holes.map(vectors)).flat();
    const rings=[outer,...holes],plate=rings.flat();
    const section=(x,row)=>row.map(p=>[x,...p]);
    b.face(material,section(start,plate),1,null,faces.slice().reverse());
    b.face(material,section(end,plate),1,null,faces);
    for(const [i,ring] of rings.entries()){
      const row=i?ring.slice().reverse():ring;
      b.loft(material,section(start,row),section(end,row),i?.75:1);
    }
  }
  const windows=[];
  for(let i=0;i<8;i++){
    const t=i*tau/8,outline=[];
    // Blend into the two circular lands. A polar roundover keeps the
    // corners equally deep at the hub and the tooth ring.
    for(let j=0;j<4;j++)for(let k=0;k<=5;k++){
      const a=(j+k/5)*Math.PI/2;
      const r=.899+(j<2?.112:-.112)+.094*Math.sin(a);
      const theta=(j===1||j===2?-.157:.157)+.094*Math.cos(a)/r;
      outline.push(polar(t-theta,r));
    }
    windows.push(outline);
    for(const side of [-1,1]){
      const ray=(r,w,x)=>[side*x,...polar(t+tau/16+w/r,r)];
      const row=r=>[ray(r,-.046,.035),ray(r,.046,.035),ray(r,.023,.117),ray(r,-.023,.117)];
      b.loft('edge',row(.544),row(1.238));
    }
  }
  pierced('casting',-.047,.047,circle(1.208,96),[circle(.537,64),...windows]);
  for(const r of [.552,1.16])for(const side of [-1,1])
    torus(b,'edge',[side*.049,0,0],fore,r,.02,72,6);
  const holes=rim(origin,fore,.409,10,.173).map(([,x,y])=>circle(.058,16,x,y));
  pierced('blued',-.112,.111,circle(.579,64),[circle(.512,64)]);
  pierced('machined',-.143,.146,circle(.515,64),[circle(.102,40),...holes]);
  torus(b,'blued',[-.144,0,0],fore,.176,.024,40,8);
  cog(b,100,1.332,.212,.149);
}
function coupling(b){
  ax(b,'machined',-.229,.084,.488,.488,48);
  for(const p of rim(origin,fore,.409,10,.173)){
    turn(b,'blued',p,fore,-.267,.461,.052,.052,14);
    for(const x of [-.264,.145])turn(b,'gunmetal',p,fore,x,.047,.077,.077,6);
  }
}
function cylinderShell(b,q,s,cut){
  const {r}=q,h=q.top-q.bottom;
  // Split along the true bore. Keep the far liner and material thickness.
  const band=(key,z,z1,a,c,inner=r)=>{
    const count=cut?32:64;
    const arc=(w,t)=>Array.from({length:count+1},(_,i)=>{
      const angle=(s>0?0:Math.PI)+i/count*(cut?Math.PI:tau);
      return [w*Math.cos(angle),w*Math.sin(angle),t];
    });
    const A=arc(a,z),B=arc(c,z1),C=arc(inner,z1),D=arc(inner,z);
    for(let j=0;j<count;j++){
      for(const [u,v,k] of [[A,B,key],[B,C,key],[C,D,'machined'],[D,A,key]]){
        const normal=(p,d,t)=>[t*p[0]/d,t*p[1]/d,0];
        const ns=u===A&&a===c?[normal(A[j],a,1),normal(A[j+1],a,1),normal(B[j+1],a,1),normal(B[j],a,1)]:
          u===C?[normal(C[j],inner,-1),normal(C[j+1],inner,-1),normal(D[j+1],inner,-1),normal(D[j],inner,-1)]:null;
        b.face(k,[u[j],u[j+1],v[j+1],v[j]],1,null,null,null,ns);
      }
    }
    if(cut)for(const i of [0,count])b.face('oxideRed',[A[i],B[i],C[i],D[i]]);
  };
  const outer=r+.203;
  band('casting',0,h,outer,outer);
  for(const z of [.032,h*.51,h-.106])band('blued',z,z+.074,outer+.077,outer+.077,outer-.002);
  for(const z of [.106,h*.51+.074,h-.032])band('edge',z,z+.019,outer+.041,outer+.041,outer-.001);
  for(const z of [-.117,h])band('casting',z,z+.116,outer+.062,outer+.062,.162);
  band('blued',h+.116,h+.31,outer,.36,.151);
  cyl(b,'machined',h+.279,.089,.363,.269);
  cyl(b,'brass',h+.366,.105,.176);
  for(const a of rim([0,0,h+.116],up,outer+.015,36)){
    if(cut&&a[1]*s<0)continue;
    turn(b,'gunmetal',a,up,0,.072,.045,.045,6);
    turn(b,'machined',a,up,.072,.026,.027,.026,8);
  }
  for(const z of [-.272,-.207,-.155])cyl(b,z<-.24?'bearing':'blued',z,.066,.261);
  // Split cover seams, inspection cocks and the two small indicator tappings.
  for(const k of [-1,1]){
    const v=k*s;
    if(cut&&k<0)continue;
    const point=[-Math.sign(q.reach)*.271,v*Math.sqrt(outer*outer-.271**2),0];
    for(const z of [.281,h-.277]){
      const p=add(point,up,z);
      turn(b,'casting',p,port,-v*.051,v*.126,.088);
      turn(b,'bearing',p,port,v*.074,v*.11,.049,.044,8);
      const handle=add(p,port,v*.143);
      turn(b,'brass',handle,up,-.057,.154,.029);
      turn(b,'blackened',add(handle,up,.106),fore,-.042,.174,.019,.023,10);
    }
    for(const z of [.722,h-.738]){
      const p=[0,v*outer,z];
      turn(b,'edge',p,port,-v*.033,v*.064,.14);
      turn(b,'blued',p,port,v*.03,v*.036,.109);
      bolts(b,add(p,port,.067*v),[0,v,0],.078,6,.014,.016,'machined');
    }
  }
}
function valveChest(b,q,s,cut){
  const {reach:u,r}=q,h=q.top-q.bottom,v=Math.sign(u);
  const w=q.type==='HP'?.55:q.type==='IP'?.559:.389;
  const left=v*(r+.074),right=u-v*w*.44;
  const width=q.n===2?1.98:1.38;
  const x=(left+right)/2;
  b.box('casting',x,s*width*(cut?.25:0),0,Math.abs(left-right),width*(cut?.5:1),h);
  for(const z of [.02,h-.075])b.box('blued',x,s*width*(cut?.25:0),z,Math.abs(left-right),width*(cut?.5:1)+.06,.067);
  if(cut){
    for(const z of [.239,h-.35]){
      b.box('blackened',x,-s*.007,z,Math.abs(left-right)+.267,.032,.134);
      for(const j of [0,.15])b.box('oxideRed',x,-s*.015,z+j-.016,Math.abs(left-right)+.265,.041,.018);
    }
  }else{
    for(const k of [-1,1]){
      const p=[x,k*width*.5,h*.516];
      b.box('edge',x,p[1],p[2]-.324,Math.abs(left-right)*.82,.151,.648);
      b.box('blued',x,p[1]+k*.079,p[2]-.268,Math.abs(left-right)*.68,.026,.536);
      for(const end of [-1,1])for(const l of [-1,1])
        turn(b,'machined',add(add(p,up,.171*end),fore,Math.abs(left-right)*.243*l),port,k*.091,k*.037,.029,.029,6);
    }
  }
  for(let j=0;j<q.n;j++){
    const y=(j-(q.n-1)/2)*1.38,p=[u,y,0];
    const slide=q.type==='LP';
    if(!cut){
      if(slide){
        b.box('casting',u,y,0,.669,1.38,h);
        const k=j?1:-1;
        b.box('edge',u,y+k*.711,.234,.577,.066,h-.475);
        b.box('casting',u,y+k*.749,.292,.463,.046,h-.584);
        for(let l=0;l<8;l++)for(const a of [-1,1])
          turn(b,'blued',[u+a*.237,y+k*.744,.292+l*(h-.581)/7],port,0,k*.061,.031,.031,6);
      }
      else turn(b,'casting',p,up,0,h,w);
    }
    for(const z of [-.049,h-.05]){
      turn(b,'blued',p,up,z,.091,w+.037);
      turn(b,'casting',p,up,z+.08,.047,w-.021);
      bolts(b,add(p,up,z+.092),up,w-.006,14,.025);
    }
    turn(b,'bearing',p,up,-.197,.164,.132);
    turn(b,'machined',p,up,h+.068,.244,.084);
    turn(b,'brass',p,up,h+.302,.056,.117);
    if(cut){
      const span=slide?.212:w-.081;
      // The machined back of each valve chest remains in section.
      b.box('blued',u,y+s*(slide?.394:w-.035),.058,span*2+.083,.084,h-.109);
      for(const k of [-1,1])for(const [z,end] of [[.058,.211],[.531,h-.525],[h-.232,h-.052]]){
        const depth=slide?.424:w;
        b.box('oxideRed',u+k*span,y+s*depth/2,z,.046,depth,end-z);
      }
    }
  }
  if(q.n===2)for(const y of [-.69,.69])
    b.beam('edge',[u,y,h+.108],[u,0,h+.281],.123,.11);
}
// Fig. 53 supplies the inward rake viewed across the ship. The long
// elevation (VII) shows a fork, with a radiused throat above the crank.
// Use paired flanged castings. The near one can be removed in the study.
function standard(b,q,side){
  const h=q.bottom-q.z,throat=2.578,round=.327;
  const y=z=>side*(1.938-.892*(z+.14)/(h+.14));
  const outer=z=>1.481-.856*Math.min(1,(z+.14)/(h*.76));
  const sections=[[-.171,.761],[.086,.731],[throat,round]];
  for(let j=1;j<=9;j++){
    const a=Math.PI*j/18;
    sections.push([throat+round*Math.sin(a),round*Math.cos(a)]);
  }
  sections.push([h*.76,0],[h-.188,0]);
  for(const k of [-1,1]){
    const row=([z,x],mode)=>{
      const end=outer(z);
      const [lo,hi,w]=mode==='rib'?[end-.119,end+.041,.331]:
        mode==='fillet'?[x-.008,x+.078,.301]:[x,end,.246];
      return [[lo,-w],[hi,-w],[hi,w],[lo,w]].map(([u,v])=>[k*u,y(z)+v,z]);
    };
    for(const key of ['web','rib','fillet']){
      const outline=key==='fillet'?sections.slice(0,-2):sections;
      const rings=outline.map(s=>row(s,key));
      for(let j=1;j<rings.length;j++){
        const a=rings[j-1],c=rings[j];
        if(key!=='web'){b.loft('edge',a,c);continue;}
        // The arch bead and outer flange cover both narrow edges.
        // The web only needs its two cheeks, including above the throat
        // where the two halves meet on the centre plane.
        for(const i of [0,2])b.face('casting',[a[i],a[i+1],c[i+1],c[i]]);
      }
      b.face('edge',rings[0]);b.face('edge',rings.at(-1));
    }
    const a=[k*1.106,side*1.939,-.477];
    b.box('casting',a[0],a[1],a[2],.868,.872,.313);
    b.box('blued',a[0],a[1],-.216,.927,.934,.098);
    for(const j of [-1,1])for(const m of [-1,1]){
      const u=add(add(a,fore,j*.341),port,m*.372);
      turn(b,'machined',u,up,.351,.104,.058,.058,6);
      turn(b,'blued',u,up,.455,.046,.037);
    }
  }
  // Joint faces, guide securing bolts and the throat bead.
  b.box('casting',0,y(h-.225),h-.249,1.891,1.021,.163);
  b.box('blued',0,y(h-.094),h-.097,1.943,1.059,.099);
  for(const z of [3.247,h-.418]){
    b.box('edge',0,y(z),z-.076,outer(z)*2+.146,.704,.112);
    for(const k of [-1,1])for(const j of [-1,1]){
      const u=[k*(outer(z)-.168),y(z)+j*.302,z];
      turn(b,'machined',u,up,.04,.075,.042,.042,6);
    }
  }
  for(const z of [3.522,4.614,5.445]){
    const u=[0,y(z),z];
    turn(b,'blued',u,port,side*.24,side*.025,.082);
    turn(b,'machined',u,port,side*.265,side*.042,.057,.057,6);
  }
  for(const k of [-1,1])for(const z of [2.62,4.159,h-.466]){
    const u=[k*Math.min(.613,outer(z)-.123),y(z),z];
    b.beam('casting',u,[k*.613,side*.691,z],.203,.166);
  }
}
function frame(b,q,s){
  const h=q.bottom-q.z;
  standard(b,q,s);
  for(const k of [-1,1]){
    b.box('casting',k*.745,0,h-.213,.424,2.104,.187);
    b.box('casting',k*.608,s*.642,2.437,.431,.279,h-2.675);
    b.box('machined',k*.608,s*.498,2.52,.361,.021,3.026);
    for(const z of [2.51,4.201,5.506]){
      const outer=[k*.897,s*1.581,z];
      b.beam('casting',outer,[k*.615,s*.75,z],.305,.268);
      b.box('blued',k*.608,s*.645,z-.088,.46,.277,.133);
      pipe(b,'copper',[[k*.617,s*.787,z],[k*.728,s*.98,z],[k*.727,s*1.02,h-.02]],.018,6);
    }
    // Brasses sit in split pedestals with visible studs and oil cups.
    const x=k*1.113;
    b.box('casting',x,0,-1.52,.729,3.82,1.04);
    b.box('blued',x,0,-.523,.769,1.47,.559);
    ax(b,'casting',x-.306,.612,.55);
    for(const j of [-1,1]){
      ax(b,'bearing',x+j*.306,j*.027,.391);
      b.box('machined',x,j*.547,-.05,.641,.248,.156);
      for(const k of [-1,1]){
        const p=[x+k*.218,j*.57,.105];
        turn(b,'machined',p,up,0,.176,.041);
        turn(b,'blued',p,up,0,.11,.082,.082,6);
      }
    }
    turn(b,'bearing',[x,0,.529],up,0,.105,.068,.108);
    turn(b,'brass',[x,0,.631],up,0,.055,.111);
  }
  // Common reversing layshaft bracket beside the eccentric pair.
  const x=q.reach;
  b.beam('casting',[x,-s*.672,h-.061],[x,-s*1.291,4.526],.139);
  axAt(b,[x,-s*1.291,4.526],.327,.167);
  for(const j of [-1,1]){
    b.beam('casting',[x+j*.237,s*.378,h-.055],[x+j*.237,s*.378,h-1.056],.096);
    b.box('blued',x+j*.237,s*.371,h-.987,.164,.142,.34);
  }
}
// The drain and its cleats are fastened to the inner standard. Remove
// them with it in the study so they never float over the linkage.
function innerStandard(b,q,s){
  standard(b,q,-s);
  const h=q.bottom-q.z,x=q.reach,direction=Math.sign(x);
  b.beam('casting',[direction*.61,-s*1.352,4.249],[x,-s*1.291,4.526],.103);
  const outlet=x-.447*direction;
  pipe(b,'copper',[[x,-s*.61,h],[x,-s*.61,h-.811],[outlet,-s*.61,h-.811],
    [outlet,-s*1.944,h-.811],[outlet,-s*1.944,-.215]],.025);
  for(const z of [.764,2.265,3.775,4.84]){
    b.beam('blued',[outlet,-s*1.944,z],[direction*(1.391-.126*z),-s*(1.938-.896*z/h),z],.039,.042);
    turn(b,'bearing',[outlet,-s*1.944,z],up,-.041,.082,.041,.041,10);
  }
  const drain=[outlet,-s*1.944,.344];
  turn(b,'bearing',drain,up,-.12,.24,.061);
  turn(b,'brass',drain,port,-s*.177,s*.189,.019);
  torus(b,'oxideRed',add(drain,port,-s*.187),port,.082,.013,20,6);
}
function axAt(b,p,w,r){
  turn(b,'casting',p,fore,-w/2,w,r);
  turn(b,'bearing',p,fore,-w*.57,w*1.14,r*.73);
}


// Build in a true shaft frame. Even the outer throws stay on the one
// surveyed line through the stern tube instead of rotating about world X.
export function crankWorks(parent,palette,bank,wing,study=false){
  const {s,stations,yaw,slope,shaft,a,b:end}=bank;
  const root=new T.Group();parent.add(root);root.name=bank.id;
  root.position.set(...shaft.at(a));root.rotation.set(0,-slope,yaw,'ZYX');
  const X=x=>(x-a)/Math.cos(yaw)/Math.cos(slope);
  const {part,build}=patterns(root,palette),updates=[],shells=[],charges=[];
  const bed=batch(root,palette,'Bedplate and main journals',b=>{
    let last=-.19;
    for(const k of [-1,1]){
      const w=X(end),y=k*1.95;
      b.box('blued',w/2,y,-1.762,w,1.026,.156);
      b.box('casting',w/2,y,-1.611,w,.716,1.156);
      b.box('edge',w/2,y,-.482,w,.945,.105);
      for(let x=.31;x<w-.09;x+=.606){
        b.box('casting',x,y,-1.628,.098,.891,1.184);
        turn(b,'blued',[x,y+k*.449,-1.604],up,0,.122,.055,.055,6);
      }
    }
    b.box('blackened',X(end)/2,0,-1.748,X(end),3.22,.167);
    for(const q of stations){
      const x=X(q.x);
      ax(b,'machined',last,x-.715-last,.343);
      last=x+.715;
    }
    ax(b,'machined',last,X(end)-last,.343);
    for(const x of [X(stations[1].x)+2.95,X(end)-.294]){
      ax(b,'blued',x-.149,.298,.532);
      bolts(b,[x+.15,0,0],fore,.442,12,.052,.078,'machined');
    }
    const v=[X(stations[0].x),-s*1.291,4.526];
    turn(b,'machined',v,fore,-.26,X(stations[3].x)-v[0]+.52,.093,.093,20);
  });
  const gear=batch(root,palette,'Turning wheel',turningWheel);
  gear.position.x=-.235;
  batch(gear,palette,'Tail coupling',coupling);
  updates.push(turningMotor(root,palette,s,wing));
  const frames=[];
  const front=new T.Group();front.name='Inboard standards';root.add(front);
  for(const [i,q] of stations.entries()){
    const x=X(q.x),v=x+q.reach,stage=stationNames[i];
    const inside=batch(front,palette,stage+' · inboard standard',b=>innerStandard(b,q,s));
    inside.position.x=x;
    const frameGroup=batch(root,palette,stage+' · frame',b=>frame(b,q,s));
    frameGroup.position.x=x;frames.push(frameGroup);
    const cover=cut=>{
      const obj=batch(root,palette,stage+(cut?' · section':' · jacket'),b=>{
        cylinderShell(b,q,s,cut);valveChest(b,q,s,cut);
      });
      obj.position.set(x,0,q.bottom-q.z);obj.visible=!cut;return obj;
    };
    shells.push({closed:cover(false),section:study?cover(true):null});
    if(study){
      const chambers=[0,1].map(()=>{
        const g=new T.PlaneGeometry(q.r*2-.006,1);
        g.rotateX(Math.PI/2);g.translate(0,-s*.008,0);
        const mesh=new T.Mesh(g,new T.MeshBasicMaterial({transparent:true,side:T.DoubleSide,depthWrite:false}));
        mesh.visible=false;mesh.name=stage+' · steam cycle';root.add(mesh);
        return mesh;
      });
      charges.push(chambers);
      updates.push(()=>{
        if(!chambers[0].visible)return;
        const state=cylinderCycle(q,wing);
        const centre=state.head+q.piston;
        for(const [j,t] of [state.top,state.bottom].entries()){
          const node=chambers[j],a=j?q.bottom-q.z:centre+.111,u=j?centre-.111:q.top-q.z;
          node.position.set(x,0,(a+u)*.5);node.scale.z=u-a;
          node.material.color.set(['Exhaust','Release','Compression','Coasting'].includes(t.mode)?0x4abddd:0xffac43);
          node.material.opacity=t.density;
        }
      });
    }
    const websMat=part('Forged crank throws',b=>webs(b,q.stroke/2));
    const rod=part('Connecting rods',bigEnd);
    const shoe=part('Crossheads '+i,b=>slipper(b,q.piston));
    const head=part('Piston '+q.type,b=>pistonHead(b,q.r));
    const rods=[0,1].map(()=>part('Eccentric straps',eccentricStrap));
    const block=part('Expansion links',link);
    const stem=part('Valve yoke '+q.type,b=>valveSpindle(b,q));
    const hanger=part('Reversing link hangers',b=>{
      turn(b,'blued',origin,up,0,1.291,.039,.039,10);
      for(const h of [0,1.291])ax(b,'bearing',-.119,.177,.074,.074,14,h);
    });
    const rocker=part('Reversing rockers',b=>{
      b.beam('casting',origin,[0,0,-1.22],.125,.162);
      ax(b,'blued',-.092,.184,.171);
      axAt(b,[0,0,-1.22],.152,.095);
    });
    updates.push(()=>{
      const angle=s*(wing.phase-q.phase);
      const {y,pin,head:h,swing}=movement(angle,q.stroke);
      place(websMat,[x,0,0],-angle);
      place(rod,[x,y,pin],swing);
      place(shoe,[x,0,h]);
      place(head,[x,0,h+q.piston]);
      const l=valveMotion(angle,s,wing.gear);
      for(const [j,p] of l.ends.entries())place(rods[j],[v+(j-.5)*.226,p.y,p.z],p.swing);
      place(block,[v,l.mid,l.z],l.tilt);
      place(stem,[v,0,l.die]);
      place(rocker,[v+.247,-s*1.291,4.526],l.rock);
      const dy=l.arm[0]-l.mid,dz=l.arm[1]-l.z;
      place(hanger,[v+.354,l.mid,l.z],-Math.atan2(dy,dz));
    });
  }
  const flush=build();
  function refresh(){
    gear.rotation.x=-s*wing.phase;
    for(const update of updates)update();
    flush();
  }
  function section(cut,showCycle=false){
    if(!study)return;
    for(const {closed,section} of shells){closed.visible=!cut;section.visible=cut;}
    for(const pair of charges)for(const c of pair)c.visible=cut&&showCycle;
  }
  refresh();
  return {root,bed,front,frames,section,refresh};
}
