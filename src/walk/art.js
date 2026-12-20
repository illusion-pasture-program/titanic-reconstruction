import coast from '../../data/evidence/chart-coast.json' with {type:'json'};

function shape(g,points,fill,stroke=null){
  g.beginPath();
  for(const [x,y] of points)g.lineTo(x,y);
  if(fill){g.closePath();g.fillStyle=fill;g.fill();}
  if(stroke){g.strokeStyle=stroke;g.stroke();}
}

function ground(g,n){
  g.fillStyle='#fff2cc';g.fillRect(0,0,n,n);
  g.lineWidth=n*.003;
  g.strokeStyle='#805329';
  for(const t of [.017,.023,.046,.054])g.strokeRect(t*n,t*n,(1-2*t)*n,(1-2*t)*n);
  g.translate(n/2,n/2);
}

export function clockFace(g,n,minutes=610){
  g.save();
  g.resetTransform();
  ground(g,n);
  const circle=(r,w,color)=>{
    g.strokeStyle=color;g.lineWidth=w;g.beginPath();g.arc(0,0,r,0,Math.PI*2);g.stroke();
  };
  circle(n*.483,n*.066,'#b99752');circle(n*.442,5,'#4c341e');circle(n*.286,2,'#402f1e');
  g.fillStyle='#1b1a15';g.textAlign='center';g.font='600 39px Georgia';
  for(let i=0;i<60;i++){
    g.fillRect(-1.6,-n*.428,3.2,i%5?6:13);
    if(i%5===0)g.fillText(['XII','I','II','III','IIII','V','VI','VII','VIII','IX','X','XI'][i/5],0,-n*.31,82);
    g.rotate(Math.PI/30);
  }
  for(const [len,a] of [[.37,Math.PI*(minutes%60)/30],[.26,Math.PI*(minutes%720)/360]]){
    g.save();g.rotate(a);
    shape(g,[[-4,24],[-4,-len*n*.61],[-9,-len*n*.71],[0,-len*n],[9,-len*n*.71],[4,-len*n*.61],[4,24]],'#1e1811');
    g.restore();
  }
  circle(4,11,'#957337');
  g.restore();
}
export function worldChart(g,n,light=false){
  ground(g,n);
  const project=([lon,lat])=>[n*.00238*lon,-n*.0044*lat];
  g.fillStyle=light?'#f2e6cb':'#628d97';g.fillRect(-n*.43,-n*.4,n*.86,n*.8);
  g.lineWidth=.8;
  for(const ring of coast.rings)shape(g,ring.map(project),light?'#776047':'#d7a96d','#3b4028');
  for(let i=-16;i<17;i++){
    const line=a=>a.map(project);
    const x=i*10;
    shape(g,line([[x,90],[x,-90]]),null,'#d6dfb585');
    if(i<9&&i>-9)shape(g,line([[-180,x],[180,x]]),null,'#d6dfb585');
  }
  g.textAlign='center';g.fillStyle='#352614';g.font='bold 36px Georgia';
  g.fillText('T H E    W O R L D',0,-n*.405);
  g.fillText('W H I T E    S T A R    L I N E',0,n*.437);
  g.font='italic 25px Georgia';g.fillStyle=light?'#42372c':'#f4e2b0';
  for(const [x,y,t] of [[-34,29,'Atlantic'],[-127,1,'Pacific'],[73,-15,'Indian Ocean']])g.fillText(t,...project([x,y]));
}

// H1730 and st0218. Small darker insets, long diagonal fore-and-aft
// joints. A four-by-four repeat keeps the mottling from tiling at each inset.
export function diamondChecks(g,n,rng){
  const t=n/4;
  g.fillStyle='#bdaa8d';g.fillRect(0,0,n,n);
  g.strokeStyle='#80694722';g.lineWidth=.83;
  for(let j=-4;j<=4;j++){
    g.beginPath();g.moveTo(0,j*t);g.lineTo(n,n+j*t);g.stroke();
    g.beginPath();g.moveTo(0,n+j*t);g.lineTo(n,j*t);g.stroke();
  }
  for(let i=0;i<4;i++)for(let j=0;j<4;j++){
    g.save();g.translate((i+.5)*t,(j+.5)*t);g.rotate(Math.PI/4);
    g.fillStyle='#78654f';g.fillRect(-.093*t,-.093*t,.186*t,.186*t);g.restore();
  }
  for(const [width,count] of [[26,2300],[9,12500],[1.3,43000]]){
    for(let j=0;j<count;j++){
      const x=rng()*n,y=rng()*n,d=width*(.3+rng()*.6);
      g.fillStyle=rng()<.5?'rgba(103,87,63,.054)':'rgba(255,247,222,.052)';
      g.beginPath();g.ellipse(x,y,d,d*.364,rng()*Math.PI,0,Math.PI*2);g.fill();
    }
  }
}

// Oval followed by four slots along the foot of the walls. This is
// the visible register, with a shadow behind each perforation.
export function gymGrille(g,n){
  const fill=g.createLinearGradient(0,0,0,n);
  for(const [t,h] of [[0,'#3b3732'],[.12,'#8e8373'],[.36,'#a79d8e'],[.89,'#847766'],[1,'#413c35']])
    fill.addColorStop(t,h);
  g.fillStyle=fill;g.fillRect(0,0,n,n);
  for(const [x,w,h] of [[.135,.07,.314],[.322,.035,.397],[.506,.035,.397],[.694,.035,.397],[.875,.035,.397]]){
    for(const [dy,k] of [[.014,'#d3c6b3'],[0,'#221f1a']]){
      g.fillStyle=k;g.beginPath();
      if(w>.04)g.ellipse(n*x,n*(.5+dy),n*w,n*h,0,0,Math.PI*2);
      else g.roundRect(n*(x-w),n*(.5-h+dy),2*w*n,2*h*n,.03*n);
      g.fill();
    }
  }
}

// These are horizontal perforated plates, separate from the sloping
// skirting in H1730. Longitudinal repeat in U, full width in V.
export function floorSlots(g,n,wide){
  const rows=wide?4:1,columns=wide?4:7;
  g.fillStyle=wide?'#736c61':'#917752';g.fillRect(0,0,n,n);
  for(const edge of [0,.94]){
    g.fillStyle='#4c4236';g.fillRect(0,n*edge,n,.06*n);
    g.fillStyle='#cdb997';g.fillRect(0,n*edge,n,.014*n);
  }
  for(let i=0;i<rows;i++)for(let j=-1;j<=columns;j++){
    const x=(j+.5*(i%2)+.5)*n/columns,y=n*(.5+.76*((i+.5)/rows-.5));
    const w=n*(wide?.151:.082),h=n*(wide?.105:.38);
    for(const [d,c] of [[.014,'#b4a384'],[0,'#201d19']]){
      g.fillStyle=c;g.beginPath();g.roundRect(x-w/2,y-h/2+d*n,w,h,.026*n);g.fill();
    }
  }
}

export function rug(g,n,r){
  g.fillStyle='#842e25';g.fillRect(0,0,n,n);
  g.translate(n/2,n/2);
  function edge(offset,t,c){
    g.strokeStyle=c;g.lineWidth=t;
    const a=n*.5-offset;g.strokeRect(-a,-a,a*2,a*2);
  }
  edge(9,20,'#271d1e');edge(24,8,'#eac184');edge(64,69,'#263b42');
  edge(99,9,'#b88849');edge(112,7,'#dcc68f');edge(124,8,'#5b2019');
  function flower(x,y,r,petals,c1,c2){
    g.save();g.translate(x,y);
    for(let j=0;j<petals;j++){
      g.rotate(Math.PI*2/petals);g.beginPath();g.moveTo(0,0);
      g.bezierCurveTo(r*.34,-r*.36,r*.83,-r*.16,r,0);
      g.bezierCurveTo(r*.83,r*.16,r*.34,r*.36,0,0);
      g.fillStyle=j%2?c1:c2;g.fill();
      g.strokeStyle='#371814';g.lineWidth=1.2;g.stroke();
    }
    g.fillStyle='#e8c698';g.beginPath();g.arc(0,0,.165*r,0,Math.PI*2);g.fill();g.restore();
  }
  for(let side=0;side<4;side++){
    g.rotate(Math.PI/2);
    for(let i=0;i<14;i++)flower(-448+i*64,-448,29,8,'#b35c3e','#e9ca95');
    for(let i=0;i<9;i++)flower(-328+i*82,-337,35,6,'#d79b55','#426653');
  }
  for(let x=-3;x<=3;x++)for(let y=-3;y<=3;y++){
    const t=Math.hypot(x,y);
    if(t>=2.99)flower(x*88,y*88,42,8,'#b67644','#cccba3');
  }
  flower(0,0,271,16,'#3b6256','#e4bd81');flower(0,0,196,12,'#823725','#263843');
  flower(0,0,92,8,'#ae763e','#e5c990');
  const img=g.getImageData(0,0,n,n),p=img.data;
  for(let i=0;i<p.length;i+=4){
    const k=(r()-.5)*46;
    p[i]+=k;p[i+1]+=k;p[i+2]+=k;
  }
  g.putImageData(img,0,0);
}

// Repeating open ironwork with bronze rosettes. The transparent spaces
// really are open in the depth pass and in shadows.
export function scrollwork(g,n){
  g.scale(n/512,n/512);
  g.strokeStyle='#211914';g.lineCap='round';
  const stroke=(path,w,c='#201813')=>{
    g.strokeStyle=c;g.lineWidth=w;g.stroke(new Path2D(path));
  };
  for(const i of [-1,1]){
    g.save();g.translate(256,0);g.scale(i,1);
    stroke('M0 8 L256 8 L256 504 L0 504',15);
    stroke('M0 16 Q-4 73 49 145 C104 217 166 314 94 398 C52 452 222 503 216 359 C210 243 106 271 129 322 C139 342 175 338 161 306',13);
    stroke('M246 31 C178 59 252 155 197 192 C91 263 25 110 101 76 C176 42 178 150 133 129 Q111 114 132 102',12);
    stroke('M0 481 Q-4 431 25 387 C85 301 45 256 102 243 Q218 230 242 282',13);
    stroke('M112 30 Q46 31 40 91 Q-6 16 37 13 M42 282 C12 259 36 194 68 198',10);
    stroke('M29 340 Q-3 341 3 289 Q6 271 19 256',9);
    stroke('M163 16 Q210 36 205 92 C235 52 215 13 187 16',9);
    stroke('M0 389 Q49 419 47 462 Q49 495 18 485',13);
    g.restore();
  }
  function flower(x,y,r){
    g.save();g.translate(x,y);g.scale(r,r);
    for(let j=0;j<8;j++){
      g.rotate(Math.PI/4);
      g.fillStyle=j%2?'#d3a456':'#9b682d';
      g.fill(new Path2D('M0 0 Q-22 -24 0 -44 Q22 -24 0 0'));
    }
    g.fillStyle='#f4ca69';g.beginPath();g.arc(0,0,12,0,Math.PI*2);g.fill();
    g.restore();
  }
  for(const x of [44,468])for(const y of [49,460])flower(x,y,.72);
  flower(256,235,1.2);flower(256,72,.65);
}

export function starTiles(g,n,r){
  const h=n/6;
  for(let j=0;j<6;j++)for(let i=0;i<6;i++){
    g.fillStyle='#b69868';g.fillRect(i*h,j*h,h,h);
    g.fillStyle=i%2===j%2?'#efe0bb':'#f4e7cc';g.fillRect(i*h+1,j*h+1,h-2,h-2);
  }
  for(let j=0;j<2;j++)for(let i=0;i<2;i++){
    g.save();g.translate((i*3+1.5)*h,(j*3+1.5)*h);g.scale(h,h);
    for(let k=0;k<8;k++){
      shape(g,[[0,0],[.134,-.13],[0,-.504]],k%2?'#4d3531':'#201b1a');
      shape(g,[[0,0],[-.14,-.14],[0,-.504]],k%2?'#b39064':'#816042');
      g.rotate(Math.PI/4);
    }
    g.restore();
  }
}

export function figuredCarpet(g,n,r,wood=false){
  const unit=n/4;
  g.fillStyle=wood?'#503729':'#56382f';g.fillRect(0,0,n,n);
  for(let i=0;i<4;i++)for(let j=0;j<4;j++){
    g.save();g.translate((i+.5)*unit,(j+.5)*unit);g.scale(unit,unit);
    for(const [d,c] of [[.49,'#473228'],[.469,'#c5a470'],[.438,wood?'#99744e':'#543634']]){
      g.fillStyle=c;g.fillRect(-d,-d,2*d,2*d);
    }
    for(let a=0;a<4;a++){
      g.fillStyle=wood?'#503327':'#425556';g.lineWidth=.009;g.strokeStyle='#c7a879';
      g.beginPath();g.moveTo(.392,.393);g.bezierCurveTo(.49,-.01,-.017,.482,.392,.393);g.fill();g.stroke();
      for(let k=0;k<3;k++){
        const t=.131+.104*k;
        g.fillStyle=wood?'#c79766':'#8d6653';g.beginPath();
        g.moveTo(0,0);g.bezierCurveTo(-.272,t,-.046,t,0,t+.036);
        g.bezierCurveTo(.036,t,.269,t,0,0);g.fill();g.stroke();
      }
      g.rotate(Math.PI/2);
    }
    g.beginPath();g.arc(0,0,.053,0,Math.PI*2);g.fillStyle='#d2ad75';g.fill();
    g.restore();
  }
  for(let i=0;i<n;i+=2){
    g.fillStyle='rgba(255,220,160,.055)';g.fillRect(0,i,n,1);
    g.fillStyle='rgba(52,29,18,.062)';g.fillRect(i,0,1,n);
  }
}

// A stylized carved relief based on the subject described with Fig. 73.
// The clock bezel, capitals and pediment are independent solid details.
export function relief(g,n,r){
  g.scale(n/768,n/768);
  g.fillStyle='#89441b';g.fillRect(0,0,768,768);
  for(let j=0;j<2000;j++){
    g.strokeStyle=j%2?'#3f200e17':'#f3ac6a17';
    const y=r()*768;g.beginPath();g.moveTo(0,y);g.bezierCurveTo(350,y+18,350,y-4,768,y+8);g.stroke();
  }
  function carved(path,tint='#c4773b'){
    const p=new Path2D(path);
    g.shadowColor='#271102';g.shadowOffsetX=3;g.shadowOffsetY=4;g.shadowBlur=6;
    g.fillStyle=tint;g.fill(p);g.shadowColor='transparent';
    g.strokeStyle='#ffd38a';g.lineWidth=1.9;g.stroke(p);
  }
  for(const side of [-1,1]){
    g.save();g.translate(384,0);g.scale(side,1);
    carved('M1 40 L35 70 L28 94 Q130 104 174 169 Q193 88 247 100 Q312 115 347 189 Q323 61 156 68 Q95 62 1 40','#a7602c');
    carved('M263 360 Q301 245 328 213 Q363 273 306 405 Q289 442 274 460 Q330 338 315 289 L284 389Z','#bd793b');
    carved('M206 314 Q211 292 224 282 Q275 281 276 317 Q262 357 286 403 Q336 465 292 528 Q268 580 309 680 L331 703 Q298 736 215 715 L126 726 Q216 613 178 537 Q134 468 176 421 Q211 389 206 314');
    carved('M219 316 Q169 333 163 284 Q163 262 192 250 Q236 255 230 285 L222 295 Z','#dc9352');
    carved('M158 282 Q157 236 199 241 Q255 224 246 276 Q231 300 218 305 L210 282 Q217 264 189 269Z','#ad602a');
    carved('M240 304 Q233 285 210 284 L155 249 Q122 174 69 147 L58 153 Q103 196 132 271 Q171 328 216 342Z','#de9651');
    carved('M211 366 Q188 397 164 414 Q150 443 116 447 L99 428 Q144 413 154 391 L195 333Z','#da9051');
    carved('M235 412 Q341 583 275 682 Q269 535 197 463 Q268 599 205 675 Q224 574 166 489 L189 426 Z','#9c5527');
    carved('M264 444 Q297 479 262 500 L242 473 Q267 480 264 444');
    carved('M66 149 L29 139 L5 114 L0 156 L47 167Z','#c58b4d');
    for(let i=0;i<12;i++){
      g.save();g.translate(31+11*i,686-6*i);g.rotate(.41*i);
      carved('M0 0 Q-28 -20 -4 -41 Q27 -21 0 0','#b67032');g.restore();
    }
    g.restore();
  }
  carved('M320 132 L310 82 L346 103 L384 53 L422 103 L458 82 L448 132Z','#e09b51');
  carved('M281 490 Q319 574 384 591 Q449 574 487 490 Q488 634 384 675 Q280 634 281 490','#a86430');
}

// A small invented maritime study for a period overmantel and lights.
// No attempt at reproducing a particular painting or lost glass panel.
export function horizon(g,n,r){
  g.save();g.scale(n/960,n/540);
  const wash=(a,b,colors)=>{
    const ink=g.createLinearGradient(0,a,0,b);
    colors.forEach((c,i)=>ink.addColorStop(i/(colors.length-1),c));
    g.fillStyle=ink;g.fillRect(0,a,960,b-a);
  };
  wash(0,288,['#36465d','#9e928a','#c99571','#edbf87','#ffd89d']);
  const cloud=(x,y,w,h,c)=>{
    g.fillStyle=c;g.beginPath();g.ellipse(x,y,w,h,-.055,0,Math.PI*2);g.fill();
  };
  for(let i=0;i<320;i++){
    const x=r()*1050-50,y=r()*r()*260;
    cloud(x,y,6+89*r(),r()*13,'#31425a15');cloud(x,y+9,31*r(),r()*2,'#ffddaa51');
  }
  cloud(635,243,27,27,'#fff2bc');
  for(let i=0;i<11;i++){
    const u=i*97,y=263+31*r();
    cloud(u,y,115,13,'#79696576');
  }
  wash(283,540,['#575563','#88736e','#324451','#223849','#192b33']);
  for(let i=0;i<1300;i++){
    const x=1000*r(),y=284+260*r();
    cloud(x,y,32*r()+2,(y-254)*.008,(Math.abs(x-635)<r()*(y-201)?'#ffdb9259':r()<.43?'#e6d6a529':'#1b293969'));
  }
  const ink='#25343b';
  shape(g,[[65,286],[519,284],[475,315],[130,319]],ink);
  shape(g,[[117,281],[199,255],[352,259],[449,279]],'#8e7d69');
  for(const [x,y] of [[195,126],[319,58],[431,114]]){
    g.lineWidth=4;shape(g,[[x,y],[x,291]],null,ink);
    g.lineWidth=1.2;
    for(const u of [70,494])shape(g,[[x,y+9],[u,293]],null,ink);
    for(let j=0;j<3;j++){
      const a=(264-y)/3,h=y+j*a,w=36+9*j;
      shape(g,[[x-w,h],[x+w,h],[x+w+14,h+.77*a],[x-3,h+.69*a],[x-w-5,h+.93*a]],j===0?'#ded0b3':'#c2ad8d','#67594b');
      shape(g,[[x-w*.77,h+2],[x-w*.5,h+.72*a],[x-w-4,h+.91*a]],'#9c8066');
    }
    shape(g,[[x+1,y],[x-57,y-1],[x-24,y-7],[x,y-16]],'#8e3527');
  }
  for(let i=0;i<172;i++)cloud(300+400*(r()-.5),322+r()*96,r()*17,r()*2,'#20303b35');
  g.restore();
}
export function stained(g,n,r,painted){
  g.fillStyle=painted?'#818986':'#e3e2cc';g.fillRect(0,0,n,n);
  g.lineWidth=n/200;g.strokeStyle='#4f4d4b';
  for(let a=-10;a<9;a++)for(const s of [-1,1]){
    g.beginPath();g.moveTo(a*n/5,0);g.lineTo((a+s*6)*n/5,n);g.stroke();
  }
  if(painted){
    g.save();g.beginPath();g.ellipse(n*.5,n*.52,n*.335,n*.26,0,0,2*Math.PI);g.clip();
    g.translate(-n*.242,n*.266);g.scale(1.484,.527);horizon(g,n,r);g.restore();
  }
  for(const [a,c] of [[.03,'#433422'],[.056,'#b9894a'],[.074,'#563d2a']]){
    g.lineWidth=n*.018;g.strokeStyle=c;
    g.strokeRect(a*n,.52*a*n,n*(1-2*a),n*(1-1.04*a));
    g.beginPath();g.ellipse(n*.5,n*.52,n*(.326+a),n*(.245+a*.57),0,0,Math.PI*2);g.stroke();
  }
  for(const s of [-1,1])for(let i=0;i<8;i++){
    g.fillStyle=['#8d513b','#a6b59b','#9a9067','#607e90'][i%4];
    g.beginPath();g.arc((.5+.23*Math.sin(i*Math.PI/4))*n,(.517+s*.382+.051*Math.cos(i*Math.PI/4))*n,n*.034,0,Math.PI*2);
    g.fill();g.strokeStyle='#594831';g.lineWidth=n*.006;g.stroke();
  }
}
