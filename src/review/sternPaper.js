import {rudder} from '../ship/rudder.js';
import {windows,readings} from '../ship/sternReadings.js';
import {ruler,current} from '../ship/sternStudy.js';
import {xAft,X_STERN} from '../ship/hull.js';

const teal='#006858',orange='#c44b11',ink='#102931';
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
function line(g,points,color,width=2,dash=[]){
  g.beginPath();
  for(const [x,y] of points)g.lineTo(x,y);
  g.strokeStyle=color;g.lineWidth=width;g.setLineDash(dash);g.stroke();g.setLineDash([]);
}
function label(g,w,h,[x,y],text,dx,dy,color=ink){
  if(x<0||x>w||y<0||y>h)return;
  g.font='600 14px Segoe UI, sans-serif';
  const l=g.measureText(text).width+23;
  const a=clamp(x+dx,l/2+4,w-l/2-4),b=clamp(y+dy,25,h-18);
  const r=Math.hypot(a-x,b-y)||1,c=(a-x)/r,s=(b-y)/r;
  const p=(u,v=0)=>[x+c*u-s*v,y+s*u+c*v];
  line(g,[[a,b],p(13)],'white',5);line(g,[[a,b],p(13)],color,2.5);
  g.fillStyle=color;g.beginPath();
  for(const q of [p(4),p(17,6),p(17,-6)])g.lineTo(...q);
  g.fill();g.beginPath();g.roundRect(a-l/2,b-14,l,28,5);g.fill();
  g.fillStyle='white';g.textAlign='center';g.fillText(text,a,b+5);
}
export function paper(canvas,pin){
  let d,stage,img,tip,scale=1,offset=[0,0],hover,drag,raw,draw,mode;
  const tag=canvas.nextElementSibling;
  function frame(){
    const r=readings[d],k=stage.id;
    if(k==='edge')return [r.face,110,90];
    if(k==='post')return [r.upper,126,140];
    if(k==='bend')return [[(r.bend[0]+r.face[0])/2,(r.bend[1]+r.face[1])/2],215,206];
    if(d==='profile')return [[1470,3545],485,825];
    if(k==='shoulder')return d==='book'?[[470,444],390,450]:[[796,2310],245,280];
    return d==='book'?[[406,1115],395,445]:[[758,2715],245,280];
  }
  function render(){
    if(!img)return;
    const w=canvas.clientWidth,h=canvas.clientHeight,f=devicePixelRatio||1;
    canvas.width=w*f;canvas.height=h*f;
    const g=canvas.getContext('2d');
    g.scale(f,f);
    const r=readings[d],rule=ruler(d),k=stage.id;
    const [[u,v],rw,rh]=frame(),a=scale*Math.min(w/rw,h/rh);
    const X=w/2+offset[0],Y=h*.53+offset[1];
    draw=([x,y])=>[X+(x-u)*a,Y+(y-v)*a];
    raw=(x,y)=>[u+(x-X)/a,v+(y-Y)/a];
    const [left,top]=draw(windows[d]?.origin??[0,0]);
    g.fillStyle='#23393d';g.fillRect(0,0,w,h);
    g.drawImage(img,left,top,img.width*a,img.height*a);
    if(mode.ink)return;
    const blade=k==='shoulder'||k==='blade';
    const target=k==='bend'?r.bend:blade&&d==='profile'?r.blade[k==='shoulder'?4:19]:k==='shoulder'?r.shoulder[3]:k==='blade'?(d==='book'?r.blade[4]:r.blade[3]):[u,v];
    const [tx,ty]=draw(target);
    const screen=(p,local)=>draw(rule.pixel(p,local));
    const tape=(points,color,dash=[])=>{
      line(g,points,'rgba(255,255,255,.92)',5.5,dash);line(g,points,color,3.25,dash);
    };
    g.save();
    g.fillStyle='rgba(9,27,31,.44)';g.beginPath();g.rect(0,0,w,h);
    if(k==='edge'){
      const [px,py]=draw(tip);
      g.roundRect(Math.min(px,tx)-42,Math.min(py,ty)-40,Math.abs(px-tx)+92,Math.abs(ty-py)+98,19);
    }else if(k==='post')g.roundRect(tx-53,ty-a*58,106+Math.max(30,12*a),a*120,18);
    else if(k==='bend'){
      const [fx,fy]=draw(r.face);
      g.roundRect(fx-40*a,fy-30*a,tx-fx+98*a,ty-fy+70*a,15);
    }
    else if(d==='profile')g.roundRect(...draw([1310,3180]),304*a,750*a,15);
    else if(k==='shoulder')g.ellipse(tx-12*a,ty,Math.max(60,68*a*(d==='book'?1.55:1)),Math.max(90,124*a*(d==='book'?1.62:1)),.52,0,Math.PI*2);
    else g.ellipse(tx+21*a,ty,Math.max(65,73*a*(d==='book'?1.48:1)),Math.max(90,124*a*(d==='book'?1.5:1)),-.56,0,Math.PI*2);
    g.fill('evenodd');g.restore();
    if(k==='edge'){
      const [px,py]=draw(tip);
      for(const [lo,hi] of [[py-90,py-26],[ty+24,ty+85]])tape([[tx,lo],[tx,hi]],teal,[9,5]);
      label(g,w,h,[px,py],d==='book'?'Corner':d==='profileIII'?'Top lip':'Top corner',-85,-39);
      label(g,w,h,[tx,ty],'Upright',94,24);
    }else{
      const curves=[false,true].map(local=>{
        if(blade)return (local?rudder.outline:current).slice(1,-1).map(p=>screen(p,true));
        if(k==='post')return [[0,0],[0,17.84]].map(p=>screen(p,local));
        return Array.from({length:241},(_,i)=>{
          const z=17.84+i*.025;return screen([xAft(z),z],local);
        });
      });
      g.save();
      g.beginPath();g.rect(0,0,w,h);
      if(k==='post')g.rect(0,ty-17,w,34);
      else {g.moveTo(tx+16,ty);g.arc(tx,ty,16,0,Math.PI*2);}
      g.clip('evenodd');
      tape(curves[0],orange);tape(curves[1],teal,[12,6]);
      g.restore();
      if(k==='bend'){
        const [x]=rule.read(r.face);
        const gap=Math.round((x-X_STERN)*100);
        label(g,w,h,draw(r.face),'Upright · '+Math.abs(gap)+' cm '+(gap>0?'forward':'aft'),128,14);
      }
      if(blade&&d==='profile'){
        for(const p of r.blade){
          g.beginPath();g.arc(...draw(p),3.3,0,Math.PI*2);g.fillStyle='#2a4e98';g.fill();g.strokeStyle='white';g.lineWidth=1;g.stroke();
        }
      }
      label(g,w,h,[tx,ty],k==='post'?'Post':k==='bend'?'Bend':'Blade edge',
        k==='bend'?-77:-90,k==='blade'?43:k==='bend'?54:-31);
    }
    if(hover){
      const [x,y]=draw(hover);g.fillStyle='#a72b45';g.beginPath();g.arc(x,y,6,0,7);g.fill();
      g.strokeStyle='#fff';g.lineWidth=2;g.stroke();
    }
  }
  function zoom(z,x,y){
    const next=clamp(scale*z,.25,7),q=next/scale;
    offset=offset.map((v,i)=>v*q+(1-q)*(i?y-canvas.clientHeight*.53:x-canvas.clientWidth/2));
    scale=next;render();
  }
  canvas.onwheel=e=>{e.preventDefault();zoom(Math.exp(-e.deltaY*.0012),e.offsetX,e.offsetY);};
  canvas.onpointerdown=e=>{
    if(mode.pin){
      const p=raw(e.offsetX,e.offsetY),[a,b]=windows[d]?.origin??[0,0];
      if(p[0]<a||p[1]<b||p[0]>a+img.width||p[1]>b+img.height)return;
      pin(d,p.map(v=>Math.round(v*10)/10));return;
    }
    drag=[e.clientX,e.clientY,...offset];canvas.setPointerCapture(e.pointerId);
  };
  canvas.onpointermove=e=>{
    if(!drag)return;
    offset=[e.clientX-drag[0]+drag[2],e.clientY-drag[1]+drag[3]];render();
  };
  canvas.onlostpointercapture=()=>{drag=null;};
  new ResizeObserver(render).observe(canvas);
  return {
    render,
    show(sheet,step,image,point,settings,marker){
      d=sheet;stage=step;img=image;tip=point;mode=settings;hover=marker;
      scale=1;offset=[0,0];tag.textContent=readings[d].name;
      canvas.setAttribute('aria-label',tag.textContent+' · '+step.label);
      render();
      if(marker){
        const [x,y]=draw(marker);
        offset=[canvas.clientWidth/2-x,canvas.clientHeight/2-y];render();
      }
    }
  };
}
