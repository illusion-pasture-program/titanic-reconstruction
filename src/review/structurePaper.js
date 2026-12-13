import windows from '../../evidence/structures/windows.json';
import {profiles,level,reviews} from '../ship/structureReviews.js';
import {linesOn,elevation} from '../ship/structureModel.js';

export function flightDeck(sheet,id){
  const d=level(sheet);
  if(id==='aft-third')return ({C:'D',D:'E',E:'F',F:'G',G:'G'})[d]??d;
  return d==='C'?'D':d;
}
export function selected(m,c,o){
  const d=level(o.sheet);
  if(m.kind==='cargo'){
    const cuts=m.cuts.filter(row=>o.whole||!c.id.startsWith('h')||c.id===row.key);
    return cuts;
  }
  if(m.kind==='stairs'){
    return m.flights.filter(row=>(o.whole||profiles.includes(d)||row.d===flightDeck(d,m.id))&&
      (!o.focus||(o.focus==='port'?row.y>0:row.y<0)));
  }
  return m.cuts.filter(row=>!o.focus||o.focus===row.key);
}
export function frame(m,c,o){
  const side=profiles.includes(o.sheet);
  if(m.kind==='tunnels'){
    if(!side&&!o.whole&&c.id==='end')return {point:[17,0],width:13,height:9};
    return {point:[28,side?4.4:0],width:39,height:side?10:21};
  }
  const rows=selected(m,c,o),list=rows.length?rows:[...m.cuts,...m.flights];
  const x0=Math.min(...list.map(q=>q.a)),x1=Math.max(...list.map(q=>q.b));
  let y0=Math.min(...list.map(q=>side?q.z:q.lo)),y1=Math.max(...list.map(q=>side?q.high??q.z+q.lip:q.hi));
  if(side&&m.cargoAccess&&list.some(q=>q.key==='h5'))y0=Math.min(y0,m.cargoAccess.z);
  return {point:[(x0+x1)/2,(y0+y1)/2],width:x1-x0+4.8,height:y1-y0+3.2};
}
export const structurePaper={
  windows,source:'/evidence/structures/',id:(m,o)=>reviews[m.id].region+'-'+o.sheet,
  frame,z:(m,d,x)=>elevation(d,x)??0,
  overlay({unit:m,rise:c,opts:o,profile,g,path,arrow,xy,handle}){
    const active=selected(m,c,o);
    for(const row of linesOn(m,o.sheet)){
      const {points,key,type}=row;
      const muted=active.length&&!active.some(r=>r.key===key);
      const color=type==='over'?'#784777':['rim','access','door'].includes(type)?'#007764':key==='starboard'||key.endsWith('S')?'#07597a':'#a13d08';
      g.save();
      if(muted)g.globalAlpha=.27;
      if(type==='over')g.setLineDash([8,5]);
      if(type==='arrow'){
        if(o.arrows)arrow(...points.map(xy),color);
      }else path(points.map(xy),color,type==='step'?1.15:2.3,!profile&&points.length===5&&type!=='over'?color+'28':null);
      g.restore();
    }
    if(profile||!o.edit||o.edit==='ink')return;
    if(m.kind==='wings'&&o.edit==='wing')for(const {a,b,lo,hi} of active.filter(r=>r.d==='B')){
      handle([b,(lo+hi)/2],'wing','run',([x])=>x-a);
      handle([(a+b)/2,hi],'wing','width',([,y])=>2*y-lo-hi);
      handle([(a+b)/2,(hi+lo)/2],'wing','off',([,y])=>Math.abs(y));
    }
    if(m.kind==='stairs')for(const f of active){
      const k=f.d==='G'?'foot':'bank';
      if(k!==o.edit)continue;
      handle([f.b,f.y],k,'run',([x])=>x-f.a);
      handle([f.a,f.y],k,k==='bank'?'x':'shift',([x])=>x-(k==='bank'?0:m.values.bank.x));
      handle([(f.a+f.b)/2,f.hi],k,'width',([,y])=>2*(y-f.y));
    }
    if(m.kind==='tunnels'&&o.sheet==='tankTop'){
      for(const [i,field] of ['tip','o','n'].entries()){
        const p=m.lines[0].points[i];handle(p,'fan',field,([,y])=>y);
      }
      handle([m.values.fan.x,0],'fan','x',([x])=>x);
    }
  }
};
