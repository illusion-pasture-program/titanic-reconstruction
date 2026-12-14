import {turn,torus,tube,batch,up,port,fore,add} from './plantParts.js';
import {telegramSlip,group,clock,label,paper,tau,bulb} from './periodCraft.js';
import {turned,oval,lamp} from './cabinetry.js';
import {bedding} from './stateroom.js';
import {height} from './structure.js';
import {ceilingAt} from './joinery.js';
import {pneumatic} from './marconi.js';

const sides=[-1,1],aft=[-1,0,0],out=[0,-1,0];
function inkstand(b,x,y,z){
  b.box('dark',x,y,z,.179,.088,.014);
  for(const s of sides){
    const p=[x+s*.046,y,z+.014];
    turn(b,'ink',p,up,0,.049,.028,.022,8);
    turn(b,'brass',p,up,.046,.011,.023);
  }
  b.rod('iron',[x-.043,y,z+.07],[x+.024,y+.024,z+.211],.003,8,.005);
}
function accounts(b,x,y,z){
  for(const s of sides){
    const u=x+s*.102;
    b.box('leather',u,y,z,.213,.305,.01);
    paper(b,u,y,z+.011,'ledger',.193,.286,Math.PI,.031);
    b.box('cream',x+s*.007,y,z+.012,.009,.286,.032);
  }
  b.box('velvet',x,y-.041,z+.045,.011,.343,.001);
}
function counter(b){
  b.box('walnut',0,.07,0,1.44,.353,1.032);
  for(const s of sides){
    b.box('dark',0,.071,.065,1.45,.382,.079);
    for(const x of [-.46,0,.46]){
      const y=.07+s*.194;
      b.box('dark',x,y,.212,.422,.022,.724);
      b.box('mahogany',x,y+s*.012,.24,.361,.017,.667);
      turn(b,'brass',[x,y,.812],[0,s,0],0,.051,.012,.019);
    }
  }
  b.box('dark',0,0,1.008,1.513,.548,.062);
  b.box('brass',0,-.276,1.024,1.476,.006,.007);
  b.box('morocco',0,-.058,1.071,1.274,.367,.006);
  accounts(b,-.058,-.059,1.077);
  inkstand(b,-.445,-.145,1.078);
  b.box('cream',.401,-.091,1.078,.253,.172,.023,1,-.039);
  turned(b,'brass',.578,.148,1.07,[[0,.074],[.011,.073],[.024,.029],[.033,.064],[.061,.059],[.087,.036],[.091,.009],[.11,.008],[.116,.016],[.125,.016],[.125,0]]);
}
function files(b,q,enquiry){
  const w=q.length,h=q.height,d=q.breadth;
  b.box('dark',0,-d*.425,.01,w,.052,h-.03);
  for(const s of sides)b.box('walnut',s*(w/2-.021),0,0,.042,d-.02,h-.023);
  b.box('mahogany',0,0,h-.032,w,d,.032);
  b.box('dark',0,0,0,w,d,.116);
  const rows=enquiry?8:5,cols=enquiry?4:1;
  for(let j=0;j<rows;j++){
    const step=(h-.154)/rows,z=.104+j*step;
    b.box('walnut',0,0,z,w-.04,d-.016,.023);
    for(let i=0;i<cols;i++){
      const x=(i-(cols-1)/2)*.29;
      if(enquiry){
        if(i)b.box('mahogany',x-.145,0,z+.021,.016,d-.052,step-.019);
        const n=(i*5+j*3)%8;
        for(let a=0;a<n;a++)b.box(a%3?'cream':'canvas',x+.008*Math.sin(a),.08,z+.024+a*.012,.219,.27,.011,1,a*.017);
        b.box('brass',x,d*.5-.004,z+.003,.072,.008,.016);
      }else{
        for(let k=0;k<13;k++){
          const u=-.519+.086*k,v=.175+.013*Math.sin(7*j+6*k),l=step-.056-.021*Math.cos(k*3.7);
          if(k===10&&j===2)continue;
          const key=['dark','leather','morocco','iron','walnut'][(k*7+j*3)%5];
          b.box(key,u,v-.15,z+.023,.079,.289,l);
          turn(b,key,[u,v-.006,z+.023],up,0,l,.039);
          for(const t of [.13,.73,.89])b.box('bronze',u,v+.033,z+.023+t*l,.062,.002,.005);
          b.box('canvas',u,v+.034,z+l*.56,.045,.002,.034);
        }
      }
    }
  }
}
function office(g,palette,r,model,anim,base){
  const purser=r.id==='c-purser-s-office';
  const window=model.houses.C.openings.find(o=>o.type==='window'&&o.shared.includes(r.id));
  const x=window.centre-r.a,y=window.k-r.y,z=height(model,'C',window.centre,window.k)-base+window.sill;
  const h=window.height;
  batch(g,palette,'Passenger service window',b=>{
    for(const s of sides){
      const v=y+s*.093;
      b.box('walnut',x,v,z+h+.083,1.32,.048,.172);
      b.box('dark',x,v,z+h+.251,1.384,.083,.037);
      label(b,purser?'PURSER’S OFFICE':'ENQUIRY OFFICE',[x,v+s*.025,z+h+.171],.948,.123,s<0?fore:aft);
      for(const u of sides)b.box('bronze',x+u*.547,v,z-.141,.018,.022,h+.192);
    }
    for(let i=-7;i<=7;i++){
      if(Math.abs(i)<3)continue;
      turn(b,'brass',[x+i*.06,y,z+.045],up,0,h-.069,.006);
    }
    const arch=Array.from({length:29},(_,i)=>[x+.18*Math.cos(i*Math.PI/28),y,z+.264+.18*Math.sin(i*Math.PI/28)]);
    tube(b,'bronze',arch,.012);
    for(const s of sides)turn(b,'brass',[x+s*.18,y,z+.045],up,0,.224,.013);
    for(let i=-2;i<=2;i++)turn(b,'brass',[x+i*.06,y,arch[14+4*i][2]],up,0,h-(arch[14+4*i][2]-z),.006);
    b.box('walnut',x,y+.07,z-.01,1.119,.418,.043);
    paper(b,x+.272,y+.168,z+.033,'form',.221,.145,Math.PI,.006);
    if(purser){
      // Against the aft wall above the counter, outside the door approach.
      const carrier=group(g,'Tube station',.209,y-.592,0,Math.PI/2);
      batch(carrier,palette,'Pneumatic pair',o=>{
        pneumatic(o,0,0,ceilingAt(model,r,r.a+.209,r.hi-.592)-base,.456);
        label(o,'TELEGRAMS',[0,.087,1.631],.265,.049,fore);
        o.box('walnut',0,.117,1.587,.331,.052,.086);
      });
    }
    clock(b,[r.w*.5,-r.h/2+.075,1.83],port,.139);
    for(const q of r.furnishings.filter(k=>k.kind==='desk')){
      const u=q.x-r.a,v=q.y-r.y,k=q.z-base+.007;
      inkstand(b,u+.512,v-.32,k+.79);
      paper(b,u+.465,v-.067,k+.791,'ledger',.218,.214,.092,.011);
    }
    if(!purser){
      const u=r.w*.54;
      b.box('dark',u,y-.073,1.305,1.36,.049,.864);
      b.box('morocco',u,y-.105,1.344,1.286,.02,.781);
      label(b,'WHITE STAR LINE',[u,y-.116,2.037],.685,.078,fore);
      for(let i=0;i<4;i++){
        const a=u-.446+i*.297;
        label(b,'notice',[a,y-.123,1.689+.037*Math.sin(i)],.244,.447,fore);
        turn(b,'brass',[a,y-.132,1.891+.037*Math.sin(i)],port,0,.01,.008);
      }
    }
  });
  if(purser){
    const capsule=group(g,'Pneumatic carrier',.209,y-.592+.239,1.169);
    batch(capsule,palette,'Message carrier',b=>{
      turn(b,'leather',[0,0,0],up,0,.153,.037);
      for(const z of [.004,.129])turn(b,'brass',[0,0,z],up,0,.019,.041);
    });
    anim.push(a=>{
      capsule.visible=a.stage==='practice'||a.transit>1.72||a.stage==='sent';
      capsule.position.z=1.169+Math.min(1,Math.max(0,(2.4-a.transit)*2))*(a.transit?.32:0);
    });
  }
}
function bed(b,q){
  const w=q.length,d=q.breadth;
  b.box('dark',0,0,.37,w-.089,d-.053,.086);
  bedding(b,w,d);
  for(const s of sides){
    const x=s*(w/2-.07),h=s===1?.829:1.039;
    b.box('dark',x,0,.147,.084,d-.083,h-.17);
    b.box('mahogany',x+s*.044,0,.208,.014,d-.156,h-.307);
    for(const z of [.232,h-.127])b.box('bronze',x+s*.054,0,z,.008,d-.193,.006);
    turn(b,'walnut',[x,0,h-.055],port,-d/2+.032,d-.064,.05);
    for(const k of sides){
      const y=k*(d/2-.038),p=[x,y,h-.062];
      b.box('dark',x,y,.064,.083,.068,h-.094);
      b.box('brass',x,y,.007,.074,.054,.069);
      b.beam('bronze',[x,y+k*.035,.151],[x,y+k*.035,h-.075],.008);
      turn(b,'dark',p,port,-.032,.064,.064);
      turn(b,'bronze',p,port,k*.036,.009,.043);
      torus(b,'gold',add(p,port,k*.044),port,.042,.005,20,5);
      turn(b,'walnut',p,port,k*.043,.005,.021);
    }
    b.box('dark',0,s*(d/2-.036),.366,w-.171,.046,.056);
    b.box('bronze',0,s*(d/2-.011),.411,w-.176,.004,.006);
  }
}
function hearth(b){
  b.box('dark',0,-.039,.043,.834,.291,1.009);
  b.box('ink',0,.114,.059,.641,.039,.792);
  b.box('gunmetal',0,.035,.003,.913,.373,.045);
  for(const s of sides){
    b.box('mahogany',s*.367,.138,.043,.114,.104,.949);
    b.box('brass',s*.369,.192,.193,.014,.012,.672);
    for(const z of [.111,.857,.918])b.box('bronze',s*.366,.145,z,.121,.113,.022);
    turn(b,'brass',[s*.269,.195,.042],up,0,.289,.013);
    oval(b,'gold',s*.269,.195,.343,.023,.023,.033);
  }
  for(let i=0;i<11;i++)turn(b,'iron',[-.25+i*.05,.181,.053],up,0,.237,.011);
  for(const z of [.091,.175,.26])b.box('gunmetal',0,.195,z,.525,.022,.012);
  const arch=Array.from({length:25},(_,i)=>[.309*Math.cos(i*Math.PI/24),.161,.656+.169*Math.sin(i*Math.PI/24)]);
  tube(b,'bronze',arch,.012);
  for(const z of [.993,1.044])b.box('walnut',0,0,z,.916,.458,.046);
  b.box('gold',0,0,1.038,.894,.449,.01);
}
function rose(b,p,r){
  turn(b,'bronze',p,fore,-.006,.017,r*.41);
  for(let i=0;i<10;i++){
    const a=i*tau/10;
    b.rod('gold',add(p,fore,.012),[p[0]+.001,p[1]+r*Math.cos(a),p[2]+r*Math.sin(a)],r*.17,7,.002);
  }
}
function sconce(b,x,y,z,style){
  turn(b,'brass',[x,y,z],fore,0,.059,.056);
  for(const s of sides){
    const v=y+s*.099;
    const pts=Array.from({length:19},(_,i)=>{
      const u=i/18;
      return [x+.053+.101*Math.sin(u*Math.PI*.74),y+s*.099*u,z+.146*u-.083*Math.sin(u*Math.PI)];
    });
    tube(b,'bronze',pts,.009);
    bulb(b,x+.127,v,z+.133,.027);
    turned(b,style,x+.127,v,z+.154,[[0,.084],[.106,.047],[.112,.047]],18);
    for(const [k,r] of [[.154,.084],[.263,.047]])torus(b,'brass',[x+.127,v,z+k],up,r,.003,24,5);
  }
}

function suiteWalls(g,palette,r,model,z){
  const parlour=r.id==='cabin-c-55',trim=parlour?'dark':'white',H=r.h/2;
  const doors=model.houses.C.openings.filter(o=>o.shared.includes(r.id));
  // Orient the same carved work into the compartment from each wall.
  for(const [x,y,a,span,hole] of [[0,0,0,r.h,r.a],[r.w,0,Math.PI,r.h,r.b],[r.w/2,H,-Math.PI/2,r.w,r.hi]]){
    const side=group(g,'Panelled return',x,y,0,a);
    const cuts=doors.filter(o=>Math.abs(o.k-hole)<.003).map(o=>[(y?o.centre-r.x:(o.centre-r.y)*(x?-1:1)),o.width/2+.124]).sort((a,b)=>a[0]-b[0]);
    const at=(u,d)=>[r.a+x-u*Math.sin(a)+d*Math.cos(a),r.y+y+u*Math.cos(a)+d*Math.sin(a)];
    const point=(u,h,d)=>{
      const [X,Y]=at(u,d);
      return [d,u,(h<0?ceilingAt(model,r,X,Y):height(model,'C',X,Y))+h-z];
    };
    batch(side,palette,'Ormolu and mouldings',b=>{
      const bar=(key,u,v,h,d,w,l=w)=>b.beam(key,point(u,h,d),point(v,h,d),w,l);
      const end=span/2-.085;
      for(const [h,d,w,l,k] of [[-.08,.056,.09,.126,trim],[-.147,.092,.061,.041,trim],[-.172,.101,.022,.014,'brass'],[-.208,.059,.019,.012,'bronze']])bar(k,-end,end,h,d,w,l);
      for(const [u,t] of cuts){
        bar('bronze',u-t,u+t,2.158,.098,.014);
        for(const s of sides)b.beam('brass',point(u+s*t,.129,.064),point(u+s*t,2.158,.064),.009);
        rose(b,point(u,2.293,.071),.084);
        for(const s of sides)tube(b,'brass',Array.from({length:31},(_,i)=>point(u+s*(.036+i*.011),2.296+.025*Math.sin(i*.2),.069)),.006);
      }
      let last=-end;
      for(const [u,gap] of [...cuts,[end,0]]){
        const length=u-gap-last;
        const count=Math.max(1,Math.round(length/(parlour?1.29:1.01)));
        for(let j=0;j<count&&length>.31;j++){
          const l=last+j*length/count+.047,t=l+length/count-.094,m=(l+t)/2;
          if(parlour){
            b.face('walnut',[point(l,.182,.059),point(t,.182,.059),point(t,-.276,.059),point(l,-.276,.059)],.824,null,null,[0,0,1]);
          }
          for(const [bottom,top] of (parlour?[[.186,.716],[.865,-.319]]:[[.221,-.309]])){
            for(const [off,w,key,d] of [[0,.037,trim,.062],[.028,.008,'bronze',.075]]){
              for(const v of [l+off,t-off])b.beam(key,point(v,bottom+off,d),point(v,top-off,d),w);
              for(const h of [bottom+off,top-off])bar(key,l+off,t-off,h,d,w);
            }
          }
          if(t-l>.45){
            const width=(t-l)*.39;
            for(const s of sides){
              const path=Array.from({length:30},(_,i)=>point(m+s*width*i/29,-.41-.076*Math.sin(i*Math.PI/29),.087));
              tube(b,'brass',path,.005);
              for(let i=3;i<28;i+=4)b.rod('gold',path[i],add(add(path[i],port,.018*s),up,-.039),.01,6,.001);
            }
            rose(b,point(m,-.413,.09),.052);
            if(parlour&&t-l>.713){
              for(const s of sides)for(const k of sides){
                const spiral=Array.from({length:39},(_,i)=>{
                  const w=.102*(1-i/45),v=i*.213;
                  return point(m+s*(width-.081+w*Math.cos(v)),1.583+k*(.447+w*Math.sin(v)),.086);
                });
                tube(b,'bronze',spiral,.007);
              }
            }
          }
        }
        last=u+gap;
      }
      if(!y)for(const u of (parlour?[-.084,1.936]:[-2.054,1.925])){
        if(cuts.every(([m,t])=>Math.abs(m-u)>t+.14))sconce(b,...point(u,1.731,.087),parlour?'opal':'roseSilk');
      }
    });
  }
  batch(g,palette,'Drapery and ceiling',b=>{
    for(const q of r.sidelights??[]){
      const x=q.x-r.a,y=q.y-r.y+.161,t=q.z-z+.504;
      b.box(trim,x,y,t,.99,.119,.102);
      b.box('brass',x,y+.064,t+.019,.988,.009,.012);
      for(const sign of sides){
        function cloth(j,k){
          const u=j/24,v=k/18;
          return [x+sign*(.45-u*(.201-.108*Math.sin(v*Math.PI)+.063*Math.cos(v*Math.PI*1.67))),
            y+.035+.028*Math.sin(u*tau*4)+.018*Math.cos(v*tau),t-v*(1.143+.036*Math.cos(u*9))];
        }
        for(let j=0;j<24;j++)for(let k=0;k<18;k++)
          b.face(parlour?'floral':'damask',[cloth(j,k),cloth(j+1,k),cloth(j+1,k+1),cloth(j,k+1)],.93+.065*Math.sin(j));
        tube(b,'gold',Array.from({length:25},(_,j)=>add(cloth(j,10),port,.033)),.008);
        turn(b,'bronze',add(cloth(16,10),port,.042),up,-.127,.123,.021,.006);
      }
    }
    const pt=(x,y)=>[x,y,ceilingAt(model,r,x+r.a,y+r.y)-z-.026];
    for(const d of [.254,.313]){
      for(const s of sides){
        b.beam('cream',pt(d,s*(H-d)),pt(r.w-d,s*(H-d)),.031);
        const x=s===1?d:r.w-d;
        b.beam('white',pt(x,d-H),pt(x,H-d),.029);
      }
    }
  });
}
function tea(b){
  turned(b,'dark',0,0,0,[[0,.222],[.046,.235],[.077,.133],[.133,.089],[.202,.129],[.334,.071],[.532,.069],[.609,.161],[.71,.306]],24);
  turned(b,'mahogany',0,0,0,[[.662,.555],[.703,.593],[.735,.634],[.766,.634],[.782,.615],[.782,0]],64);
  for(const h of [.752,.77])torus(b,'brass',[0,0,h],up,.632,.004,64);
  turn(b,'floral',[0,0,.783],up,0,.004,.275);
  turned(b,'silver',0,0,.787,[[0,.068],[.023,.055],[.063,.038],[.107,.076],[.178,.042],[.202,.052]]);
  for(let i=0;i<11;i++){
    const a=i*2.39,k=i*.011,pt=[k*Math.sin(a),k*Math.cos(a),1.159-.92*k];
    b.rod('leaf',[0,0,.924],pt,.003);
    for(let j=0;j<6;j++)oval(b,i%3?'roseSilk':'linen',pt[0]+.018*Math.cos(j),pt[1]+.018*Math.sin(j),pt[2],.021,.023,.023,7);
  }
  for(const s of sides){
    const x=.215*s,y=.365*s;
    turned(b,'china',x,y,.783,[[0,.056],[.012,.086],[.015,.086],[.009,0],[.012,.027],[.073,.052],[.071,.048],[.029,.027],[.029,0]],22);
    turn(b,'dark',[x,y,.839],up,0,.002,.041);
    torus(b,'gold',[x,y,.855],up,.051,.002);
    torus(b,'china',[x+.053,y,.826],port,.021,.005);
    b.rod('silver',[x-.104,y-.069,.79],[x-.09,y+.062,.79],.004);
  }
  paper(b,.424,-.049,.783,'notice',.188,.267,-.293,.007);
}
function escritoire(b){
  for(const s of sides){
    for(const k of sides){
      const x=s*.464,y=k*.194;
      turned(b,'dark',x,y,0,[[0,.017],[.039,.029],[.087,.019],[.427,.033],[.501,.044],[.57,.031],[.693,.047]]);
      turn(b,'brass',[x,y,0],up,0,.038,.022);
      turn(b,'brass',[x,y,.515],up,0,.025,.047);
    }
    b.box('mahogany',.341*s,0,.56,.363,.451,.172);
    b.box('dark',.341*s,.231,.579,.323,.017,.13);
    turn(b,'gold',[s*.341,.239,.634],port,0,.015,.013);
  }
  b.box('dark',0,0,.729,1.084,.508,.054);
  b.box('morocco',0,.078,.783,.612,.316,.006);
  b.box('mahogany',0,-.176,.783,.733,.134,.176);
  for(let j=-4;j<=4;j++)b.box('dark',j*.075,-.105,.797,.009,.021,.129);
  paper(b,-.065,.091,.789,'notice',.243,.205,-.098,.003);
  inkstand(b,-.392,.083,.784);lamp(b,.419,-.027,.784);
}
export function cDeckRoom(g,palette,r,anim,model){
  const base=g.position.z;
  if(r.id.startsWith('cabin-'))suiteWalls(g,palette,r,model,base);
  else office(g,palette,r,model,anim,base);
  for(const q of r.furnishings){
    const draw={counter,shelves:files,low:hearth,bed,bedstead:bed,cabinet:escritoire,round:tea}[q.kind];
    if(!q.periodPiece)continue;
    if(!draw)throw Error('Missing C deck fitting '+q.id);
    const obj=group(g,q.kind,q.x-r.a,q.y-r.y,q.z+.007-base,q.angle);
    if(q.kind==='counter')telegramSlip(obj,anim,true,.401,-.091,1.102,Math.PI-.039);
    batch(obj,palette,q.kind,b=>draw(b,q,r.id==='c-enquiry-office'));
  }
}
