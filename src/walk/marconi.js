import {batch,turn,torus,fore,port,up,add,pipe,tube,bolts,rim} from './plantParts.js';
import {telegramSlip,group,clock,paper,label,bulb,tau} from './periodCraft.js';

const right=[-1,0,0],sides=[-1,1];
function dial(b,p,v,r,colour='ink'){
  turn(b,'brass',p,v,0,.009,r+.003);
  turn(b,colour,p,v,.009,.011,r);
  const teeth=rim(add(p,v,.021),v,r*.92,32);
  teeth.forEach((q,i)=>b.rod('cream',q,add(q,add(add(p,v,.021),q,-1),i%4?.09:.25),.00094,4));
  turn(b,'ink',p,v,.02,.021,r*.55);
  turn(b,'brass',p,v,.041,.002,r*.115);
}
function sag(b,p,q,drop=.05,key='rubber',r=.003){
  tube(b,key,Array.from({length:17},(_,i)=>{
    const t=i/16;
    return p.map((x,j)=>x+(q[j]-x)*t-(j===2?4*t*(1-t)*drop:0));
  }),r,6);
}
function terminal(b,p,v=up){
  turn(b,'ink',p,v,0,.012,.012);
  turn(b,'brass',p,v,.011,.021,.0065);
  turn(b,'brass',p,v,.029,.009,.011,.011,10);
}
function detector(b,g,palette,anim){
  const z=1.38;
  b.box('dark',.07,-.156,z-.137,.136,.596,.274);
  b.box('mahogany',.142,-.156,z-.122,.016,.569,.244);
  for(const s of sides){
    const p=[.158,-.156+s*.165,z];
    turn(b,'gunmetal',p,fore,0,.04,.101);
    torus(b,'iron',add(p,fore,.039),fore,.096,.005);
    const drum=group(g,'Clockwork spindle',p[0]+.042,p[1],p[2]);
    batch(drum,palette,'Band drum',o=>{
      turn(o,'iron',[0,0,0],fore,0,.003,.091);
      for(const q of rim([.003,0,0],fore,.059,3))turn(o,'gunmetal',q,fore,0,.002,.007);
      turn(o,'brass',[0,0,0],fore,.004,.008,.009);
    });
    anim.push(a=>drum.rotation.x=a.band);
    turn(b,'brass',p,fore,.04,.012,.008);
    for(const k of sides)terminal(b,[.166,-.156+s*(k===1?.17:.229),z-.12],fore);
    const y=-.156+.03*s;
    tube(b,'iron',Array.from({length:17},(_,i)=>[.199,y+.023*Math.cos(i*Math.PI/16),z+.036+.06*Math.sin(i*Math.PI/16)]),.008);
    b.box('walnut',.218,y,z+.061,.021,.054,.036);
    b.rod('iron',[.19,-.32,z+.099*s],[.19,.01,z+.099*s],.0019);
  }
  turn(b,'copper',[.193,-.156,z],port,-.047,.094,.019);
  for(let i=-4;i<=4;i++)turn(b,'ink',[.193,-.156,z],port,i*.011,.003,.021);
  b.face('glass',[[.236,-.44,z-.124],[.236,.128,z-.124],[.236,.128,z+.125],[.236,-.44,z+.125]]);
  for(const s of sides){
    b.box('dark',.19,-.156+s*.287,z-.133,.104,.014,.266);
    b.box('dark',.19,-.156,z+s*.13-.006,.104,.59,.012);
  }
  turn(b,'silver',[.079,.132,z],port,0,.115,.006);
  turn(b,'silver',[.079,.247,z],up,-.045,.09,.006);
  label(b,'MAGNETIC DETECTOR',[.244,-.156,z-.115],.142,.021);
  for(const y of [-.386,-.326,.014,.073])sag(b,[.2,y,z-.12],[.234,y*.56, .96],.035);
}
function receiver(b,g,palette,anim){
  b.box('dark',.286,-.158,.796,.299,.566,.026);
  b.box('ink',.286,-.158,.822,.284,.551,.117);
  b.box('iron',.286,-.158,.939,.299,.566,.012);
  for(const y of [-.33,-.158,.014]){
    const p=[.276,y,.951];
    turn(b,'brass',p,up,-.006,.068,.054);
    dial(b,add(p,up,.06),up,.067);
    const knob=group(g,'Condenser setting',p[0],y,p[2]+.102);
    batch(knob,palette,'Index',o=>o.box('cream',.021,0,0,.025,.003,.003));
    anim.push(a=>knob.rotation.z=(a.tuning-.5)*4.36);
    for(const x of [.177,.381])terminal(b,[x,y,.945]);
  }
  for(let j=0;j<25;j++)turn(b,'brass',[.426,-.404+j*.0203,.85],fore,0,.009,.005);
  for(const y of [-.292,-.128,.036])dial(b,[.426,y,.889],fore,.04);
  label(b,'MULTIPLE TUNER',[.44,-.155,.833],.138,.022);
  // Valve receiver with a pair of vertical Fleming valves, selector and tapped controls.
  b.box('dark',.271,-.727,.796,.281,.432,.039);
  b.box('iron',.271,-.727,.835,.259,.417,.107);
  b.box('ink',.271,-.727,.942,.275,.424,.013);
  dial(b,[.403,-.704,.887],fore,.038);
  dial(b,[.28,-.516,.887],port,.037);
  for(const y of [-.741,-.572]){
    turn(b,'brass',[.248,y,.955],up,0,.037,.048);
    dial(b,[.248,y,.988],up,.047);
    for(const s of sides)terminal(b,[.367,y+s*.031,.955]);
  }
  for(const x of [.205,.328]){
    const a=[x,-.865,.955];
    turn(b,'brass',a,up,0,.044,.024);
    turn(b,'glass',a,up,.044,.118,.028,.027);
    turn(b,'glass',a,up,.162,.022,.027,.004);
    turn(b,'silver',a,up,.042,.102,.01);
    for(let i=0;i<17;i++)turn(b,'copper',a,up,.049+i*.006,.003,.0285);
    terminal(b,[x,-.801,.955]);
    sag(b,[x,-.837,1.097],[x,-.801,.993],.003);
  }
  for(const y of [-.737,-.562])sag(b,[.188,y,.955],[.118,y,1.535],.13);
  b.box('walnut',.121,-.788,1.52,.252,.497,.036);
  for(const y of [-.891,-.673]){
    b.box('iron',.109,y,1.556,.188,.203,.199);
    b.box('dark',.109,y,1.747,.194,.211,.019);
    for(const s of sides)terminal(b,[.11,y+.04*s,1.766]);
    turn(b,'brass',[.086,y-.041,1.801],port,0,.082,.004);
    sag(b,[.103,y,1.524],[.124,y+.081,1.523],.16);
  }
}
function emergency(b,g,palette,anim){
  const p=[.22,.46,1.008];
  b.box('dark',.212,.46,.796,.259,.55,.054);
  for(const s of sides){
    b.box('ink',.212,.46+s*.206,.849,.198,.066,.168);
    turn(b,'iron',p,port,s*.205-.032,.064,.115);
    terminal(b,[.22,.46+s*.205,1.121]);
    turn(b,'brass',[.215,.46,1.192],port,s*.064-.136*(s<0),.136,.004);
    const u=[.013,.46+s*.137,1.382];
    turn(b,'walnut',u,fore,0,.089,.061,.022);terminal(b,add(u,fore,.088),fore);
    sag(b,add(u,fore,.125),[.22,.46+s*.205,1.159],.021);
  }
  turn(b,'ink',p,port,-.18,.36,.096);
  for(let i=-15;i<=15;i++)turn(b,'iron',p,port,i*.011,.002,.0968);
  const arc=group(g,'Reserve coil · spark',.215,.46,1.192);
  batch(arc,palette,'Reserve gap',o=>{
    const pts=Array.from({length:11},(_,i)=>[.003*Math.sin(i*21),-.064+i*.0128,.005*Math.sin(i*14)]);
    tube(o,'filament',pts,.0016,5);
  });
  anim.push(a=>arc.visible=a.reserve&&a.down&&!a.listen);
  label(b,'EMERGENCY',[.345,.46,.826],.138,.026);
}
function keys(root,palette,b,anim){
  for(const [i,y] of [.374,.593].entries()){
    b.box('mahogany',.562,y,.796,.292,.126,.026);
    b.box('brass',.564,y,.819,.245,.042,.005);
    for(const s of sides){
      b.box('brass',.551,y+s*.023,.823,.027,.015,.045);
      terminal(b,[.455,y+s*.041,.823]);
      sag(b,[.455,y+s*.041,.86],[.399,.767,.853],.021);
    }
    turn(b,'brass',[.551,y,.866],port,-.037,.074,.007);
    turn(b,'silver',[.64,y,.824],up,0,.019,.01);
    b.rod('brass',[.458,y+.06,.816],[.702,y+.06,.816],.005);
    turn(b,'ink',[.692,y+.064,.811],up,0,.016,.021);
    const rocker=group(root,'Manipulating key '+(i+1),.551,y,.866);
    batch(rocker,palette,'Key lever',o=>{
      o.box('brass',.013,0,-.009,.208,.023,.018);
      turn(o,'brass',[.093,0,0],up,-.017,.045,.006);
      turn(o,'ink',[.112,0,0],up,.009,.019,.026,.033);
      turn(o,'ink',[.112,0,0],up,.028,.011,.034,.031);
      for(const x of [-.077,-.045,.056])turn(o,'brass',[x,0,0],up,.008,.013,.009);
    });
    anim.push(a=>rocker.rotation.y=(!a.listen&&a.down&&Number(a.reserve)===i)?.139:-.028);
  }
  b.box('walnut',.393,.792,.796,.25,.167,.038);
  for(const x of [.327,.456]){
    for(const s of sides){
      turn(b,'copper',[x,.792+s*.033,.834],up,0,.102,.029);
      turn(b,'iron',[x,.792+s*.033,.93],up,0,.012,.031);
    }
    b.box('brass',x,.792,.947,.028,.12,.011);
  }
}
function headphones(b){
  const arc=Array.from({length:29},(_,i)=>{
    const a=i*Math.PI/28;return [.623-.091*Math.sin(a),-.622+.087*Math.cos(a),.824+.02*Math.sin(a)];
  });
  for(const s of sides){
    tube(b,'iron',arc.map(([x,y,z])=>[x,y,z+s*.006]),.003);
    const a=[.629,-.622+s*.076,.834];
    turn(b,'ink',a,port,-.016,.032,.036);
    turn(b,'brass',a,port,s*.012,.006,.037);
    sag(b,add(a,port,s*.02),[.473,-.789,.818],.012);
  }
  pipe(b,'rubber',[[.474,-.789,.818],[.437,-.836,.812],[.066,-.961,.815],[.065,-.95,1.291],[.148,-.403,1.265]],.004);
}
// The grid of resistance wire and the pair of guard lamps are visible
// in the contemporary charging-panel photograph (Hawkhead & Dowsett).
function chargePanel(b,x,y,z){
  const v=[0,-1,0];
  for(let j=-10;j<=10;j++){
    b.rod('gunmetal',[x+j*.015,y-.008,z+.371],[x+j*.015,y-.008,z+.527],.005,6);
    for(const h of [.368,.523])turn(b,'brass',[x+j*.015,y,z+h],v,0,.014,.004);
  }
  turn(b,'brass',[x,y,z+.281],v,0,.044,.057);
  turn(b,'cream',[x,y,z+.281],v,.044,.005,.048);
  b.rod('iron',[x,y-.051,z+.261],[x-.026,y-.051,z+.311],.002);
  for(const s of sides){
    const u=x+s*.113;
    turn(b,'brass',[u,y,z+.281],v,0,.049,.021);
    turn(b,'glass',[u,y,z+.281],v,.049,.05,.031,.027);
    turn(b,'silver',[u,y,z+.281],v,.041,.043,.004);
    for(const h of [.106,.189])turn(b,'brass',[u,y,z+h],v,0,.031,.011);
    b.box('brass',u,y-.031,z+.102,.011,.012,.094);
    turn(b,'ink',[u,y-.031,z+.18],v,0,.047,.012);
  }
}
function station(root,palette,r,anim){
  const desk=r.furnishings[0],g=group(root,'MGY · aft writing bench',desk.x-r.a-.565,desk.y-r.y,0);
  telegramSlip(g,anim,false,.594,-.119,.805,Math.PI/2);
  batch(g,palette,'Watch desk',b=>{
    // Continuous matchboarding and bearers close the gap behind the instruments.
    const aftWall=-(desk.x-r.a-.565)+.046;
    for(let i=-9;i<=9;i++){
      const step=(r.h-.12)/19;
      b.box('paint',aftWall,i*step,.108,.015,step-.002,2.126,i%2?.981:1);
    }
    for(const [h,d,y,w] of [[1.381,.117,-.158,.512],[1.51,.037,-.786,.418],[1.746,.061,.035,.099],[2.064,.052,.281,.133],[1.858,.055,.282,.085],[1.382,.065,.46,.372]]){
      b.box('paint',aftWall/2,y,h-d/2,-aftWall+.011,w,d);
    }
    b.box('dark',.369,0,.734,.74,1.957,.053);
    b.box('walnut',.369,0,.786,.737,1.954,.01);
    b.box('morocco',.584,-.089,.796,.299,.665,.004);
    for(const s of sides){
      const y=.793*s;
      b.box('walnut',.351,y,0,.65,.343,.737);
      b.box('dark',.351,y,.008,.687,.365,.067);
      for(let j=0;j<4;j++){
        const z=.092+j*.158;
        b.box('mahogany',.687,y,z,.03,.31,.146);
        turn(b,'brass',[.702,y,z+.079],fore,0,.02,.014,.018);
      }
    }
    // Adjustable round stool pulled up to the writing blotter.
    const stool=[.915,-.105,0];
    for(let i=0;i<4;i++){
      const u=i*tau/4;
      b.beam('walnut',add(stool,[.176*Math.cos(u),.176*Math.sin(u),.005]),add(stool,[.07*Math.cos(u),.07*Math.sin(u),.365]),.029);
    }
    torus(b,'brass',add(stool,up,.152),up,.141,.01);
    turn(b,'walnut',stool,up,.327,.091,.067);
    turn(b,'dark',stool,up,.419,.041,.188);
    turn(b,'leather',stool,up,.459,.043,.189,.17);
    detector(b,g,palette,anim);receiver(b,g,palette,anim);emergency(b,g,palette,anim);keys(g,palette,b,anim);headphones(b);
    b.box('cream',.594,-.119,.801,.248,.165,.003,1,Math.PI/2);
    paper(b,.588,.172,.799,'score',.217,.133,1.61,.011);
    b.rod('ink',[.527,.03,.81],[.695,-.012,.81],.005);
    paper(b,.2,.832,.796,'form',.192,.181,1.59,.061);
    for(let j=0;j<7;j++){
      const z=.809+j*.017;
      pipe(b,'iron',[[.319,.73,z],[.087,.73,z],[.087,.938,z],[.319,.938,z]],.002);
      if(!j)for(const x of [.094,.18,.31])b.rod('iron',[x,.732,.796],[x,.732,.92],.002);
    }
    // Ship's clock, twin electric fitting, and the instrument leads visible in Browne.
    clock(b,[.002,.282,2.058],fore,.114);
    turn(b,'brass',[.001,.036,1.755],fore,0,.108,.042,.018);
    for(const s of sides){
      pipe(b,'brass',[[.11,.036,1.76],[.165,.036,1.717],[.19,.036+s*.107,1.745],[.19,.036+s*.107,1.802]],.009);
      bulb(b,.19,.036+s*.107,1.799,.04);
      const end=[.316,r.h/2-.197,1.439+s*.09];
      sag(b,[.056,.036,1.757+s*.01],end,.097);
      turn(b,'brass',end,port,0,.037,.009);
    }
    label(b,'MGY',[.015,.282,1.858],.125,.049);
    b.box('dark',.005,.282,1.826,.017,.146,.062);
    const y=r.h/2-.134;
    // Starter and the small charging panel on the port side.
    for(const [x,w,z,h,title] of [[.46,.44,1.107,.592,'CHARGE'],[1.094,.396,1.25,.428,'START']]){
      b.box('dark',x,y+.024,z,w,.067,h);
      b.box('walnut',x,y+.077,z+.08,w-.041,.054,h-.16);
      b.box('ink',x,y-.017,z+.026,w-.036,.032,h-.052);
      if(title==='CHARGE')chargePanel(b,x,y-.035,z);
      else{
        dial(b,[x,y-.034,z+h*.54],[0,-1,0],.108);
        for(let j=0;j<15;j++){
          const a=(j-7)*.139;
          turn(b,'brass',[x+.119*Math.sin(a),y-.035,z+.228+.119*Math.cos(a)],[0,-1,0],0,.026,.01);
        }
      }
      label(b,title,[x,y-.035,z+.065],.105,.028,fore);
      for(const s of sides){
        for(const u of [.052,h-.057])terminal(b,[x+s*(w/2-.053),y-.034,z+u],[0,-1,0]);
        const start=[x+s*.103,y,z],end=[x-.112+s*.034,y,.852];
        sag(b,start,end,.047);
        turn(b,'china',end,port,0,.119,.014);
      }
    }
    const starter=group(g,'Motor starter',1.094,y-.079,1.48);
    batch(starter,palette,'Starting handle',o=>{
      o.box('brass',0,0,0,.022,.018,.122);
      turn(o,'ink',[0,0,.112],[0,-1,0],0,.056,.017);
    });
    anim.push(a=>starter.rotation.y=a.power?.86:-.93);
    // Insulated aerial lead down through the deckhouse, returned to the partition.
    const x=r.w/2-(desk.x-r.a-.565);
    turn(b,'brass',[x,0,2.139],up,0,.245,.021);
    for(let i=0;i<5;i++)turn(b,'china',[x,0,2.204+i*.033],up,0,.032,.043,.064);
    pipe(b,'copper',[[x,0,2.17],[x,y+.084,2.17]],.006);
    for(const u of [.47,.87,1.46]){
      turn(b,'china',[x,u*y/1.56,2.17],up,0,.19,.015);
    }
    // Twin pneumatic tube terminals flank the starting handle (Browne).
    pneumatic(b,1.094,y-.104,2.369);
    const arrival=group(g,'Pneumatic arrival',.855,y-.104,.71);
    batch(arrival,palette,'Carrier with form',o=>{
      turn(o,'leather',[0,0,0],up,0,.159,.037);
      for(const k of [0,.133])turn(o,'brass',[0,0,k],up,0,.018,.04);
    });
    anim.push(a=>{
      arrival.visible=a.stage==='waiting'||a.transit>0&&a.transit<.45;
      arrival.position.z=.71+a.transit*.68;
    });
    b.box('walnut',.855,y-.078,.678,.178,.249,.031);
    b.box('brass',.855,y+.004,.565,.067,.091,.114);
    for(const s of sides)pipe(b,'rubber',[[.426+s*.042,y,1.676],[.426+s*.042,y,1.833],[1.514+s*.035,y,1.833],[1.514+s*.035,y+.22,1.833]],.006);
  });
}

function machine(g,palette,b,anim,base){
  const [x,y]=base,z=.35;
  b.box('iron',x,y,.021,1.1,.585,.068);
  for(const [dx,w,r] of [[.273,.397,.25],[-.082,.239,.242]]){
    const p=[x+dx,y,z];
    b.box('gunmetal',p[0],y,.08,w,.467,.116);
    turn(b,'iron',p,fore,-w/2,w,r);
    for(const s of sides){
      const a=[p[0]+s*w/2,y,z],v=[s,0,0];
      turn(b,'gunmetal',a,v,-.018,.022,r+.01);
      turn(b,'iron',a,v,.004,.047,r-.018,r*.6);
      turn(b,'brass',a,v,.052,.01,.073);
      bolts(b,add(a,v,.014),v,r*.942,12,.009,.011);
    }
    torus(b,'iron',add(p,up,r+.033),port,.03,.009);
    b.box('brass',p[0],y+r,z-.05,.114,.009,.076);
    label(b,dx>0?'GENERATOR':'MOTOR',[p[0],y+r+.005,z-.015],.107,.032,right);
  }
  const cx=x-.391;
  for(const s of sides)b.box('dark',cx+s*.115,y,.091,.021,.438,.268);
  b.box('mahogany',cx,y-.192,.09,.231,.035,.582);
  b.box('walnut',cx,y+.201,.091,.247,.029,.173);
  b.box('ink',cx,y-.169,.348,.201,.011,.297);
  const rotor=group(g,'Common shaft · rotary disc',cx,y,z);
  batch(rotor,palette,'16 stud discharger',o=>{
    turn(o,'silver',[0,0,0],fore,-.131,1.052,.033);
    turn(o,'steel',[0,0,0],fore,-.011,.022,.127);
    for(const pt of rim([0,0,0],fore,.105,16))turn(o,'copper',pt,fore,-.0364,.0728,.009);
    turn(o,'brass',[0,0,0],fore,-.051,.102,.041);
  });
  const gap=group(g,'Disc contacts',cx,y,z+.105);
  batch(gap,palette,'Keyed arc',o=>o.rod('filament',[-.039,0,0],[.039,0,0],.004));
  for(const s of sides){
    turn(b,'copper',[cx+s*.04,y,z+.105],[s,0,0],0,.067,.009);
    pipe(b,'brass',[[cx+s*.102,y,z+.1],[cx+s*.102,y,z-.051],[cx+s*.108,y+.171,z-.051]],.006);
  }
  anim.push(a=>{rotor.rotation.x=a.phase;gap.visible=a.down&&!a.listen&&!a.reserve;});
}
function board(g,palette,b,anim,x,y){
  for(const s of sides){
    const h=x+s*.258;
    b.box('dark',h,y,1.247,.508,.09,.77);
    b.box('walnut',h,y-.058,.865,.291,.054,1.076);
    b.box('ink',h,y+.05,1.259,.485,.016,.747);
    label(b,s===1?'A.C.':'D.C.',[h,y+.062,1.684],.084,.04,right);
    for(const k of sides){
      const u=h+k*.118,p=[u,y+.062,1.856];
      turn(b,'brass',p,port,0,.067,.103);
      turn(b,'ink',p,port,.067,.01,.096);
      turn(b,'cream',p,port,.077,.002,.088);
      for(let i=-6;i<=6;i++){
        const a=i*.157,v=[Math.sin(a),0,Math.cos(a)];
        b.rod('ink',add(add(p,port,.081),v,.065),add(add(p,port,.081),v,.081),.0013,4);
      }
      label(b,k===1?'VOLTS':'AMPÈRES',[u,y+.145,1.817],.109,.032,right);
      const needle=group(g,'Moving meter',u,y+.148,1.854);
      batch(needle,palette,'Pointer',o=>o.rod('ink',[0,0,0],[0,0,.076],.0028,7,.001));
      anim.push(a=>needle.rotation.y=-1+a.speed*(k>0?1.44:a.down&&!a.listen&&!a.reserve?1.67:.62));
      const fuse=[h+.195*k,y+.092,1.307];
      turn(b,'oxide',fuse,up,0,.232,.022);
      for(const dz of [0,.189])turn(b,'brass',fuse,up,dz,.043,.024);
    }
    for(const k of sides){
      for(const z of [1.353,1.578])turn(b,'brass',[h+k*.062,y+.059,z],port,0,.067,.019);
    }
    const breaker=group(g,'Knife switch',h,y+.124,1.353);
    batch(breaker,palette,'Paired blades',o=>{
      for(const k of sides)o.box('brass',k*.062,0,0,.016,.019,.247);
      o.box('walnut',0,0,.223,.165,.042,.028);
      turn(o,'iron',[0,0,.238],port,0,.093,.022);
    });
    anim.push(a=>breaker.rotation.x=a.power?0:-.93);
    b.box('dark',h,y,.806,.34,.086,.339);
    dial(b,[h,y+.044,.976],port,.133);
    for(const point of rim([h,y+.097,.976],port,.102,14))turn(b,'brass',point,port,-.032,.021,.007);
    b.beam('brass',[h,y+.103,.976],[h-.079,y+.103,1.05],.014);
    turn(b,'ink',[h-.079,y+.103,1.05],port,0,.051,.012);
    for(const k of sides)pipe(b,'rubber',[[h+k*.1,y,1.264],[h+k*.1,y,1.175],[h+k*.12,y,.767],[h+k*.09,y,.421],[h+k*.09,y+.24,.421]],.009);
  }
}
function banks(b,x,y){
  for(let j=0;j<4;j++){
    const u=y+(j-1.5)*.314;
    b.box('gunmetal',x,u,.017,.582,.297,.07);
    b.box('steel',x,u,.087,.549,.284,.568);
    b.box('silver',x,u,.648,.565,.295,.023);
    b.box('gunmetal',x+.277,u,.195,.008,.213,.334);
    for(const s of sides){
      turn(b,'china',[x+s*.136,u,.671],up,0,.091,.033);
      turn(b,'brass',[x+s*.136,u,.758],up,0,.022,.016);
    }
    for(const s of sides)for(const k of sides)turn(b,'iron',[x+s*.24,u+k*.116,.669],up,0,.012,.009,.009,6);
  }
  for(const s of sides)b.box('copper',x+s*.136,y,.773,.038,.987,.009);
  b.box('iron',x,y,.79,.352,.319,.038);
  for(const s of sides)for(let i=-2;i<=2;i++)turn(b,'brass',[x+s*.108,y+i*.056,.825],up,0,.085,.016);
  b.box('ink',x,y,.889,.274,.033,.045);
  b.box('mahogany',x-.233,y,1.119,.092,1.111,.832);
  // Flat tuning spiral and the two windings of the oscillation transformer.
  const spiral=Array.from({length:270},(_,j)=>{
    const a=tau*j/26,r=.017+.194*j/269;
    return [x-.138,y-.266+r*Math.cos(a),1.551+r*Math.sin(a)];
  });
  tube(b,'copper',spiral,.0065,7);
  for(let k=0;k<4;k++)b.rod('walnut',[x-.164,y-.266,1.551],[x-.164,y-.266+.229*Math.sin(k*tau/4),1.551+.229*Math.cos(k*tau/4)],.017);
  for(const yy of [y+.132,y+.349]){
    turn(b,'iron',[x-.031,yy,1.314],up,0,.462,.089);
    for(let i=0;i<25;i++)turn(b,'copper',[x-.031,yy,1.322+i*.018],up,0,.012,.092);
    for(const z of [1.281,1.776])b.box('dark',x-.057,yy,z,.273,.208,.04);
  }
  for(const s of sides){
    pipe(b,'copper',[[x-.047,y+.242+s*.09,1.291],[x-.047,y+.242+s*.09,1.053],[x+s*.112,y,.905]],.006);
    pipe(b,'copper',[[x+.139,y-.475*s,.781],[x+.139,y-.475*s,1.012],[x-.145,y-.266,1.419]],.006);
  }
}
function power(b,x,y){
  b.box('iron',x,y,.015,1.358,.606,.061);
  b.box('steel',x-.313,y,.074,.692,.56,.675);
  b.box('silver',x-.313,y,.741,.71,.574,.036);
  for(const s of sides){
    b.box('iron',x-.313+s*.216,y,.758,.066,.519,.031);
    for(const k of sides){
      const p=[x-.313+s*.218,y+k*.184,.787];
      turn(b,'china',p,up,0,.081,.033,.021);
      turn(b,'brass',p,up,.08,.024,.013);
      pipe(b,'copper',[add(p,up,.101),add(p,up,.203),[p[0],y+.217,1.282]],.005);
    }
  }
  b.box('dark',x-.31,y+.224,1.205,.617,.102,.434);
  for(const s of sides){
    const u=x-.313+s*.142;
    for(let j=0;j<19;j++)torus(b,'copper',[u,y+.095,1.314+j*.012],up,.077,.004,16,5);
    b.box('oak',u,y+.133,1.287,.214,.215,.025);
  }
  b.box('walnut',x+.354,y,.071,.561,.514,.533);
  b.box('dark',x+.354,y,.587,.585,.54,.043);
  label(b,'CHLORIDE',[x+.354,y-.258,.388],.167,.046,fore);
  for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
    const p=[x+.354+i*.168,y+j*.144,.63];
    b.box('iron',p[0],p[1],.607,.148,.129,.036);
    for(const s of sides)terminal(b,add(p,fore,s*.049));
    if(i<1)b.rod('copper',add(add(p,up,.031),fore,.049),add(add(p,up,.031),fore,.119),.006);
  }
  b.box('ink',x+.324,y+.227,1.242,.34,.072,.278);
  for(const s of sides)turn(b,'brass',[x+.324+s*.084,y+.143,1.289],up,0,.121,.013);
  bulb(b,x+.324,y+.147,1.389,.028);
  for(const s of sides)pipe(b,'rubber',[[x+.354+s*.211,y+.144,.663],[x+.354+s*.211,y+.192,.887],[x+.354+s*.1,y+.192,1.307]],.008);
}
function silent(g,palette,r,anim){
  const [motor,caps,cells]=r.furnishings.map(q=>[q.x-r.a,q.y-r.y]);
  batch(g,palette,'5 kW set · silent room',b=>{
    machine(g,palette,b,anim,motor);
    board(g,palette,b,anim,motor[0],.098-r.h/2);
    banks(b,...caps);power(b,...cells);
    for(const s of sides){
      const z=2.138+s*.024;
      pipe(b,'copper',[[.194,caps[1]+s*.169,1.866],[.194,caps[1]+s*.169,z],[.194,cells[1]+.26,z],[cells[0]+s*.18,cells[1]+.26,z],[cells[0]+s*.18,cells[1]+.26,1.599]],.006);
      pipe(b,'rubber',[[motor[0]+s*.188,motor[1]-.3,1.868],[motor[0]+s*.188,motor[1]-.3,2.204],[r.w/2+s*.09,motor[1]-.3,2.204],[r.w/2+s*.09,-r.h/2,2.204]],.008);
      pipe(b,'copper',[[motor[0]-.319,motor[1]+s*.061,.446],[motor[0]-.319,motor[1]+s*.061,.843],[caps[0]+.144,motor[1]+s*.061,.843],[caps[0]+.144,motor[1]+s*.061,.776]],.008);
    }
  });
}
export function wirelessRoom(g,palette,r,anim){
  if(r.id==='boat-marconi')station(g,palette,r,anim);
  if(r.id==='boat-silent')silent(g,palette,r,anim);
  if(r.id==='boat-wireless-bedroom')batch(g,palette,'Off watch',b=>{
    const x=.108;
    clock(b,[x,0,1.734],fore,.103);
    b.box('walnut',.153,.057,1.205,.202,.583,.043);
    b.box('walnut',.073,0,1.719,.084,.117,.047);
    for(const y of [-.143,.236])b.beam('brass',[.037,y,1.057],[.172,y,1.206],.02);
    paper(b,.147,.038,1.248,'ledger',.164,.233,.21,.017);
    for(let j=0;j<5;j++)b.box(['velvet','walnut','morocco'][j%3],.156,.231+j*.026,1.248,.131,.025,.147+j*.009);
  });
}
export function pneumatic(b,x,y,h,lift=0){
  for(const s of sides){
    const p=[x+.239*s,y,.922+lift];
    turn(b,'iron',p,up,0,h-.922-lift,.047);
    for(const dz of [.08,.48,.94])turn(b,'brass',p,up,dz,.021,.051);
    turn(b,'dark',p,up,-.086,.16,.064);
    turn(b,'brass',p,up,-.088,.024,.068);
    turn(b,'ink',p,up,-.089,.004,.056);
    b.box('brass',p[0],y+.129,1.387+lift,.033,.196,.031);
    label(b,s<0?'IN':'OUT',[p[0],y-.049,1.159+lift],.068,.029,fore);
  }
}
