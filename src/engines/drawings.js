import ink from '../../data/evidence/engine-plates.json' with {type:'json'};

const figures={
  ice:[258,72,'Compare the flywheel, twin cylinders, squared compressors and the cast base containing the condenser coils.'],
  cold:[258,72,'The two separate CO₂ units share a bed. The brine pumps and evaporators are on the flat above.'],
  brine:[258,72,'The refrigerating machinery under the partial orlop flat.'],
  crank:[250,59,'One crankshaft section in the lathe. Look for the two heavy webs around each pin.'],
  rod:[245,54,'Look above the wheel for the rod between the two sloping standards. The shop markings include yard number 400, Olympic.'],
  guides:[244,53,'The paired standards rake in across the ship. Plate VII shows their arched openings along the ship.'],
  valves:[245,54,'The erecting-shop view records the frame. It does not resolve the individual valve movements.'],
  c1:[246,55,'Look for the two broad rectangular steam passages beside the intermediate cylinder.'],
  wheel:[245,54,'Compare the toothed rim at the foot of the erected engine.'],
  pumps:[256,67,'A pair of feed pumps. Note the bronze rods between the lower chambers and upper steam cylinders.'],
  feed:[255,65,'The removable filter covers carry Titanic’s name.'],
  extra:[256,66,'The direct-contact heater on the forward bulkhead.'],
  cool:[253,63,'Section and plan of the circulating pump and its driving engine.'],
  parsons:[249,58,'The horizontal split flange runs the length of the turbine casing.'],
  blades:[248,57,'The Parsons rotor during blading.'],
  bundle:[252,62,'Look for the wide hood above the tubes, the horizontal division and the stays in the tube plate.'],
  condense:[252,62,'The tube bank narrows towards the bottom of the condenser.'],
  thrust:[250,60,'Seven collars on either side of the middle bearing.'],
  gate:[243,52,'The piston changeover valve body and its ports.'],
  change:[243,52,'The piston changeover valve body and its ports.'],
  air:[254,64,'A dual air pump with both barrels under one working head.']
};
const $=id=>document.getElementById(id);
const checked=(el,v)=>el.setAttribute('aria-pressed',v);
export function drawingViewer(tank){
  const {axes,room,turbine,thrust}=tank.drive;
  const canvas=$('drawing'),ctx=canvas.getContext('2d');
  let mode='plan',inkOnly=false,focus,side,view,im,fit,zoom=1,origin,drag,stamp=0,overlays=[];
  function frame(){
    const {id,cyl}=focus,e=room.banks[side>0?0:1],q=e.stations[cyl??0];
    const profile=mode==='elevation',project=profile?axes.sidePixel:axes.pixel;
    overlays=[];
    const line=(coords,closed=false,colour='#ba4c0b')=>overlays.push({pts:coords.map(project),closed,colour});
    const rect=(a,b,l,h)=>line([[a,l],[b,l],[b,h],[a,h]],true);
    const target=id==='thrust'?thrust[0]:['bundle','condense'].includes(id)?tank.drive.condensers[side===1?0:1]:turbine.body;
    if(mode==='figure')return [im.width*.5,im.height*.5,im.width,im.height];
    const camera=(x,y,z,w,h)=>[...project([x,profile?z:y]),w*181.1,h*181.1];
    if(view==='turbine'||['cool','change'].includes(id)){
      if(profile){
        if(id==='thrust')line([target.a,target.b].map(x=>[x,target.shaft.at(x)[2]]));
        else line([turbine.a,turbine.b].map(x=>[x,turbine.shaft.at(x)[2]]));
      }else if(id==='gate'||id==='change'){
        for(const t of tank.drive.pumps.filter(t=>t.key==='changeover'))line(t.ring,true);
      }else line(target.ring,true);
      return camera(turbine.x,0,turbine.z+2.79,17.67,profile?13.04:24.93);
    }
    if(id==='aux'){
      const parts=tank.drive.pumps.filter(q=>['auxAir','auxCooling','auxCondenser'].includes(q.key));
      if(!profile)for(const t of parts)line(t.ring,true);
      else line([[room.L,room.bottom],[room.K,room.bottom]]);
      return camera(parts[0].x,-10.728,room.bottom+2.745,10.971,6.53);
    }
    if(['pumps','extra','feed','ice','cold','brine'].includes(id)){
      const parts=['ice','brine','cold'].includes(id)?tank.drive.chill:tank.drive.pumps.filter(t=>t.s===1&&['hotwell','control','filter','feed'].includes(t.key));
      if(!profile)for(const t of parts)line(t.ring,true);
      if(!profile&&id==='pumps'){
        for(const p of [...ink.plan.pumps,...ink.plan.feed]){
          const [x,y]=axes.plan(p);if(y<0)continue;
          line([[x-.113,y],[x+.113,y]],false,'#175284');
          line([[x,y-.113],[x,y+.113]],false,'#175284');
        }
      }
      if(profile)line([[room.L,room.bottom],[room.K,room.bottom]]);
      return camera(parts[0].x+3.521,10.695,room.bottom+3.15,12,7.53);
    }
    const selected=cyl!=null?[q]:e.stations;
    if(profile){
      if(['guide','top'].includes(id)){
        const z=id==='guide'?room.mid:room.upper;
        line([[e.a,z],[e.b,z]]);
      }else if(['wheel','rod','crank','valves','floor','aisle','stand'].includes(id))
        line([e.a,e.b].map(x=>[x,e.shaft.at(x)[2]]));
      else for(const c of selected)rect(c.x-c.r,c.x+c.r,c.bottom,c.top);
      return cyl!=null?camera(q.x,0,q.z+3.992,10.7,12.06):camera(e.x,0,e.z+3.971,23.14,14.55);
    }
    if(cyl==null)line(e.ring,true);
    for(const c of selected){
      line(Array.from({length:64},(_,i)=>[c.x+c.r*Math.sin(i*Math.PI/32),c.y+c.r*Math.cos(i*Math.PI/32)]),true);
    }
    line([e.a,e.b].map(x=>e.shaft.at(x).slice(0,2)),false,'#176d77');
    if(cyl!=null)return camera(q.x+q.reach*.37,q.y,0,8.677,6.172);
    return camera(e.x,view==='room'?0:e.y,0,23.117,view==='room'?24.952:9.691);
  }
  function draw(){
    if(!im||!im.naturalWidth||!origin||$('paper').hidden)return;
    const w=canvas.width,h=canvas.height,k=Math.min(w/fit[2],h/fit[3])*zoom;
    if(!k)return;
    ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle='#1d2d32';ctx.fillRect(0,0,w,h);
    ctx.translate(w/2,h/2);ctx.scale(k,k);ctx.translate(-origin[0],-origin[1]);ctx.drawImage(im,0,0);
    if(!inkOnly)for(const {pts,closed,colour} of overlays){
      ctx.lineWidth=(closed?2.9:2.15)*devicePixelRatio/k;ctx.strokeStyle=colour;
      ctx.beginPath();pts.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));if(closed)ctx.closePath();ctx.stroke();
    }
  }
  function reset(){if(!im?.naturalWidth)return;fit=frame();origin=fit.slice(0,2);zoom=1;draw();}
  function load(){
    if($('paper').hidden)return;
    const [page,no,desc]=figures[focus.id]??[244,53,'The mirrored frames flank the centre aisle. Look for the inboard exhaust pipes and the lifting gear overhead.'];
    const fig=mode==='figure',plan=mode==='plan';
    const file=fig?'figures/p0'+page+'_fig_'+no+'.jpg':'pages_full/'+ink[mode].page+'.jpg';
    $('plateTitle').textContent='1911   /   '+(fig?'FIG. '+no:plan?'PLATE VIII':'PLATE VII');
    $('paperCaption').textContent='Opening the original scan…';
    for(const b of document.querySelectorAll('[data-source]'))checked(b,b.dataset.source===mode);
    $('ink').hidden=fig;checked($('ink'),inkOnly);
    const ticket=++stamp;
    ctx.clearRect(0,0,canvas.width,canvas.height);origin=null;
    im=new Image();
    im.onload=()=>{
      if(ticket!==stamp)return;
      reset();
      const special=focus.id==='pumps'?' Blue crosses show the earlier pump markers.':'';
      $('paperCaption').textContent=fig?desc:plan?'Orange outlines show compiled dimensions. Teal follows the shaft.'+special+' Drag to pan and scroll to zoom.':
        'Orange follows the registered bore, shaft or platform height. The drawing shows the outside casting. Drag to pan and scroll to zoom.';
    };
    im.onerror=()=>{if(ticket===stamp)$('paperCaption').textContent='The local Shipbuilder scan is unavailable.';};
    im.src='./evidence/magazine/'+file;
  }
  function resize(){
    canvas.width=Math.round(canvas.clientWidth*devicePixelRatio);
    canvas.height=Math.round(canvas.clientHeight*devicePixelRatio);draw();
  }
  new ResizeObserver(resize).observe(canvas);
  $('compare').onclick=()=>{
    const open=$('paper').hidden;$('paper').hidden=!open;
    $('viewer').classList.toggle('comparing',open);checked($('compare'),open);
    $('compare').textContent=open?'Close drawing':'Compare with the 1911 drawings';
    if(open){resize();load();}
  };
  $('closePlate').onclick=()=>$('compare').click();
  for(const b of document.querySelectorAll('[data-source]'))b.onclick=()=>{mode=b.dataset.source;load();};
  $('ink').onclick=()=>{inkOnly=!inkOnly;checked($('ink'),inkOnly);draw();};
  $('resetPlate').onclick=reset;
  function scale(){return Math.min(canvas.clientWidth/fit[2],canvas.clientHeight/fit[3])*zoom;}
  canvas.onpointerdown=e=>{if(origin){drag=[e.clientX,e.clientY];canvas.setPointerCapture(e.pointerId);}};
  canvas.onpointermove=e=>{
    if(!drag||!origin)return;
    origin[0]-=(e.clientX-drag[0])/scale();origin[1]-=(e.clientY-drag[1])/scale();
    drag=[e.clientX,e.clientY];draw();
  };
  canvas.onlostpointercapture=()=>drag=null;
  canvas.onwheel=e=>{
    e.preventDefault();if(!origin)return;
    const before=1/scale();zoom=Math.max(.27,Math.min(15,zoom*Math.exp(-e.deltaY*.0015)));
    const delta=before-1/scale();
    origin[0]+=(e.offsetX-canvas.clientWidth/2)*delta;
    origin[1]+=(e.offsetY-canvas.clientHeight/2)*delta;draw();
  };
  return (item,t,sign)=>{focus=item;view=t;side=sign;load();};
}
