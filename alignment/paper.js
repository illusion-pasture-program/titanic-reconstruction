import {metres,scan} from './network.mjs';

// Render a native, possibly rotated scan window on the very same triangles
// as the full sheet. Bound the output to whole cells surrounding the window.
export function registerWindow(image,grid,plan,origin,K=60){
  const {x0,y0,dx,dy,cols,rows}=grid;
  const corners=[0,image.width].flatMap(u=>[0,image.height].map(v=>metres(plan,[origin[0]+u,origin[1]+v])));
  const range=(a,start,step,n)=>{
    const cells=corners.map(p=>(p[a]-start)/step);
    return [Math.max(0,Math.floor(Math.min(...cells))),Math.min(n,Math.ceil(Math.max(...cells)))];
  };
  const [l,r]=range(0,x0,dx,cols),[b,t]=range(1,y0,dy,rows);
  const stride=r-l+1,offsets=new Float64Array(2*stride*(t-b+1));
  for(let j=b;j<=t;j++){
    const k=2*(j*(cols+1)+l);
    offsets.set(grid.offsets.subarray(k,k+2*stride),2*(j-b)*stride);
  }
  const left=x0+l*dx,top=y0+t*dy;
  const pixel=(i,j)=>scan(plan,[left+i*dx,top-j*dy]).map((v,a)=>v-origin[a]);
  const result=registerPicture(image,{dx,dy,cols:r-l,rows:t-b,offsets},K,pixel);
  return {...result,left:left-result.pad/K,top:top+result.pad/K,K};
}

// Rasterize the exact triangles used by meshMap into a cache once per solve.
// Sample at pixel centres to avoid cracks and keep the source image immutable.
export function registerPicture(image, grid, K, pixel=null) {
  const {cols,rows,dx,dy,offsets}=grid, stride=cols+1;
  const w=image.width,h=image.height;
  let pad=2;
  for(const v of offsets)pad=Math.max(pad,Math.ceil(Math.abs(v)*K)+2);
  const canvas=document.createElement('canvas');
  canvas.width=(pixel?Math.ceil(cols*dx*K):w)+2*pad;
  canvas.height=(pixel?Math.ceil(rows*dy*K):h)+2*pad;
  const ctx=canvas.getContext('2d',{willReadFrequently:true});
  const input=pixel?document.createElement('canvas'):canvas;
  if(pixel){input.width=w;input.height=h;}
  const reader=input.getContext('2d',{willReadFrequently:true});
  reader.drawImage(image,0,0);
  const src=reader.getImageData(0,0,w,h).data;
  const result=ctx.createImageData(canvas.width,canvas.height), dst=result.data;
  const X=new Float64Array(offsets.length/2),Y=new Float64Array(X.length);
  const sx=dx*K,sy=dy*K;
  const [u0,v0]=pixel?pixel(0,0):[0,0];
  const [ux,vx]=pixel?pixel(1,0):[sx,0];
  const [uy,vy]=pixel?pixel(0,1):[0,sy];
  for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
    const k=j*stride+i;
    X[k]=pad+i*sx+K*offsets[2*k]-.5;
    Y[k]=pad+(rows-j)*sy-K*offsets[2*k+1]-.5;
  }
  function triangle(k,sign,i,j){
    const b=k+sign,c=k+sign*stride;
    const ax=X[k],ay=Y[k],bx=X[b]-ax,by=Y[b]-ay,cx=X[c]-ax,cy=Y[c]-ay;
    const det=bx*cy-by*cx;
    const x0=Math.ceil(Math.min(ax,X[b],X[c])),x1=Math.floor(Math.max(ax,X[b],X[c]));
    const y0=Math.ceil(Math.min(ay,Y[b],Y[c])),y1=Math.floor(Math.max(ay,Y[b],Y[c]));
    for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
      const u=((x-ax)*cy-(y-ay)*cx)/det, v=(bx*(y-ay)-by*(x-ax))/det;
      if(u< -1e-8||v< -1e-8||u+v>1.00000001)continue;
      const s=i+u*sign,t=rows-j-v*sign;
      const U=u0+s*(ux-u0)+t*(uy-u0),V=v0+s*(vx-v0)+t*(vy-v0);
      if(pixel&&(U<0||U>=w||V<0||V>=h))continue;
      const fx=Math.min(w-1,Math.max(0,U-.5));
      const fy=Math.min(h-1,Math.max(0,V-.5));
      const ix=Math.min(w-2,Math.floor(fx)),iy=Math.min(h-2,Math.floor(fy));
      const rx=fx-ix,ry=fy-iy,from=(iy*w+ix)*4,to=(y*canvas.width+x)*4;
      for(let a=0;a<3;a++){
        const p=from+a,q=p+w*4;
        dst[to+a]=(src[p]*(1-rx)+src[p+4]*rx)*(1-ry)+(src[q]*(1-rx)+src[q+4]*rx)*ry;
      }
      dst[to+3]=255;
    }
  }
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
    const k=j*stride+i;
    triangle(k,1,i,j);
    triangle(k+stride+1,-1,i+1,j+1);
  }
  ctx.putImageData(result,0,0);
  return {canvas,pad};
}
