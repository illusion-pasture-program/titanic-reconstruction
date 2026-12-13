import aftWindows from '../../evidence/aft-stairs/windows.json';
import windows from '../../evidence/stairs/windows.json';
import {metres,scan} from '../../alignment/network.mjs';
import {meshMap} from '../../alignment/registration.mjs';
import {registerWindow} from '../../alignment/paper.js';
import {rawPoint} from '../ship/reviewEdges.js';
import {rect} from '../ship/stairAnchors.js';
import {deckZ} from '../ship/hull.js';

const $=id=>document.getElementById(id);
const avg=(a,b)=>(a+b)/2;
const clamp=(v,min,max)=>Math.min(max,Math.max(v,min));
export function stairPaper(canvas,ctx,on,custom=null){
  const g=canvas.getContext('2d'),cache=new Map();
  let unit,rise,opts,reg,plan,grid,origin,img,profile,center,scale=1,held,drag,handles=[],notes=[],spot,summary;
  const W=()=>canvas.clientWidth,H=()=>canvas.clientHeight;
  const pos=e=>{const r=canvas.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top];};
  const screen=([x,y])=>[W()/2+(x-center[0])*scale,H()/2+(y-center[1])*scale];
  // Display in ship metres, scaled equally in X and Y (or X and Z).
  // Only the original scan uses native pixels as the camera coordinates.
  let original=false,warped;
  const view=([x,y])=>[(x-W()/2)/scale+center[0],(y-H()/2)/scale+center[1]];
  const fromScan=p=>meshMap(grid,...metres(plan,p));
  const toScan=p=>scan(plan,rawPoint(grid,p));
  const project=([x,y])=>original?toScan([x,y]):[x,-y];
  const unproject=([x,y])=>original?fromScan([x,y]):[x,-y];
  const world=p=>unproject(view(p));
  const raw=p=>original?view(p):toScan(world(p));
  const ink=p=>screen(original?p:project(fromScan(p)));
  const xy=p=>screen(project(p));
  function path(points,stroke,width=1,fill=null){
    g.beginPath();
    points.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));
    if(fill){g.closePath();g.fillStyle=fill;g.fill();}
    if(stroke){g.lineWidth=width;g.strokeStyle=stroke;g.stroke();}
  }
  function dot([x,y],r,color,text){
    g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fillStyle=color;g.fill();g.strokeStyle='white';g.lineWidth=1.7;g.stroke();
    if(text){g.fillStyle='white';g.textAlign='center';g.font='bold 12px Segoe UI';g.fillText(text,x,y+4);}
  }
  function arrow(a,b,color){
    const [x,y]=a,[u,v]=b,dx=u-x,dy=v-y;
    if(Math.hypot(dx,dy)<15)return;
    g.save();g.translate(x+dx*.51,y+dy*.51);g.rotate(Math.atan2(dy,dx));
    const n=Math.min(68,Math.hypot(dx,dy)*.37);
    path([[-n,-3],[n-12,-3],[n-12,-9],[n+2,0],[n-12,9],[n-12,3],[-n,3]],'#fff',1.6,color);
    g.restore();
  }
  function handle(p,key,field,value){
    const at=xy(p);
    handles.push({at,key,field,value});dot(at,8,'#bd4d13','+');
  }
  const zAt=x=>custom?custom.z(unit,opts.sheet,x):deckZ(opts.deck,x);
  function overlay(){
    if(custom){
      custom.overlay({unit,rise,opts,profile,g,path,arrow,xy,handle,scale});
      if(opts.edit==='ink')for(const tie of reg.ties){
        const at=ink(tie.raw);
        handles.push({at,tie});
        dot(at,8,tie.disabled?'#666':Math.abs(tie.before)>.35?'#aa3525':'#166753',tie.disabled?'×':tie.axis?'↕':'↔');
      }
      return;
    }
    const {edge,foot,end,turn,grand,lift,inner,core}=unit;
    const {d,lower,v}=rise;
    if(lift&&!profile&&!(grand&&opts.sheet==='F')){
      const [a,b]=lift.x,w=lift.halfBreadth;
      path(rect(a,-w,b,w).map(xy),'#1d6592',2,'#007dd62b');
    }
    if(unit.aft&&!grand){
      if(profile||opts.deck!=='B'){
        const wall=profile?[[unit.wall,unit.rises.at(-1).bottom],[unit.wall,unit.rises[0].bottom]]:[[unit.wall,-unit.hatchHalfWidth],[unit.wall,unit.hatchHalfWidth]];
        path(wall.map(xy),'#854884',3);
      }
    }else if(!grand&&(profile||['E','F'].includes(opts.deck))){
      const wall=profile?[[unit.wall,unit.rises.at(-1).bottom],[unit.wall,unit.rises[3].bottom]]:[[unit.wall,-edge-.48],[unit.wall,edge+.48]];
      path(wall.map(xy),'#854884',3);
    }
    for(const row of profile?unit.rises:[rise]){
      g.globalAlpha=row===rise?1:.34;
      const outline=profile?[[unit.turn,row.z],[unit.aft&&!grand?foot:end,row.z]]:row.landing;
      path(outline.map(xy),'#056958',profile?4:2,profile?null:'#17ad8870');
      for(const f of row.flights){
        if(opts.focus&&opts.focus!==f.name&&row===rise)g.globalAlpha=.22;
        const color=f.first?'#ae4904':'#0e657c';
        if(!profile){
          const border=[...f.treads[0].front,...f.treads.map(t=>t.back.at(-1)),
            ...f.treads.at(-1).back.slice(0,-1).reverse(),...f.treads.map(t=>t.front[0]).reverse()];
          path(border.map(xy),color,2,color+'36');
          for(const t of f.treads)path(t.front.map(xy),color+'b0',1.25);
        }else{
          const midX=line=>line.length===2?avg(line[0][0],line[1][0]):line[(line.length-1)/2][0];
          const pts=f.treads.flatMap(t=>[[midX(t.front),t.z],[midX(t.back),t.z]]);
          path([[f.start[0],f.lo],...pts].map(xy),color,2);
        }
        const a=profile?[f.start[0],f.lo]:f.start,b=profile?[f.finish[0],f.hi]:f.finish;
        if(opts.arrows&&row===rise)arrow(xy(a),xy(b),color);
        g.globalAlpha=row===rise?1:.34;
      }
    }
    g.globalAlpha=1;
    if(opts.edit==='ink'){
      for(const tie of reg.ties.filter(t=>t.core===core)){
        const at=ink(tie.raw);
        handles.push({at,tie});
        dot(at,8,tie.disabled?'#666':Math.abs(tie.before)>.35?'#aa3525':'#166753',tie.disabled?'×':tie.axis?'↕':'↔');
      }
    }else if(opts.edit==='rise'){
      if(profile)handle([unit.aft&&!grand?foot:end,rise.z],rise.id,'split',([,y])=>100*(y-rise.bottom)/(rise.topZ-rise.bottom));
      else if(v.width){
        handle([rise.foot+v.curve,v.width/2],rise.id,'width',([,y])=>y*2);
        handle([rise.foot+v.curve,-v.width/2],rise.id,'curve',([x])=>x-rise.foot);
      }
    }else if(opts.edit==='whole'&&!profile){
      if(grand){
        handle([turn,0],core,'turn',([x])=>end-x);
        if(!unit.aft)handle([rise.foot,lower?avg(inner,edge):0],core,d>='E'?'tail':'run',([x])=>turn-x);
        handle([avg(turn,end),inner],core,'throat',([,y])=>2*y);
        if(lower)handle([avg(turn,end),-unit.base.cross],core,'cross',([,y])=>-y);
      }else if(unit.aft){
        handle([foot,0],core,'gap',([x])=>x-unit.wall);
        handle([turn,0],core,'landing',([x])=>x-foot);
        handle([end,0],core,'run',([x])=>x-turn);
        handle([avg(turn,end),inner],core,'well',([,y])=>y*2);
        handle([avg(turn,end),edge],core,'span',([,y])=>y*2);
      }else{
        handle([end,0],core,'setback',([x])=>unit.wall-x);
        handle([avg(foot,turn),edge],core,'span',([,y])=>y*2);
      }
    }
  }
  // A resize or a linked cursor can trigger a draw as soon as the PNG
  // header arrives. Only rasterize a complete image into the warp cache.
  const ready=()=>img?.complete&&img.naturalWidth>0;
  function draw(){
    if(!img||!center)return;
    const k=Math.min(2,devicePixelRatio);
    canvas.width=W()*k;canvas.height=H()*k;
    g.setTransform(k,0,0,k,0,0);
    handles=[];
    if(!ready())return;
    if(original)g.drawImage(img,...screen(origin),img.width*scale,img.height*scale);
    else{
      warped??=registerWindow(img,grid,plan,origin);
      const {canvas:paper,left,top,K}=warped;
      g.drawImage(paper,...xy([left,top]),paper.width*scale/K,paper.height*scale/K);
    }
    if(held)return;
    if(opts.overlay)overlay();
    if(spot)dot(xy(profile?[spot[0],spot[2]]:spot),6,'#ce2045');
    notes.forEach((n,i)=>{
      if(n.deck===opts.sheet&&n.raw&&(custom||n.text.startsWith(unit.core+'.')))dot(ink(n.raw),11,'#963447',i+1);
    });
  }
  function fit(){
    if(!rise)return;
    if(custom){
      const {point,width,height}=custom.frame(unit,rise,opts);
      center=project(point);
      scale=Math.min(W()/width,H()/height)/(original?39:1);
      draw();return;
    }
    const {edge,end,foot}=unit;
    center=project([avg(foot,end)+(unit.grand&&!unit.aft ? .65 : 0),profile?avg(unit.rises[0].topZ,unit.rises.at(-1).bottom):0]);
    scale=(original?1:40)*(profile?Math.min(W()/490,H()/(unit.aft?(unit.grand?350:600):805)):Math.min(W()/415,H()/(edge*80+80)));
    draw();
  }
  new ResizeObserver(fit).observe(canvas);
  function update(u,r,o,registration,home){
    summary=$('reading').textContent;
    unit=u;rise=r;opts=o;reg=registration;plan=ctx.plans[o.sheet];profile=plan.plane==='profile';
    const nextGrid=drag?.fixedGrid??(o.aligned?reg.grid:ctx.fit.reconciliation[o.sheet]);
    if(grid!==nextGrid)warped=null;
    grid=nextGrid;
    if(original!==o.original){
      const point=center&&unproject(center);
      original=o.original;
      if(point)center=project(point);
      scale*=original?1/40:40;
    }
    const id=custom?(custom.id?.(u,o)??o.sheet):u.core+'-'+o.sheet;
    origin=custom?custom.windows[id]:(unit.aft?aftWindows:windows)[id];
    if(!cache.has(id)){
      const pic=new Image();cache.set(id,pic);
      pic.onload=()=>{
        if(img!==pic)return;
        warped=null;
        draw();
        $('loading').hidden=true;
      };
      pic.onerror=()=>{
        cache.delete(id);
        if(img===pic)$('loading').textContent='Scan unavailable';
      };
      pic.src=(custom?custom.source:unit.aft?'/evidence/aft-stairs/':'/evidence/stairs/')+id+'.png';
    }
    if(img!==cache.get(id))warped=null;
    img=cache.get(id);
    $('loading').textContent='Loading scan…';
    $('loading').hidden=ready();
    if(home||!center)fit();else draw();
  }
  function pick([x,y]){
    return handles.find(({at:[a,b]})=>Math.hypot(a-x,b-y)<12);
  }
  canvas.onwheel=e=>{
    e.preventDefault();const p=pos(e),a=view(p),k=original?1:40;
    scale=clamp(scale*Math.exp(-.0015*e.deltaY),.2*k,14*k);
    const b=view(p);center=center.map((c,i)=>c+a[i]-b[i]);draw();
  };
  canvas.onpointerdown=e=>{
    if(!ready())return;
    const p=pos(e),h=pick(p);
    canvas.setPointerCapture(e.pointerId);
    // Freeze the image under the pointer until the edited tie is committed.
    drag={p,h,center,move:false,fixedGrid:h?grid:null};
  };
  canvas.onpointermove=e=>{
    if(!ready())return;
    const p=pos(e),h=pick(p);
    canvas.style.cursor=opts.pinning?'crosshair':h?'move':drag?'grabbing':'grab';
    if(!drag){
      const [x,y]=world(p);
      on.locate(profile?[x,0,y]:[x,y,zAt(x)]);
      $('reading').textContent=h?.tie?h.tie.id+' · '+Math.round(h.tie.before*100)+' cm before':summary;
      return;
    }
    if(Math.hypot(...p.map((a,i)=>a-drag.p[i]))<3&&!drag.move)return;
    drag.move=true;
    if(drag.h){
      const {tie,key,field,value}=drag.h;
      if(tie)on.change(tie.key,tie.n,Math.round(clamp(raw(p)[tie.axis]-tie.origin[tie.axis],-60,60)),true);
      else on.change(key,field,value(world(p)),true);
    }else{center=drag.center.map((a,i)=>a-(p[i]-drag.p[i])/scale);draw();}
  };
  canvas.onpointerleave=()=>{on.locate();if(summary)$('reading').textContent=summary;};
  canvas.onpointerup=e=>{
    if(!drag)return;
    const {h,move}=drag,p=pos(e);drag=null;
    if(h&&move)return on.commit();
    if(move)return;
    const [x,y]=world(p);
    if(opts.pinning)return on.pin(profile?[x,0,y]:[x,y,zAt(x)],raw(p));
    if(h?.tie)on.change(h.tie.key,h.tie.n,h.tie.disabled?0:null);
    else if(profile&&!h&&!custom){
      const row=unit.rises.find(r=>y>=r.bottom&&y<=r.topZ);
      if(row)on.select(row);
    }
  };
  canvas.onpointercancel=()=>{drag=null;on.cancel();};
  return {update,fit,draw,hide(v){held=v;draw();},annotate(n){notes=n;draw();},locate(p){spot=p;draw();}};
}
