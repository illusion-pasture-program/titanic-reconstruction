// A disposable acceleration index for full-ship search. Every point comes
// from the actual clipped floors and every cardinal edge is walked twice.
import {walkEdge} from './reach.js';
import {levels} from '../ship/envelope.js';

export const spacing=.125,width=256,length=2240,area=width*length;
export const base=levels.length*area,ox=-64,oy=-128;
export const directions=[width,1,-width,-1];
export const cell=(d,i,j)=>levels.indexOf(d)*area+(i-ox)*width+j-oy;
export const coords=id=>[Math.floor(id%area/width)+ox,id%width+oy];
export const deck=id=>levels[Math.floor(id/area)];
export const pass=(nav,p,q)=>walkEdge(nav,p,q)&&walkEdge(nav,q,p);

// Round only to avoid cross-browser arithmetic noise in the cache key.
// A changed envelope, tread, wall or piece of collidable furniture invalidates it.
export function signature(nav){
  const text=JSON.stringify([3,spacing,levels,nav.surfaces,nav.obstacles],
    (_,v)=>typeof v==='number'?Math.round(v*1e6):v);
  let a=2166136261,b=0;
  for(let i=0;i<text.length;i++){
    const c=text.charCodeAt(i);
    a=Math.imul(a^c,16777619);b=Math.imul(b,33)+c|0;
  }
  return [text.length,a,b].join('/');
}

export function* generateGrid(nav,scope=levels){
  const mask=new Uint8Array(base),extra=[],cross=[];
  let count=0;
  for(const d of scope){
    let last=[];
    for(let i=ox;i<length+ox;i++){
      const row=[];
      for(let j=oy;j<width+oy;j++){
        const id=cell(d,i,j);
        const hits=nav.supports(i*spacing,j*spacing,d);
        for(let k=0;k<hits.length;k++){
          const p=hits[k];
          if(nav.reason(p))continue;
          const n=k?base+extra.length:id;
          if(k)extra.push([id,k]);
          else mask[n]=16;
          count++;
          for(const dir of [0,1]){
            const before=dir?row[j-1]:last[j];
            if(!before)continue;
            for(const [target,q] of before){
              if(!pass(nav,p,q))continue;
              if(n>=base||target>=base)cross.push([n,target]);
              else{mask[n]|=4<<dir;mask[target]|=1<<dir;}
            }
          }
          (row[j]??=[]).push([n,p]);
        }
      }
      last=row;
      if(i%24===0)yield d;
    }
  }
  return {mask,extra,cross,count};
}

export function packGrid(nav,{mask,extra,cross,count}){
  const runs=[];
  let start=0;
  for(let i=1;i<=mask.length;i++)if(mask[i]!==mask[start]){
    runs.push((i-start)*32+mask[start]);start=i;
  }
  return {key:signature(nav),count,runs,extra,cross};
}
export function unpackGrid(nav,cache){
  if(!cache||cache.key!==signature(nav))return;
  const mask=new Uint8Array(base);
  let start=0;
  for(const r of cache.runs){
    const end=start+Math.floor(r/32);
    mask.fill(r&31,start,end);start=end;
  }
  if(start!==base)return;
  return {mask,extra:cache.extra,cross:cache.cross,count:cache.count};
}
