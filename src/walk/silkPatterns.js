// H1729 · measured on the 7200 × 5553 print. No image samples ship
// with the walk. The relief colours and cloth dyes are interpretations.
const pi=Math.PI;
function ellipse(g,x,y,w,h,t=0){
  g.beginPath();g.ellipse(x,y,w,h,t,0,2*pi);g.fill();
}
function flower(g,x,y,r,n=8){
  for(let j=0;j<n;j++){
    const a=j*pi*2/n;
    ellipse(g,x+Math.cos(a)*r*.62,y+Math.sin(a)*r*.62,.39*r,.166*r,a);
  }
  ellipse(g,x,y,r*.24,r*.24);
}
// At (3320,1260) the frieze is 940 by 185. The two heads look
// inwards. Trace one profile and its feather tips, reflect at the boss.
function relief(g,n){
  g.scale(n/940,n/185);
  function drawing(color,dy){
    g.save();g.translate(0,dy);g.fillStyle=g.strokeStyle=color;
    g.lineWidth=3;
    const path=(s,fill=true)=>g[fill?'fill':'stroke'](new Path2D(s));
    for(const s of [1,-1]){
      g.save();if(s<0){g.translate(940,0);g.scale(-1,1);}
      path('M14 151 Q6 112 65 126 L115 129 Q104 83 134 54 Q134 35 144 23 L149 32 Q170 22 184 52 L174 72 L160 66 L150 60 C148 89 203 117 177 153 L202 174 L238 176 L240 184 L142 184 C107 184 55 139 29 149 L29 161 Z');
      path('M144 168 Q127 128 142 110 C97 100 149 65 94 74 C60 79 37 62 31 30 Q28 100 61 117 Q82 136 144 168');
      path('M64 128 C6 103 0 180 29 180 C56 180 48 139 26 153 Q13 166 34 168',false);
      path('M128 62 Q123 34 151 30 M128 53 Q134 37 138 32 M128 49 L137 25',false);
      for(let i=0;i<4;i++)ellipse(g,136+i*6,36-i*3,4,13,.38);
      for(let i=0;i<9;i++){
        const x=224+27*i,y=94+57*(1-(1-i/9)**2);
        ellipse(g,x+4,y-9,15,5,-.49);
        ellipse(g,x-5,y+7,14,5,1.04);
      }
      path('M182 65 Q306 154 470 154',false);
      path('M183 67 L201 88 L223 89 L222 78 Z');
      g.fillStyle=g.strokeStyle='#e8dfcd';
      for(let i=0;i<4;i++)path('M'+(38+i*6)+' '+(52+i*17)+' Q65 '+(97+i*8)+' 120 '+(80+i*8),false);
      for(let i=0;i<5;i++)ellipse(g,88+i*10,122+i*5,3,15,.49);
      path('M147 64 C137 97 185 124 162 158 M37 139 Q78 142 124 173',false);
      ellipse(g,163,48,3,4);g.restore();
    }
    for(const [y,r] of [[66,39],[154,23]]){
      flower(g,470,y,r,14);
      g.beginPath();g.arc(470,y,r*.58,0,2*pi);g.stroke();
    }
    g.restore();
  }
  drawing('#fff8e7',4);drawing('#796752',0);
}
// H1729 upper panel, centre at (3797,2081). The wreath is open
// below the lyre. Both branches finish with hanging sprays.
function wreath(g,n){
  g.scale(n/552,n/773);g.translate(276,326);
  for(const [tone,x,y] of [['#857762',-2,2],['#fffbeb',2,-2],['#dfd7c7',0,0]]){
    g.save();g.translate(x,y);g.fillStyle=g.strokeStyle=tone;g.lineWidth=3.8;
    const trace=d=>g.stroke(new Path2D(d));
    for(const s of [-1,1]){
      g.save();g.scale(s,1);
      trace('M0 -263 C143 -263 243 -148 243 0 L243 396');
      for(let i=1;i<14;i++){
        const a=i*pi/28;
        g.save();g.translate(243*Math.sin(a),-263*Math.cos(a));g.rotate(a);
        ellipse(g,4,-9,13,4,-.61);ellipse(g,4,9,13,4,.61);g.restore();
      }
      for(const j of [-1,1]){
        for(let i=0;i<11;i++)ellipse(g,243+j*10,34+27*i,4,16,-j*.54);
        for(let i=0;i<4;i++)ellipse(g,134+19*i,j*13,8,4,j*.61);
        g.save();g.scale(1,j);
        trace('M74 0 C140 0 131 75 94 52 C67 37 111 9 109 34 Q107 44 98 37');
        g.restore();
      }
      for(const y of [0,352])flower(g,243,y,21,10);
      trace('M0 42 C-4 16 37 21 24 -13 C13 -47 46 -21 34 -11 M0 -44 L0 32');
      for(const u of [6,12,18])g.fillRect(u,-23,2,48);
      trace('M0 -77 C9 -153 78 -135 48 -99 C31 -80 12 -118 37 -113 M0 119 Q54 130 34 246');
      for(let i=0;i<6;i++)ellipse(g,10,-144-15*i,5,13,.54);
      for(let i=0;i<15;i++)ellipse(g,17+37*Math.sin(pi*i/15),110+8*i,3,4);
      g.restore();
    }
    trace('M0 -311 L0 -69 M0 69 L0 279');
    for(const y of [-261,118])flower(g,0,y,22,9);
    for(let j=0;j<64;j++)ellipse(g,74*Math.cos(j*pi/32),74*Math.sin(j*pi/32),2.6,2.6);
    g.restore();
  }
}
function anthemion(g,n){
  g.scale(n/128,n/180);
  for(let i=-5;i<=5;i++){
    const a=i*.247;
    g.save();g.translate(64,139);g.rotate(a);
    g.scale(1,1-.125*Math.abs(i));g.fillStyle='#776149';
    g.fill(new Path2D('M0 0 Q-2 -47 -10 -94 Q-15 -112 0 -130 Q14 -116 10 -94 Q1 -31 0 0'));
    g.fillStyle='#f7ebd0';ellipse(g,2,-87,3,31);g.restore();
  }
  g.fillStyle='#75644d';flower(g,64,141,19);
  for(const s of [-1,1]){
    g.save();g.translate(64,151);g.scale(s,1);g.strokeStyle='#75644d';g.lineWidth=5;
    g.stroke(new Path2D('M0 1 C12 -29 22 34 58 15 M10 2 C45 28 -2 34 17 10'));g.restore();
  }
}
function trellis(g,n,gleam=false){
  // The two crossing branches differ. One has long paired lanceolate
  // leaves. The other carries a row of small fan-shaped flower heads.
  g.fillStyle='#ded5c5';g.fillRect(0,0,n,n);
  g.scale(n/256,n/256);
  for(const sign of [-1,1])for(let i=-1;i<2;i++){
    g.save();g.translate(256*i+(sign<0?256:0),0);g.rotate(sign*pi/4);
    const step=Math.SQRT2*256/16;
    g.fillStyle=gleam?'#cbbca7':sign<0?'#ab9880':'#ad9981';
    g.fillRect(-3,-50,6,470);
    for(let j=-2;j<19;j++){
      const y=step*j;
      for(const s of [-1,1]){
        if(sign<0){
          ellipse(g,s*10,y,5,17,-s*.59);
          ellipse(g,s*4,y+7,3.2,10,-s*.47);
        }else{
          for(let k=-1;k<=1;k++)ellipse(g,s*(13+k*6),y+3*k,3.7,9,-s*(.95-k*.49));
          ellipse(g,s*12,y-7,9,3,s*.42);
        }
      }
    }
    g.restore();
  }
}
function upholstery(g,n){
  g.fillStyle='#74544b';g.fillRect(0,0,n,n);
  g.scale(n/300,n/346.41);
  for(let x=0;x<=300;x+=150)for(let y=(x===150?86.603:0);y<=347;y+=173.205){
    g.fillStyle='#e0c79f';
    for(let j=0;j<6;j++){
      g.save();g.translate(x,y);g.rotate(j*pi/3);
      for(let i=-6;i<=6;i++)ellipse(g,i*7.8,83,2.6,2.3);
      g.fillRect(-50,85,100,1.6);g.restore();
    }
    flower(g,x,y,49,12);g.fillStyle='#3f2720';flower(g,x,y,34,12);
    g.fillStyle='#e8dec4';flower(g,x,y,21,6);
  }
}
function carpet(g,n,rnd){
  g.fillStyle='#b19a84';g.fillRect(0,0,n,n);
  for(let x=0;x<3;x++)for(let y=0;y<3;y++){
    const a=n*x/2,b=n*y/2;
    g.fillStyle='#d6c4a5';
    for(let j=0;j<8;j++){
      const t=j*pi/4;
      flower(g,a+Math.cos(t)*34,b+Math.sin(t)*34,10,5);
    }
    flower(g,a,b,23);flower(g,a+128,b+128,23,4);
  }
  for(let i=0;i<55000;i++){
    g.fillStyle=rnd()>.5?'#fff7e230':'#47352726';g.fillRect(rnd()*n,rnd()*n,1,2);
  }
}
function satin(g,n,rnd){
  g.fillStyle='#c6ad88';g.fillRect(0,0,n,n);
  for(let j=0;j<3;j++)for(let i=0;i<3;i++){
    const x=i*n/2,y=j*n/2+(i%2?n/4:0);
    g.fillStyle='#bba17b';flower(g,x,y,58,8);
    for(let k=0;k<12;k++){
      const a=k*pi/6;
      ellipse(g,x+65*Math.cos(a),y+65*Math.sin(a),21,6,a+.8);
    }
  }
  for(let i=0;i<n;i++){g.fillStyle=rnd()>.5?'#fff7e217':'#45322d12';g.fillRect(i,0,1,n);}
}
export function silkPatterns(mat,tile){
  const decal=(paint,n=512)=>mat(0xffffff,.48,.09,tile(n,1,1,paint),{alphaTest:.22});
  return {
    wingedFrieze:decal(relief,1024),silkFan:decal(anthemion),lyreWreath:decal(wreath),
    silkRoundel:decal((g,n)=>{
      const x=n/2;g.fillStyle='#ae9a7b';ellipse(g,x,x,250,250);
      g.fillStyle='#fff6e6';ellipse(g,x,x,237,237);
      g.fillStyle='#977d5e';ellipse(g,x,x,191,191);
      g.fillStyle='#f3e7d6';flower(g,x,x,187,22);
      g.fillStyle='#806950';ellipse(g,x,x,62,62);
      g.fillStyle='#faeacd';flower(g,x,x,53,10);
    }),
    silkPaper:mat(0xffffff,.79,0,tile(512,.213,.201,(g,n)=>trellis(g,n))),
    silkPaperLight:mat(0xffffff,.54,0,tile(512,.213,.201,(g,n)=>trellis(g,n,true))),
    silkSeat:mat(0xffffff,.78,0,tile(512,.168,.194,upholstery)),
    silkCarpet:mat(0xf5f4ef,.95,0,tile(512,.568,.591,carpet)),
    silkCurtain:mat(0xfff8ef,.36,.07,tile(512,.329,.384,satin)),
    silkHem:mat(0x53332c,.76),silkPiping:mat(0xbba37a,.44,.29),
    silkQuilt:mat(0x613d34,.46),silkPleat:mat(0xe2cfa6,.65)
  };
}
