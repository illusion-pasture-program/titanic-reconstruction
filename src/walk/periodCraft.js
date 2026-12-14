import * as T from 'three';
import {turn,torus,up,add} from './plantParts.js';

export const tau=Math.PI*2;
export const group=(root,name,x=0,y=0,z=0,angle=0)=>{
  const g=new T.Group();g.name=name;root.add(g);
  g.position.set(x,y,z);g.rotation.z=angle;return g;
};
// Original type and ruled stationery. All labels share a single atlas.
// The normals are face-out and the baseline runs left to right as viewed.
const stamps=['MGY','MARCONI’S WIRELESS','MULTIPLE TUNER','MAGNETIC DETECTOR','EMERGENCY','D.C.','A.C.','VOLTS','AMPÈRES',
  'MOTOR','GENERATOR','CHARGE','START','PURSER’S OFFICE','ENQUIRY OFFICE','VALUABLES','ACCOUNTS','LETTERS','TELEGRAMS',
  'C 55','C 57','IN','OUT','CHLORIDE','R.M.S. TITANIC','WIRELESS TELEGRAM','WHITE STAR LINE','CASH BOOK','form','ledger','notice','score'];
export function printStock(palette){
  if(palette.imprint)return;
  const c=document.createElement('canvas');c.width=2048;c.height=1024;
  const ctx=c.getContext('2d');
  stamps.forEach((key,i)=>{
    ctx.save();ctx.translate(i%4*512,Math.floor(i/4)*128);
    ctx.fillStyle='#211b16';ctx.fillRect(0,0,512,128);
    ctx.strokeStyle='#d5aa63';ctx.lineWidth=2;
    ctx.strokeRect(6,6,500,116);ctx.strokeRect(10,10,492,108);
    ctx.fillStyle='#ffe6ae';ctx.font='bold 64px Georgia';ctx.textAlign='center';
    ctx.fillText(key,256,85,454);
    if(i>=28){
      ctx.fillStyle=key==='ledger'?'#e7dfc6':'#f3ebd8';ctx.fillRect(0,0,512,128);
      ctx.fillStyle='#483326';ctx.font='bold 11px Georgia';
      ctx.fillText(['MARCONI’S WIRELESS TELEGRAPH COMPANY, LTD.','R.M.S. TITANIC    •    ACCOUNTS','WHITE   STAR   LINE','RECEIVED'][i-28],256,15);
      for(let j=1;j<10;j++){
        ctx.fillStyle='#a99677';ctx.fillRect(16,13+j*11,480,.8);
        for(let a=0;a<5;a++){
          ctx.fillStyle='#886354';ctx.fillRect(18+96*a,20,.8,93);
          if(a>0&&key==='form'||j>7)continue;
          ctx.fillStyle='#524430';
          for(let k=0;k<11;k++)ctx.fillRect(23+a*96+k*5,8+j*11+2*Math.sin(k*17+j+a),4,1.9);
        }
      }
    }
    ctx.restore();
  });
  const texture=new T.CanvasTexture(c);texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=8;
  palette.imprint=new T.MeshStandardMaterial({map:texture,roughness:.6,side:T.DoubleSide,vertexColors:true});
}
export function label(b,key,p,w,h,right=[0,1,0],top=up){
  const i=stamps.indexOf(key);
  if(i<0)throw Error(key);
  const corners=[[-1,-1],[1,-1],[1,1],[-1,1]];
  b.face('imprint',corners.map(([u,v])=>add(add(p,right,u*w/2),top,v*h/2)),1,
    corners.map(([u,v])=>[(i%4+.5+.495*u)/4,1-(Math.floor(i/4)+.5-.483*v)/8]));
}
export function paper(b,x,y,z,type='form',w=.19,h=.127,angle=0,thick=.009){
  b.box('cream',x,y,z,w,h,thick,1,angle);
  label(b,type,[x,y,z+thick+.0007],w,h,[Math.cos(angle),Math.sin(angle),0],[-Math.sin(angle),Math.cos(angle),0]);
}
export function clock(b,p,axis,r){
  turn(b,'dark',p,axis,0,.071,r+.013);
  torus(b,'brass',add(p,axis,.072),axis,r,.009);
  const across=[-axis[1],axis[0],0],points=[],uv=[];
  for(let j=0;j<48;j++){
    const a=tau*j/48,c=Math.cos(a),s=Math.sin(a);
    points.push(add(add(add(p,axis,.074),across,r*c),up,r*s));
    uv.push([.5+.48*c,.5+.48*s]);
  }
  b.face('clock',points,1,uv,Array.from({length:46},(_,i)=>[0,i+1,i+2]).flat());
}
export function bulb(b,x,y,z,r=.049){
  const p=[x,y,z];
  turn(b,'brass',p,up,0,.04,r*.47);
  for(let j=0;j<9;j++){
    const at=i=>r*Math.sqrt(Math.max(.0002,1-((i-4)/5)**2));
    turn(b,'opal',p,up,.04+j*r*.25,r*.25,at(j),at(j+1),14);
  }
}

// Repeating field and nested guard stripes, after the scale of the carpet
// in the Olympic C57 brochure. The motif and dyes are interpretive.
export function suiteCarpet(ctx,n,random){
  ctx.fillStyle='#402332';ctx.fillRect(0,0,n,n);
  const line=(inset,wide,colour)=>{
    ctx.lineWidth=wide;ctx.strokeStyle=colour;
    ctx.strokeRect(inset,.64*inset,n-2*inset,n-1.28*inset);
  };
  function flower(x,y,r,col){
    ctx.save();ctx.translate(x,y);ctx.scale(1,.64);
    ctx.fillStyle=col;
    for(let i=0;i<6;i++){
      ctx.rotate(Math.PI/3);ctx.beginPath();ctx.ellipse(r*.54,0,r*.44,r*.217,0,0,tau);ctx.fill();
    }
    ctx.fillStyle='#cca571';ctx.beginPath();ctx.arc(0,0,r*.236,0,tau);ctx.fill();ctx.restore();
  }
  for(let i=0;i<42;i++)for(let j=0;j<65;j++){
    const x=i*24+12,y=j*15.63+12;
    flower(x,y,(i+j)%2?10:8,(i+j)%2?'#ac7970':'#8c4e52');
  }
  line(38,55,'#2b2630');line(19,4,'#a87555');line(55,3,'#bc9270');line(69,8,'#512335');
  for(let i=0;i<39;i++)for(const s of [23,n-23])flower(37+i*25,s,11,'#cc966e');
  for(let i=0;i<61;i++)for(const s of [37,n-37])flower(s,32+i*16,11,'#b36c56');
  for(let i=0;i<n*57;i++){
    ctx.fillStyle=random()<.5?'#351f1a3b':'#ead1ba37';ctx.fillRect(random()*n,random()*n,1,2.2);
  }
}

// Each end has its own sheet, so walking between decks never exposes a
// delivered form at the receiving end before the carrier gets there.
export function telegramSlip(parent,anim,office,x,y,z,angle){
  const canvas=document.createElement('canvas');canvas.width=768;canvas.height=512;
  const g=canvas.getContext('2d'),map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
  const sheet=new T.Mesh(new T.PlaneGeometry(.243,.161),
    new T.MeshStandardMaterial({map,roughness:.85}));
  sheet.name='Passenger telegram';sheet.receiveShadow=true;
  sheet.position.set(x,y,z);sheet.rotation.z=angle;parent.add(sheet);
  let prior=null;
  anim.push(wire=>{
    const line=office?wire.draft:['waiting','sent'].includes(wire.stage)?wire.message:'';
    if(prior===line)return;
    prior=line;
    g.fillStyle='#eee5cd';g.fillRect(0,0,768,512);
    g.strokeStyle='#875d41';g.lineWidth=2;
    g.strokeRect(18,18,732,476);
    g.textAlign='center';g.fillStyle='#442c26';g.font='bold 27px Georgia';
    g.fillText('MARCONI’S   WIRELESS   TELEGRAPH',384,65);
    g.font='20px Georgia';g.fillText('R.M.S. TITANIC     •     MGY',384,106);
    for(let i=0;i<6;i++)g.fillRect(35,129+i*64,698,1);
    g.font='italic 29px Georgia';g.textAlign='left';g.fillStyle='#262e42';
    for(let j=0;j<3;j++)g.fillText(line.slice(j*20,j*20+20),53,187+j*64);
    g.font='18px Georgia';g.fillText('WORDS',48,430);
    if(line)g.fillText(String(line.split(' ').length),48,474);
    map.needsUpdate=true;
  });
}
