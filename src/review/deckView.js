import {stairGuide,toPaper,showLegend} from './deckStairGuide.js';
import {cropKey,crops} from './deckQuestions.js';

const teal='#007568',rust='#b04013',orange='#d85305';
export function deckView(report,images,comment,section=null){
  const pair=['drawing','model'].map(id=>document.getElementById(id));
  let prior=false,step,marker,hidden,pinning,drag,zoom,pan;
  const limit=(v,lo,hi)=>Math.max(lo,Math.min(v,hi));
  const panScale=i=>step.panels[i][5]?.panScale??1;
  function transform(i){
    const [, ,x,y,span]=step.panels[i],{clientWidth:w,clientHeight:h}=pair[i];
    const stair=!section&&!['landing','casing'].includes(step.id);
    const inset=stair&&w<380?28:0;
    const s=(section?Math.min(w/(span||340),h/(span?span*.75:230)):Math.min(w/span,stair?(h-84-inset)/(step.id==='grand'?254:167):h/(span*.71)))*zoom;
    return {s,w,h,cx:x+pan[0]*panScale(i),cy:y+pan[1]*panScale(i)-inset/(2*s)};
  }
  function render(canvas,i){
    const panel=step.panels[i],key=section?panel[0]:cropKey(panel),[u,v]=section?section.windows[key]:crops[key];
    const [d,label,x,y,,id]=panel;
    const {s,w,h,cx,cy}=transform(i),ratio=devicePixelRatio;
    if(!w||!h)return;
    canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);
    const c=canvas.getContext('2d');
    c.scale(ratio,ratio);
    const X=a=>w/2+(a-cx)*s,Y=b=>h/2+(b-cy)*s;
    const image=images[key];
    c.drawImage(image,X(u),Y(v),image.width*s,image.height*s);
    if(hidden)return;
    if(section)section.draw({c,X,Y,w,h,s,step,panel});
    else{
      const horizontal=step.id==='casing',landing=step.id==='landing';
      const trial=i?report.trial:report.before;
      const control=(prior?report.before:report.trial).controls[id];
      const guide=horizontal?trial.bays.G.port:landing?(i?trial.bays.D.m:[[3200,3300],[3204,3800]]):null;
      const color=id==='old'?rust:teal;
      function atX(line,x){
        const j=Math.max(1,line.findIndex(p=>p[0]>=x)),a=line[j-1],b=line[j];
        return a[1]+(b[1]-a[1])*(x-a[0])/(b[0]-a[0]);
      }
      const px=X(control?.target[0]??(landing?i?3240:3202:x));
      const py=Y(horizontal?atX(guide,x):y);
      const radius=horizontal?53:landing?67:step.id==='grand'?113:109;
      c.save();
      c.beginPath();c.rect(0,0,w,h);
      if(horizontal)c.rect(0,py-radius*s,w,radius*s*2);
      else c.rect(px-radius*s,0,radius*s*2,h);
      c.fillStyle='#14262e65';c.fill('evenodd');c.restore();
      function stroke(points,tone,dashed=false){
        c.beginPath();for(const [x,y] of points)c.lineTo(x,y);
        c.setLineDash(dashed?[7,4]:[]);c.strokeStyle='#fffdf4';c.lineWidth=5;c.stroke();
        c.strokeStyle=tone;c.lineWidth=tone===orange?3.5:2.8;c.stroke();c.setLineDash([]);
      }
      function tag(text,x,y,tone,ink='white'){
        c.font='600 13px Segoe UI, sans-serif';c.textBaseline='middle';
        const b=c.measureText(text).width+20;
        x=limit(x-b/2,6,w-b-6);y=limit(y,20,h-19);
        c.fillStyle=tone;c.beginPath();c.roundRect(x,y-14,b,28,5);c.fill();
        c.fillStyle=ink;c.fillText(text,x+10,y);
      }
      function pointer(x,y,dy,tone){
        c.fillStyle=tone;c.strokeStyle='white';c.lineWidth=1.6;c.beginPath();
        c.moveTo(x,y);c.lineTo(x-7,y+dy);c.lineTo(x+7,y+dy);c.closePath();c.fill();c.stroke();
      }
      const gap=horizontal?Math.min(81,w*.14):Math.min(h*.22,(landing?56:40)*s);
      c.save();
      c.beginPath();c.rect(0,0,w,h);
      if(horizontal)c.rect(px-gap,0,2*gap,h);
      else c.rect(0,py-gap,w,2*gap);
      c.clip('evenodd');
      if(guide)stroke(guide.map(([a,b])=>[X(a),Y(b)]),color);

      c.restore();
      if(horizontal){
        const a=py;
        pointer(px,a+6,14,color);
        tag(i?'Trial wall':'Saved wall',px,a+39,color);
      }else if(landing){
        pointer(px,py+gap-3,13,color);
        tag(i?'Bulkhead M':'Landing edge',px,h-27,color);
      }else{
        const {boxes,axis,ink,label}=stairGuide(report.trial,panel);
        const toScan=toPaper(report.trial.sheets[d].fit);
        const screen=p=>{const [u,v]=toScan(p);return [X(u),Y(v)];};
        const [[a,top],[b,bottom]]=ink.map(([u,v])=>[X(u),Y(v)]);
        const [[u0,y0],[u1,y1]]=prior?[[px,top],[px,bottom]]:axis.map(screen);
        const accent=getComputedStyle(canvas).getPropertyValue('--mark').trim()||'#ffa04d';
        const reference='#205c56';
        c.save();
        c.globalAlpha=.65;
        c.setLineDash([6,5]);
        if(!prior){
          for(const box of boxes){
            c.beginPath();for(const p of box)c.lineTo(...screen(p));
            c.closePath();
            c.lineWidth=1.8;c.strokeStyle=teal;c.stroke();
          }
        }
        c.restore();
        function broken(x,t,z,b,color,dashed){
          const pt=f=>[x+(z-x)*f,t+(b-t)*f];
          stroke([pt(0),pt(.27)],color,dashed);stroke([pt(.73),pt(1)],color,dashed);
        }
        c.save();
        c.globalAlpha=.68;
        broken(u0,y0,u1,y1,teal,true);
        const close=h<285;
        const above=Math.min(top,y0),below=Math.max(bottom,y1);
        const ty=Math.max(w<380&&u0<190?54:22,above-33),by=Math.min(h-20,below+33);
        if(above>0&&u0>0&&u0<w){
          if(ty+14<y0){
            stroke([[u0,ty+10],[u0,y0-6]],teal,true);
          }
          c.globalAlpha=.9;
          tag(prior?'Earlier tie':'3D '+label,u0,ty,'#f4f8f5da',reference);
        }
        c.restore();
        broken(a,top,b,bottom,orange,false);
        if(below<h&&b>0&&b<w){
          stroke([[b,by-10],[b,bottom+6]],orange);
          pointer(b,bottom+2,10,orange);
          tag((close?'Ink':'Drawing')+' '+label,b,by,accent,'#301b09');
        }
        const cm=Math.round(Math.abs(control.error)*100);
        const delta=cm<1?'Under 1 cm':cm+' cm '+(control.error<0?'aft':'forward');
        const text=cm<1?'Gap under 1 cm':close?delta:'Drawing '+delta;
        c.font='600 13px Segoe UI, sans-serif';
        const left=w-c.measureText(text).width-34;
        if(ty>56||left>u0+72)tag(text,w,25,'#153342');
      }
    }
    if(marker?.side===i){
      const [a,b]=marker.pixel;
      c.beginPath();c.arc(X(a),Y(b),9,0,Math.PI*2);c.strokeStyle='white';c.lineWidth=6;c.stroke();c.strokeStyle='#c32955';c.lineWidth=3;c.stroke();
    }
  }
  function paint(){if(step)pair.forEach(render);}
  const resize=new ResizeObserver(paint);
  pair.forEach((canvas,i)=>{
    resize.observe(canvas);
    function local(e){
      const r=canvas.getBoundingClientRect(),{s,cx,cy,w,h}=transform(i);
      return [cx+(e.clientX-r.left-w/2)/s,cy+(e.clientY-r.top-h/2)/s];
    }
    canvas.onpointerdown=e=>{
      const pixel=local(e);
      if(pinning){
        const [u,v,w,h]=section?section.windows[step.panels[i][0]]:crops[cropKey(step.panels[i])];
        if(pixel[0]>=u&&pixel[0]<u+w&&pixel[1]>=v&&pixel[1]<v+h)
          comment({pixel:pixel.map(v=>+v.toFixed(1)),side:i});
        return;
      }
      canvas.setPointerCapture(e.pointerId);drag=pixel;
    };
    canvas.onpointermove=e=>{
      if(!drag||!canvas.hasPointerCapture(e.pointerId))return;
      const p=local(e);pan=pan.map((v,j)=>v+(drag[j]-p[j])/panScale(i));paint();
    };
    canvas.onlostpointercapture=()=>{drag=null;};
    canvas.onwheel=e=>{
      e.preventDefault();const p=local(e);zoom=limit(zoom*Math.exp(-e.deltaY*.0015),.7,6);
      const q=local(e);pan=pan.map((v,j)=>v+(p[j]-q[j])/panScale(i));paint();
    };
  });
  const button=document.getElementById('prior');
  function toggle(on){
    prior=on;button.classList.toggle('active',prior);button.setAttribute('aria-pressed',prior);
    button.textContent=prior?'Return to trial':'Earlier fit';
    document.getElementById('tools').hidden=prior;
    document.getElementById('answer').hidden=prior;
    showLegend(step.id,prior);
    paint();
  }
  button.onclick=()=>toggle(!prior);
  return {guides(on){hidden=on;paint();},pinMode(on){pinning=on;},mark(m){marker=m;paint();},
    show(s,m){
      document.getElementById('answer').hidden=false;document.getElementById('tools').hidden=false;
      step=s;button.hidden=!!section||['landing','casing'].includes(step.id);
      prior=false;button.setAttribute('aria-pressed',false);button.textContent='Earlier fit';button.classList.remove('active');
      zoom=1;pan=[0,0];marker=m;
      if(m)pan=m.pixel.map((v,j)=>(v-s.panels[m.side][2+j])/panScale(m.side));
      paint();
    }};
}