import windows from '../../evidence/firemen/windows.json';
import {routeLines,profiles} from '../ship/fireRoute.js';
import {levelZ} from '../ship/structures.js';

const inks={port:'#a54102',starboard:'#006387',passage:'#006859',bay:'#007860',edge:'#77387d',door:'#bf5211'};
const stations={entry:u=>u.entry+2,cross:u=>u.C,feet:u=>u.a-1};
function frame(u,row,o){
  const profile=profiles.includes(o.sheet);
  const whole={point:[(u.entry+u.B)/2,profile?10:0],width:40,height:profile?22:12};
  if(o.sheet==='tankTop'||profile){
    if(o.whole)return whole;
    if(stations[row.id])return {point:[stations[row.id](u),profile?4.2:0],width:13,height:10};
    if(profile&&['heads','turns','trunk'].includes(row.id))return {point:[u.a,10],width:13,height:20};
    return whole;
  }
  return {point:[u.B+.35,0],width:11.6,height:9.4};
}
function overlay({unit:u,rise,opts,profile,g,path,arrow,xy,handle,scale}){
  for(const l of routeLines(u,opts.sheet)){
    const p=l.points.map(xy),ink=inks[l.kind]??'#03634f';
    if(l.kind==='up'){
      if(opts.arrows){
        path(p,ink,1.9);
        const [x,y]=p.at(-1),[a,b]=p.at(-2);
        g.save();g.translate(x,y);g.rotate(Math.atan2(y-b,x-a));
        path([[4,0],[-8,-5],[-8,5]],'white',1.25,ink);
        g.restore();
      }
    }else if(l.kind==='course'){
      if(opts.arrows)for(const x of [u.entry+2,u.C,u.a-1.5])arrow(xy([x+1,0]),xy([x-1,0]),ink);
    }else path(p,ink,l.closed||l.kind==='door'?2:1.4,l.closed?ink+'2a':null);
  }
  if(profile||opts.sheet==='tankTop'){
    for(const key of ['B','C','D']){
      const [x,y]=xy([u[key],profile?u.roof+1.7:3.7]);
      g.fillStyle='#54275b';g.textAlign='center';g.font='bold 13px Segoe UI';
      g.fillText(key,x,y);
    }
  }
  if(opts.edit==='passage'){
    if(profile){
      for(const x of [u.D+2,u.C,u.a-1.5]){
        handle([x,u.floor],'passage','floor',([,z])=>z);
        handle([x,u.roof],'passage','roof',([,z])=>z);
      }
    }else{
      if(opts.sheet==='tankTop')for(const x of [u.D+2,u.C,u.a-1.5])
        handle([x,u.w],'passage','width',([,y])=>y*2);
      if(['orlop','lowerOrlop','tankTop'].includes(opts.sheet)){
        handle([u.a,u.b-.34],'passage','bay',([x])=>u.B-x);
        handle([u.B-.6,-u.b],'passage','span',([,y])=>-y*2);
      }
    }
  }
  if(opts.edit==='entry'&&(profile||opts.sheet==='tankTop')){
    handle([u.entry,profile?u.floor:0],'entry','depth',([x])=>u.D-x);
    if(!profile)handle([u.entry+1,u.h],'entry','span',([,y])=>2*y);
    for(const x of [u.entry,u.C]){
      if(profile)handle([x,u.doorTop],'entry','height',([,z])=>z-u.floor);
      else handle([x,-u.e.door/2],'entry','door',([,y])=>-y*2);
    }
  }
}
export const firePaper={source:'/evidence/firemen/',windows,frame,overlay,
  z:(u,d,x)=>d==='tankTop'?u.floor:d==='lowerOrlop'?levelZ('lower orlop',u.B+.1):levelZ(d,x)??u.floor};
