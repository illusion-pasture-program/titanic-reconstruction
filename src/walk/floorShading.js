import {DataTexture,RedFormat,LinearFilter,LinearMipmapLinearFilter,Float32BufferAttribute} from 'three';

// The contact method used in the gym and H1728/9, at deck scale.
// Project each rigid prototype once in its own coordinates. Rooms share
// the stamps, never the UVs. No duplicate floor faces or light sources.
// Pure TypedArray triangle rasterization + separable box blur avoids
// hundreds of synchronous Canvas2D getImageData/putImageData stalls at boot.
const density=24,blurScale=density/32,pad=5;

function boxBlur(src,tmp,dst,w,h,r){
  const rad=Math.max(1,Math.round(r));
  const inv=1/(rad*2+1);
  for(let y=0;y<h;y++){
    const row=y*w;
    let sum=0;
    for(let k=-rad;k<=rad;k++)sum+=src[row+(k<0?0:k>=w?w-1:k)];
    for(let x=0;x<w;x++){
      tmp[row+x]=sum*inv;
      const add=x+rad+1<w?x+rad+1:w-1;
      const sub=x-rad>=0?x-rad:0;
      sum+=src[row+add]-src[row+sub];
    }
  }
  for(let x=0;x<w;x++){
    let sum=0;
    for(let k=-rad;k<=rad;k++)sum+=tmp[(k<0?0:k>=h?h-1:k)*w+x];
    for(let y=0;y<h;y++){
      dst[y*w+x]=sum*inv;
      const add=y+rad+1<h?y+rad+1:h-1;
      const sub=y-rad>=0?y-rad:0;
      sum+=tmp[add*w+x]-tmp[sub*w+x];
    }
  }
}

function rasterTri(buf,w,h,x0,y0,x1,y1,x2,y2){
  const minX=Math.max(0,Math.floor(Math.min(x0,x1,x2)));
  const maxX=Math.min(w-1,Math.ceil(Math.max(x0,x1,x2)));
  const minY=Math.max(0,Math.floor(Math.min(y0,y1,y2)));
  const maxY=Math.min(h-1,Math.ceil(Math.max(y0,y1,y2)));
  const e0x=x1-x0,e0y=y1-y0,e1x=x2-x1,e1y=y2-y1,e2x=x0-x2,e2y=y0-y2;
  for(let py=minY;py<=maxY;py++){
    const cy=py+0.5,row=py*w;
    for(let px=minX;px<=maxX;px++){
      const cx=px+0.5;
      if(e0x*(cy-y0)-e0y*(cx-x0)>=0&&e1x*(cy-y1)-e1y*(cx-x1)>=0&&e2x*(cy-y2)-e2y*(cx-x2)>=0){
        buf[row+px]=1;
      }
    }
  }
}

function stamp(parts){
  const layers=[[],[],[]];
  let l=Infinity,r=-Infinity,a=Infinity,c=-Infinity;
  for(const part of parts){
    if(part.material.alphaTest||part.material.transparent)continue;
    const p=part.geometry.attributes.position.array;
    for(let i=0;i<p.length;i+=9){
      const h=Math.min(p[i+2],p[i+5],p[i+8]);
      if(h>1.36||h<-.08)continue;
      const x=p[i],y=p[i+1],u=p[i+3],v=p[i+4],s=p[i+6],t=p[i+7];
      const area=(u-x)*(t-y)-(v-y)*(s-x);
      if(Math.abs(area)<1e-7)continue;
      if(x<l)l=x;if(u<l)l=u;if(s<l)l=s;
      if(x>r)r=x;if(u>r)r=u;if(s>r)r=s;
      if(y<a)a=y;if(v<a)a=v;if(t<a)a=t;
      if(y>c)c=y;if(v>c)c=v;if(t>c)c=t;
      const layer=layers[h<.098?0:h<.375?1:2];
      if(area>0)layer.push(x,y,u,v,s,t);
      else layer.push(x,y,s,t,u,v);
    }
  }
  if(!Number.isFinite(l))return null;
  const margin=.36;
  l-=margin;a-=margin;
  const w=Math.ceil((r+margin-l)*density),h=Math.ceil((c+margin-a)*density);
  const n=w*h;
  const acc=new Float32Array(n),src=new Float32Array(n),tmp=new Float32Array(n),dst=new Float32Array(n);
  const passes=[[[.52,.63],[2,.32]],[[3.4,.32]],[[7.7,.22]]];
  for(let j=0;j<3;j++){
    const paths=layers[j];
    if(!paths.length)continue;
    src.fill(0);
    for(let i=0;i<paths.length;i+=6){
      rasterTri(
        src,w,h,
        (paths[i]-l)*density,(paths[i+1]-a)*density,
        (paths[i+2]-l)*density,(paths[i+3]-a)*density,
        (paths[i+4]-l)*density,(paths[i+5]-a)*density,
      );
    }
    for(const [blur,alpha] of passes[j]){
      const br=blur*blurScale;
      if(br<0.75){
        for(let k=0;k<n;k++)acc[k]=1-(1-acc[k])*(1-src[k]*alpha);
      }else{
        boxBlur(src,tmp,dst,w,h,br);
        boxBlur(dst,tmp,dst,w,h,br*0.7);
        for(let k=0;k<n;k++)acc[k]=1-(1-acc[k])*(1-dst[k]*alpha);
      }
    }
  }
  const data=new Uint8Array(n);
  for(let k=0;k<n;k++)data[k]=Math.min(255,Math.round(acc[k]*255));
  return {data,w,h,l,a};
}

// Pack by height with a white border between rooms. The second set
// of UVs follows the room even when the textile has a rotated repeat.
export function packFloors(rooms){
  const tiles=new Map(),width=2048;
  let x=0,y=0,line=0;
  for(const r of [...rooms].sort((a,b)=>b.h-a.h)){
    const scale=Math.min(density,(width-pad*2)/r.w,1024/r.h);
    const w=Math.ceil(r.w*scale)+2*pad,h=Math.ceil(r.h*scale)+2*pad;
    if(x+w>width){y+=line;line=0;x=0;}
    tiles.set(r,{x:x+pad,y:y+pad,scale});
    x+=w;line=Math.max(line,h);
  }
  const height=y+line;
  function uv(r,u,v){
    const t=tiles.get(r);
    return [(t.x+(u-r.a)*t.scale)/width,(t.y+(v-r.lo)*t.scale)/height];
  }
  return {tiles,width,height,uv};
}

export function contactStamps(model,collection){
  if(typeof document==='undefined')return null;
  const contacts=new Map();
  for(const {parts,items,matrices} of collection){
    let mark;
    for(const [i,item] of items.entries()){
      const room=model.houses[item.d]?.ids.get(item.parent);
      if(!room||room.gym||room.period||room.noWalls||room.floorRise||room.parent||
        item.support||item.exposed||['canopy','garlands'].includes(room.photoFit?.finish))continue;
      if(mark===undefined)mark=stamp(parts);
      if(!mark)break;
      if(!contacts.has(room))contacts.set(room,[]);
      contacts.get(room).push({mark,m:matrices[i].elements});
    }
  }
  return contacts;
}

export function floorAtlas(rooms,contacts){
  if(!contacts)return null;
  const {tiles,width,height,uv}=packFloors(rooms.filter(r=>contacts.has(r)));
  if(!tiles.size)return null;
  const red=new Uint8Array(width*height);
  red.fill(255);
  for(const [room,{x:tx,y:ty,scale}] of tiles){
    const rMinX=tx,rMaxX=Math.min(width-1,Math.ceil(tx+room.w*scale));
    const rMinY=ty,rMaxY=Math.min(height-1,Math.ceil(ty+room.h*scale));
    const invScale=1/scale;
    for(const {mark,m} of contacts.get(room)){
      const m0=m[0],m1=m[1],m4=m[4],m5=m[5],m12=m[12],m13=m[13];
      const det=m0*m5-m1*m4;
      if(Math.abs(det)<1e-8)continue;
      const invDet=1/det;
      const i0=m5*invDet,i1=-m1*invDet,i4=-m4*invDet,i5=m0*invDet;
      const sw=mark.w/density,sh=mark.h/density;
      const x0=mark.l,y0=mark.a,x1=mark.l+sw,y1=mark.a+sh;
      // Project stamp 4 corners into atlas pixel space
      const cx0=m0*x0+m4*y0+m12,cy0=m1*x0+m5*y0+m13;
      const cx1=m0*x1+m4*y0+m12,cy1=m1*x1+m5*y0+m13;
      const cx2=m0*x1+m4*y1+m12,cy2=m1*x1+m5*y1+m13;
      const cx3=m0*x0+m4*y1+m12,cy3=m1*x0+m5*y1+m13;
      const minAx=Math.max(rMinX,Math.floor(tx+(Math.min(cx0,cx1,cx2,cx3)-room.a)*scale));
      const maxAx=Math.min(rMaxX,Math.ceil(tx+(Math.max(cx0,cx1,cx2,cx3)-room.a)*scale));
      const minAy=Math.max(rMinY,Math.floor(ty+(Math.min(cy0,cy1,cy2,cy3)-room.lo)*scale));
      const maxAy=Math.min(rMaxY,Math.ceil(ty+(Math.max(cy0,cy1,cy2,cy3)-room.lo)*scale));
      const sdata=mark.data,mw=mark.w,mh=mark.h;
      for(let ay=minAy;ay<=maxAy;ay++){
        const wy=room.lo+(ay-ty+0.5)*invScale-m13;
        const row=ay*width;
        for(let ax=minAx;ax<=maxAx;ax++){
          const wx=room.a+(ax-tx+0.5)*invScale-m12;
          const lx=i0*wx+i4*wy;
          const ly=i1*wx+i5*wy;
          const sx=((lx-x0)*density)|0;
          const sy=((ly-y0)*density)|0;
          if(sx>=0&&sx<mw&&sy>=0&&sy<mh){
            const aVal=sdata[sy*mw+sx];
            if(aVal>0){
              const idx=row+ax;
              red[idx]=(red[idx]*(255-aVal))>>8;
            }
          }
        }
      }
    }
  }
  const map=new DataTexture(red,width,height,RedFormat);
  map.channel=1;map.generateMipmaps=true;
  map.minFilter=LinearMipmapLinearFilter;map.magFilter=LinearFilter;map.needsUpdate=true;
  function bind(group){
    for(const mesh of group.children){
      const coords=mesh.geometry.attributes.position;
      const values=[];
      for(const {room,start,end} of runs.get(mesh.name)){
        for(let i=start;i<end;i++)values.push(...uv(room,coords.getX(i),coords.getY(i)));
      }
      mesh.geometry.setAttribute('uv1',new Float32BufferAttribute(values,2));
      mesh.material=mesh.material.clone();
      mesh.material.aoMap=map;
    }
  }
  const runs=new Map();
  function append(batch,room,key,paint){
    if(!tiles.has(room))return false;
    const start=(batch.groups.get(key)?.pos.length??0)/3;
    paint();
    const end=(batch.groups.get(key)?.pos.length??0)/3;
    if(end>start){
      if(!runs.has(key))runs.set(key,[]);
      runs.get(key).push({room,start,end});
    }
    return true;
  }
  return {bind,append,count:tiles.size};
}
