// Draw the native image directly. The inverse of the same registration
// projects the mesh outlines into scan pixels for pan, zoom and pins.
export function plateSheet(canvas,m,bay,hit,hover,jump){
  const ctx=canvas.getContext('2d'),image=new Image(),figure=new Image(),sheet=canvas.parentElement;
  let w,h,scale,cx,cy,drag,profile=false,overlay=true,held=false,mode='assembly',ready=false;
  let notes=[],dots=[],cursor,photo=false;
  const source=document.getElementById('loading');
  const uv=([u,v])=>[(u-cx)*scale+w/2,(v-cy)*scale+h/2];
  const pos=p=>uv(m.axes.pixel(p,profile));
  const path=(list,color,fill,line=1.65,closed=true)=>{
    ctx.beginPath();
    list.forEach((p,i)=>i?ctx.lineTo(...pos(p)):ctx.moveTo(...pos(p)));
    if(closed)ctx.closePath();
    if(fill){ctx.fillStyle=fill;ctx.fill();}
    ctx.lineWidth=line;ctx.strokeStyle=color;ctx.stroke();
  };
  // Project the same triangles as the orbit view, including the open
  // spaces between the paired ducts. Mask internal triangulation lines.
  const layer=document.createElement('canvas'),paint=layer.getContext('2d');
  function silhouette(faces,color){
    const d=devicePixelRatio;
    if(layer.width!==canvas.width||layer.height!==canvas.height){
      layer.width=canvas.width;layer.height=canvas.height;
      paint.setTransform(d,0,0,d,0,0);
    }
    paint.clearRect(0,0,w,h);
    paint.beginPath();
    for(const tri of faces){
      const [a,b,c]=tri.map(pos);
      const positive=(b[0]-a[0])*(c[1]-a[1])>(b[1]-a[1])*(c[0]-a[0]);
      paint.moveTo(...a);paint.lineTo(...(positive?b:c));paint.lineTo(...(positive?c:b));paint.closePath();
    }
    paint.lineJoin='round';paint.lineWidth=3;paint.strokeStyle=color;paint.stroke();
    paint.globalCompositeOperation='destination-out';paint.fill();
    paint.globalCompositeOperation='source-over';paint.fillStyle='#f6a43a47';paint.fill();
    ctx.drawImage(layer,0,0,w,h);
    paint.fillStyle='#000';
  }
  function draw(){
    if(!(photo?figure.naturalWidth:ready)||!w||!h)return;
    ctx.clearRect(0,0,w,h);
    const left=profile?0:5370,right=profile?5350:image.width;
    if(photo)ctx.drawImage(figure,...uv([0,0]),figure.naturalWidth*scale,figure.naturalHeight*scale);
    else ctx.drawImage(image,left,0,right-left,image.height,...uv([left,0]),(right-left)*scale,image.height*scale);
    dots=[];
    if((!overlay&&!photo)||held)return;
    if(!photo){
      const teal='#00635f',rust='#9c4303',blue='#1855a0';
      const rect=(l,r,a,b)=>[[l,a,a],[l,b,b],[r,b,b],[r,a,a]];
      if(mode!=='ducts')for(const s of m.shells){
        if(profile&&s.cy!==0)continue;
        const v=profile?s.axis:s.cy;
        path(rect(s.l,s.r,v-s.radius,v+s.radius),teal,'#2bc6ae39',2);
        if(profile)for(const f of s.feet)path(rect(f.x-.15,f.x+.15,f.z,s.axis-s.radius),teal,'#14959152');
      }
      if(mode!=='banks'){
        silhouette(m.ducts.flatMap(b=>b.faces),rust);
        if(!profile){
          for(const fan of m.branches)for(const run of fan.runs??[]){
            for(const k of [0,1,2,3])path(run.rings.map(row=>row[k]),'#943c026b',null,1,false);
          }
          path(m.collar.rings.at(-1),rust,null,2);
        }
      }
      if(mode==='casing'||mode==='bay'){
        ctx.setLineDash([5,3]);
        if(profile){
          for(const g of bay.geometry.slice(1))for(const edge of g.risers){
            if(edge[0][0]<=bay.boilers.groups[0].limits[1]&&edge[0][1]>0)path(edge,blue,null,1.6,false);
          }
        }else{
          const c=bay.rows.find(r=>r.deck==='C').cuts.find(c=>c.n===3);
          path(rect(...c.core,-c.h,c.h),blue,null,2);
        }
        ctx.setLineDash([]);
      }
      if(cursor){
        const [x,y]=pos(cursor);
        ctx.lineWidth=2;ctx.strokeStyle='#b02335';ctx.beginPath();ctx.arc(x,y,7,0,7);ctx.stroke();
      }
    }
    notes.forEach((n,i)=>{
      if(!n.raw||n.view!==(photo?'photo':profile?'profile':'plan'))return;
      const [x,y]=uv(n.raw);
      ctx.fillStyle='#a02236';ctx.beginPath();ctx.arc(x,y,13,0,7);ctx.fill();
      ctx.fillStyle='white';ctx.font='bold 13px Segoe UI';ctx.textAlign='center';ctx.fillText(i+1,x,y+4);
      dots.push({i,x,y});
    });
  }
  let focusId;
  function fit(focus){
    focusId=focus;
    if(photo){
      cx=figure.naturalWidth/2;cy=figure.naturalHeight/2;
      if(cx&&cy){scale=Math.min(w/cx,h/cy)/2;draw();}
      return;
    }
    const all=profile?[2660,3440,4470,3500]:[7640,2800,4520,4720];
    const frames=profile?{single:[1490,3620,1710,2760],double:[3470,3700,2350,2750],
      merge:[2370,2840,2170,1830],collar:[2310,2330,2010,1280],seats:[2640,4380,4450,1520]}:
      {single:[6190,2800,1700,4600],double:[8550,2800,2480,4500],collar:[7210,2800,2280,1570]};
    const [x,y,W,H]=frames[focus]??all;
    cx=x;cy=y;scale=Math.min(w/W,h/H);draw();
  }
  function resize(){
    const d=devicePixelRatio;
    w=sheet.clientWidth;h=sheet.clientHeight;canvas.width=w*d;canvas.height=h*d;
    ctx.scale(d,d);fit(focusId);
  }
  new ResizeObserver(resize).observe(sheet);
  const pointer=e=>{
    const r=canvas.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;
    return {x,y,raw:[cx+(x-w/2)/scale,cy+(y-h/2)/scale]};
  };
  canvas.onwheel=e=>{
    e.preventDefault();const {raw,x,y}=pointer(e);
    scale=Math.max(.04,Math.min(5,scale*Math.exp(-e.deltaY*.0016)));
    cx=raw[0]-(x-w/2)/scale;cy=raw[1]-(y-h/2)/scale;draw();
  };
  canvas.onpointerdown=e=>{
    if(e.button!==0)return;
    canvas.setPointerCapture(e.pointerId);drag={...pointer(e),cx,cy};
  };
  canvas.onpointermove=e=>{
    const {x,y,raw}=pointer(e);
    if(drag){
      const dx=x-drag.x,dy=y-drag.y;
      if(Math.hypot(dx,dy)>3)drag.moved=true;
      if(drag.moved){cx=drag.cx-dx/scale;cy=drag.cy-dy/scale;draw();}
      return;
    }

    document.getElementById('reading').textContent=Math.round(raw[0])+' × '+Math.round(raw[1])+' px';
    if(!photo)hover(m.axes.world(raw,profile),profile);
  };
  canvas.onpointercancel=()=>drag=null;
  canvas.onpointerleave=()=>hover(null);
  canvas.onpointerup=e=>{
    if(drag&&!drag.moved){
      const {x,y,raw}=pointer(e),dot=dots.find(d=>Math.hypot(d.x-x,d.y-y)<14);
      if(dot)jump(dot.i);
      else if(!photo)hit(m.axes.world(raw,profile),raw);
      else if(raw[0]>=0&&raw[0]<figure.naturalWidth&&raw[1]>=0&&raw[1]<figure.naturalHeight)hit(null,raw);
    }
    drag=null;
  };
  image.onload=()=>{
    if(image.naturalWidth!==10710||image.naturalHeight!==5600){source.textContent='Check Plate VI dimensions';return;}
    ready=true;if(!photo){source.hidden=true;resize();}
  };
  image.onerror=()=>source.textContent='Plate VI unavailable';
  figure.onload=()=>{if(photo){source.hidden=true;resize();}};
  figure.onerror=()=>{if(photo)source.textContent='Figure 46 unavailable';};
  figure.src='/evidence/plans/shipbuilder-fig46.png';
  image.src='/evidence/plans/plateVI.png';
  return {fit,hide(on){held=on;draw();},locate(p){cursor=p;draw();},
    update(side,style,visible,showPhoto){
      const change=profile!==side||photo!==showPhoto;
      photo=showPhoto;profile=side;mode=style;overlay=visible;
      source.hidden=photo?!!figure.naturalWidth:ready;
      if(change){cursor=null;hover(null);fit();}else draw();
    },
    annotate(list){notes=list;draw();},focus([u,v]){cx=u;cy=v;scale=Math.max(scale,.4);draw();}};
}
