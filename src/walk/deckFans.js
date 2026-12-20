// Davidson scroll with an enclosed motor on a pierced cast pedestal.
// 1911 Shipbuilder Fig. 120 resolves the duct, terminal box, lifting eye,
// face ribs and bolted seams. The sizes and hidden connection are inferred.
export function sirocco(b){
  const cx=-.029,z=.776;
  const shaft=(key,y,v,r,r2=r,cap=true)=>b.rod(key,[cx,y,z],[cx,v,z],r,24,r2,1,cap,true);
  // Two plinths. Leave the access slot open all the way through.
  b.box('gunmetal',0,-.336,.011,1.118,.704,.055);
  b.box('paint',0,-.336,.066,1.084,.675,.053);
  b.box('white',cx,.318,.021,.727,.673,.048);
  b.box('paint',cx,.327,.069,.607,.551,.037);
  for(const s of [-1,1]){
    b.box('paint',cx+s*.209,.327,.106,.178,.55,.149);
    b.box('white',cx+s*.322,.327,.009,.069,.586,.055);
    b.beam('white',[cx+s*.277,.073,.117],[cx+s*.357,.073,.677],.039,.064);
  }
  b.box('paint',cx,.327,.255,.588,.55,.105);
  b.box('white',cx,.317,.357,.534,.552,.058);
  // The fan casing is eccentric to the drive shaft.
  const n=44;
  const edge=(i,y)=>{
    const t=-Math.PI/2+i*2*Math.PI/n,r=.462+.151*i/n;
    return [r*Math.cos(t),y,z+r*Math.sin(t)];
  };
  const skin=y=>Array.from({length:n+1},(_,j)=>edge(j,y));
  const from=skin(-.623),to=skin(-.051);
  b.loft('white',from,to);
  b.box('paint',.239,-.337,.119,.534,.576,.527);
  b.box('white',.233,-.337,.15,.568,.604,.036);
  for(const [i,y] of [[-1,-.623],[1,-.051]]){
    const rim=skin(y);
    for(let j=0;j<n;j++){
      b.face('paint',[[0,y,z],rim[j],rim[j+1]]);
      b.rod('white',rim[j],rim[j+1],.014,6);
      if(j%3===1){
        const [x,,h]=rim[j];
        b.rod('steel',[x*.945,y,h*.945+.055*z],[x*.945,y+i*.016,h*.945+.055*z],.012,6,.013,1,true);
      }
    }
    for(const x of [-.486,-.219,.219,.486])b.rod('steel',[x,y+.016*i,.106],[x,y+.016*i,.125],.015,6,.015,1,true);
  }
  shaft('paint',-.658,-.618,.327);
  shaft('iron',-.661,-.659,.263);
  for(let j=-4;j<=4;j++){
    const d=.058*j,r=Math.sqrt(.263**2-d*d);
    b.rod('steel',[cx-r,-.664,z+d],[cx+r,-.664,z+d],.005,5);
    b.rod('steel',[cx+d,-.664,z-r],[cx+d,-.664,z+r],.005,5);
  }
  shaft('paint',-.075,.154,.232,.289);
  shaft('white',.104,.456,.335);
  shaft('paint',.439,.501,.345);
  shaft('white',.498,.567,.326,.264);
  shaft('paint',.566,.622,.265,.163);
  shaft('white',.614,.658,.097,.082);
  shaft('paint',.655,.678,.056);
  for(let j=0;j<4;j++){
    const t=j*Math.PI*.5;
    const pt=(r,y)=>[cx+r*Math.cos(t),y,z+r*Math.sin(t)];
    b.beam('paint',pt(.044,.628),pt(.319,.528),.045,.045);
    for(let i=0;i<3;i++){
      const a=t+.18+i*.535;
      const p=y=>[cx+.334*Math.cos(a),y,z+.334*Math.sin(a)];
      b.rod('steel',p(.491),p(.522),.012,6,.013,1,true);
    }
  }
  b.box('paint',.379,.246,.357,.144,.199,.208);
  b.box('white',.379,.246,.561,.157,.207,.025);
  b.rod('white',[.39,.25,.359],[.39,.25,.012],.014,7);
  b.rod('paint',[.101,.241,.94],[.382,.241,.574],.023,7);
  for(let j=0;j<16;j++){
    const p=k=>[cx+.046*Math.cos(k*Math.PI/8),.308,1.144+.046*Math.sin(k*Math.PI/8)];
    b.rod('steel',p(j),p(j+1),.009,6);
  }
}

// Curved cast elbow above a rolled tube. The mouth is open with a
// return and dark internal throat. dx,dy point out of the mouth.
export function cowl(b,x,y,base,h,r,dx=-1,dy=0){
  const z=base+h,curve=r*1.053;
  const centre=(u,v,w)=>[x+u*dx-v*dy,y+u*dy+v*dx,z+w];
  const ring=(t,d,extra=0)=>Array.from({length:36},(_,j)=>{
    const a=j*Math.PI/18;
    const u=d*Math.cos(a);
    return centre(curve+(u-curve)*Math.cos(t)+extra,d*Math.sin(a),(curve-u)*Math.sin(t)-curve);
  });
  const pipe=(k,l,a,w=r,v=w)=>b.rod(k,[x,y,base+l],[x,y,base+a],w,32,v,1,true,true);
  const top=h-curve;
  pipe('paint',.035,top,r*1.083,r);
  pipe('white',.008,.141,r*1.204,r*1.18);
  for(const t of [.28,.65,.989])pipe('white',top*t-.025,top*t,r*(1.118-.085*t));
  const end=Math.PI/2;
  for(let j=0;j<16;j++){
    const a=j*end/16,c=(j+1)*end/16;
    b.loft('white',ring(a,r),ring(c,r));
    b.loft('gunmetal',ring(c,r-.025),ring(a,r-.025),.52);
  }
  b.face('void',ring(0,r-.024).map(([x,y,z])=>[x,y,z+.002]));
  const lip=(d,u)=>ring(end,d,u*r);
  b.loft('white',lip(r,0),lip(r*1.083,.302));
  b.loft('iron',lip(r*1.041,.302),lip(r-.025,0),.6);
  b.loft('white',lip(r*1.083,.302),lip(r*1.041,.302));
}

export function deckFan(b){
  sirocco(b);
  // A rectangular throat beds into the scroll. The round spigot
  // above it carries the cowl. Fig. 120 does not resolve this adapter.
  const section=(z,round)=>Array.from({length:36},(_,j)=>{
    const a=j*Math.PI/18,u=Math.cos(a),v=Math.sin(a),k=Math.max(Math.abs(u),Math.abs(v));
    return [-.012+u*(round?.401:.284/k),-.335+v*(round?.401:.269/k),z];
  });
  b.loft('paint',section(1.096,false),section(1.327,false));
  b.box('white',-.012,-.335,1.302,.609,.582,.032);
  b.loft('white',section(1.334,false),section(1.554,true));
  cowl(b,-.012,-.335,1.54,2.073,.401,0,-1);
}
