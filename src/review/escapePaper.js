import {isProfile} from './escapeCases.js';
import {title} from './interdeckCanvas.js';
export const sheetName=d=>d==='plateVI'?'1911 · Plate VI':title(d);
const clamp=(n,l,h)=>Math.max(l,Math.min(h,n));
export function paper(el,survey,report,spec,onPin){
  const g=el.getContext('2d'),cache=new Map();
  let p,img,drag,scale,zoom=1,dx=0,dy=0,hidden=false,pin,origin,compare=false;
  const url=d=>d==='plateVI'?'/evidence/magazine/pages_full/p0322.jpg':
    isProfile(d)?'/evidence/plans/'+spec[d].file:(d.startsWith('nara-')?'/alignment/':'/evidence/plans/')+report.sheets[d].plan.file;
  function paint(){
    const w=el.clientWidth,h=el.clientHeight,k=devicePixelRatio;
    if(!p||!w||!h)return;
    el.width=w*k;el.height=h*k;g.scale(k,k);
    if(!img.naturalWidth||!img.complete){
      g.fillStyle='#263b3c';g.font='15px Segoe UI';
      g.fillText(img.complete?'Drawing unavailable':'Reading drawing…',20,h/2);return;
    }
    const vi=p.sheet==='plateVI',map=survey.maps[p.sheet];
    const raw=pt=>vi?pt:map.pixel(pt);
    scale=Math.min(w,(h-55)*(vi?1.05:1.28))/(p.width*(vi?1:30))*zoom;
    const screen=([a,b])=>[w/2+(a-origin[0]+dx)*scale,h/2+(b-origin[1]+dy)*scale];
    const to=pt=>screen(raw(pt));
    // Crop at source, including native Plate VI. Never stretch one axis.
    const u=origin[0]-dx-w/(2*scale),v=origin[1]-dy-h/(2*scale);
    g.drawImage(img,u,v,w/scale,h/scale,0,0,w,h);
    if(hidden)return;
    const overlays=compare&&p.projection?[...p.marks,...p.projection.map(m=>({...m,ref:true,model:true}))]:p.marks;
    const pts=overlays.filter(m=>!m.ref||m.model||m.p.length>20).flatMap(m=>m.p.map(to));
    const xs=pts.map(q=>q[0]),ys=pts.map(q=>q[1]);
    const pad=Math.max(26,...p.marks.map(m=>m.r?m.r*scale*30+12:0));
    const bounds=(a,size)=>{const c=(Math.max(...a)+Math.min(...a))/2,r=Math.max((Math.max(...a)-Math.min(...a))/2+pad,size*.19);return [c-r,r*2];};
    if(!p.context&&pts.length){
      const [a,b]=bounds(xs,w),[c,d]=bounds(ys,h);
      g.beginPath();g.rect(0,0,w,h);g.roundRect(a,c,b,d,10);g.fillStyle='#0b202965';g.fill('evenodd');
    }
    for(const m of [...overlays].sort((a,b)=>Number(b.ref)-Number(a.ref))){
      const pos=m.p.map(to);
      g.beginPath();
      if(m.r)g.arc(...pos[0],Math.max(12,m.r*30*scale),0,Math.PI*2);
      else pos.forEach(([x,y],j)=>j?g.lineTo(x,y):g.moveTo(x,y));
      g.setLineDash(m.ref?[5,6]:m.r?[17,7]:p.projection?[10,8]:[12,9]);
      g.strokeStyle=m.ref?'#f6f3e795':'#653106';g.lineWidth=m.ref?3.5:4;g.stroke();
      g.strokeStyle=m.ref?'#10647ac9':'#ff9e34';g.lineWidth=m.ref?1.8:2.4;g.stroke();
    }
    g.setLineDash([]);
    if(p.up){
      // Place the direction guide outside the tread bank to leave the
      // original UP and DOWN arrows visible.
      const [start,end]=p.up.map(to),vertical=Math.abs(start[1]-end[1])>Math.abs(start[0]-end[0]);
      const u=(start[0]+end[0])/2,v=(start[1]+end[1])/2;
      g.save();
      g.translate(vertical?Math.max(...xs)+18:u,vertical?v:Math.min(...ys)-18);
      g.rotate(Math.atan2(end[1]-start[1],end[0]-start[0]));
      const len=Math.max(18,Math.min(68,Math.hypot(end[0]-start[0],end[1]-start[1])*.38));
      g.beginPath();g.moveTo(-len,-3);g.lineTo(len-12,-3);g.lineTo(len-12,-8);g.lineTo(len,0);
      g.lineTo(len-12,8);g.lineTo(len-12,3);g.lineTo(-len,3);g.closePath();
      g.fillStyle='#ff9e34';g.strokeStyle='#612c09';g.lineWidth=2;g.stroke();g.fill();g.restore();
    }
    if(pin){
      const [x,y]=screen(pin.raw);
      g.beginPath();g.arc(x,y,10,0,2*Math.PI);g.strokeStyle='white';g.lineWidth=5;g.stroke();g.strokeStyle='#bc1647';g.lineWidth=3;g.stroke();
    }
  }
  function fit(){zoom=1;dx=dy=0;paint();}
  function camera(){
    if(!p||p.sheet==='plateVI')return;
    const at=survey.maps[p.sheet].world([origin[0]-dx,origin[1]-dy]);
    return at?{at,zoom}:undefined;
  }
  function set(view,spot,previous){
    p=view;pin=spot;drag=null;compare=false;
    // Resolve the camera before the image loads, including cold notebook links.
    const raw=pt=>p.sheet==='plateVI'?pt:survey.maps[p.sheet].pixel(pt);
    origin=raw(p.at);
    const target=pin?.raw??(previous?raw(previous.at):origin);
    dx=origin[0]-target[0];dy=origin[1]-target[1];zoom=previous?.zoom??1;
    el.parentNode.querySelector('b').textContent=sheetName(p.sheet);
    el.parentNode.querySelector('span').textContent=p.label;
    if(!cache.has(p.sheet)){
      const im=new Image();cache.set(p.sheet,im);
      im.onload=im.onerror=()=>{if(im===img)paint();};im.src=url(p.sheet);
    }
    img=cache.get(p.sheet);paint();
  }
  el.onwheel=e=>{
    e.preventDefault();if(!scale)return;
    const k=clamp(zoom*Math.exp(-e.deltaY*.0017),.22,6);
    dx+=(e.offsetX-el.clientWidth/2)*(zoom/k-1)/scale;
    dy+=(e.offsetY-el.clientHeight/2)*(zoom/k-1)/scale;zoom=k;paint();
  };
  el.onpointerdown=e=>{
    if(!img?.naturalWidth||!origin)return;
    if(document.body.classList.contains('pinning')){
      const raw=[origin[0]-dx+(e.offsetX-el.clientWidth/2)/scale,origin[1]-dy+(e.offsetY-el.clientHeight/2)/scale];
      if(raw[0]<0||raw[1]<0||raw[0]>=img.width||raw[1]>=img.height)return;
      pin={sheet:p.sheet,raw};paint();onPin(pin);return;
    }
    el.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY,dx,dy];
  };
  el.onpointermove=e=>{if(drag){dx=drag[2]+(e.clientX-drag[0])/scale;dy=drag[3]+(e.clientY-drag[1])/scale;paint();}};
  el.onlostpointercapture=()=>drag=null;
  new ResizeObserver(paint).observe(el);
  return {set,fit,camera,direction:up=>{if(p&&!p.context){p.up=up;paint();}},hide:v=>{hidden=v;paint();},compare:v=>{
    if(!p||p.context)return;
    compare=v;
    el.parentNode.querySelector('span').textContent=v?(p.fitLabel??'Largest gap · '+Math.round(p.peak*100)+' cm'):p.label;
    paint();
  },url};
}
