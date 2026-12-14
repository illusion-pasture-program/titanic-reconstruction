import {weave} from './passageTrim.js';
import {enamelPanel} from './stateroom.js';
import {plaster} from './jacobean.js';
import {poolPalette} from './pool.js';
import {bathPalette} from './bathFinish.js';
import * as T from 'three';
import {clockFace,worldChart,sectionDiagram,rug,scrollwork,starTiles,relief,horizon,stained,figuredCarpet} from './art.js';
import {suiteCarpet} from './periodCraft.js';

export function random(seed=1){
  return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
}
export function tile(size,repeatX,repeatY,draw){
  const el=document.createElement('canvas');el.width=el.height=size;
  const g=el.getContext('2d',{willReadFrequently:true});
  draw(g,size,random(78237));
  const t=new T.CanvasTexture(el);
  t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(1/repeatX,1/repeatY);
  t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;
  return t;
}
function trellis(g,n,r){
  // Alternately bowed ribs on the second-class ceiling, after Fig. 113.
  g.fillStyle='#f2eddf';g.fillRect(0,0,n,n);
  g.save();g.scale(n/4,n/4);
  for(const [k,d,w] of [['#bcb5a5',.012,.065],['#fbfbef',-.012,.05],['#d6cfc3',0,.016]]){
    g.strokeStyle=k;g.lineWidth=w;g.beginPath();
    for(let x=-1;x<=4;x++)for(let y=-1;y<=4;y++){
      const s=(x+y)%2?.27:-.27;
      g.moveTo(x+d,y+d);
      g.bezierCurveTo(x+d+s,y+.17,x+d+s,y+.83,x+d,y+1+d);
      g.moveTo(x+d,y+d);
      g.bezierCurveTo(x+.18,y+d+s,x+.82,y+d+s,x+1+d,y+d);
    }
    g.stroke();
  }
  g.restore();speckle(g,n,r,5);
}
function lattice(g,n,r){
  g.fillStyle='#e1dac5';g.fillRect(0,0,n,n);
  for(const s of [-1,1]){
    for(let i=-6;i<12;i++){
      const x=i*n/5;
      for(const [color,thick] of [['#b3a480',17],['#fffce6',13],['#f7f3df',6]]){
        g.strokeStyle=color;g.lineWidth=thick;g.beginPath();
        g.moveTo(x,0);g.lineTo(x+s*n,n);g.stroke();
      }
    }
  }
  speckle(g,n,r,7);
}
function brocade(g,n,r){
  g.fillStyle='#ecdfbf';g.fillRect(0,0,n,n);
  for(let k=0;k<3;k++)for(let l=0;l<3;l++){
    g.save();g.translate(k*n/2,l*n/2);g.rotate((l+k)*Math.PI/2);
    for(let j=0;j<8;j++){
      g.rotate(Math.PI/4);g.fillStyle=j%2?'#936433':'#9b8d5f';
      g.beginPath();g.ellipse(0,53,14,46,.28,0,Math.PI*2);g.fill();
      g.fillStyle='#d3aa6b';
      g.beginPath();g.ellipse(4,51,10,39,.24,0,Math.PI*2);g.fill();
      g.fillStyle='#895145';g.beginPath();g.ellipse(0,19,10,22,0,0,Math.PI*2);g.fill();
      g.fillStyle='#caa283';g.beginPath();g.ellipse(0,19,7,17,0,0,Math.PI*2);g.fill();
      for(const m of [45,56,68,83]){
        g.fillStyle='#796945';g.beginPath();g.arc(m,m,2.52,0,Math.PI*2);g.fill();
      }
    }
    g.restore();
  }
  speckle(g,n,r,24);
}
function speckle(g,n,r,amount){
  const img=g.getImageData(0,0,n,n),p=img.data;
  for(let i=0;i<p.length;i+=4){
    const v=(r()+r()-1)*amount;
    p[i]+=v;p[i+1]+=v;p[i+2]+=v;
  }
  g.putImageData(img,0,0);
}
function timber(g,n,r,planks){
  const count=planks?32:1,h=n/count;
  for(let j=0;j<count;j++){
    const y=j*h,base=planks?175+r()*32:160,split=r()*n;
    g.fillStyle='rgb('+base+','+base+','+base+')';g.fillRect(0,y,n,h);
    g.save();g.beginPath();g.rect(0,y,n,h);g.clip();
    for(let i=0;i<h*4;i++){
      const v=y+h*r(),k=r(),a=n*r();
      g.strokeStyle=i%3?'rgba(47,32,16,'+(.035+r()*.1)+')':'rgba(255,247,221,'+(.075+r()*.2)+')';
      // Wrap every strand crossing the cut back to the opposite edge.
      // Repeating the tile then has no shared end joint across the deck.
      g.lineWidth=.2+1.4*r();g.beginPath();
      for(let u=a-n;u<=a+n+1;u+=n){
        if(u+n*.54 < -1||u>n+1)continue;
        g.moveTo(u,v);
        g.bezierCurveTo(u+n*.14,v+4*k,u+n*.25,v-7*k,u+n*.54,v+2*k);
      }
      g.stroke();
    }
    if(planks){
      g.fillStyle='#221a12bd';g.fillRect(0,y,n,1.25);g.fillRect(split,y,1,h);
      g.fillStyle='#fff7e17e';g.fillRect(0,y+1.25,n,.7);
      for(const a of [split-4,split+4]){
        for(const b of [.27,.73]){
          g.fillStyle='#79654ab0';g.beginPath();g.arc(a,y+b*h,.85,0,2*Math.PI);g.fill();
        }
      }
    }
    g.restore();
  }
  speckle(g,n,r,13);
}
function tilework(g,n,r){
  const u=n/8;
  for(let i=0;i<8;i++)for(let j=0;j<8;j++){
    const x=i*u,y=j*u;
    g.fillStyle='#aea48c';g.fillRect(x,y,u,u);
    g.fillStyle='rgb('+(229+r()*14)+','+(219+r()*14)+','+(193+r()*14)+')';
    g.fillRect(x+1,y+1,u-2,u-2);
    g.save();g.translate(x+u/2,y+u/2);g.rotate(Math.PI/4);
    g.fillStyle='#243137';g.fillRect(-.12*u,-.12*u,.24*u,.24*u);
    g.restore();
  }
  speckle(g,n,r,15);
}
function plating(g,n,r){
  g.fillStyle='#ecebe8';g.fillRect(0,0,n,n);
  const h=n/4;
  for(let j=0;j<4;j++){
    const y=j*h,s=j%2?n*.24:n*.74;
    g.fillStyle='#18191863';g.fillRect(0,y,n,2);g.fillRect(s,y,1.3,h);
    g.fillStyle='#ffffff';g.fillRect(0,y+2,n,2);
    // The pattern is finish detail. It is not a rivet schedule.
    for(let i=0;i<40;i++)for(const [a,b] of [[(i+.5)*n/40,y+8],[s-6,y+(i+.5)*h/10]]){
      if(b>y+h)continue;
      g.fillStyle='#25272b80';g.beginPath();g.arc(a,b+1,2.4,0,2*Math.PI);g.fill();
      g.fillStyle='#ffffff';g.beginPath();g.arc(a-.4,b-1,2.1,0,2*Math.PI);g.fill();
    }
  }
  speckle(g,n,r,10);
}

function jacquard(g,n,r){
  g.fillStyle='#e3d7bb';g.fillRect(0,0,n,n);
  for(let j=0;j<=8;j++)for(let i=-1;i<=8;i++){
    g.save();g.translate(n*(i+(j%2)*.5)/8,n*j/8);
    g.strokeStyle='#9d8c7c';g.lineWidth=1.5;g.fillStyle='#b4a998';
    for(let a=0;a<8;a++){
      g.beginPath();g.moveTo(0,2);g.bezierCurveTo(-12,12,3,26,0,29);
      g.bezierCurveTo(-1,21,11,11,0,2);g.fill();g.stroke();g.rotate(Math.PI/4);
    }
    g.fillStyle='#fbf3d5';g.beginPath();g.arc(0,0,5,0,Math.PI*2);g.fill();g.restore();
  }
  speckle(g,n,r,25);
}

// Small alternating raised lozenges on a cast tread. An individual
// tread supplies its own radial UV frame. No hull seams or rivet rows.
function chequer(g,n,random){
  g.fillStyle='#a6a6a6';g.fillRect(0,0,n,n);
  const pitch=n/8;
  for(let i=0;i<8;i++)for(let j=0;j<8;j++){
    g.save();
    g.translate((i+.5)*pitch,(j+.5)*pitch);
    g.rotate((i+j)%2?Math.PI/4:-Math.PI/4);
    for(const [scale,shade] of [[1,'#858585'],[.89,'#c8c8c8'],[.68,'#e0e0e0']]){
      g.save();g.scale(pitch*scale,pitch*scale);
      g.fillStyle=shade;g.beginPath();
      g.moveTo(-.54,0);g.lineTo(0,-.145);g.lineTo(.54,0);g.lineTo(0,.145);
      g.closePath();g.fill();g.restore();
    }
    g.restore();
  }
  speckle(g,n,random,12);
}

export function materials(model){
  const planks=tile(1024,5.6,3.9,(g,n,r)=>timber(g,n,r,true));
  const wood=tile(512,2,.86,(g,n,r)=>timber(g,n,r,false));
  const lino=tile(512,2.2,2.2,tilework);
  const plate=tile(1024,5.4,4.8,plating);
  const tread=tile(256,.205,.205,chequer);
  const numbers=tile(512,1,1,(g,n)=>{
    g.fillStyle='#f8f5ea';g.fillRect(0,0,n,n);
    g.font='bold 101px Georgia';g.textAlign='center';g.textBaseline='middle';g.fillStyle='#24262b';
    for(let i=0;i<16;i++)g.fillText(String(i+1),(i%4+.5)*128,(Math.floor(i/4)+.54)*128,104);
  });
  const canvas=tile(256,.7,.7,(g,n,r)=>{
    g.fillStyle='#ece5d2';g.fillRect(0,0,n,n);
    for(let i=0;i<n;i+=2){
      g.fillStyle='rgba(82,65,50,.05)';g.fillRect(i,0,1,n);g.fillRect(0,i,n,1);
    }
    speckle(g,n,r,19);
  });
  const ribs=tile(512,1,1,plaster);
  const pattern=tile(512,.93,.93,jacquard);
  const enamel=tile(1024,1,1,enamelPanel);
  const dial=tile(512,1,1,(g,n)=>{
    g.fillStyle='#fbebc9';g.fillRect(0,0,n,n);
    g.translate(n*.5,n*.5);g.lineWidth=3;g.strokeStyle='#462d19';
    for(const r of [243,190,133,41]){g.beginPath();g.arc(0,0,r,0,2*Math.PI);g.stroke();}
    for(let i=0;i<60;i++){
      g.fillStyle=i<30?'#973624':'#183438';g.fillRect(-2,-240,4,i%5?16:45);
      if(i%5===0){g.beginPath();g.moveTo(0,-44);g.lineTo(0,-193);g.stroke();}
      g.rotate(Math.PI/30);
    }
  });
  const ornate=tile(512,1,1,scrollwork),carving=tile(768,1,1,relief);
  const mat=(color,roughness=.66,metalness=.01,map=null,more={})=>new T.MeshStandardMaterial({
    color,roughness,metalness,map,vertexColors:true,side:T.DoubleSide,...more});
  const basic=color=>new T.MeshBasicMaterial({color,side:T.DoubleSide,vertexColors:true});
  const metal=color=>mat(color,.53,.22,plate,{bumpMap:plate,bumpScale:.004});
  const grain=(color,r=.4)=>mat(color,r,.02,wood,{bumpMap:wood,bumpScale:.0015});
  return {
    ...model.baths?poolPalette(mat,tile,model.baths.pool):{},
    ...bathPalette(mat,tile),
    plaster:mat(0xfffdf8,.67,0,ribs,{bumpMap:ribs,bumpScale:.012}),
    wilton:mat(0xc6b3a4,.92,.014,tile(512,1.29,1.29,(g,n,r)=>{
      figuredCarpet(g,n,r);g.fillStyle='rgba(51,55,52,.24)';g.fillRect(0,0,n,n);speckle(g,n,r,22);
    })),
    aubusson:mat(0xe6c098,.91,.015,tile(512,3.1,3.1,figuredCarpet)),
    marquetry:mat(0xe8ceaf,.56,.031,tile(512,2.17,2.17,(g,n,r)=>figuredCarpet(g,n,r,true))),
    seascape:mat(0xffffff,.71,0,tile(1024,1,1,horizon)),
    leaded:mat(0xffffff,.25,.08,tile(512,1,1,(g,n,r)=>stained(g,n,r,false)),{emissive:0xf2e5ca,emissiveIntensity:.19}),
    painted:mat(0xffffff,.25,.08,tile(512,1,1,(g,n,r)=>stained(g,n,r,true)),{emissive:0xffdaa5,emissiveIntensity:.13}),
    teak:mat(0xf6d498,.62,0,planks,{bumpMap:planks,bumpScale:.008}),
    pine:mat(0xf0dcb6,.68,0,planks,{bumpMap:planks,bumpScale:.007}),
    oak:grain(0xe39a58),walnut:grain(0x9c542f),dark:grain(0x65301c),mahogany:grain(0xaf5132),
    cream:mat(0xfff4d6),white:mat(0xf8f7ee),ceiling:mat(0xf0e9d7),
    enamel:mat(0xfffbf5,.44,.013,enamel,{bumpMap:enamel,bumpScale:.008}),
    coverlet:mat(0xf9edd9,.87,0,canvas,{bumpMap:canvas,bumpScale:.0014}),
    scroll:mat(0xffffff,.42,.26,ornate,{alphaTest:.33,alphaToCoverage:true}),
    relief:mat(0xffffff,.47,.08,carving,{bumpMap:carving,bumpScale:.013}),
    stars:mat(0xffffff,.38,.01,tile(512,1.92,1.92,starTiles)),
    clock:mat(0xffffff,.48,.01,tile(512,1,1,clockFace)),
    chart:mat(0xffffff,.44,.06,tile(1024,1,1,worldChart)),
    section:mat(0xffffff,.44,.06,tile(1024,1,1,(g,n)=>sectionDiagram(g,n,model)),{emissive:0xffac66,emissiveIntensity:.08}),
    rug:mat(0xffffff,.96,0,tile(1024,1,1,rug)),
    suiteCarpet:mat(0xffffff,.95,0,tile(1024,1,1,suiteCarpet)),
    runner:mat(0xefdfcf,.96,0,tile(512,.94,1,weave)),
    carpet:mat(0x62594f,.94,0,pattern,{bumpMap:pattern,bumpScale:.001}),
    cork:mat(0x956445,.61,.02,canvas),tile:mat(0xe0e6e2,.35,.05,lino),
    parquet:mat(0xe5af72,.35,.05,planks,{bumpMap:planks,bumpScale:.004}),
    silver:mat(0xeeeeea,.21,.8),mirror:mat(0xbad1da,.13,.76),copper:mat(0xc56b37,.31,.59),
    ink:mat(0x1b1714,.33,.21),china:mat(0xfffcf0,.21,.06),
    linen:mat(0xfffcf4,.85,0,canvas,{bumpMap:canvas,bumpScale:.0007}),
    leather:mat(0x703327,.46,.02,canvas,{bumpMap:canvas,bumpScale:.0009}),
    wool:mat(0x566a72,.9,0,canvas),leaf:mat(0x497132,.57),
    roseSilk:mat(0xe88b88,.72,.01,canvas,{emissive:0xf25e45,emissiveIntensity:.48}),
    trellis:mat(0xfffcf6,.81,.01,tile(512,2.373,2.373,trellis)),
    lattice:mat(0xfff9f2,.72,.01,tile(512,1.026,1.125,lattice)),
    floral:mat(0xf6eddc,.81,.02,tile(512,.394,.394,brocade)),fawn:grain(0xf0c79a),
    morocco:mat(0x225143,.511,.02,canvas,{bumpMap:canvas,bumpScale:.0009}),
    damask:mat(0x44616a,.77,0,pattern),velvet:mat(0x99352c,.79,0,pattern),
    etched:mat(0xcce0e5,.56,.09,canvas,{emissive:0xffefd0,emissiveIntensity:.5}),
    canvas:mat(0xddc5a1,.93,0,canvas),boatNo:mat(0xffffff,.62,0,numbers),
    dial:mat(0xffffff,.28,.11,dial),
    lino:mat(0xffffff,.58,.01,lino,{bumpMap:lino,bumpScale:.0015}),
    bronze:mat(0xe3a661,.31,.652),
    iron:mat(0x272729,.49,.48),gunmetal:mat(0x5b6364,.56,.57),brass:mat(0xdb9e40,.27,.76),
    mast:metal(0xc78952),buff:metal(0xf3aa55),black:metal(0x21252a),oxide:metal(0x9d3927),ivory:metal(0xfbf9ed),
    treadIron:mat(0x889096,.6,.32,tread,{bumpMap:tread,bumpScale:.002}),
    steel:metal(0x859395),rudder:mat(0xffffff,.54,.24),paint:mat(0xe7e2d1,.5,.16),
    gold:mat(0xffc245,.38,.45),rope:mat(0x917358,.83),rubber:mat(0x27262a,.84),
    glass:mat(0x7fa8b8,.14,.32,null,{transparent:true,opacity:.38,depthWrite:false}),
    cabinGlass:mat(0x7fa8b8,.14,.32,null,{transparent:true,opacity:.38,depthWrite:false,emissive:0xffb661}),
    seaLamp:mat(0xfff7da,.23,.13,null,{emissive:0xffc571}),
    starLamp:mat(0x135843,.23,.12,null,{emissive:0x05ff91}),
    portLamp:mat(0x9e2015,.23,.12,null,{emissive:0xff2108}),
    screenGlass:mat(0x18313c,.15,.10,null,{transparent:true,opacity:.54,depthWrite:false}),
    window:mat(0x142d37,.16,.13,null,{transparent:true,opacity:.67,depthWrite:false}),
    diffuser:basic(0xfff6da),frosted:mat(0xfff6ce,.51,0,null,{emissive:0xffedbe,emissiveIntensity:.72}),
    opal:mat(0xfff5db,.31,.02,null,{emissive:0xffe3b4,emissiveIntensity:.65}),
    cutBowl:mat(0xfff9ea,.14,.18,null,{transparent:true,opacity:.8,depthWrite:false,emissive:0xffdb9c,emissiveIntensity:.23}),
    bulbGlass:mat(0xffedd4,.12,.14,null,{transparent:true,opacity:.24,depthWrite:false}),
    filament:basic(0xffdf9a),
    litPort:mat(0x294653,.17,.07,null,{transparent:true,opacity:.54,depthWrite:false,emissive:0xffad52,emissiveIntensity:0}),
    pane:mat(0x385967,.19,.46),red:mat(0x772920,.91),green:mat(0x244c43,.73),
    light:basic(0xffebbe),void:basic(0x0c0e11)
  };
}
