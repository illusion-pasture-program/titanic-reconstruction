import {gymReturn,gymRadius} from '../ship/gymnasium.js';
import {gymShaft,gymCeiling} from './gymTrim.js';
import {height} from './structure.js';
import {ceilingAt} from './joinery.js';
import {cycle} from './gymRacers.js';
import {rideMotor,ride,drive,crank,housings} from './gymDrive.js';
import {rower,pulley} from './gymTraining.js';
import {roller,chest,chair,locker,bench} from './gymWindowSide.js';

const pieces={
  cycle,rower,horse:b=>ride(b,true),camel:b=>ride(b,false),gymColumn:gymShaft,
  gymPulley:pulley,gymBench:b=>bench(b,false),gymRoller:roller,gymCouch:b=>bench(b,true),
  gymCrank:crank,gymLocker:locker,gymChair:chair,gymChest:chest,gymDrive:drive,gymDrums:housings,gymMotor:rideMotor
};
export function gymPiece(b,k){
  if(!Object.hasOwn(pieces,k))return false;
  pieces[k](b);
  return true;
}

export function gymRoof(b,m,r,below){
  const {hood,lights,guards}=r.gym;
  // St0400. The roof-edge handrail turns out around the entrance.
  // Stop above the doors, clear of both swings and their thresholds.
  const y0=r.lo,p=(x,y,d)=>[x,y,ceilingAt(m,r,x,y)+d];
  const x0=hood+.366,y1=r.gym.outer-.073;
  const turn=Array.from({length:11},(_,j)=>{
    const t=j*Math.PI/20;
    return [x0-.366*Math.cos(t),y1+.366*(1-Math.sin(t))];
  });
  const end=guards[1]+.083;
  const lip=[[hood,y0],...turn,[end,y1],[end,y0]];
  for(let i=1;i<lip.length;i++){
    const [a,c]=lip[i-1],[x,y]=lip[i];
    const q=p(x,y,-.112),t=p(a,c,-.112),v=p(x,y,0),u=p(a,c,0);
    b.face('white',[q,t,u,v]);
    if(i<lip.length-1){
      b.face('white',[p(end,y0,-.112),t,q]);
      b.face('paint',[p(end,y0,0),v,u]);
    }
    b.beam('dark',p(a,c,-.082),p(x,y,-.082),.031,.034);
  }
  const aft=gymReturn(r.a,r.lo,.049).slice(0,-1),first=r.a+gymRadius;
  const span=Math.ceil((hood-first)/1.67);
  const pts=aft.concat(Array.from({length:span},(_,j)=>[first+(hood-first)*j/span,y0+.049]),lip);
  for(const [i,[x,y]] of pts.entries()){
    if(i===0||i>=aft.length&&i<=span+aft.length||i===span+aft.length+6||i>=pts.length-2)b.rod('white',p(x,y,-.01),p(x,y,.93),.019,8);
    if(i)for(const d of [.457,.931])b.rod('white',p(...pts[i-1],d),p(x,y,d),.015,8);
  }
  for(const x of guards){
    const z=height(m,r.d,x,y1);
    b.box('paint',x,y1+.079,z,.083,.106,r.rise-.087);
    b.beam('white',[x,y0,z+2.023],[x,y1+.093,z+2.023],.077,.062);
  }
  b.rod('iron',p(x0,y1+.554,-.107),p(x0,y1+.554,-.161),.114,18,.114,1,true);
  b.rod('frosted',p(x0,y1+.554,-.161),p(x0,y1+.554,-.224),.097,18,.076,1,true);
  // Horizontal storm rails do not run through the swinging sashes.
  const wall=(x,z,d)=>[x,y0-d,height(m,r.d,x,y0)+z];
  for(const i of [3,4]){
    const x=lights[i-1].end+.092,u=lights[i].start-.092;
    b.rod('brass',wall(x,1.039,.08),wall(u,1.039,.08),.015,10);
    for(const k of [x,u])b.rod('brass',wall(k,1.039,.011),wall(k,1.039,.08),.021,8);
  }
  // In Fig.121 a second lamp hangs abaft light 2. The matched
  // st0400 sightline shows blank wall there on Titanic.
  passageLamp(b,wall,lights.at(-2).start-.493,true);
  b.beam('paint',wall(first,.384,.007),wall(hood,.384,.007),.022,.025);
  const belt=gymReturn(r.a,r.lo,-.007);
  for(let j=1;j<belt.length;j++)b.beam('paint',p(...belt[j-1],.384-r.rise),p(...belt[j],.384-r.rise),.022,.025);
  gymCeiling(b,r,below);
}
function passageLamp(b,at,x,hood=false){
  const level=hood?2.117:1.936;
  for(const [k,a,c,rad] of [['iron',0,.095,.147],['brass',.095,.121,.159],['opal',.121,.15,.128]]){
    b.rod(k,at(x,level,a),at(x,level,c),rad,26,rad,1,true);
  }
  if(hood){
    // The weather shield wraps over the top and the forward half.
    const pt=(j,d,a=.178)=>at(x+a*Math.cos(j*Math.PI/20),level+a*Math.sin(j*Math.PI/20),d);
    for(let j=-9;j<12;j++){
      b.face('paint',[pt(j,.067),pt(j+1,.067),pt(j+1,.249),pt(j,.249)]);
      b.face('white',[pt(j,.249,.168),pt(j+1,.249,.168),pt(j+1,.249),pt(j,.249)]);
    }
    for(const z of [level-.168,level+.168]){
      b.rod('iron',at(x,z,.004),at(x,z,.074),.026,10,.026,1,true);
      b.beam('iron',at(x,z,.041),at(x,level,.041),.026,.018);
    }
  }
}
export function grandFronts(b,m,plan){
  const r=plan.grand;
  for(const s of [-1,1]){
    const at=(x,z,d)=>[x,s*(r.hi+d),height(m,r.d,x,s*r.hi)+z];
    const row=plan.openings.filter(t=>t.entranceLight&&Math.sign(t.k)===s);
    for(const t of [row[1],row.at(-1)])passageLamp(b,at,t.start-.412);
    for(let j=1;j<row.length-1;j++){
      const a=row[j-1].end+.08,c=row[j].start-.08;
      for(const x of [a,c])b.rod('brass',at(x,1.097,.033),at(x,1.097,.107),.016,8);
      b.rod('brass',at(a,1.097,.107),at(c,1.097,.107),.014,10);
    }
    const a=s<0?r.a+2.058:r.a;
    b.beam('paint',at(a,.384,.035),at(r.b,.384,.035),.022,.025);
  }
}
