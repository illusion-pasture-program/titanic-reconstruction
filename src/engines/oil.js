import * as T from 'three';
import {add,turn,batch,pipe,fore,up,port,wheel,bolts,flange} from '../walk/plantParts.js';

// An exploded diagram only. The eleven bearings, high tank, two returns
// and three Weir pumps are described on pp. 56 and 64. Their physical
// positions and individual pipe bends are NOT resolved by plate VIII.
export function oilDemonstrator(parent,palette,d,clock){
  const root=new T.Group();parent.add(root);root.name='Turbine oil circulation · diagram';
  root.position.set(...d.reaction.bearing);
  const moving=[],shaftRadius=d.turbine.shaft.radius,zero=[0,0,0];
  const shaft=batch(root,palette,'Centre shaft · condensed length',b=>{
    turn(b,'machined',zero,fore,-8.63,17.26,shaftRadius);
    for(let j=0;j<10;j++){
      const p=[(j-4.5)*1.47,0,0];
      turn(b,'blued',p,fore,-.099,.198,.356);
      bolts(b,add(p,fore,.098),fore,.301,8,.035,.042,'bearing');
    }
  });
  const tank=batch(root,palette,'Ten minutes of gravity feed',b=>{
    for(const z of [0,1.52])b.box('blued',0,0,z,3.194,1.326,.095);
    for(const k of [-1,1]){
      b.box('casting',k*1.502,0,.07,.13,1.206,1.486);
      b.box('casting',0,k*.562,.07,2.975,.095,1.486);
      for(const x of [-1.44,-.761,0,.761,1.44])b.box('blued',x,k*.607,.068,.073,.064,1.483);
      for(const z of [.162,1.437]){
        const p=[k*.799,-.611,z];
        turn(b,'bearing',p,port,0,-.143,.075);
        turn(b,'bearing',add(p,port,-.146),up,-.065,.13,.065);
      }
      for(let j=0;j<=10;j++)b.box('enamel',k*.951,-.644,.16+j*.127,.098,.024,.018);
    }
    turn(b,'casting',[0,0,1.608],up,0,.146,.368);
    flange(b,[0,0,1.752],up,.365,16);
  });
  tank.position.z=3.095;
  const level=batch(root,palette,'Level glasses',b=>{
    for(const k of [-1,1])turn(b,'bearing',[k*.799,-.754,0],up,0,1.274,.036);
  });
  level.position.z=3.257;
  batch(root,palette,'Gravity service, drain tanks, filters and cooler',b=>{
    for(const s of [-1,1]){
      const x=s*4.052;
      b.box('casting',x,0,-2.247,4.671,1.346,1.104);
      for(const z of [-2.283,-1.168])b.box('blued',x,0,z,4.804,1.368,.077);
      for(const u of [-1.936,0,1.936])b.box('blued',x+u,0,-2.247,.086,1.38,1.112);
      pipe(b,'bearing',[[s*.259,0,3.109],[s*.259,0,2.111],[s*7.538,0,2.111]],.082);
      pipe(b,'oil',[[s*7.386,0,-.835],[x,0,-.835],[x,0,-1.142]],.093);
      pipe(b,'oil',[[0,0,-.835],[x,0,-.835]],.093);
      pipe(b,'copper',[[x,-.521,-2.03],[x,-1.231,-2.03],[s*1.422,-1.231,-2.03],[s*1.422,-2.65,-2.03],[0,-2.65,-2.03]],.093);
      // Companion filter pots between pump delivery and cooler.
      const p=[s*.381,-2.65,-.135];
      turn(b,'casting',p,up,0,.794,.256);
      flange(b,add(p,up,.791),up,.243,10);
      pipe(b,'copper',[[s*1.412,-2.65,-.384],[p[0],-2.65,-.384],p],.073);
      pipe(b,'copper',[add(p,up,.682),[p[0],-2.65,1.229]],.073);
    }
    pipe(b,'copper',[[-.408,-2.65,-.384],[.408,-2.65,-.384]],.073);
    for(let j=-5;j<=5;j++){
      const x=j*1.47,p=[x,0,0];
      turn(b,'casting',p,fore,-.394,.788,.494);
      b.box('blued',x,0,-.083,.879,1.394,.127);
      for(const s of [-1,1]){
        turn(b,'bearing',p,fore,.394*s,.046*s,.371);
        turn(b,'machined',[x,s*.582,0],up,.047,.114,.053,.053,6);
      }
      pipe(b,'bearing',[[x||.328,0,2.111],[x||.328,0,1.299],[x,0,1.138],[x,0,.389]],.047);
      pipe(b,'oil',[[x,0,-.375],[x,0,-.835]],.055);
    }
    const cooler=[0,-2.65,1.359];
    turn(b,'casting',cooler,fore,-1.397,2.794,.317);
    for(const k of [-1,1])flange(b,add(cooler,fore,k*1.327),fore,.329,12);
    pipe(b,'copper',[[1.279,-2.65,1.346],[2.274,-2.65,1.346],[2.274,-2.65,4.246],[2.274,0,4.246],[1.483,0,4.246]],.083);
    for(let j=0;j<3;j++){
      const x=(j-1)*1.017,p=[x,-2.65,-2.213];
      turn(b,'casting',p,up,0,.496,.272);
      turn(b,'casting',p,up,1.165,.593,.231);
      for(const z of [.036,.446,1.189,1.689])flange(b,add(p,up,z),up,.254,10);
      for(const s of [-1,1])turn(b,'blued',add(p,fore,s*.206),up,.473,.723,.034);
      turn(b,'casting',add(p,up,1.472),port,0,-.338,.074);
      wheel(b,add(add(p,up,1.472),port,-.365),[0,-1,0],.137,'oxideRed');
      const rod=batch(root,palette,'Weir pump '+(j+1),g=>{
        turn(g,'machined',zero,up,-.61,1.22,.047);
        turn(g,'bearing',zero,up,-.061,.122,.081);
      });
      moving.push(()=>rod.position.set(x,-2.65,p[2]+.818+.197*Math.cos(clock.oil.phase+j*2.177)));
    }
  });
  return {root,refresh(){
    level.scale.z=Math.max(.001,clock.oil.seconds/600);
    shaft.rotation.x=clock.centre.phase;
    for(const f of moving)f();
  }};
}
