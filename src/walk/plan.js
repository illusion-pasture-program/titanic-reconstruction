import {flights} from './flights.js';
import {levels} from '../ship/envelope.js';
import {roomAt} from './assembly.js';
import {floorTitle} from './places.js';
import {X_BOW,X_STERN} from '../ship/hull.js';
import {drawPlanRooms} from './joinery.js';
import {windingPlan} from './crewWindings.js';

import {axes,furnishedPlan,focusWidth,planSources} from './atlas.js';

export function openPlan({model,panels,p,heading,host,jump,source='',focus=null,visit,list,trail=[],lens=null,chart=null}){
  let d=focus?.d??p.d,at=[p.x,p.y],width=52,paper='',drag,projection,local=false,ink=false;
  let showMark=false,fittings=false;
  const menu=document.createElement('div');host.append(menu);menu.className='mapbar';
  const button=(text,fn)=>{
    const b=document.createElement('button');b.textContent=text;b.onclick=fn;menu.append(b);return b;
  };
  const select=document.createElement('select');
  select.setAttribute('aria-label','Deck on plan');
  for(const k of levels.slice().reverse())select.add(new Option(floorTitle(k),k));
  function changeDeck(key){
    if(!key)return;
    const nara=paper.startsWith('nara-')?'nara-'+key.toLowerCase():null;
    d=key;ink=false;showMark=false;
    setPaper(!paper?'':nara&&model.report.sheets[nara]?nara:d);
  }
  select.onchange=()=>changeDeck(select.value);
  const canvas=document.createElement('canvas');host.append(canvas);
  canvas.style.height='min(52vh,615px)';
  const hint=document.createElement('div');hint.className='maphint';host.append(hint);
  const drawing=document.createElement('div');drawing.className='mapcaption';host.append(drawing);
  const message=lens?.message??'Click a floor or room to visit. Drag to pan, scroll to zoom. Q / A change deck.'+(chart?'':' Port ↑   Bow →');
  const cache=new Map(),ctx=canvas.getContext('2d');
  let scale,w,h;
  const room=()=>focus?.d===d?focus:null;
  function centre(){
    const t=room();
    at=t?[t.x,t.y]:[p.x,p.y];
    const ratio=canvas.clientWidth/Math.max(1,canvas.clientHeight);
    width=focusWidth(t,ratio);
    if(lens)({at,width}=lens.centre(at,width,ratio));
  }
  const illustrated=()=>paper==='aft'||paper==='fore'||paper==='fig76'||paper==='plant'||paper==='br12';
  function menuState(){
    menu.replaceChildren(select);select.value=d;
    for(const [label,key] of chart?[]:planSources(model,d)){
      const q=button(label,()=>{
        ink=false;showMark=false;
        setPaper(key,true);
      });
      q.setAttribute('aria-pressed',key===paper);
    }
    if(paper){
      const toggle=button(ink?'Show model':'Ink only',()=>{ink=!ink;menuState();paint();});
      toggle.setAttribute('aria-pressed',ink);
      if(!ink&&model.houses[d]?.outfit){
        const items=button('Fittings',()=>{fittings=!fittings;menuState();paint();});
        items.setAttribute('aria-pressed',fittings);
      }
      if((paper==='plant'||paper==='tankTop')&&!ink){
        const previous=button('Plate V marks',()=>{showMark=!showMark;menuState();paint();});
        previous.setAttribute('aria-pressed',showMark);
      }
      if(!illustrated()){
        const fit=button(local?'Local fit':'Ship axes',()=>{local=!local;setPaper(paper);});
        fit.title='Compare the local registration with the ship-wide axes';
        if(paper!=='tankTop'&&room()?.observation?.sheet===paper&&!ink){
          const b=button('Earlier trace',()=>{showMark=!showMark;menuState();paint();});
          b.setAttribute('aria-pressed',showMark);
        }
      }
    }
    const wide=illustrated();
    button(wide?'Whole page':'Whole deck',()=>{
      const [a,b]=wide?projection.x:[X_STERN,X_BOW];
      const v=wide?projection.height/projection.px:30;
      width=Math.max(b-a+6,v*1.075*canvas.clientWidth/Math.max(1,canvas.clientHeight));at=[(a+b)/2,0];paint();
    });
    button(lens?'Camera':focus?'Room':'Here',()=>{
      d=focus?.d??p.d;centre();
      setPaper(!chart&&planSources(model,d).some(q=>q[1]===paper)?paper:'',true);
    });
  }
  function setPaper(type,move=false){
    paper=type;
    if(paper==='plant'||paper==='br12')fittings=true;
    projection=!type?null:illustrated()?furnishedPlan(model,paper):axes(model,paper,local);
    if(projection?.x&&move){
      const [a,b]=projection.x;
      if(at[0]<a||at[0]>b){at=[(a+b)/2,0];width=b-a+3;}
    }
    menuState();
    if(paper&&!cache.has(paper)){
      const im=new Image();cache.set(paper,im);
      im.onload=im.onerror=paint;im.src='.'+projection.file;
    }
    paint();
  }
  function paint(){
    if(!canvas.isConnected||!canvas.clientWidth)return;
    w=canvas.clientWidth;h=canvas.clientHeight;
    const k=Math.min(devicePixelRatio,2);
    canvas.width=w*k;canvas.height=h*k;ctx.scale(k,k);
    scale=w/width;
    const pos=([x,y])=>[w/2+scale*(x-at[0]),h/2-scale*(y-at[1])];
    const img=paper&&cache.get(paper),map=projection;
    const mark=room();
    hint.textContent=message;
    if(chart){
      drawing.textContent='Port ↑     ·     Bow →     ·     You are on '+(p.id==='lookout'?'watch in the crow’s nest':floorTitle(p.d));
      ctx.fillStyle='#a5bbb4';ctx.fillRect(0,0,w,h);
      ctx.save();ctx.translate(...pos([0,0]));ctx.scale(scale,-scale);
      ctx.lineJoin='round';ctx.lineCap='round';
      chart(ctx,{d});ctx.restore();
      // Keep names inside their rooms, clear of the player and the walking route.
      if(scale>6&&!trail.length){
        const [px,py]=pos([p.x,p.y]),occupied=[];
        ctx.font='italic 15px Georgia';ctx.textAlign='center';ctx.lineWidth=4;
        ctx.lineJoin='round';ctx.strokeStyle='#f4e6c1';ctx.fillStyle='#422810';
        for(const {room:r,name} of list){
          if(!r||r.d!==d||r.h*scale<26||r.w*scale<45)continue;
          const [x,y]=pos([r.x,r.y]);
          if(y<14||y>h-14||x<0||x>w)continue;
          const half=ctx.measureText(name).width/2+6;
          if(half*2>r.w*scale||x<half||x>w-half)continue;
          if(Math.abs(x-px)<half+20&&Math.abs(y-py)<29)continue;
          if(occupied.some(a=>Math.abs(x-a.x)<half+a.half&&Math.abs(y-a.y)<23))continue;
          if(roomAt(model,d,r.x,r.y)!==r)continue;
          ctx.strokeText(name,x,y+5);ctx.fillText(name,x,y+5);
          occupied.push({x,y,half});
        }
      }
      if(d==='boat'&&scale>7){
        ctx.font='bold 12px Georgia';ctx.textAlign='center';ctx.fillStyle='#412c15';
        for(const boat of model.boats){
          const [x,y]=pos([boat.x,boat.y]);ctx.fillText(boat.id,x,y+4);
        }
      }
      ctx.beginPath();
      let pen=false;
      for(const q of trail){
        if(q.d!==d){pen=false;continue;}
        const [x,y]=pos([q.x,q.y]);
        if(pen)ctx.lineTo(x,y);else ctx.moveTo(x,y);
        pen=true;
      }
      ctx.lineWidth=5;ctx.strokeStyle='#fff0cc';ctx.stroke();
      ctx.lineWidth=3;ctx.strokeStyle='#10696a';ctx.stroke();
      ctx.save();ctx.translate(...pos([p.x,p.y]));ctx.rotate(-heading);
      ctx.beginPath();ctx.moveTo(16,0);ctx.lineTo(-10,9);ctx.lineTo(-5,0);ctx.lineTo(-10,-9);ctx.closePath();
      ctx.strokeStyle='#fff9de';ctx.lineWidth=4;ctx.stroke();
      ctx.fillStyle=d===p.d?'#a22f20':'#605a4f';ctx.fill();ctx.restore();
      return;
    }
    const label=mark?'Orange · '+mark.name+'    /    ':'';
    drawing.textContent=!img?(label||'Working model'):(ink?'Original drawing   ':label+(showMark?'Pink · earlier trace    /    ':'')+'Blue dashes · model    /    ')+
      (illustrated()?map.caption??'The Shipbuilder, April 1912 · Fig. 2, p. '+(paper==='aft'?'222':'223')+'  ·  Independent page scale':
        local?'Local fit, including local ties':'Ship axes · no local corrections');
    if(img){
      if(img.naturalWidth&&img.complete){
        const [a,b]=map.pixel(at),u=w/scale*map.px,v=h/scale*map.px;
        ctx.fillStyle='#d9d4c9';ctx.fillRect(0,0,w,h);
        ctx.drawImage(img,a-u/2,b-v/2,u,v,0,0,w,h);
        if(a<0||b<0||a>img.naturalWidth||b>img.naturalHeight)hint.textContent='Beyond this sheet. Select '+(illustrated()?'Whole page':'Whole deck')+' to see its extent.';
        if(ink)return;
        if(illustrated()){
          ctx.beginPath();
          ctx.rect(w/2-a*scale/map.px,h/2-b*scale/map.px,img.naturalWidth*scale/map.px,img.naturalHeight*scale/map.px);
          ctx.clip();
        }
      }else{hint.textContent=img.complete?'Drawing unavailable':'Reading drawing…';return;}
    }
    const origin=map?.pixel(at);
    const to=img?pt=>{
      const [x,y]=map.pixel(pt);
      return [w/2+(x-origin[0])*scale/map.px,h/2+(y-origin[1])*scale/map.px];
    }:pos;
    function path(points,fill,stroke,size=1,closed=true){
      ctx.beginPath();
      for(const [j,pt] of points.entries()){
        const [x,y]=to(pt);
        if(j)ctx.lineTo(x,y);else ctx.moveTo(x,y);
      }
      if(closed)ctx.closePath();
      if(fill){ctx.fillStyle=fill;ctx.fill();}
      if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=size;ctx.stroke();}
    }
    const f=model.ship.floors.find(f=>f.d===d);
    if(img)ctx.setLineDash([5,3]);
    for(const edge of f.edges)path(edge.points,img?null:'#284c54',img?'#004b6a':'#79a7ab',1.2);
    for(const hole of f.holes)path(hole.outline,img?null:'#06171f',img?'#005473':'#97b0b2',1);
    for(const t of panels)if(t.d===d&&!t.door)path([t.a,t.b],null,img?'#005473':'#9fc7c2',1.4,false);
    for(const bank of model.lifts??[])if(bank.levels.includes(d)){
      const ink=img?'#005473':'#9fc7c2';
      for(const car of bank.cars){
        const a=car.y-bank.w/2,b=car.y+bank.w/2;
        path([[bank.a,a],[bank.b,a],[bank.b,b],[bank.a,b]],img?null:'#173138',ink,1.25);
        path([[bank.front,car.y-.53],[bank.front,car.y+.53]],null,img?'#005473':'#f0bd73',2.6,false);
      }
    }
    for(const h of model.stairHouses??[])if(h.d===d)for(const t of h.walls)
      path([t.a,t.b],null,img?'#005473':'#9fc7c2',1.6,false);
    for(const t of model.engineStair.flats.filter(t=>t.d===d))
      path(t.ring,img?null:'#4a6574',img?'#005473':'#c1d3ce',1);
    for(const t of model.engineStair.gates.filter(t=>t.d===d))
      path([[t.a,t.y],[t.b,t.y]],null,img?'#a03615':'#7bdebc',3,false);
    for(const c of flights(model).filter(c=>c.from===d||c.to===d)){
      for(const f of c.flights)for(const t of f.treads)
        path(t.polygon,img?null:c.from===d?'#f0bd73':'#659596',img?'#005473':'#302b21',.75);
    }
    ctx.setLineDash([]);
    if(model.houses[d]){
      const plan=model.houses[d];
      for(const r of plan.platforms??[])path(r.ring,img?null:'#375c5e',img?'#197079':'#7eabae');
      for(const {a,b} of plan.rails??[])path([a,b],null,img?'#005473':'#c1d3ce',1.45,false);
      for(const f of plan.stairs??[])for(const t of f.treads)path(t.ring,img?null:'#d9af73',img?'#005473':'#132e34',.85);
      if(img)ctx.setLineDash([5,3]);
      drawPlanRooms(plan,path,img,to,ctx,scale);
      if(plan.faces){
        for(const t of plan.bunkers)if(t.z<t.t.top)path(t.face.slice(0,2),null,img?'#005473':'#9fc7c2',1.5,false);
        for(const f of plan.faces)path(f.slice(0,2),null,img?'#005473':'#9fc7c2',1.35,false);
        path(plan.fire.run,img?null:'#395965',img?'#005473':'#bad7d4');
        for(const t of plan.plant.plates)if(t.step)path(t.ring,img?null:'#f0bd73',img?'#005473':'#302b21');
        if(!img||fittings)for(const t of plan.gear)path(t.ring,img?'#267ab51f':'#556f7b',img?'#005473':'#bad7d4');
      }
      if(plan.drive&&(!img||fittings)){
        const k=img?'#004c80':'#efbb6e';
        for(const t of plan.drive.driveLines)path([t.from,t.at(t.end)],null,k,1.45,false);
          for(const f of [...plan.drive.room.flats,...plan.drive.room.flights.flatMap(t=>t.treads)])
            path(f.ring,null,img?'#00547388':'#add6d488',.82);
          for(const t of plan.drive.engines)for(const q of t.cylinders)
          path(Array.from({length:36},(_,j)=>[q.x+q.bore*.5*Math.cos(Math.PI*j/18),q.y+q.bore*.5*Math.sin(Math.PI*j/18)]),null,k,1.73);
      }
      if(plan.drive&&img&&showMark){
        ctx.setLineDash([7,3]);
        for(const {plate} of plan.drive.comparisons)path(plate.ring,null,'#ac1764',1.93);
        for(const q of plan.plant.shells)path(q.mark.ring,null,'#ac1764',1.93);
        ctx.setLineDash([]);
      }
      if(['tankTop','G','F','E','D'].includes(d))for(const r of model.houses.tankTop.runs){
        const gate=r.gates.find(t=>t.d===d);
          for(const t of windingPlan(r,d))path(t.polygon,img?null:t.landing?'#83e3ca':'#f0bd73',img?'#005473':'#302b21',.7);
        if(gate)path([gate.point,gate.foot],null,img?'#842a21':'#76f4c5',2.8,false);
      }
      if(plan.lock)for(const q of plan.lock.doors)path([q.pivot,q.endPoint],null,img?'#085572':'#e2a767',2,false);
      if(img&&fittings){
        ctx.setLineDash([]);
        for(const item of plan.outfit.items)path(item.ring,'#267ab51f','#00516d',1.12);
      }
    }
    if(!img||fittings){
      ctx.setLineDash([]);
      for(const t of Object.values(model.poles))if(d==='B'||d==='C'){
        const x=d==='B'?t.B:t.base;
        path(Array.from({length:24},(_,i)=>[x+t.r*Math.cos(i*Math.PI/12),t.r*Math.sin(i*Math.PI/12)]),
          img?'#267ab51f':'#633f29',img?'#00516d':'#ffbf78',1.4);
      }
      if(d==='B'&&model.moorings){
        const {bridge,items,lines}=model.moorings;
        const k=img?'#00516d':'#bad7d4';
        for(const t of items)path(t.ring,img?'#267ab51f':'#395965',k);
        for(const {p,q} of lines)path([p,q],null,k,1.6,false);
        ctx.setLineDash([6,3]);
        path(bridge.ring,'#98511228',k);
        ctx.setLineDash([]);
        for(const t of bridge.treads)path(t.ring,null,k,.8);
      }
      for(const t of [...model.cargo.hatches,...model.cargo.gear])if(t.d===d){
        const k=img?'#00516d':'#bad7d4';
        path(t.ring,img?'#267ab51f':t.upper?'#a59172':'#395965',k);
        for(const a of t.additions??[])path(a.ring,null,k);
        if(t.tip)path([[t.x,t.y],t.tip],null,k,1.65,false);
      }
    }
    if(!img||fittings)for(const {foot,head,d:deck} of model.rig.stays){
      if(deck!==d)continue;
      const lead=foot.map((x,i)=>x+(head[i]-x)*1.9/(head[2]-foot[2]));
      path([foot,lead],null,img?'#014261':'#e3c481',2,false);
    }
    if(d==='B'&&model.weather?.ends)for(const t of model.weather.ends)for(const s of [-1,1]){
      const at=(x,d=0)=>[x,s*(t.width(x)-d)];
      const wall=Array.from({length:19},(_,i)=>at(t.anchor+t.dir*t.length*i/18));
      path(wall,null,img?'#0a5769':'#e5d7b5',2,false);
      for(const k of t.gates){
        const x=t.anchor+k*t.dir;
        path([at(x-.473),at(x+.473)],null,img?'#b14a06':'#ffae54',3,false);
      }
      if(!img||fittings)for(const x of t.pipe?[...t.posts,t.pipe]:t.posts)
        path([at(x,.018),at(x,.141)],null,img?'#004558':'#dec09c',3,false);
    }
    if(d==='E'&&(!img||fittings)){
      ctx.setLineDash([4,3]);
      path(model.gangways.ladder.ring,null,img?'#005473':'#bad7d4');
      ctx.setLineDash([]);
    }
    for(const t of model.gangways.doors.filter(v=>v.d===d)){
      const outline=[t.rim(-t.rx,0),t.rim(t.rx,0),t.rim(t.rx,0,-.21),t.rim(-t.rx,0,-.21)];
      path(outline,img?'#1b5364':'#ffca85',img?'#17424f':'#ffca85',2);
      if(scale>47){
        ctx.fillStyle=img?'#143540':'#ffca85';ctx.font='bold 12px system-ui';ctx.textAlign='center';
        ctx.fillText(t.name,...to([t.x,t.y+t.side*.49]));
      }
    }
    for(const light of model.ports.filter(v=>v.d===d)){
      const a=to([light.x-light.rx,light.y]),b=to([light.x+light.rx,light.y]);
      ctx.beginPath();ctx.moveTo(...a);ctx.lineTo(...b);
      ctx.strokeStyle=img?'#91400c':light.mirrored?'#96afb7':'#f8d299';ctx.lineWidth=img?2:3;ctx.stroke();
    }
    if(d==='boat')for(const boat of model.boats){
      const label=to([boat.x,boat.y]);
      const roof=boat.placement==='roof';
      ctx.setLineDash(roof||img?[4,3]:[]);
      path(boat.ring,img?null:roof?'#274757':'#ead6b0',img?'#ac4213':'#f4e0bd',1.4);
      if(!img&&scale>7){
        ctx.fillStyle=roof?'#fff':'#102e36';ctx.font='bold 12px system-ui';ctx.textAlign='center';
        ctx.fillText(boat.id,label[0],label[1]+4);
      }
    }
    ctx.setLineDash([]);
    if(mark){
      path(mark.ring,img?'#ff922e19':'#ffb15520',img?'#c55a02':'#ffac58',2.94);
      if(showMark&&img&&mark.observation?.sheet===paper){
        const points=mark.observation.readings?.map(q=>q.pixel&&projection.world(q.pixel));
        const ring=points?.every(Boolean)?points:mark.observation.ring;
        ctx.setLineDash([7,3]);path(ring,null,'#b81964',2.4);ctx.setLineDash([]);
      }
    }
    if(!ink&&trail.length){
      ctx.save();ctx.lineJoin='round';ctx.lineCap='round';
      let strip=[];
      const paintRoute=()=>{
        if(strip.length>1){path(strip,null,'#043235',6,false);path(strip,null,'#56f4cf',3.2,false);}
        strip=[];
      };
      for(const t of trail){
        if(t.d===d)strip.push([t.x,t.y]);
        else if(strip.length)paintRoute();
      }
      paintRoute();ctx.restore();
    }
    if(lens){
      lens.draw({ctx,at,d,w,h,scale,to,photo:!!img});
      return;
    }
    const [x,y]=to([p.x,p.y]);
    ctx.save();ctx.translate(x,y);ctx.rotate(-heading);
    ctx.beginPath();ctx.moveTo(13,0);ctx.lineTo(-8,8);ctx.lineTo(-4,0);ctx.lineTo(-8,-8);ctx.closePath();
    ctx.fillStyle=p.d===d?'#ff844b':'#c6c9c0';ctx.strokeStyle='#fff';ctx.lineWidth=2;ctx.stroke();ctx.fill();ctx.restore();
  }

  const point=(centre,dx,dy)=>!projection?[centre[0]+dx,centre[1]-dy]:(()=>{
    const [u,v]=projection.pixel(centre);
    return projection.world([u+dx*projection.px,v+dy*projection.px]);
  })();
  const xy=e=>point(at,(e.offsetX-w/2)/scale,(e.offsetY-h/2)/scale);
  canvas.onwheel=e=>{
    e.preventDefault();const k=Math.min(300,Math.max(4,width*Math.exp(.0016*e.deltaY)));
    at=point(at,(e.offsetX-w/2)*(width-k)/w,(e.offsetY-h/2)*(width-k)/w);
    width=k;paint();
  };
  canvas.onpointerdown=e=>{drag=[e.clientX,e.clientY,...at];canvas.setPointerCapture(e.pointerId);};
  canvas.onpointermove=e=>{
    if(!drag){
      const marker=lens?.hover(e.offsetX,e.offsetY);
      if(marker){hint.textContent=marker;return;}
      const q=xy(e),r=q&&roomAt(model,d,...q);
      if(chart){hint.textContent=r?.name??message;return;}
      const item=q&&model.houses[d]?.gear?.find(t=>t.a<=q[0]&&q[0]<=t.b&&t.lo<=q[1]&&q[1]<=t.hi);
      if(item){
        const comparison=model.houses[d].drive?.comparisons.find(t=>t.gear===item);
        const delta=comparison&&Math.hypot(...comparison.errors.slice(0,2));
        hint.textContent=item.id+'   ·   '+(item.b-item.a).toFixed(2)+' × '+(item.hi-item.lo).toFixed(2)+' m'+(delta?'   ·   Centre '+Math.round(delta*100)+' cm from Plate V mark':'');
        return;
      }
      hint.textContent=r?[r.name,r.purpose,r.status,(r.furnishings?.length??0)+' modeled fittings'].join('   ·   '):message;
      return;
    }
    at=point(drag.slice(2),(drag[0]-e.clientX)/scale,(drag[1]-e.clientY)/scale);paint();
  };
  canvas.onpointerup=e=>{
    if(!drag)return;
    const click=Math.hypot(e.clientX-drag[0],e.clientY-drag[1])<5;drag=null;
    if(click){
      if(lens){if(!ink)lens.click(e.offsetX,e.offsetY);return;}
      const target=xy(e),r=target&&roomAt(model,d,...target);
      const place=r&&list?.find(t=>t.room===r);
      if(place&&visit&&!jump(d,...target,.15))visit(place);
      else if(!place&&(!target||!jump(d,...target)))hint.textContent='No supported floor there. Choose a nearby clear spot.';
    }
  };
  canvas.onpointercancel=()=>drag=null;
  const key=e=>{
    if(chart&&e.code==='KeyM'&&!e.repeat){host.closest('dialog').close();return;}
    if(e.ctrlKey||e.altKey||e.metaKey||lens&&/SELECT|INPUT|TEXTAREA/.test(e.target.tagName))return;
    if(e.code==='KeyQ'||e.code==='KeyA'){
      e.preventDefault();changeDeck(levels[levels.indexOf(d)+(e.code==='KeyQ'?1:-1)]);
    }
    if(e.code==='Space'&&paper&&!e.repeat){
      e.preventDefault();ink=!ink;menuState();paint();
    }
  };
  document.addEventListener('keydown',key);
  centre();setPaper(source,true);
  const resize=new ResizeObserver(paint);resize.observe(canvas);
  return ()=>{resize.disconnect();document.removeEventListener('keydown',key);};
}
