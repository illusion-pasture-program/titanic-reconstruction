import {photoLayer} from './uptakeOverlay.js';
let renderPhoto,movePhoto=false;
import {sources,byId,relations,defaults,limits} from './uptakeSources.js';
import {camera,wrap,projections,point,clamp,fitPairs,rms,fitCamera} from './uptakeProjection.js';
import {reviewBay} from '../ship/deckBay.js';
import {boilerBay} from '../ship/boilerBay.js';
import {plateVI} from '../ship/plateVI.js';

const $=id=>document.getElementById(id);
const press=(el,b)=>el.setAttribute('aria-pressed',String(b));
const make=(tag,text,cls)=>{
  const el=document.createElement(tag);if(cls)el.className=cls;
  if(text!=null)el.textContent=text;return el;
};
const button=(text,fn)=>{const b=make('button',text);b.onclick=fn;return b;};
const name=l=>l.name.trim()||'Feature '+l.id;
const clone=structuredClone;
const endpoint='/api/uptake-links';
const panels=[],back=[],ahead=[];
let doc,selected,version,projection,model,sketch,drag,hover,expanded,hidden=false;
let kind='point',guides=true,solo=false,alpha=.44,dirty=false,saving=false,conflict=false,saveTimer,msgTimer,paintFrame;
const active=()=>doc.links.find(l=>l.id===selected);
const nextId=()=>Math.max(0,...doc.links.map(l=>l.id))+1;
const currentId=()=>selected??nextId();
function say(s){
  $('toast').textContent=s;$('toast').hidden=false;
  clearTimeout(msgTimer);msgTimer=setTimeout(()=>$('toast').hidden=true,3700);
}
function redraw(){
  if(!paintFrame)paintFrame=requestAnimationFrame(()=>{
    paintFrame=0;for(const p of panels)if(!p.el.hidden)p.draw();
  });
}
function status(text,error=false){
  $('saved').textContent=text;$('saved').classList.toggle('issue',error);
}
function queue(){
  dirty=true;clearTimeout(saveTimer);
  if(conflict)return;
  status('Saving…');saveTimer=setTimeout(save,250);
}
async function save(){
  if(saving||!dirty||conflict)return;
  saving=true;dirty=false;
  try{
    const res=await fetch(endpoint,{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({...doc,version})});
    if(!res.ok){
      conflict=res.status===409;
      throw Error(conflict?'Conflict · Export before reload':'Save failed · click to retry');
    }
    version=(await res.json()).version;
    if(!dirty)status('Saved locally');
  }catch(e){
    saving=false;dirty=true;status(e.message.includes('·')?e.message:'Offline · click to retry',true);
    return;
  }
  saving=false;if(dirty)save();
}
$('saved').onclick=save;
window.addEventListener('beforeunload',e=>{
  if(saving||dirty){e.preventDefault();e.returnValue='';}
});
document.addEventListener('visibilitychange',()=>{if(document.hidden)save();});
function checkpoint(){
  back.push({doc:clone(doc),selected});if(back.length>80)back.shift();ahead.length=0;
}
function ensure(){
  if(!active()){
    selected=nextId();
    doc.links.push({id:selected,name:'',relation:'same',marks:{},note:'',fit:false});
  }
  return active();
}
function change(fn){
  checkpoint();fn();refresh();queue();
}
function restore(from,to){
  if(!from.length)return;
  cancel();to.push({doc:clone(doc),selected});({doc,selected}=from.pop());refresh();queue();
}
function select(id){
  cancel();selected=id;tab(false);refresh();
}
function cancel(){sketch=null;hover=null;drag=null;redraw();}
function tool(value){
  kind=value;cancel();
  for(const el of $('tools').children)press(el,el.dataset.kind===value);
  if(movePhoto){movePhoto=false;press($('movePhoto'),false);}
  for(const p of panels)p.canvas.classList.toggle('pan',value==='pan');
  prompt();
}
function prompt(){
  const n=currentId(),count=Object.keys(active()?.marks??{}).length;
  const verb=kind==='point'?'Click':kind==='edge'?'Mark both ends of':'Trace';
  const action=count?'the same feature in another view · N for next':'a feature in any view';
  $('prompt').textContent=kind==='pan'?'Drag to pan · 1 returns to points':sketch?
    (kind==='edge'?'Click the other end · Esc cancels':'Click to extend · Enter to finish · Esc cancels'):
    '#'+n+'  ·  '+verb+' '+action;
}
function includeOK(l){
  return l?.relation==='same'&&['plan','elevation','photo'].every(k=>point(l,k));
}
function refresh(){
  const l=active(),marks=Object.entries(l?.marks??{});
  if(l&&!includeOK(l))l.fit=false;
  $('undo').disabled=!back.length;$('redo').disabled=!ahead.length;
  $('name').value=l?.name??'';$('note').value=l?.note??'';$('relation').value=l?.relation??'same';
  $('number').textContent=(l?'Link ':'New link ')+'#'+currentId();
  $('useFit').checked=!!l?.fit;$('include').hidden=!includeOK(l);
  $('erase').disabled=!l;$('locate').disabled=!marks.length;
  $('observations').replaceChildren();
  if(!marks.length)$('observations').textContent='Mark the same part in two or more views. A matching number connects your marks.';
  for(const [key,m] of marks){
    const line=make('div',null,'mark');
    const b=button(byId[key].name,()=>reveal(key,m));
    b.append(make('em',m.kind));b.title=m.points.map(p=>p.map(Math.round).join(', ')).join(' → ');
    const del=button('×',()=>change(()=>delete l.marks[key]));del.title='Remove mark on '+byId[key].name;
    line.append(b,del);$('observations').append(line);
  }
  projection?.calibrate(doc.links);measure();list();prompt();poseUI();redraw();
}
function measure(){
  const l=active(),text=[];
  if(l&&projection){
    const {xyz,delta}=projection.measure(l);
    if(l.relation==='same'&&xyz)text.push('Est. XYZ  '+xyz.map(v=>v.toFixed(2)).join(' / ')+' m');
    for(const [key,d] of Object.entries(delta)){
      if(l.relation==='same'||l.relation===key)text.push('Δ '+key+'  '+Math.abs(d).toFixed(2)+' m');
    }
    if(l.relation==='same'&&point(l,'photo')&&!includeOK(l))text.push('Add plan and elevation points to compare the camera.');
    if(l.relation==='same'&&includeOK(l))text.push('Photo offset  '+Math.round(rms(doc.pose,[{xyz,photo:point(l,'photo')}]))+' px');
  }
  $('metrics').textContent=text.join('\n');
}
function list(){
  $('count').textContent=doc.links.length||'';
  $('progress').textContent=doc.links.filter(l=>Object.keys(l.marks).length>1).length+' linked';
  $('list').replaceChildren(...doc.links.slice().reverse().map(l=>{
    const b=button('',()=>select(l.id));press(b,selected===l.id);
    b.append(make('span',Object.keys(l.marks).length+' views'),make('b','#'+l.id),document.createTextNode(name(l)));
    return b;
  }));
}
function tab(pose){
  $('posePanel').hidden=!pose;
  if(!pose){movePhoto=false;press($('movePhoto'),false);}$('linksPanel').hidden=pose;
  press($('poseTab'),pose);press($('linksTab'),!pose);
  document.querySelector('aside').scrollTop=0;
}
function poseUI(){
  for(const row of $('sliders').children){
    const k=row.dataset.key,v=k==='opacity'?alpha*100:doc.pose[k];
    row.querySelector('input').value=v;
    row.querySelector('output').textContent=+v.toFixed(1)+(k==='opacity'?'%':['yaw','tilt','roll'].includes(k)?'°':'');
  }
  if(!projection)return;
  const pairs=fitPairs(doc.links,projection);
  $('pairCount').textContent=pairs.length+' included';
  $('solve').disabled=pairs.length<4;
  $('fitInfo').textContent=pairs.length?'RMS error · '+rms(doc.pose,pairs).toFixed(1)+' full-page pixels':'No points included yet. Choose a link and tick “Use this point for photo fit”.';
  $('errors').replaceChildren(...pairs.map(p=>button('#'+p.id+'   ·   '+rms(doc.pose,[p]).toFixed(1)+' px',()=>{select(p.id);locate();})));
}
function showPhoto(){
  let p=panels.find(p=>p.id==='photo');
  if(!p){p=panels[3];p.show('photo');}
  if(expanded&&expanded!==p)expand(p);
  p.ghost=true;poseUI();redraw();
}
function initControls(){
  for(const [k,title] of Object.entries({yaw:'Turn',tilt:'Tilt',roll:'Roll',distance:'Range m',scale:'Scale',u:'Across',v:'Down',opacity:'Opacity'})){
    const row=make('label',title);row.dataset.key=k;
    const slider=make('input');slider.type='range';slider.setAttribute('aria-label',title);
    const [a,b]=limits[k]??[0,100];slider.min=a;slider.max=b;slider.step=['yaw','tilt','roll','scale','distance'].includes(k)?.1:1;
    let moving=false;
    slider.oninput=()=>{
      if(k==='opacity')alpha=+slider.value/100;
      else{
        if(!moving)checkpoint();moving=true;doc.pose[k]=+slider.value;queue();
      }
      showPhoto();measure();$('undo').disabled=!back.length;$('redo').disabled=!ahead.length;
    };
    slider.onchange=()=>moving=false;
    row.append(slider,make('output'));$('sliders').append(row);
  }
  for(const [key,text] of Object.entries(relations))$('relation').add(new Option(text,key));
  for(const key of ['name','note']){
    const input=$(key);
    let typing=false;
    input.oninput=()=>{
      if(!typing)checkpoint();typing=true;
      ensure()[key]=input.value;queue();list();$('undo').disabled=false;$('redo').disabled=true;
      $('number').textContent='Link #'+currentId();$('erase').disabled=false;
    };
    input.onblur=()=>typing=false;
  }
  $('relation').onchange=()=>change(()=>ensure().relation=$('relation').value);
  $('useFit').onchange=()=>change(()=>ensure().fit=$('useFit').checked);
  $('new').onclick=()=>select(null);
  $('erase').onclick=()=>change(()=>{doc.links=doc.links.filter(l=>l.id!==selected);selected=null;cancel();});
  $('locate').onclick=locate;
  $('help').onclick=()=>$('manual').showModal();
  $('undo').onclick=()=>restore(back,ahead);$('redo').onclick=()=>restore(ahead,back);
  $('guides').onclick=()=>{guides=!guides;press($('guides'),guides);redraw();};
  $('isolate').onclick=()=>{solo=!solo;press($('isolate'),solo);redraw();};
  $('fitAll').onclick=()=>{if(expanded)expand(null);for(const p of panels)p.fit();};
  $('linksTab').onclick=()=>tab(false);
  $('poseTab').onclick=()=>{tab(true);showPhoto();};
  $('movePhoto').onclick=()=>{movePhoto=!movePhoto;press($('movePhoto'),movePhoto);showPhoto();};
  $('flip').onclick=()=>change(()=>{doc.pose.yaw=wrap(doc.pose.yaw+180);showPhoto();});
  $('reset').onclick=()=>change(()=>{doc.pose={...defaults};showPhoto();});
  $('solve').onclick=()=>{
    try{
      const fitted=fitCamera(doc.pose,fitPairs(doc.links,projection));
      change(()=>{doc.pose=fitted;showPhoto();});
    }catch(e){say(e.message);}
  };
  for(const b of $('tools').children)b.onclick=()=>tool(b.dataset.kind);
  $('export').onclick=()=>{
    const derived=doc.links.filter(l=>l.relation==='same').map(l=>({id:l.id,...projection?.measure(l)}));
    const blob=new Blob([JSON.stringify({version,sources,relations,...doc,derived},null,2)],{type:'application/json'});
    const a=make('a');a.href=URL.createObjectURL(blob);a.download='uptake-links.json';a.click();
    setTimeout(()=>URL.revokeObjectURL(a.href),3000);
  };
}

const cache=new Map();
function page(s){
  if(cache.has(s.page))return cache.get(s.page);
  const image=new Image();
  image.onload=image.onerror=redraw;image.src='/'+s.file;
  cache.set(s.page,image);return image;
}
function expand(p){
  expanded=p;cancel();
  $('board').classList.toggle('focus',!!p);
  for(const panel of panels){
    panel.el.hidden=!!p&&p!==panel;
    panel.expand.textContent=p===panel?'Grid':'Expand';
  }
  redraw();prompt();
}
function reveal(key,mark){
  let p=panels.find(p=>p.id===key);
  if(!p){
    p=panels.find(p=>!active().marks[p.id])??panels[0];p.show(key);
  }
  if(expanded&&expanded!==p)expand(p);
  p.focus(mark);
}
function locate(){
  expand(null);
  const entries=Object.entries(active().marks);
  for(const [key,m] of entries.slice(0,4)){
    let p=panels.find(p=>p.id===key);
    if(!p){p=panels.find(p=>!entries.slice(0,4).some(([k])=>p.id===k));p.show(key);}
    p.focus(m);
  }
}
function turn([x,y],r){return [[x,y],[-y,x],[-x,-y],[y,-x]][(r+4)%4];}
function panel(source){
  const el=make('section'),bar=make('div',null,'bar'),viewport=make('div',null,'viewport'),canvas=make('canvas');
  const ctx=canvas.getContext('2d'),menu=make('select'),dot=make('span',null,'state');
  const legend=make('div',null,'legend'),hint=make('span'),zoom=make('span');
  menu.setAttribute('aria-label','Reference '+(panels.length+1));
  for(const s of sources)menu.add(new Option(s.name,s.id));
  const ghostBtn=button('Model',()=>{p.ghost=!p.ghost;redraw();});
  const flip=button('180°',()=>$('flip').click());flip.title='Turn the proposed model to the opposite end';
  const fit=button('Fit',()=>p.fit()),big=button('Expand',()=>expand(expanded===p?null:p));
  const rotate=button('↻',()=>{r=(r+1)%4;redraw();});rotate.title='Rotate paper 90°';
  bar.append(dot,menu,ghostBtn,flip,rotate,fit,big);
  legend.append(hint,zoom);viewport.append(canvas,legend);el.append(bar,viewport);$('board').append(el);
  let s,img,w=0,h=0,r=0,cx,cy,k=1,frame,ratio=1;
  const p={el,canvas,expand:big,draw,show,fit:()=>fitFrame(s.frame),focus,ghost:false};
  const uv=([x,y])=>{const [u,v]=turn([x-cx,y-cy],r);return [w/2+k*u,h/2+k*v];};
  function raw(x,y){
    const [u,v]=turn([(x-w/2)/k,(y-h/2)/k],-r);return [cx+u,cy+v];
  }
  function eventPos(e){
    const rect=canvas.getBoundingClientRect();
    return [e.clientX-rect.left,e.clientY-rect.top];
  }
  function resize(){
    const W=viewport.clientWidth,H=viewport.clientHeight,d=Math.min(2,devicePixelRatio);
    if(!W||!H)return;
    if(w&&h&&!frame)k*=Math.min(W/w,H/h);
    w=W;h=H;ratio=d;canvas.width=w*d;canvas.height=h*d;
    if(frame)fitFrame(frame);
    redraw();
  }
  function fitFrame(f){
    frame=f;
    const [a,b,c,d]=f;cx=(a+c)/2;cy=(b+d)/2;
    const [W,H]=turn([c-a,d-b],r);
    if(w&&h)k=Math.min((w-12)/Math.abs(W),(h-16)/Math.abs(H));
    redraw();
  }
  function focus(mark){
    const xs=mark.points.map(p=>p[0]),ys=mark.points.map(p=>p[1]);
    const pad=Math.max(140,(s.frame[2]-s.frame[0])*.1);
    fitFrame([Math.min(...xs)-pad,Math.min(...ys)-pad,Math.max(...xs)+pad,Math.max(...ys)+pad]);
  }
  function show(id){
    s=byId[id];p.id=menu.value=id;r=s.rotation;hint.textContent=s.hint;img=page(s);
    p.ghost=false;flip.hidden=id!=='photo';ghostBtn.hidden=!['plan','elevation','photo'].includes(id);
    ghostBtn.title='Show the proposed uptake geometry';
    fitFrame(s.frame);
    for(const key of cache.keys())if(key!==s.page&&!panels.some(q=>byId[q.id]?.page===key))cache.delete(key);
  }
  menu.onchange=()=>{
    const other=panels.find(q=>q!==p&&q.id===menu.value);
    const key=menu.value,old=s.id;
    cancel();show(key);if(other)other.show(old);prompt();
  };
  function line(points,col,width=1.3,dash=[]){
    ctx.beginPath();ctx.lineWidth=width;ctx.strokeStyle=col;ctx.setLineDash(dash);
    for(const [x,y] of points)ctx.lineTo(x,y);
    ctx.stroke();ctx.setLineDash([]);
  }
  function circle(pt,fill,stroke,size){
    ctx.beginPath();ctx.arc(...pt,size,0,Math.PI*2);
    if(fill){ctx.fillStyle=fill;ctx.fill();}
    ctx.strokeStyle=stroke;ctx.lineWidth=1.7;ctx.stroke();
  }
  function mark(l,mark,chosen){
    const pts=mark.points.map(uv),color=chosen?'#c93820':'#006562';
    ctx.globalAlpha=chosen?1:.73;
    if(pts.length>1){
      line(pts,'#fff8e9',chosen?5:3);line(pts,color,chosen?2.6:1.6);
    }
    for(const [i,pt] of pts.entries()){
      circle(pt,i===0?color:'#fffbee',i===0?'white':color,chosen?4.6:3.6);
    }
    const [x,y]=pts[0],label=String(l.id);
    ctx.font='bold 12px Segoe UI';ctx.textAlign='center';ctx.textBaseline='middle';
    const width=ctx.measureText(label).width+10;
    ctx.fillStyle=color;ctx.beginPath();ctx.roundRect(x+6,y-23,width,18,5);ctx.fill();
    ctx.fillStyle='white';ctx.fillText(label,x+6+width/2,y-14);
    ctx.globalAlpha=1;
  }
  function overlay(){
    if(!model||!p.ghost||ghostBtn.hidden)return;
    const photo=s.id==='photo',project=photo?camera(doc.pose):pt=>model.axes.pixel(pt,s.id==='elevation');
    if(photo){
      if(renderPhoto===undefined)renderPhoto=photoLayer(model);
      if(renderPhoto){
        const center=uv([doc.pose.u,doc.pose.v]).map(x=>x*ratio);
        ctx.globalAlpha=alpha;
        ctx.drawImage(renderPhoto(doc.pose,center,k*ratio,r,canvas.width,canvas.height),0,0,w,h);
        ctx.globalAlpha=1;return;
      }
    }
    const edges=model.branches.flatMap(d=>d.edges).concat(model.collar.rings.map(r=>[...r,r[0]]));
    ctx.globalAlpha=photo?alpha:.7;
    if(photo){
      const path=new Path2D();
      for(const d of model.ducts)for(const tri of d.faces){
        const [a,b,c]=tri.map(pt=>uv(project(pt)));
        const positive=(b[0]-a[0])*(c[1]-a[1])>(b[1]-a[1])*(c[0]-a[0]);
        path.moveTo(...a);path.lineTo(...(positive?b:c));path.lineTo(...(positive?c:b));path.closePath();
      }
      ctx.fillStyle='#009d88';ctx.fill(path);
    }
    for(const edge of edges)line(edge.map(pt=>uv(project(pt))),photo?'#c5fff2':'#a04805',1.4);
    ctx.globalAlpha=1;
  }
  function drawGuides(){
    if(!guides||!projection)return;
    const l=active(),sources=[];
    if(hover&&hover.id!==s.id)sources.push(projection.from(hover.id,hover.pos));
    if(l&&['same','station','height','offset'].includes(l.relation)){
      for(const [key,m] of Object.entries(l.marks)){
        if(key===s.id||m.kind!=='point')continue;
        const from=projection.from(key,m.points[0]);
        if(l.relation==='same')sources.push(from);
        else{
          const axis={station:'x',height:'z',offset:'offset'}[l.relation];
          sources.push({[axis]:from[axis]});
        }
      }
    }
    for(const data of sources){
      const {xs,ys}=projection.guides(s.id,data);
      for(const x of xs)line([[x,0],[x,s.height]].map(uv),'#be3f27bc',1.35,[6,4]);
      for(const y of ys)line([[0,y],[s.width,y]].map(uv),'#1167a4ce',1.35,[6,4]);
    }
    if(s.id==='photo'){
      const project=camera(doc.pose);
      for(const link of doc.links){
        if(link.relation!=='same'||(link!==l&&(solo||!link.fit)))continue;
        const {xyz}=projection.measure(link);if(!xyz)continue;
        const expected=uv(project(xyz)),actual=point(link,'photo');
        if(actual)line([expected,uv(actual)],'#ffcd58',2,[4,3]);
        circle(expected,null,'#18302c',8);circle(expected,null,'#ffdd70',6);
      }
    }
  }
  function draw(){
    if(!w||!h)return;
    const learned=projection?.extra.get(s.id);
    hint.textContent=learned?'Linked axes · '+Object.keys(learned).join(' / ').toUpperCase():movePhoto&&s.id==='photo'?'Drag the model to align it':s.hint;
    dot.classList.toggle('on',!!active()?.marks[s.id]);press(ghostBtn,p.ghost);
    ctx.setTransform(ratio,0,0,ratio,0,0);ctx.clearRect(0,0,w,h);
    zoom.textContent='p0'+s.page+' · '+Math.round(k*100)+'%';
    if(!img.complete||!img.naturalWidth||img.naturalWidth!==s.width||img.naturalHeight!==s.height){
      ctx.fillStyle='#203438';ctx.textAlign='center';ctx.font='15px Segoe UI';
      ctx.fillText(!img.complete?'Loading full scan…':'Check '+s.file,w/2,h/2);return;
    }
    ctx.save();ctx.translate(w/2,h/2);ctx.rotate(r*Math.PI/2);ctx.scale(k,k);ctx.translate(-cx,-cy);
    // Restrict drawing to the visible pixels, retaining native page coordinates.
    if(['plan','elevation'].includes(s.id)){
      ctx.beginPath();ctx.rect(s.id==='plan'?5360:0,0,5360,s.height);ctx.clip();
    }
    const [x0,y0]=raw(0,0),[x1,y1]=raw(w,h);
    const x=Math.max(0,Math.floor(Math.min(x0,x1))),y=Math.max(0,Math.floor(Math.min(y0,y1)));
    const W=Math.min(s.width,Math.ceil(Math.max(x0,x1)))-x,H=Math.min(s.height,Math.ceil(Math.max(y0,y1)))-y;
    if(W>0&&H>0)ctx.drawImage(img,x,y,W,H,x,y,W,H);
    ctx.restore();if(hidden)return;
    overlay();drawGuides();
    for(const l of doc.links)if(l.marks[s.id]&&l!==active()&&!solo)mark(l,l.marks[s.id],false);
    if(active()?.marks[s.id])mark(active(),active().marks[s.id],true);
    if(sketch?.id===s.id){
      const pts=sketch.points.map(uv);
      if(hover?.id===s.id)pts.push(uv(hover.pos));
      line(pts,'#c93820',2,[5,3]);for(const q of pts)circle(q,'#c93820','white',4);
    }
  }

  function nearest(screen){
    let hit,min=10;
    for(const l of doc.links){
      if(solo&&l!==active())continue;
      l.marks[s.id]?.points.forEach((q,j)=>{
        const [x,y]=uv(q),d=Math.hypot(screen[0]-x,screen[1]-y);
        if(d<min){min=d;hit={l,j};}
      });
    }
    return hit;
  }
  const inside=([x,y])=>x>=0&&x<=s.width&&y>=0&&y<=s.height;
  canvas.onwheel=e=>{
    e.preventDefault();
    if(drag)return;
    const at=eventPos(e),pos=raw(...at);
    frame=null;k=clamp(k*Math.exp(-e.deltaY*.0018),.02,14);
    const now=raw(...at);cx+=pos[0]-now[0];cy+=pos[1]-now[1];redraw();
  };
  canvas.onpointerdown=e=>{
    if(e.button>1||!img.naturalWidth||drag)return;
    const start=eventPos(e);
    if(s.id==='photo'&&movePhoto&&e.button===0){
      canvas.setPointerCapture(e.pointerId);
      drag={id:s.id,start,pose:{...doc.pose},moved:false};return;
    }
    const hit=!sketch&&e.button===0&&kind!=='pan'&&!e.shiftKey?nearest(start):null;
    if(hit&&hit.l!==active())select(hit.l.id);
    canvas.setPointerCapture(e.pointerId);
    drag={id:s.id,start,hit,cx,cy,pan:e.button===1||kind==='pan',moved:false};
  };
  canvas.onpointermove=e=>{
    const screen=eventPos(e),pos=raw(...screen);
    hover={id:s.id,pos};
    $('coords').textContent='p0'+s.page+'  ·  '+pos.map(Math.round).join(' × ')+' px';
    if(drag?.id===s.id){
      const dx=screen[0]-drag.start[0],dy=screen[1]-drag.start[1];
      if(Math.hypot(dx,dy)>3&&!drag.moved){
        drag.moved=true;
        if(drag.hit||drag.pose)checkpoint();
      }
      if(drag.moved){
        if(drag.pose){
          const [x,y]=turn([dx,dy],-r);
          doc.pose.u=clamp(drag.pose.u+x/k,0,s.width);
          doc.pose.v=clamp(drag.pose.v+y/k,0,s.height);
          poseUI();
        }else if(drag.hit){
          const {l,j}=drag.hit;
          l.marks[s.id].points[j]=[clamp(pos[0],0,s.width),clamp(pos[1],0,s.height)];
          measure();
        }else{
          const [x,y]=turn([dx,dy],-r);
          frame=null;cx=drag.cx-x/k;cy=drag.cy-y/k;hover=null;
        }
      }
    }
    redraw();
  };
  canvas.onpointerleave=()=>{hover=null;redraw();};
  canvas.onpointercancel=()=>{
    if((drag?.hit||drag?.pose)&&drag.moved){refresh();queue();}
    drag=null;
  };
  canvas.onpointerup=e=>{
    const d=drag;drag=null;
    if(!d||d.id!==s.id)return;
    if(d.hit||d.pose){if(d.moved){refresh();queue();}return;}
    if(d.moved||d.pan)return;
    const pos=raw(...eventPos(e));
    if(!inside(pos)||s.id==='plan'&&pos[0]<5360||s.id==='elevation'&&pos[0]>5360){say('Click on the page.');return;}
    if(sketch&&sketch.id!==s.id){say('Finish the current line first, or press Esc.');return;}
    if(!sketch&&active()?.marks[s.id]&&!e.shiftKey){
      say('Already marked. Drag a vertex, Shift-click to replace, or press N.');return;
    }
    if(!sketch)sketch={id:s.id,kind,points:[]};
    const prev=sketch.points.at(-1);
    if(!prev||Math.hypot(pos[0]-prev[0],pos[1]-prev[1])*k>2)sketch.points.push(pos);
    if(kind==='point'||kind==='edge'&&sketch.points.length===2||sketch.points.length===1000)finish();
    else{prompt();redraw();}
  };
  canvas.ondblclick=()=>{if(sketch?.kind==='trace')finish();};
  new ResizeObserver(resize).observe(viewport);show(source.id);return p;
}
function finish(){
  if(!sketch)return;
  if(sketch.kind!=='point'&&sketch.points.length<2){say('Add another point or press Esc.');return;}
  const {id,kind,points}=sketch;sketch=null;
  change(()=>ensure().marks[id]={kind,points});
}
function keyboard(e){
  if($('manual').open||e.target.matches('input,textarea,select'))return;
  const key=e.key.toLowerCase();
  if(e.ctrlKey||e.metaKey){
    if(key==='z'){e.preventDefault();$(e.shiftKey?'redo':'undo').click();}
    return;
  }
  if(key===' '){e.preventDefault();hidden=true;redraw();return;}
  if(e.repeat)return;
  if(key==='escape'){
    if(sketch){sketch=null;prompt();redraw();}
    else if(expanded)expand(null);
  }
  if(key==='enter'&&sketch){e.preventDefault();finish();}
  if(key==='n')$('new').click();
  if(['1','2','3','4'].includes(key))tool(['point','edge','trace','pan'][+key-1]);
}
async function get(url){
  const res=await fetch(url,{cache:'no-store'});
  if(!res.ok)throw Error('Cannot load '+url);
  return res.json();
}
async function start(){
  const data=await get(endpoint);
  doc={pose:data.pose,links:data.links};version=data.version;
  initControls();
  for(const s of sources.slice(0,4))panels.push(panel(s));
  tool('point');refresh();status(version?'Saved locally':'Ready');
  document.addEventListener('keydown',keyboard);
  const release=()=>{hidden=false;redraw();};
  window.onkeyup=e=>{if(e.key===' ')release();};window.onblur=release;
  if(location.hash==='#photo'){$('poseTab').click();expand(panels[3]);}
  try{
    const [state,previous]=await Promise.all([get('/api/alignment'),get('/api/review-draft/boilers')]);
    const bay=boilerBay(reviewBay(state),state);
    for(const row of bay.rows)if(previous.edits[row.deck])bay.boilers.apply(row,previous.edits[row.deck]);
    model=plateVI(bay,state);projection=projections(model);refresh();
  }catch(e){console.error(e);say('Model unavailable. You can still link the scans.');}
}
start().catch(e=>{console.error(e);status('Load failed',true);$('prompt').textContent=e.message;});
