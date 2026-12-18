import {DataTexture,RedFormat,LinearFilter,LinearMipmapLinearFilter,Float32BufferAttribute} from 'three';

// The contact method used in the gym and H1728/9, at deck scale.
// Project each rigid prototype once in its own coordinates. Rooms share
// the stamps, never the UVs. No duplicate floor faces or light sources.
const density=32,pad=6;
function canvas(w,h){
  const c=document.createElement('canvas');
  c.width=w;c.height=h;
  return c.getContext('2d',{willReadFrequently:true});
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
      l=Math.min(l,x,u,s);r=Math.max(r,x,u,s);
      a=Math.min(a,y,v,t);c=Math.max(c,y,v,t);
      // Use a single winding even for a downward-facing foot.
      const layer=layers[h<.098?0:h<.375?1:2];
      if(area>0)layer.push(x,y,u,v,s,t);
      else layer.push(x,y,s,t,u,v);
    }
  }
  if(!Number.isFinite(l))return null;
  const margin=.36;
  l-=margin;a-=margin;
  const w=Math.ceil((r+margin-l)*density),h=Math.ceil((c+margin-a)*density);
  const mask=canvas(w,h),ink=canvas(w,h);
  for(const [j,paths] of layers.entries()){
    if(!paths.length)continue;
    mask.clearRect(0,0,w,h);
    mask.beginPath();
    for(let i=0;i<paths.length;i+=6){
      mask.moveTo((paths[i]-l)*density,(paths[i+1]-a)*density);
      mask.lineTo((paths[i+2]-l)*density,(paths[i+3]-a)*density);
      mask.lineTo((paths[i+4]-l)*density,(paths[i+5]-a)*density);
      mask.closePath();
    }
    mask.fill();
    for(const [blur,alpha] of [[[.52,.63],[2,.32]],[[3.4,.32]],[[7.7,.22]]][j]){
      ink.globalAlpha=alpha;
      ink.filter='blur('+blur+'px)';
      ink.drawImage(mask.canvas,0,0);
    }
  }
  return {image:ink.canvas,l,a};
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
  const g=canvas(width,height);
  g.fillStyle='white';g.fillRect(0,0,width,height);
  for(const [room,{x,y,scale}] of tiles){
    g.save();g.translate(x,y);g.scale(scale,scale);g.translate(-room.a,-room.lo);
    g.beginPath();
    for(const [u,v] of room.ring)g.lineTo(u,v);
    g.closePath();g.clip();
    for(const {mark,m} of contacts.get(room)){
      g.save();g.transform(m[0],m[1],m[4],m[5],m[12],m[13]);
      g.drawImage(mark.image,mark.l,mark.a,mark.image.width/density,mark.image.height/density);
      g.restore();
    }
    g.restore();
  }
  // Retain only one byte per texel after baking.
  const rgba=g.getImageData(0,0,width,height).data,red=new Uint8Array(width*height);
  for(let i=0;i<red.length;i++)red[i]=rgba[i*4];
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
