import {drawProfile} from './sections.js';
import {turbineHandles} from '../ship/turbine.js';
import {outline} from '../ship/steppedBay.js';
import {registerPicture} from '../../alignment/paper.js';
import {deckZ} from '../ship/hull.js';

import {breadth} from '../ship/reviewEdges.js';

export function sheet(canvas,bay,plans,hit,jump,model,editor,pickWall){
  const ctx=canvas.getContext('2d');
  const loading=document.getElementById('loading'),reading=document.getElementById('reading');
  const pictures=new Map(),dots=[];
  let row,profile=false,visible=true,key,paper,scale,center,drag,notes=[],held=false;
  const W=()=>canvas.clientWidth,H=()=>canvas.clientHeight;
  const screen=([x,y])=>[W()/2+(x-center[0])*scale,H()/2-(y-center[1])*scale];
  const world=([x,y])=>[center[0]+(x-W()/2)/scale,center[1]-(y-H()/2)/scale];
  const pos=e=>{const r=canvas.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top];};
  const [L,K]=bay.rows[0].ends;
  let focus,frame,framingProfile=false;
  const target=document.getElementById('sheet-target');
  function clear(){
    cancelAnimationFrame(frame);
    focus=null;framingProfile=false;target.hidden=true;model.highlight(null);
  }
  // Keep the whole transition in view. The selected corner remains the target.
  const profileCenter=()=>bay.boilers?[bay.boilers.group.mid,13.4]:[(L+K)/2,bay.turbine?9.5:deckZ('D',L)-1.8];
  const profileScale=()=>bay.boilers?Math.min(W()/39,H()/19):Math.min(W()/(K-L+8),H()/(bay.turbine?21:17));
  function show(point,span=7,context=false){
    clear();
    framingProfile=context;
    const start=performance.now(),a=center,z=scale;
    focus=[point[0],point[profile?2:1]];
    const end=context?profileCenter():focus,zoom=context?profileScale():Math.min(W(),H())/span;
    model.highlight(point);
    function animate(now){
      const t=matchMedia('(prefers-reduced-motion: reduce)').matches?1:
        1-Math.pow(1-Math.min(1,Math.max(0,now-start)/480),3);
      center=a.map((x,i)=>x+(end[i]-x)*t);
      scale=z+(zoom-z)*t;
      draw();
      if(t<1)frame=requestAnimationFrame(animate);
    }
    frame=requestAnimationFrame(animate);
  }
  function zoomToRoof(){
    clear();
    const roof=bay.geometry.find(g=>g.roof).roof;
    const x=(roof.x0+roof.x1)/2;
    center=[x,roof.z(x)];
    scale=Math.min(W()/13,H()/9);
    draw();
  }
  function fit(){
    clear();
    center=bay.boilers?[bay.boilers.group.mid,profile?13.4:0]:bay.partition?[94.5,0]:profile?profileCenter():[(L+K)/2,0];
    scale=profile?profileScale():bay.boilers?Math.min(W()/42,H()/33):Math.min(W()/32,H()/30);
    draw();
  }
  function path(points,color,width,fill){
    ctx.beginPath();
    points.map(screen).forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));
    ctx.strokeStyle=color;ctx.lineWidth=width;
    if(fill){ctx.closePath();ctx.fillStyle=fill;ctx.fill();}
    ctx.stroke();
  }
  function label(x,y,text,color){
    ctx.font='600 12px Segoe UI';ctx.textAlign='center';
    const w=ctx.measureText(text).width+18;
    ctx.fillStyle=color;ctx.fillRect(x-w/2,y-12,w,24);
    ctx.fillStyle='white';ctx.fillText(text,x,y+4);
  }
  // Keep a handle on each visible edge even when zoomed into a corner.
  function handles(){
    if(profile||held||!visible||!paper||!editor.active())return [];
    if(bay.boilers)return bay.boilers.handles(row);
    if(bay.turbine)return turbineHandles(row);
    if(bay.partition)return bay.partition.handles;
    const {x0,x1,y1,y0,deck}=row;
    const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
    const x=clamp(center[0],L+1,K-1);
    const middle=(x0+x1)/2;
    const pad=Math.min(32/scale,(x1-x0)/2);
    const u=Math.abs(center[0]-middle)*scale<W()*.38?middle:clamp(center[0],x0+pad,x1-pad);
    const y=clamp(center[1],-12,12),h=breadth(deck,x);
    const list=[['L',0,L,y],['K',0,K,deck==='D'?clamp(y,-2,2):y],
      ['port',1,x,h],['starboard',1,x,-h],
      ['width',1,u,y0],['width',1,u,y1]];
    if(deck==='D')list.push(['aft',0,x0,clamp(y,y0+.2,y1-.2)]);
    return list.map(([key,axis,x,y])=>({key,axis,at:[x,y],fixed:key!=='width'&&key!=='aft'}));
  }
  function near(u,v){
    return handles().find(h=>{
      const [x,y]=screen(h.at);
      return Math.hypot(x-u,y-v)<15;
    });
  }
  function paintHandles(){
    for(const h of handles()){
      const active=drag?.edge?.key===h.key&&drag.moved;
      const at=active&&h.fixed?drag.to:h.at;
      const [u,v]=screen(at);
      const color=h.fixed?'#006452':'#a54b03';
      if(active&&h.fixed){
        const [x,y]=at;
        path(h.axis?[[L,y],[K,y]]:[[x,-14],[x,14]],color,2);
      }
      ctx.beginPath();ctx.arc(u,v,11,0,Math.PI*2);
      ctx.fillStyle=color;ctx.fill();ctx.strokeStyle='white';ctx.lineWidth=2;ctx.stroke();
      ctx.fillStyle='white';ctx.font='bold 16px Segoe UI';ctx.fillText(h.axis?'↕':'↔',u,v+5);
    }
  }
  function wallAt([x,y]){
    if(!bay.partition||held||!visible)return;
    const nearest=bay.partition.walls.map(({start:[a,b],end:[c,d],group})=>{
      const dx=x-Math.max(Math.min(a,c),Math.min(Math.max(a,c),x));
      const dy=y-Math.max(Math.min(b,d),Math.min(Math.max(b,d),y));
      return {group,gap:Math.hypot(dx,dy)*scale};
    }).sort((a,b)=>a.gap-b.gap)[0];
    if(nearest.gap<9)return nearest.group;
  }
  function draw(){
    target.hidden=!paper||!focus||held||!visible;
    if(!target.hidden){
      const [x,y]=screen(focus);
      target.style.left=x+'px';target.style.top=y+'px';
    }
    if(!paper||!row)return;
    ctx.clearRect(0,0,W(),H());
    const p=plans[key],k=scale/p.pxPerM,[x,y]=screen([p.x0,p.yTop]);
    ctx.drawImage(paper.canvas,x+paper.ox*k,y+paper.oy*k,paper.canvas.width*k,paper.canvas.height*k);
    dots.length=0;
    if(held||!visible)return;
    const {x0,x1,y0,y1}=row;
    if((bay.turbine||bay.boilers)&&profile)drawProfile(bay,screen,path,label);
    else if(profile){
      const d=bay.rows.at(-1);
      const corner=[d.x0,deckZ('D',d.x0)];
      const gold='#924807',green='#026452';
      const corners=[[L,deckZ('G',L)],[K,deckZ('G',K)],[K,31],[d.x0,31],corner,[L,deckZ('D',L)]];
      path(corners,gold,2,'#ffaf3f36');
      for(const r of bay.rows){
        const active=r===row;
        const pts=[[L,deckZ(r.deck,L)],[K,deckZ(r.deck,K)]];
        const color=active?'#006f60':'#364647';
        if(r.deck==='D'){
          path([pts[0],corner],green,5);
          ctx.setLineDash([6,5]);path([corner,pts[1]],gold,2);ctx.setLineDash([]);
        }else{
          ctx.setLineDash([5,5]);path(pts,color,active?2:1);ctx.setLineDash([]);
        }
        const [px,py]=screen(pts[0]);label(px-20,py,r.deck,color);
      }
      // The side drawing shows length and height. Width comes from the plans.
      function callout(x,deck,title,color,offset){
        const z=deckZ(deck,x);
        const [u,v]=screen([x,z]);
        if(u<42||u>W()-42)return;
        path([[x,z],[x,z-offset/scale]],color,1.5);
        label(u,v+offset,title,color);
      }
      if((K-L)*scale>240){
        callout((L+d.x0)/2,'D','Galley floor',green,-Math.max(54,3.8*scale));
        callout((K+d.x0)/2,'D','Open',gold,-Math.max(54,3.8*scale));
        callout((K+L)/2,'E','Opening on E',gold,Math.max(27,1.6*scale));
      }
    }else{
      const part=bay.geometry.find(g=>g.deck===row.deck);
      path(part.outer,'#075447',3,'#28ad902b');
      path(part.outer,'#57f1cb',1.3);
      if(bay.boilers){
        part.rings.forEach((ring,i)=>{
          const active=row.cuts[i].n===bay.boilers.group.n;
          const cut=row.cuts[i];
          if(cut.core){
            const [a,b]=cut.core,h=cut.h;
            for(const [x,X] of [[cut.x0,a],[b,cut.x1]])path([[x,-h],[x,h],[X,h],[X,-h],[x,-h]],'#166ea0',1.7,'#3fa2f955');
            path([[a,-h],[a,h],[b,h],[b,-h],[a,-h]],active?'#994900':'#35676a',active?2.2:1.4,active?'#ffbe5566':'#50636d40');
            return;
          }
          path(ring,active?'#994900':'#35676a',active?2.5:1.5,active?'#ffbe5566':'#50636d40');
        });
      }else path(part.opening,'#aa5208',2.5,'#ffbe5566');
      if(part.platformRim?.length)path(part.platformRim,'#165276',2,'#48b8ff9c');
      if(bay.partition){
        for(const active of [false,true])for(const w of bay.partition.walls){
          if((w.group===bay.partition.active)!==active)continue;
          const points=[w.start,w.end];
          path(points,'#12343d',active?6:4);
          path(points,active?'#ffba37':'#60e9dc',active?3.5:2);
        }
      }
      if(bay.turbine){
        const adjacent=bay.neighbor.geometry.find(g=>g.deck===row.deck);
        ctx.setLineDash([5,4]);path(adjacent.opening,'#366676',2);ctx.setLineDash([]);
      }
      if(!bay.boilers)for(const [x,y] of bay.turbine?outline(row):[[x0,y0],[x0,y1],[x1,y1],[x1,y0]]){
        const [u,v]=screen([x,y]);ctx.fillStyle='#9c4c07';ctx.fillRect(u-3,v-3,6,6);
      }
    }
    if(bay.section){
      const x=bay.station;
      path([[x,-120],[x,120]],'#ad3768',2);
      label(screen([x,0])[0],H()-20,'Section  '+x.toFixed(2),'#9b2857');
    }
    const stations=bay.boilers?[...'KJHGFED'].map(id=>[bay.boilers.station(id,row.deck),id]):[[L,bay.spec.aft],[K,bay.spec.forward]];
    for(const [x,letter] of stations){
      if(bay.boilers&&(profile||!['G','F'].includes(row.deck)))continue;
      const px=screen([x,0])[0];
      ctx.setLineDash([5,4]);path([[x,-120],[x,120]],'#116456',1.5);ctx.setLineDash([]);
      label(px,23,letter+'  ·  '+x.toFixed(2),'#173e3b');
    }
    if(editor.active()){paintHandles();return;}
    notes.forEach((n,i)=>{
      if(!n.point||(profile?n.view!=='profile':n.deck!==row.deck||n.view==='profile'))return;
      const [px,anchor]=screen([n.point[0],n.point[profile?2:1]]);
      const py=profile?anchor+46:anchor;
      if(profile){
        ctx.beginPath();ctx.moveTo(px,anchor);ctx.lineTo(px,py);
        ctx.lineWidth=1;ctx.strokeStyle='#b03842';ctx.stroke();
      }
      ctx.beginPath();ctx.arc(px,py,12,0,2*Math.PI);
      ctx.fillStyle='#b03842';ctx.fill();ctx.lineWidth=2;ctx.strokeStyle='#fff';ctx.stroke();
      ctx.fillStyle='white';ctx.fillText(String(i+1),px,py+4);
      dots.push({px,py,i});
    });
  }
  function invalidate(d){
    pictures.delete(d);
    if(d===key)key=null;
    else load(d);
  }
  const pending=new Map();
  function load(d){
    if(pictures.has(d))return pictures.get(d);
    if(!pending.has(d)){
      const img=new Image(),p=plans[d];
      img.src='/evidence/plans/'+encodeURIComponent(p.file);
      pending.set(d,img.decode().then(()=>{
        const full=registerPicture(img,bay.fit.reconciliation[d],p.pxPerM);
        model.texture(d,full,p);
        // Keep only the local area in memory when flipping between levels.
        const k=p.pxPerM, w=Math.round((bay.boilers?130:52)*k), h=Math.round(42*k);
        const local=document.createElement('canvas');
        local.width=w;local.height=h;
        const ox=Math.round(((L+K)/2-p.x0)*k-w/2);
        const oy=Math.round((p.yTop-(d==='profile'?13:0))*k-h/2);
        local.getContext('2d').drawImage(full.canvas,full.pad+ox,full.pad+oy,w,h,0,0,w,h);
        const image={canvas:local,ox,oy};
        pictures.set(d,image);
        return image;
      }).finally(()=>pending.delete(d)));
    }
    return pending.get(d);
  }
  const locator=document.getElementById('map-dot');
  function locate(deck,point){
    locator.hidden=!point||(!profile&&deck!==row.deck);
    if(locator.hidden)return;
    const [u,v]=screen([point[0],point[profile?2:1]]);
    locator.style.left=u+'px';locator.style.top=v+'px';
  }
  async function update(next,section,overlay){
    row=next;visible=overlay;
    const newKey=section?'profile':row.deck;
    if(newKey===key){draw();return;}
    const reset=!key||profile!==section;
    profile=section;key=newKey;
    paper=null;ctx.clearRect(0,0,W(),H());
    if(reset)fit();
    loading.hidden=false;loading.textContent='Registering '+plans[key].label+'…';
    reading.textContent=profile?'Longitudinal section':'Bow →';
    try{
      const image=await load(newKey);
      if(newKey!==key)return;
      paper=image;loading.hidden=true;draw();
    }catch{loading.textContent='Could not display this drawing.';}
  }
  async function warm(){
    if(bay.partition)return;
    for(const r of bay.rows){
      await new Promise(resolve=>setTimeout(resolve,100));
      try{await load(r.deck);}catch{/* Retry on selection. */}
    }
  }
  canvas.onwheel=e=>{
    e.preventDefault();
    if(drag)return;
    cancelAnimationFrame(frame);framingProfile=false;
    const at=pos(e),before=world(at);
    scale=Math.min(400,Math.max(4,scale*Math.exp(-e.deltaY*.0018)));
    const after=world(at);center=center.map((v,i)=>v+before[i]-after[i]);draw();
  };
  canvas.onpointerdown=e=>{
    if(drag||e.button!==0)return;
    cancelAnimationFrame(frame);
    canvas.setPointerCapture(e.pointerId);
    const edge=near(...pos(e));
    drag={start:pos(e),base:center,edge};
    if(edge){clear();editor.begin(edge);}
  };
  canvas.onpointermove=e=>{
    if(!row)return;
    const [u,v]=pos(e),[x,y]=world([u,v]);
    reading.textContent='x '+x.toFixed(2)+' · '+(profile?'z ':'y ')+y.toFixed(2)+' m';
    if(!drag){
      const edge=near(u,v);
      canvas.style.cursor=edge?(edge.axis?'ns-resize':'ew-resize'):wallAt([x,y])?'pointer':'';
      model.locate(row.deck,profile?[x,0,y]:[x,y,deckZ(row.deck,x)]);
      return;
    }
    const dx=u-drag.start[0],dy=v-drag.start[1];
    if(Math.hypot(dx,dy)>3)drag.moved=true;
    if(drag.moved&&drag.edge){
      const {axis,at,fixed}=drag.edge;
      drag.to=[...at];drag.to[axis]+=axis?-dy/scale:dx/scale;
      if(!fixed)editor.preview(drag.edge,drag.to);
      draw();return;
    }
    if(drag.moved){framingProfile=false;center=[drag.base[0]-dx/scale,drag.base[1]+dy/scale];draw();}
  };
  canvas.onpointerleave=()=>model.locate(null,null);
  function cancel(){
    const edge=drag?.edge;
    drag=null;
    if(edge)editor.cancel();
  }
  canvas.onpointercancel=cancel;
  canvas.onpointerup=e=>{
    if(drag?.edge){
      const {edge,moved,to}=drag;
      drag=null;
      if(moved)editor.finish(edge,to);
      else editor.cancel();
      return;
    }
    if(drag&&!drag.moved&&paper){
      const [u,v]=pos(e),[x,y]=world([u,v]);
      const dot=dots.find(d=>Math.hypot(d.px-u,d.py-v)<13);
      const wall=wallAt([x,y]);
      if(dot)jump(dot.i);
      else if(wall&&!document.body.classList.contains('pinning'))pickWall(wall);
      else hit(profile?[x,0,y]:[x,y,deckZ(row.deck,x)]);
    }
    drag=null;
  };
  new ResizeObserver(()=>{
    const ratio=window.devicePixelRatio;
    canvas.width=W()*ratio;canvas.height=H()*ratio;ctx.scale(ratio,ratio);
    if(framingProfile){
      cancelAnimationFrame(frame);
      center=profileCenter();scale=profileScale();draw();
    }else if(focus)draw();else fit();
  }).observe(canvas);
  return {update,fit,zoomToRoof,locate,show,clear,invalidate,cancel,warm,annotate(list){notes=list;draw();},hide(on){held=on;draw();}};
}