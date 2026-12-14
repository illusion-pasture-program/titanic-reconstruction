import * as T from 'three';
import {turn,batch,fore,up,pipe,bolts,add} from './plantParts.js';

// Each collar turns on the wing shaft. The open-topped thrust shoes
// remain bolted to the keelson. Plate VIII and Fig. 60, inferred details.
export function thrustWorks(parent,palette,d,clock){
  const root=new T.Group();parent.add(root);root.name='Wing thrust bearings';
  const rotors=d.thrust.map(({shaft:v,x,a,b:end,base,w,h},i)=>{
    const frame=new T.Group(),c=v.at(x),z=base-c[2];
    frame.position.set(...c);
    frame.rotation.set(0,-d.room.banks[i].slope,d.room.banks[i].yaw,'ZYX');
    root.add(frame);
    const positions=[];
    for(const s of [-1,1])for(let j=0;j<7;j++)positions.push(s*(.872+.389*j));
    const rotor=batch(frame,palette,'Fourteen collars',b=>{
      for(const u of positions){
        turn(b,'machined',[u,0,0],fore,-.062,.124,.704,.704,48);
        for(const k of [-1,1])turn(b,'gunmetal',[u,0,0],fore,k*.062,k*.029,.489,.385,36);
      }
      for(const k of [-1,1]){
        turn(b,'blued',[0,0,0],fore,k*3.401,k*.141,.486,.486,36);
        bolts(b,[k*3.542,0,0],[k,0,0],.427,12,.038);
      }
    });
    batch(frame,palette,'Split plummer block and thrust shoes',b=>{
      b.box('blued',0,0,z,w,h,.209);
      b.box('casting',0,0,z+.206,w-.103,h-.142,-z-.975);
      for(const k of [-1,1]){
        b.box('edge',0,k*.717,-.774,w-.058,.174,.756);
        b.box('blued',0,k*.727,-.03,w-.061,.198,.079);
        for(let j=-9;j<=9;j++){
          turn(b,'machined',[j*.373,k*.72,0],up,.049,.062,.043,.043,6);
          b.beam('casting',[j*.373,k*.812,z+.165],[j*.373,k*.672,-.517],.078,.086);
        }
        for(let j=0;j<8;j++){
          const u=k*(.6775+.389*j);
          for(const s of [-1,1]){
            const y=s*.575;
            b.box('blued',u,y,-.557,.204,.364,.649);
            b.box('casting',u,y,.08,.174,.308,.243);
            b.box('bearing',u,s*.504,-.48,.24,.212,.71);
            turn(b,'machined',[u,y,.323],up,0,.069,.064,.064,6);
            turn(b,'blued',[u,y,.393],up,0,.026,.038);
          }
          b.box('casting',u,0,-.776,.204,.944,.316);
        }
        const oil=k*.839;
        pipe(b,'copper',[[-3.344,oil,-.256],[-3.344,oil,.19],[3.344,oil,.19],[3.344,oil,-.256]],.036);
        for(const u of positions)pipe(b,'copper',[[u,oil,.19],[u,oil-.11*k,.19],[u,oil-.11*k,.036]],.018,8);
      }
      const p=[0,0,0];
      turn(b,'casting',p,fore,-.454,.908,.621,.621,36);
      b.box('blued',0,0,-.091,1.017,1.671,.173);
      for(const k of [-1,1]){
        turn(b,'bearing',p,fore,.455*k,.079*k,.486);
        for(const j of [-1,1])turn(b,'machined',[j*.374,k*.714,.077],up,0,.105,.074,.074,6);
      }
      turn(b,'blued',p,up,.547,.214,.077);
      turn(b,'bearing',p,up,.761,.19,.156);
      turn(b,'brass',p,up,.951,.032,.168);
    });
    return rotor;
  });
  function refresh(){rotors.forEach((rotor,i)=>{const w=clock.wings[i];rotor.rotation.x=-w.s*w.phase;});}
  return {root,refresh};
}
