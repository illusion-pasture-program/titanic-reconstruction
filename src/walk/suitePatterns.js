// H1728 and H1725, drawn as repeats in metres. The patterns interpret
// the silhouettes in monochrome photographs. No photographic textures.
export function suitePatterns(mat,tile){
  const arc=(g,x,y,w,h,rot=0)=>{
    g.beginPath();g.ellipse(x,y,w,h,rot,0,2*Math.PI);g.fill();
  };
  function bloom(g,x,y,r,n=8){
    for(let j=0;j<n;j++){
      const a=j*2*Math.PI/n;
      arc(g,x+r*.65*Math.cos(a),y+r*.65*Math.sin(a),r*.46,r*.21,a);
    }
    arc(g,x,y,r*.32,r*.32);
  }
  // H1728. Alternating drops of oval bouquets, with a pagoda-like
  // crown, beaded surround and a hanging pearl beneath each one.
  function medal(g,x,y){
    g.save();g.translate(x,y);
    g.fillStyle=g.strokeStyle='#a19583';
    const line=(a,b,c,d,r)=>{g.lineWidth=r;g.beginPath();g.moveTo(a,b);g.lineTo(c,d);g.stroke()};
    for(const [r,w] of [[62,2],[55,2],[49,1]]){
      g.lineWidth=w;g.beginPath();g.ellipse(0,0,r,r*1.27,0,0,Math.PI*2);g.stroke();
    }
    for(let j=0;j<48;j++){
      const a=j*Math.PI/24;
      arc(g,58*Math.cos(a),74*Math.sin(a),2.6,2.6);
      arc(g,66*Math.cos(a),84*Math.sin(a),6,2.6,a+.54);
    }
    bloom(g,0,0,10);
    for(let j=0;j<18;j++){
      const a=j*Math.PI/9;
      arc(g,34*Math.sin(a),45*Math.cos(a),8,3,a);
      bloom(g,21*Math.cos(a),24*Math.sin(a),5,5);
    }
    for(let j=0;j<6;j++){
      g.save();g.rotate(j*Math.PI/3);
      const r=j%3?29:39;
      bloom(g,0,-r,16,8);line(0,-r,0,-8,2);
      arc(g,8,-r+9,8,3,.73);arc(g,-8,-r+9,8,3,-.73);
      g.restore();
    }
    for(const s of [-1,1]){
      g.save();g.scale(s,1);
      g.lineWidth=2;g.beginPath();g.moveTo(3,-86);g.bezierCurveTo(28,-115,50,-50,77,-48);
      g.bezierCurveTo(105,-45,90,-72,82,-62);g.stroke();
      for(let j=0;j<5;j++)arc(g,j*7,-98+j*3,4,13,.17+j*.23);
      for(const d of [-1,1]){
        g.save();g.scale(1,d);
        for(let j=0;j<11;j++){
          const a=1.32*j/10,u=81*Math.sin(a),v=109*Math.cos(a);
          arc(g,u,v,6,2.6,-a+(j%2?.58:-.58));
          line(u,v,83*Math.sin(a+.1),106*Math.cos(a+.1),1.1);
        }
        for(const [u,v] of [[96,0],[103,17],[84,25],[53,84],[70,73],[37,101]])bloom(g,u,v,9,5);
        g.restore();
      }
      g.restore();
    }
    bloom(g,0,94,9);
    for(const y of [106,113,120])arc(g,0,y,2,3);
    g.restore();
  }
  const paper=(size,w,h,draw)=>mat(0xffffff,.86,0,tile(size,w,h,draw));
  return {
    // Narrow alternating bead-and-reel band. The actual raised lip
    // comes from the section, with three pearls between long reels.
    enamelBeads:paper(384,1,1,g=>{
      g.fillStyle='#e8e4d7';g.fillRect(0,0,384,384);
      g.scale(1,6);
      const grad=g.createLinearGradient(0,4,0,60);
      for(const [v,c] of [[0,'#322a22'],[.19,'#655c52'],[.35,'#bbab94'],[.48,'#463b32'],[1,'#201a14']])grad.addColorStop(v,c);
      g.fillStyle=grad;
      g.beginPath();g.roundRect(5,5,191,54,26);g.fill();
      for(const u of [231,292,353])arc(g,u,32,25,26);
    }),
    garlandSilk:paper(1024,.674,.765,g=>{
      g.fillStyle='#e6dfd2';g.fillRect(0,0,1024,1024);
      g.scale(2,2);
      for(let i=0;i<=4;i++)for(let j=0;j<3;j++)medal(g,128*i,256*j+(i%2?128:0));
    }),
    dutchSilk:paper(512,.441,.511,g=>{
      g.fillStyle='#bba688';g.fillRect(0,0,512,512);
      g.strokeStyle=g.fillStyle='#82634e';
      for(const [x,y] of [[256,256],[0,0],[512,0],[0,512],[512,512]]){
        g.save();g.translate(x,y);
        for(const s of [-1,1]){
          g.save();g.scale(s,1);
          g.lineWidth=5;g.beginPath();g.moveTo(0,230);
          g.bezierCurveTo(5,69,210,113,171,-74);g.bezierCurveTo(144,-170,60,-109,108,-61);g.stroke();
          for(let i=0;i<12;i++){
            const t=i/12,u=172*Math.sin(t*1.74),v=181-254*t;
            arc(g,u,v,34-i*.9,10,.25-t*1.78);
            arc(g,u-18,v,27,7,-1.45-t*1.49);
          }
          g.beginPath();g.moveTo(2,88);g.bezierCurveTo(146,16,32,-7,9,-94);
          g.bezierCurveTo(5,-32,55,21,2,88);g.fill();
          bloom(g,113,-82,20);
          for(let j=0;j<8;j++){
            const a=j*.63;
            arc(g,178+46*Math.cos(a),-82+56*Math.sin(a),28,9,a+.82);
            arc(g,80+25*Math.cos(a),49+34*Math.sin(a),17,7,a+.3);
            arc(g,29+j*17,219-j*12,20,6,-.19);
          }
          bloom(g,207,51,32,12);bloom(g,79,49,18);
          for(let j=0;j<6;j++)arc(g,19+j*9,76-j*19,24,8,-.92-j*.37);
          g.restore();
        }
        bloom(g,0,-127,66,15);bloom(g,0,-209,17);
        g.fillStyle='#d0b892';bloom(g,0,-127,37,12);g.fillStyle='#725241';
        bloom(g,0,-127,19);arc(g,0,-24,12,42);
        g.restore();
      }
    }),
    suiteLattice:paper(256,.086,.086,(g,n,random)=>{
      g.fillStyle='#968674';g.fillRect(0,0,n,n);
      for(let j=0;j<2;j++)for(let i=0;i<2;i++){
        const x=i*128,y=j*128;
        g.fillStyle='#41332b';
        for(let k=0;k<8;k++)for(const d of [-1,1]){
          arc(g,x+16*k+8,y+6*d,8,4,d*.61);
          arc(g,x+6*d,y+16*k+8,8,4,-d*.61);
        }
        bloom(g,x,y,10,6);
      }
      for(let i=0;i<7000;i++){
        g.fillStyle=i%2?'#67492e2b':'#fff5e325';
        g.fillRect(random()*n,random()*n,2,4);
      }
    }),
    lozengeSeat:paper(384,.135,.136,g=>{
      g.fillStyle='#ae9b8a';g.fillRect(0,0,384,384);
      for(const [x,y] of [[192,192],[0,0],[384,0],[0,384],[384,384]]){
        g.save();g.translate(x,y);
        for(let j=0;j<4;j++){
          g.rotate(Math.PI/2);
          g.fillStyle='#efe3cc';
          for(let i=0;i<13;i++){
            const f=i/12;
            arc(g,192*f,192-192*f,14,6,-.73+(i%2?.6:-.6));
          }
          arc(g,22,65,13,27,.39);arc(g,-22,65,13,27,-.39);
          g.fillStyle='#4e3929';bloom(g,0,98,16,6);
        }
        g.fillStyle='#f7ebd2';bloom(g,0,0,32);
        g.fillStyle='#5d4835';bloom(g,0,0,19);
        g.restore();
      }
    }),
    wovenCheck:paper(256,.175,.168,g=>{
      g.fillStyle='#eee1ce';g.fillRect(0,0,256,256);g.fillStyle='#9d856b';
      for(let i=0;i<=32;i++)for(const s of [-1,1])arc(g,i*8,s>0?i*8:256-i*8,11,5,i%2?0:Math.PI/2);
    }),
    // A central wreath suspended by two rose swags. Use a separate
    // vertical drop for the pilasters rather than elongating this panel.
    festoon:mat(0xffffff,.74,0,tile(1024,1,1,g=>{
      g.scale(2,9);g.fillStyle=g.strokeStyle='#69543e';
      const leaves=(p,n)=>{
        for(let i=0;i<n;i++){
          const [x,y]=p(i/n),[a,b]=p((i+1)/n),t=Math.atan2(b-y,a-x);
          g.lineWidth=1.6;g.beginPath();g.moveTo(x,y);g.lineTo(a,b);g.stroke();
          for(const d of [-1,1])arc(g,x+d*7*Math.sin(t),y-d*7*Math.cos(t),6,2.1,t+d*.88);
          if(i%5===0){
            bloom(g,x,y,12);
            g.fillStyle='#f0deaf';bloom(g,x,y,6);g.fillStyle='#69543e';
          }
        }
      };
      for(const s of [-1,1]){
        leaves(f=>[256+s*(29+209*f),36+44*Math.sin(Math.PI*f)-14*f],31);
        leaves(f=>[256+s*(238-4*Math.sin(Math.PI*f)),22+57*f],8);
      }
      leaves(t=>[256+40*Math.sin(2*Math.PI*t),58+39*Math.cos(2*Math.PI*t)],36);
    }),{alphaTest:.36}),
    husks:mat(0xffffff,.7,.1,tile(512,1,1,g=>{
      g.scale(6.4,1);g.fillStyle=g.strokeStyle='#735c40';
      for(let i=0;i<5;i++){
        g.save();g.translate(40,i*98+9);g.scale(1-i*.076,1);
        bloom(g,0,3,10);
        for(const s of [-1,1]){
          g.save();g.scale(s,1);g.lineWidth=3;
          g.beginPath();g.moveTo(0,9);g.bezierCurveTo(21,44,36,56,0,83);
          g.bezierCurveTo(13,45,8,38,0,9);g.stroke();
          arc(g,12,39,23,4,1.2);arc(g,6,77,12,4,-1.05);
          g.restore();
        }
        arc(g,0,90,5,7);g.restore();
      }
    }),{alphaTest:.35}),
  };
}
