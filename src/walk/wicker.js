import {cushion,turned,crockery} from './cabinetry.js';
import {roundRail} from './curves.js';
import {along} from './batch.js';

const signs=[-1,1];
const cane=(b,a,c,r=.012)=>b.rod('rush',a,c,r,7);
const arc=(b,at,n=8,r=.012)=>{
  for(let j=0;j<n;j++)cane(b,at(j/n),at((j+1)/n),r);
};

// Two related chairs in H&W H1733. Leave open space below the seat
// and between the waist band and the rolled arm. Both backs are bowed.
function seat(b,w,d,arm){
  const x=w/2-.031,y=d/2-.044;
  for(const s of signs){
    for(const t of signs){
      const p=[s*x,t*y,.024],q=[s*x*.79,t*y*.782,.412];
      cane(b,p,q,.016);
      b.rod('brass',[p[0],p[1],0],p,.019,8,.017,1,true);
      arc(b,k=>[s*x*(1-.145*Math.sin(Math.PI*k)),t*y*(.05+.83*(1-k)),.246+.136*Math.sqrt(1-k*k)],6,.009);
    }
    cane(b,[x*s*.869,-y*.79,.138],[x*s*.869,y*.79,.138],.009);
  }
  // H1733's woven seat bears on the leg tops below the back rail.
  // The arm bows in by 16 mm on each side at mid-seat.
  const inside=arm?x-.016:x;
  cushion(b,'wicker',0,0,.387,2*(inside-.006),d-.059,.041,.02);
  cane(b,[-x*.81,-y+.024,.429],[x*.81,-y+.024,.429],.011);
  const back=(t,z)=>[t*x*(.614+.402*z),-y+.052*t*t+.024-.048*z,.43+.426*z];
  const cap=t=>back(t,1-.212*(1-Math.sqrt(Math.max(0,1-t*t))));
  for(let j=-8;j<8;j++){
    const a=j/8,c=a+.125;
    const p=back(a,0),q=back(c,0),u=cap(a),v=cap(c);
    b.face('wicker',[p,q,v,u],1,[[p[0],0],[q[0],0],[v[0],v[2]-.43],[u[0],u[2]-.43]]);
    cane(b,u,v,.016);
    for(const z of [.144,.722])cane(b,back(a,z),back(c,z),.006);
  }
  for(const s of signs){
    cane(b,back(s,0),cap(s),.015);
    if(!arm)continue;
    const edge=(t,h)=>[s*(x-.016*Math.sin(t*Math.PI)),y*(1-1.875*t),h];
    const z=t=>.604+.109*t**4;
    for(let j=0;j<8;j++){
      const a=j/8,c=a+.125;
      b.face('wicker',[edge(a,.406),edge(c,.406),edge(c,.559),edge(a,.559)]);
      cane(b,edge(a,.564),edge(c,.564),.009);
      for(const t of [a,a+.0625])cane(b,edge(t,.562),edge(t,z(t)),.005);
    }
    arc(b,t=>edge(t,z(t)),9,.016);
    arc(b,t=>edge(t,.412),8,.011);
    cane(b,edge(0,.403),edge(0,.603),.016);
    cane(b,edge(1,z(1)),cap(s),.014);
  }
}

function table(b,round,w,d){
  for(const s of signs)for(const t of signs){
    const u=round?.252:.361,v=round?.252:.338;
    turned(b,'rush',s*u,t*v,0,[[0,.022],[.037,.024],[.059,.018],[.473,.025],[.573,.025],[.624,.034],[.639,.034],[.651,.028],[.718,.028]],10);
    if(!round)cane(b,[s*u,t*v,.193],[0,0,.284],.013);
  }
  if(round){
    b.rod('rush',[0,0,.679],[0,0,.753],.451,42,.451,1,true);
    b.rod('green',[0,0,.753],[0,0,.758],.407,42,.407,1,true);
  }else{
    cushion(b,'rush',0,0,.664,w-.004,d-.004,.092,.034);
    b.box('green',0,0,.756,w-.093,d-.093,.004);
    for(const s of signs)for(const t of signs)for(let j=0;j<3;j++)
      b.box('oak',s*(w/2-.058),t*(d/2-.004),.684+j*.022,.027,.008,.007);
  }
}

function stand(b){
  b.box('cream',0,0,.071,1.632,.548,.798);
  for(const s of signs){
    for(const t of signs)b.box('fawn',s*.766,t*.253,0,.068,.064,.884);
    b.box('lattice',.373*s,.279,.152,.687,.022,.574);
    b.box('brass',.128*s,.302,.59,.058,.033,.018);
  }
  b.box('rush',0,0,.862,1.752,.672,.072);
  for(const x of [-.513,.248,.515])crockery(b,x,0,.934);
}
// H1731 shows a woven back with a wide gap under the head rail,
// bent arm supports, an open folding underframe and a drop footrest.
function recliner(b){
  const back=t=>[-.236-.404*t,.372+.582*t];
  const plane=(y,z,w=.246)=>[[-w,y,z],[w,y,z]];
  const cloth=(a,c)=>b.face('wicker',[...plane(...a),...plane(...c).reverse()]);
  cloth(back(0),back(1));
  cloth(back(0),[.186,.376]);
  cloth([.186,.376],[.691,.252]);
  for(const s of signs){
    const p=(y,z)=>[s*.263,y,z];
    for(const [a,c] of [[back(0),back(1)],[back(0),[.186,.376]],[[.186,.376],[.691,.252]],
      [[-.416,.016],[.168,.492]],[[.269,.016],[-.411,.536]],[[.665,.016],[.608,.278]]])
      cane(b,p(...a),p(...c),.014);
    arc(b,t=>p(.167-.551*t,.419+.173*Math.min(1,Math.sqrt(6*t))+.021*t),12,.016);
    if(s===1)for(const t of [.096,.159,.688,.745,1])cane(b,...plane(...back(t),.264),.012);
    b.rod('brass',p(-.068,.251),[s*.292,-.068,.251],.021,9,.021,1,true);
  }
  for(const [y,z] of [[.691,.252],[-.406,.054],[.262,.044]])cane(b,...plane(y,z,.265),.013);
}
function promTable(b,w,d){
  cushion(b,'rush',0,0,.69,w,d,.074);
  b.box('oak',0,0,.764,w-.089,d-.089,.004);
  b.box('wicker',0,0,.325,w-.134,d-.128,.036);
  for(const s of signs)for(const t of signs){
    const x=.472*s,y=.284*t;
    cane(b,[x,y,.021],[x,y,.71],.019);
    arc(b,q=>[x*q,y,.245-.134*q*q],6,.011);
    b.rod('brass',[x,y,0],[x,y,.047],.021,8);
  }
}
// St0284, Figs. 85–86. The woven shell has a broad back, bowed
// arms and an open front. Every seat layer uses the very same contour.
// The settee has a long, almost level head rail with intermediate posts.
export function caneShell(w,d){
  const wide=w>1,a=w/2-.021,c=d/2-.022,rad=wide?.119:.137;
  const side=[];
  for(let i=0;i<=7;i++){
    const t=i/7;
    side.push([a,c*.895-(1.895*c-rad)*t,wide?.682+.119*t*t:.637+.031*Math.cos(pi*t)+.179*t*t*t]);
  }
  for(let i=1;i<=8;i++){
    const t=pi*i/16;
    side.push([a-rad+rad*Math.cos(t),-c+rad-rad*Math.sin(t),
      (wide?.801:.785)+(wide?.049:.093)*Math.sin(t)]);
  }
  const mid=Array.from({length:9},(_,i)=>{
    const t=(i-4)/5;
    return [(a-rad)*t,-c,(wide?.85:.878)+(wide?.008:.033)*(1-t*t)];
  });
  const shape=[...side,...mid,...side.reverse().map(([x,y,h])=>[-x,y,h])]
    .map(([x,y,h])=>[x,y,wide?h:.43+(h-.43)*.746]);
  const point=(i,z,inset=0)=>{
    const [x,y]=shape[i];
    const roll=(z-.42)**2;
    return [x*(1-(.027+inset-.102*roll)/a),y*(1-(.021+inset-.076*roll)/c),z];
  };
  const edge=(z,inset)=>shape.map((_,i)=>point(i,z,inset));
  return {shape,point,edge,wide};
}
const pi=Math.PI;
function wrap(b,w,d){
  const {shape,point,edge,wide}=caneShell(w,d);
  const last=shape.length-1;
  const crest=shape.map((p,i)=>point(i,p[2]));
  const shell=(start,end,k)=>{
    let u=0;
    for(let i=0;i<last;i++){
      const a=point(i,start),c=point(i+1,start);
      const h=end?point(i,end):crest[i],t=end?point(i+1,end):crest[i+1];
      const v=u+Math.hypot(c[0]-a[0],c[1]-a[1]);
      b.face(k,[a,c,t,h],1,[[u,start],[v,start],[v,t[2]],[u,h[2]]]);
      u=v;
    }
  };
  for(const [z,h,k] of [[.129,.178,'caneBraid'],[.178,.373,'wicker'],
    [.369,.416,'caneBraid'],[.416,.508,'wicker'],[.508,.552,'caneBraid'],[.552,0,'wicker']])shell(z,h,k);
  roundRail(b,'rush',crest,.015,8);
  for(const z of [.131,.178,.368,.417,.507,.553])roundRail(b,'rush',edge(z),.005,5);
  for(const i of [0,11,...(wide?[17,21]:[]),last-11,last]){
    roundRail(b,'rush',[point(i,.13),point(i,.412),crest[i]],i===0||i===last?.015:.009,7);
  }
  // Splayed feet are let into the base rail. Keep the weave continuous
  // across the corner, including on the wide settee.
  for(const i of [0,10,last-10,last]){
    const [x,y]=point(i,.135);
    const foot=[x+Math.sign(x)*.017,y+Math.sign(y)*.017,.024];
    b.rod('walnut',foot,point(i,.155),.012,8,.022);
    b.rod('brass',[foot[0],foot[1],0],foot,.013,8,.013,1,true);
  }
  // Close the front between the arm posts. The pad is inset even at
  // its widest welt, so its corners cannot escape the woven surround.
  b.face('wicker',[point(0,.242),point(last,.242),point(last,.364),point(0,.364)]);
  for(const h of [.241,.353])cane(b,point(0,h),point(last,h),.012);
  b.face('wicker',edge(.33,.004),.72);
  const pad=[[.334,.023],[.357,.011],[.41,.011],[.429,.017],[.44,.033]].map(([z,i])=>edge(z,i));
  for(let j=1;j<pad.length;j++)b.loft('green',pad[j-1],pad[j],j===1?.78:.96);
  b.face('green',pad.at(-1));
  roundRail(b,'garden',[pad[2][0],pad[2].at(-1)],.004,6);
}

export function wickerPiece(b,k,w,d){
  switch(k){
    case 'wickerSide':case 'wickerArm':seat(b,w,d,k==='wickerArm');break;
    case 'cafeRound':case 'cafe':table(b,k==='cafeRound',w,d);break;
    case 'palmSofa':case 'palmChair':wrap(b,w,d);break;
    case 'palmTea':{
      // The Shipbuilder Fig. 86. The top rests on a wound cane
      // apron. Four legs carry a low tray inside the pierced skirt.
      const ring=(r,z,n=48)=>Array.from({length:n+1},(_,i)=>[r*Math.cos(2*pi*i/n),r*Math.sin(2*pi*i/n),z]);
      for(const a of [0,1,2,3]){
        const pt=(r,z,t=0)=>[r*Math.cos((a+t)*pi/2),r*Math.sin((a+t)*pi/2),z];
        b.rod('wicker',pt(.252,.001),pt(.224,.684),.016,9,.023);
        arc(b,t=>pt(.228,.319+.225*Math.sin(pi*t)**.56,t),20,.013);
        for(let j=1;j<12;j++){
          const t=j/12;
          cane(b,pt(.228,.319+.225*Math.sin(pi*t)**.56,t),pt(.228,.68,t),.006);
        }
      }
      b.rod('wicker',[0,0,.302],[0,0,.326],.224,40,.226,1,true);
      b.rod('wicker',[0,0,.633],[0,0,.704],.251,48,.255,1,true);
      for(const z of [.654,.681,.705])roundRail(b,'rush',ring(.256,z),.007,6);
      b.rod('oak',[0,0,.704],[0,0,.73],.286,64,.292,1,true);
      roundRail(b,'walnut',ring(.288,.723,64),.007,6);
      break;
    }
    case 'recliner':recliner(b);break;
    case 'promTable':promTable(b,w,d);break;
    case 'cafeStand':stand(b);break;
    default:return false;
  }
  return true;
}
