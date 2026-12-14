import * as T from 'three';
import {add,batch,pipe,turn,bolts,fore,port,up,torus,wheel,flange} from './plantParts.js';
import {along} from './batch.js';
import {tau,reversingDrive} from '../ship/engineMotion.js';

// All landings, steps and rail ends also belong to the walkable model.
export function galleries(b,room){
  for(const f of [...room.flats,...room.flights.flatMap(t=>t.treads)]){
    const {x,y,z,w,h}=f;
    b.box('blued',x,y,z-.091,w,h,.082);
    b.box('tread',x,y,z-.009,w,h,.009);
    for(const edge of [f.lo,f.hi])b.box('gunmetal',x,edge,z-.119,w,.044,.132);
    if(w<.43)b.box('bearing',f.a+.012,y,z,.024,h,.007);
    else{
      for(let a=f.a+.37;a<f.b-.1;a+=1.016){
        b.box('blackened',a,y,z,.006,h,.003);
        for(const s of [-1,1])turn(b,'machined',[a+.037,y+s*(h/2-.096),z],up,0,.006,.022,.021,6);
      }
    }
  }
  for(const {a,c,b:q} of room.rails){
    const n=Math.ceil(Math.hypot(...q.map((v,i)=>v-a[i]))/1.14);
    for(let i=0;i<=n;i++){
      const p=along(a,q,i/n);
      turn(b,'blued',p,up,-.092,1.105,.023);
      turn(b,'casting',p,up,-.023,.115,.052,.033);
      for(const z of [.5,.99])turn(b,'bearing',p,up,z-.044,.083,.036,.036,10);
    }
    for(const z of [.5,.998])b.rod(z>.6?'brass':'blued',add(a,up,z),add(q,up,z),z>.6?.026:.019,10);
  }
  for(const f of room.flights)for(const k of [-1,1]){
    const y=f.y+k*(f.w/2-.039);
    b.beam('casting',[f.x,y,f.z+.012],[f.end,y,f.head-.143],.079,.164);
  }
  for(const f of room.flats){
    if(f.id==='Starting platform'){
      for(const y of [-2.272,-1.119,1.119,2.272]){
        b.box('casting',f.x,y,f.z-.244,f.w,.16,.154);
        for(const x of [f.a+.31,f.b-.31]){
          const h=room.bottom;
          b.box('casting',x,y,h,.116,.116,f.z-h-.173);
          b.box('blued',x,y,h,.23,.23,.065);
        }
      }
    }else if(f.id==='Guide gallery'){
      for(let u=f.a+.45;u<f.b;u+=2.131){
        const v=f.y>0?1:-1;
        b.beam('casting',[u,v*3.257,f.z-1.266],[u,v*1.461,f.z-.131],.114);
        b.beam('casting',[u,v*3.394,f.z-.161],[u,v*1.361,f.z-.161],.129);
      }
    }
  }
  // The overhead electric travelling gear is shown diagrammatically on VII.
  const z=room.crane;
  b.box('blued',(room.L+room.K)/2,0,z+.021,room.K-room.L,.229,.281);
  for(const {x,r} of room.columns){
    const p=[x,0,room.bottom],h=z-room.bottom;
    turn(b,'casting',p,up,0,h+.076,r,r,24);
    for(const a of [0,room.mid-room.bottom,room.upper-room.bottom,...(x>room.aft?[room.start-room.bottom]:[])]){
      turn(b,'blued',p,up,a,.042,r+.123);
      turn(b,'casting',p,up,a+.041,.143,r+.077,r);
      bolts(b,add(p,up,a+.044),up,r+.096,10,.022);
    }
    turn(b,'edge',p,up,h-.236,.221,r,r+.098);
    b.box('blued',x,0,z-.043,.771,.633,.093);
    for(const k of [-1,1]){
      b.beam('casting',[x,0,z-.772],[x,k*1.251,z+.097],.102,.149);
      b.box('blued',x,k*1.887,z+.098,.156,3.794,.219);
      b.beam('casting',[x+k*.088,0,room.upper-.899],[x+k*.964,k*1.105,room.upper-.137],.077,.112);
    }
  }
  for(const bank of room.banks){
    const {s,a,b:u,y}=bank;
    const v=s*3.741;
    for(const {x} of room.columns){
      const p=[x,s*7.946,room.bottom];
      turn(b,'casting',p,up,0,6.591,.116);
      for(const h of [0,.254,6.334])turn(b,'blued',p,up,h,.217,.201,.164);
    }
    b.box('blued',bank.x,v,z-.122,u-a,.139,.298);
    for(const h of [z-.172,z+.173])b.box('gunmetal',bank.x,v,h,u-a,.347,.046);
    for(let x=a+.633;x<u;x+=3.051)b.beam('blued',[x,v,z],[x,v,z+.648],.143);
    const t=bank.stations[2].x+1.132;
    b.box('casting',t,v,z-.399,1.735,.67,.237);
    for(const offset of [-.662,.662])turn(b,'machined',[t+offset,v,z-.148],port,-.4,.801,.158);
    turn(b,'blued',[t,v,z-.447],fore,-.434,.867,.277);
    for(let i=-3;i<=3;i++)turn(b,'machined',[t+i*.122,v,z-.447],fore,0,.034,.284);
    for(const k of [-1,1]){
      const p=[t+k*.298,v,z-.516];
      b.rod('iron',p,add(p,up,-1.019),.018);
    }
    b.box('blued',t,v,z-1.659,.71,.21,.193);
    torus(b,'iron',[t,v,z-1.762],port,.126,.037,24,7);
  }
}
function tickDial(kind){
  const c=document.createElement('canvas');c.width=c.height=768;
  const g=c.getContext('2d');g.translate(384,384);g.fillStyle='#f2e6bf';g.fillRect(-384,-384,768,768);
  const ink='#1b2527',red='#992f1c';
  function line(x,y,u,v,width=3,k=ink){
    g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.strokeStyle=k;g.lineWidth=width;g.stroke();
  }
  function label(v,x,y,size,k=ink){
    g.fillStyle=k;g.font='bold '+size+'px Georgia';g.textAlign='center';g.textBaseline='middle';g.fillText(v,x,y);
  }
  for(const r of [267,355,369]){
    g.beginPath();g.arc(0,0,r,0,tau);g.strokeStyle=ink;g.lineWidth=r===355?6:3;g.stroke();
  }
  if(kind==='order'){
    for(let j=-3;j<=3;j++){
      const k=j<0?red:ink;
      g.save();g.rotate(j*.707);
      for(const f of [-1,1]){g.save();g.rotate(f*.3535);line(0,-151,0,-357,3,k);g.restore();}
      label(['STOP','SLOW','HALF','FULL'][Math.abs(j)],0,-317,44,k);
      if(j)label(j>0?'AHEAD':'ASTERN',0,-225,32,k);
      g.restore();
    }
    label('ENGINE',0,104,39);label('TELEGRAPH',0,151,35);label('BELFAST',0,212,23);
  }else{
    const max=kind==='steam'?300:100;
    for(let j=0;j<=100;j++){
      g.save();g.rotate((j-50)*Math.PI/67);
      line(0,-351,0,j%5?-318:-284,j%5?3:6,j>=85?red:ink);
      if(j%10===0)label(Math.round(max*j/100),0,-228,43,j>=85?red:ink);
      g.restore();
    }
    label(kind==='steam'?'STEAM':'REVOLUTIONS',0,109,38);
    label(kind==='steam'?'LB. PER SQ. IN.':'PER MINUTE',0,171,33);
  }
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
  return new T.MeshStandardMaterial({map:tex,roughness:.49});
}
export function drivingStand(parent,palette,room,clock){
  const root=new T.Group();root.name='Starting platform';parent.add(root);
  const faces=new Map(),needles=[];
  function dial(b,p,r,kind,get){
    const v=[-1,0,0];
    turn(b,'bearing',p,v,-r*.51,r*.501,r*1.13,r*1.13,44);
    turn(b,'brass',p,v,-.019,.023,r*1.088,r*1.071,48);
    torus(b,'brass',p,v,r*1.015,r*.051,48);
    if(!faces.has(kind))faces.set(kind,tickDial(kind));
    const face=new T.Mesh(new T.CircleGeometry(r,56),faces.get(kind));
    face.rotation.set(Math.PI/2,0,-Math.PI/2,'ZXY');
    face.position.set(...add(p,v,.006));face.name=kind+' face';root.add(face);
    const needle=batch(root,palette,kind+' needle',n=>{
      n.beam('blackened',[0,0,-.21*r],[0,0,r*.802],r*.059,r*.051);
      n.face('oxideRed',[[0,-.076*r,.677*r],[0,.076*r,.677*r],[0,0,.927*r]]);
      turn(n,'blued',[0,0,0],v,-.016,.032,.116*r);
      turn(n,'bearing',[0,0,0],v,.015,.013,.087*r);
    });
    needle.position.set(...add(p,v,.024));
    needles.push(()=>{needle.rotation.x=get();});
  }
  batch(root,palette,'Telegraphs, regulators and Brown reversing gear',b=>{
    for(const [i,{x,y,z,s}] of room.controls.entries()){
      const w=clock.wings[i],p=[x,y,z],h=1.344;
      for(const [lo,l,a,c,key] of [[0,.063,.238,.237,'blued'],[.063,.141,.199,.139,'casting'],[.204,.877,.139,.089,'casting'],
        [.22,.035,.145,.147,'brass'],[.997,.061,.119,.123,'brass'],[1.048,.101,.105,.156,'casting']])
        turn(b,key,p,up,lo,l,a,c);
      bolts(b,add(p,up,.065),up,.211,10,.018);
      const d=add(p,up,h);
      dial(b,d,.315,'order',()=>.707*Math.sign(w.order)*(Math.abs(w.order)>55?3:Math.abs(w.order)>32?2:w.order?1:0));
      turn(b,'brass',[x+.095,y,z+h+.318],up,0,.147,.118,.039);
      const stand=[x-1.102,y,z];
      turn(b,'blued',stand,up,0,1.328,.057);
      for(const j of [-1,1]){
        const v=add(stand,port,j*.191);
        b.beam('brass',add(stand,up,1.201),add(v,up,1.4),.043);
        dial(b,add(v,up,1.421),.154,j>0?'steam':'rpm',()=>((j>0?215/300:Math.abs(w.rpm)/100)-.5)*100*Math.PI/67);
      }
      const drive=reversingDrive(room.controls[i],room.banks[i]);
      const {ram,length,r}=drive;
      b.box('casting',ram[0],ram[1],z+.055,.855,.566,.738);
      turn(b,'casting',ram,up,.758,.473,.209);
      for(const h of [.746,1.149])turn(b,'blued',ram,up,h,.062,.249);
      for(const j of [-1,1]){
        const a=add(ram,fore,j*.229);
        pipe(b,'copper',[[a[0],a[1],z+.832],[a[0]+j*.111,a[1],z+.832],
          [a[0]+j*.111,a[1],z+.18],[a[0]+j*.111,s*2.796,z+.18],[a[0]+j*.111,s*2.796,z-.32]],.032);
        flange(b,[a[0]+j*.111,a[1],z+.417],up,.039,4);
      }
      turn(b,'blued',add(ram,up,.587),port,-s*.479,s*.466,.068);
      const k=[x-1.333,y-s*.21,z+.889];
      turn(b,'brass',k,port,0,-.215*s,.054);
      const regulator=batch(root,palette,'Regulating wheel',g=>{
        wheel(g,[0,0,0],[0,-s,0],.296,'brass',8);
        turn(g,'dark',[0,0,.224],port,-.018*s,-.114*s,.024);
      });
      regulator.position.set(...add(k,port,-.218*s));
      needles.push(()=>{regulator.rotation.y=w.throttle*5.12*s;});
      const lever=batch(root,palette,'Reversing lever',g=>{
        g.beam('machined',[0,0,0],[0,0,.613],.036,.059);
        turn(g,'dark',[0,0,.59],up,0,.154,.037);
      });
      lever.position.set(ram[0],ram[1]-s*.419,z+.587);
      needles.push(()=>{lever.rotation.y=w.gear*.48;});
      const piston=batch(root,palette,'Hydraulic ram',g=>{
        turn(g,'machined',[0,0,0],up,0,.661,.093);
        turn(g,'bearing',[0,0,.669],fore,-.139,.277,.088);
      });
      const rocker=batch(root,palette,'Weigh shaft arm',g=>{
        const a=[0,-s*r,0];
        g.beam('casting',[0,0,0],a,.145,.154);
        turn(g,'blued',[0,0,0],fore,-.129,.258,.179);
        turn(g,'bearing',a,fore,-.159,.318,.111);
      });
      rocker.position.set(...drive.p);
      const rod=batch(root,palette,'Reversing gear drop rod',g=>{
        const p=[0,0,0];
        turn(g,'machined',p,up,0,length,.05);
        for(const k of [-1,1]){
          const u=k<0?0:length;
          turn(g,'blued',p,up,u,-k*.206,.073,.052);
          turn(g,'bearing',p,up,u-k*.211,-k*.055,.074,.074,8);
          turn(g,'machined',[0,0,u],fore,-.135,.27,.071);
        }
      });
      needles.push(()=>{
        const state=drive.pose(w.gear);
        piston.position.set(...add(state.pin,up,-.669));
        rod.position.set(...state.pin);rod.rotation.x=state.angle;
        rocker.rotation.x=state.theta;
      });
      turn(b,'gunmetal',ram,up,.218,.049,.288);
      for(const j of [-1,1])pipe(b,'copper',[add(add(stand,port,j*.19),up,1.408),
        [x-.782,y+j*.19,z+1.408],[x-.782,y+j*.19,z+.18],[x-.782,s*3.194,z+.18]],.018,8);
    }
  });
  const refresh=()=>{for(const fn of needles)fn();};refresh();
  return {root,refresh};
}
export function treadMaterial(){
  const c=document.createElement('canvas');c.width=c.height=128;
  const g=c.getContext('2d');g.fillStyle='#4d5353';g.fillRect(0,0,128,128);
  for(let i=0;i<4;i++)for(let j=0;j<4;j++){
    g.save();g.translate(i*32+16,j*32+16);g.rotate(((i+j)%2?1:-1)*.68);
    g.fillStyle='#20282b';g.fillRect(-3,-13,8,27);
    g.fillStyle='#979990';g.fillRect(-4,-13,6,25);g.restore();
  }
  const tex=new T.CanvasTexture(c);tex.wrapS=tex.wrapT=T.RepeatWrapping;
  tex.repeat.setScalar(4);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=8;
  return new T.MeshStandardMaterial({map:tex,bumpMap:tex,bumpScale:.0016,roughness:.48,metalness:.52,side:T.DoubleSide});
}
