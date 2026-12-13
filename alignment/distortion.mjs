import {scan} from './network.mjs';

// Screening thresholds in metres, not estimates of shipbuilding tolerance.
// Compare the same paper locations, including the falloff outside all pins.
export const limits={move:.25,change:.20,bow:.10};
export function auditGrid(plan,before,after){
  if(before&&['cols','rows','dx','dy','x0','y0'].some(k=>before[k]!==after[k]))
    throw Error('Registration grids cover different sheets');
  const {cols,rows,dx,dy,x0,y0,offsets}=after,stride=cols+1;
  const delta=before?offsets.map((v,i)=>v-before.offsets[i]):offsets;
  const peaks={},flags=[];
  function peak(key,i,j,x,y,axis='',span=0){
    const sq=x*x+y*y;
    if(!Number.isFinite(sq))throw Error('Invalid grid displacement');
    if(peaks[key]&&sq<=peaks[key].sq)return;
    const at=[x0+i*dx,y0+j*dy];
    peaks[key]={sq,at,pixel:scan(plan,at).map(Math.round),axis,span,vector:[x,y],value:Math.sqrt(sq)};
  }
  const w=Math.max(1,Math.round(2/dx)),h=Math.max(1,Math.round(2/dy));
  function chord(i,j,k,s,axis,span){
    const a=delta[k-s],b=delta[k+1-s],c=delta[k+s],d=delta[k+1+s];
    peak('change',i,j,c-a,d-b,axis,span);
    peak('bow',i,j,delta[k]-(a+c)/2,delta[k+1]-(b+d)/2,axis,span);
  }
  for(let j=0,k=0;j<=rows;j++)for(let i=0;i<=cols;i++,k+=2){
    peak('move',i,j,delta[k],delta[k+1]);
    if(i>=w&&i+w<=cols)chord(i,j,k,2*w,'horizontal',2*w*dx);
    if(j>=h&&j+h<=rows)chord(i,j,k,2*h*stride,'vertical',2*h*dy);
  }
  for(const key of Object.keys(limits))if(peaks[key]?.value>limits[key])flags.push(key);
  return {...peaks,flags};
}