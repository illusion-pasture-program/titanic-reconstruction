import {turned} from './cabinetry.js';
import {raise} from './batch.js';

const signs=[-1,1];
function pan(b,x,y,z,r,h,shade='copper'){
  const radial=[[0,r*.911],[.021,r],[h-.036,r],[h-.033,r+.008],[h,r],[h+.004,0]];
  turned(b,shade,x,y,z,radial,16);
  turned(b,'brass',x,y,z,[[h,.046],[h+.022,.031],[h+.03,0]],9);
  for(const i of signs)b.box('iron',x+i*r,y,z+h*.663,.107,.075,.035);
}
function door(b,x,y,z,w,h,s){
  const box=(k,X,Z,t,u,d)=>b.box(k,x+X,y+s*d,z+Z,t,.025,u);
  box('gunmetal',0,0,w,h,.011);
  box('iron',0,.034,w-.056,h-.071,.033);
  for(const j of signs){
    box('steel',0,h*.46+j*.402*h,w-.114,.019,.053);
    const x0=x+j*.206*w;
    b.rod('brass',[x0,y+s*.02,z+h*.72],[x0,y+s*.091,z+h*.72],.02,7);
    box('gunmetal',-w*.42,h*(.46+.256*j),.127,.06,.048);
  }
  b.rod('brass',[x-.261*w,y+s*.078,z+h*.72],[x+.261*w,y+s*.078,z+h*.72],.019,8,.019,1,true);
  box('brass',0,h*.394,.104,.053,.057);
}
function legs(b,w,d,z){
  for(const s of signs)for(const i of signs){
    const v=[(w/2-.082)*s,(d/2-.081)*i,0];
    b.rod('gunmetal',v,raise(v,z),.032,8,.04);
    b.rod('iron',v,raise(v,.043),.049,8);
  }
}
function range(b,k,w,d){
  const edge=d/2;
  legs(b,w-.22,d-.22,.221);
  b.box('gunmetal',0,0,.135,w-.086,d-.256,.678);
  b.box('iron',0,0,.795,w,d,.051);
  for(const s of signs){
    const count=k==='range9'&&s===1?4:5,dx=w/count;
    const bar=(h,y,t,key)=>b.rod(key,[.073-w/2,s*y,h],[w/2-.073,s*y,h],t,10,t,1,true);
    for(let i=0;i<count;i++){
      const x=-w/2+(i+.5)*dx;
      door(b,x,s*(edge-.125),.259,dx-.15,.429,s);
      for(const j of signs){
        const u=x+dx*j*.234;
        b.rod('gunmetal',[u,s*.431,.845],[u,s*.431,.863],.28,18,.28,1,true);
        if(j===1||i%2===0)pan(b,u,s*.431,.863,.212,j===1?.316:.178,i%2?'copper':'silver');
        else b.rod('iron',[u,s*.431,.863],[u,s*.431,.875],.223,18,.223,1,true);
      }
      b.box('gunmetal',x,s*(edge-.066),.766,.032,.095,.074);
      for(let j=0;j<10;j++)b.box('iron',x+(j-4.5)*.059,s*(edge-.124),.151,.024,.037,.074);
    }
    bar(.816,edge-.028,.025,'brass');
    bar(1.946,.72,.019,'brass');
    const pt=(x,hi)=>[x,s*(hi?.284:edge),hi?2.346:2.038];
    const a=w/2;
    b.face('steel',[pt(-a,false),pt(a,false),pt(a,true),pt(-a,true)]);
    b.face('gunmetal',[pt(a*s,false),pt(a*s,true),[a*s,-s*.284,2.346],[a*s,-s*edge,2.038]]);
    for(const x of [-a+.16,0,a-.16]){
      const p=[x,s*.719,.846];
      b.rod('brass',p,raise(p,1.257),.027,10);
    }
  }
  b.box('iron',0,0,1.996,w,d,.049);
  b.box('gunmetal',0,0,2.341,w,.57,.022);
}

function machine(b,w,d){
  const leg=d*.41;
  b.box('iron',0,0,.008,w,d,.196);
  for(const s of signs)b.box('gunmetal',.128,s*leg,.197,1.475,.163,.147);
  const roller=(k,x,u,r)=>b.rod(k,[x,0,.879],[u,0,.879],r,24,r,1,true);
  roller('brass',-w*.489,w*.489,.11);
  roller('gunmetal',-.648,.622,.518);
  roller('copper',-.72,-.56,.429);
  for(let j=0;j<32;j++){
    const t=Math.PI*j/16,y=Math.cos(t),z=Math.sin(t);
    b.box('brass',-.665,.421*y,.879+.421*z,.143,.037,.037);
    b.rod('iron',[-.524,.499*y,.879+.499*z],[.574,.499*y,.879+.499*z],.033,5);
  }
  for(const s of signs){
    roller('steel',s*.525,s*.619,.558);
    b.box('iron',s*.765,0,.197,.15,.241,.734);
    b.rod('gunmetal',[s*.682,0,.881],[s*.844,0,.881],.169,12);
  }
  b.box('gunmetal',.214,0,1.375,.361,.268,.137);
  b.box('brass',.214,.138,1.397,.27,.009,.062);
}
export function kitchenPiece(b,k,w,d,h){
  if(k==='range9'||k==='range10')range(b,k,w,d);
  else if(k==='oven'||k==='roaster'||k==='grill'){
    const count=k==='oven'?3:2,y=d/2-.124;
    legs(b,w,d,.26);
    b.box('iron',0,-.069,.221,w-.05,d-.141,h-.325);
    b.box('gunmetal',0,-.069,h-.141,w,d-.14,.126);
    for(let i=0;i<count;i++)door(b,0,y,.28+i*(h-.451)/count,w-.174,(h-.49)/count,1);
  }else if(k==='dynamo')machine(b,w,d);
  else if(k==='boilerPot'){
    b.rod('iron',[0,0,.006],[0,0,.209],.384,16,.263,1,true);
    pan(b,0,0,.187,.384,.891);
    turned(b,'silver',0,0,1.075,[[0,.389],[.075,.274],[.094,.063],[.103,0]],16);
    b.rod('brass',[0,-.38,.23],[0,-.38,1.346],.029);
    b.rod('brass',[0,-.376,1.34],[0,-.154,1.34],.032);
    b.rod('brass',[0,-.139,1.341],[0,-.139,1.184],.035);
  }else if(k==='basket'||k==='fuel'){
    const side=k==='basket'?'oak':'gunmetal';
    const top=h*.82;
    b.box(side,0,0,.007,w-.043,d-.037,top,.8);
    for(const s of signs)for(const z of [.04,top*.53,top-.071])b.box('iron',0,s*(d/2-.018),z,w,.027,.043);
    for(let i=0;i<81;i++){
      const x=((i%9)-4)*w/9.6,y=(Math.floor(i/9)-4)*d/9.6;
      b.box('iron',x,y,top-.024,w*.087,d*.089,.057+h*.103*Math.abs(Math.cos(i*4.7)),.83+(i%3)*.09,i*.683);
    }
  }else if(k==='worktop'||k==='block'||k==='sink'){
    legs(b,w,d,.787);
    b.box('gunmetal',0,0,.167,w-.13,d-.082,.052);
    if(k==='sink'){
      b.box('silver',0,0,.508,w,d,.093);
      for(const s of signs){
        b.box('silver',s*(w/2-.034),0,.583,.056,d,.26);
        b.box('silver',0,s*(d/2-.031),.583,w,.062,.26);
        const x=s*.442;
        b.rod('brass',[x,-.358,.837],[x,-.358,1.277],.027);
        b.rod('brass',[x,-.359,1.271],[x,-.079,1.271],.03);
        b.rod('brass',[x,-.081,1.271],[x,-.081,1.159],.029);
        b.rod('gunmetal',[x,-.36,1.023],[x,-.28,1.023],.025);
      }
    }else if(k==='block'){
      b.box('oak',0,0,.57,w,d,.244);
      for(let i=0;i<16;i++)b.box('pine',(i-7.5)*w/16,0,.812,w/16,d,.01,.863+.083*Math.cos(i*4));
    }else{
      b.box('cream',0,0,.729,w,d,.093);
      for(let i=0;i<4;i++){
        const x=(i-1.5)*.522;
        for(let j=0;j<5;j++)b.rod('china',[x,0,.823+j*.023],[x,0,.843+j*.023],.118,12,.143,1,true);
        pan(b,x,.013,.218,.148,.199);
      }
    }
  }else return false;
  return true;
}
