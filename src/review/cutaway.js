import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';

import {deckZ} from '../ship/hull.js';

export function cutaway(el,bay,choose,hit,hover,pickWall){
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-24,24,24,-24,.1,300);
  const renderer=new T.WebGLRenderer({antialias:true,alpha:true});
  renderer.setPixelRatio(Math.min(devicePixelRatio,2));
  el.append(renderer.domElement);
  const controls=new OrbitControls(camera,renderer.domElement);
  controls.enablePan=false;controls.minZoom=.5;controls.maxZoom=6;
  const mid=bay.rows[0].ends.reduce((a,b)=>a+b)/2;
  const extent=bay.boilers?104:30;
  const z0=bay.boilers?10:bay.turbine?9:(bay.geometry[0].outer[0][2]+bay.geometry.at(-1).outer[0][2])/2;
  const P=([x,y,z])=>new T.Vector3(x-mid,z-z0,-y);
  const mesh=(triangles,color,opacity)=>{
    const g=new T.BufferGeometry();
    g.setFromPoints(triangles.flat().map(P));g.computeVertexNormals();
    const material=new T.MeshStandardMaterial({color,side:T.DoubleSide,metalness:.09,roughness:.74,
      transparent:opacity<1,opacity,depthWrite:opacity===1,polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:1});
    return new T.Mesh(g,material);
  };
  function stroke(points,color,opacity=1){
    return new T.Line(new T.BufferGeometry().setFromPoints(points.map(P)),new T.LineBasicMaterial({color,transparent:true,opacity}));
  }
  const point=new T.DirectionalLight(0xfff5e2,2.2);
  point.position.set(-18,30,15);
  scene.add(new T.HemisphereLight(0xdaf3ff,0x778c9b,1.65),point);
  // Draft partitions are zero-thickness surfaces. Their lower and upper
  // edges use the actual D and C deck curves at both endpoints.
  function partitions(group){
    const list=[];
    function add(a,b,id){
      const at=(p,d)=>[...p,deckZ(d,p[0])];
      const p=at(a,'D'),q=at(b,'D'),r=at(b,'C'),s=at(a,'C');
      const face=mesh([[p,q,r],[p,r,s]],0x58cabb,id ? .88 : .35);
      const line=stroke([p,s,r,q,p],id?0xb0fff1:0xffcf89);
      face.userData={deck:'D',partition:id};
      group.add(face,line);
      if(id)list.push({face,line,id});
    }
    for(const w of bay.partition.walls)add(w.start,w.end,w.group);
    const {aft,forward,top,bottom}=bay.partition.values;
    const ring=[[aft,top],[forward,top],[forward,bottom],[aft,bottom],[aft,top]];
    for(let i=1;i<ring.length;i++)add(ring[i-1],ring[i]);
    return list;
  }
  const markers=document.getElementById('markers');
  function makeDeck(g,i){
    const group=new T.Group(),shell=new T.Group(),plate=mesh(g.plates,0x426975,1);
    const rim=stroke(g.outer,0x9bd3d2),cut=stroke(g.opening,0xffbe5b);
    group.add(plate,rim,cut,shell);
    let platform;
    if(bay.boilers&&bay.rows[i].cuts[0].core)cut.visible=false;
    if(g.platform?.length){
      platform=mesh(g.platform,0x3daaff,1);
      platform.material.emissive.set(0x103968);
      platform.userData={deck:g.deck};
      group.add(platform,stroke(g.platformRim,0xb3e5ff));
    }
    const rims=[cut];
    if(bay.boilers){
      for(const ring of g.rings.slice(1)){
        const outline=stroke(ring,0xffbe5b);
        if(bay.rows[i].cuts[0].core)outline.visible=false;
        rims.push(outline);group.add(outline);
      }
    }
    if(bay.boilers){
      for(const c of bay.rows[i].cuts){
        if(!c.core)continue;
        for(const sign of [-1,1])group.add(stroke(c.core.map(x=>[x,c.h*sign,deckZ(g.deck,x)]),0xffc461));
        for(const [x,X] of [[c.x0,c.core[0]],[c.x1,c.core[1]]]){
          const edge=(a,s)=>[a,s*c.h,deckZ(g.deck,a)];
          group.add(stroke([edge(X,-1),edge(x,-1),edge(x,1),edge(X,1)],0x62baff));
          group.add(stroke([edge(X,-1),edge(X,1)],0xffc461));
        }
      }
      if(g.trunks.length)shell.add(mesh(g.trunks,0x409be0,.42));
    }
    if(bay.turbine||bay.boilers){
      shell.add(mesh(g.hull,0x79bac1,.13),mesh(g.ends,0x6dafbe,.21));
      if(g.tank.length)shell.add(mesh(g.tank,0x477a88,1));
      for(const line of g.ribs)shell.add(stroke(line,0x9cdae2,.8));
      if(g.walls.length){
        shell.add(mesh(g.walls,0xe5a443,.5));
        const edges=new T.BufferGeometry().setFromPoints(g.risers.flat().map(P));
        shell.add(new T.LineSegments(edges,new T.LineBasicMaterial({color:0xffbe5b})));
      }
    }else if(g.walls.length){
      shell.add(mesh(g.walls,0xe5a443,.48),mesh(g.ends,0x6dafbe,.21),mesh(g.hull,0x79bac1,.09));
      shell.add(stroke(g.cap,0xffbf67,.65));
      for(const index of [0,(g.outer.length-1)/2-1,(g.outer.length-1)/2,g.outer.length-2]){
        shell.add(stroke([g.outer[index],bay.geometry[i+1].outer[index]],0x89bcc1,.6));
      }
      for(const index of [0,(g.opening.length-1)/2-1,(g.opening.length-1)/2,g.opening.length-2]){
        shell.add(stroke([g.opening[index],g.cap[index]],0xffbd5b,.92));
      }
    }
    scene.add(group);
    const tag=document.createElement('button');
    tag.textContent=g.deck;tag.title=g.deck+' deck';tag.onclick=()=>choose(g.deck);
    markers.append(tag);
    const uv=g.plates.flat().flatMap(([x,y])=>[(x-mid)/extent+.5,y/30+.5]);
    plate.geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    for(const part of [plate,...shell.children])part.userData={deck:g.deck};
    const walls=bay.partition&&g.deck==='D'?partitions(group):[];
    return {g,group,shell,plate,platform,rim,cut,rims,tag,walls};
  }
  const decks=bay.geometry.map(makeDeck);
  // Neighbor is context only. The bulkhead at L belongs to the assembly once.
  const neighbor=new T.Group();
  if(bay.neighbor){
    for(const g of bay.neighbor.geometry){
      neighbor.add(mesh(g.plates,0x6ba4b5,.32),stroke(g.outer,0x85b1c7,.6),stroke(g.opening,0xb9eaff,.9));
      neighbor.add(mesh(g.hull,0x82b0c5,.08),stroke(g.ribs[1],0x85b1c7,.65));
      if(g.tank.length)neighbor.add(mesh(g.tank,0x659aa6,.42));
      if(g.walls.length)neighbor.add(mesh(g.walls,0x92bacc,.28));
    }
    scene.add(neighbor);
  }
  const [lower,upper]=decks.slice(-2);
  const [e,d]=bay.rows.slice(-2);
  const captions=[
    [upper,'Galley floor',()=>[(e.x0+d.x0)/2,0],true],
    [upper,'Open',()=>[(d.x0+d.x1)/2,0]],
    [lower,'Opening on E',()=>[(e.x0+e.x1)/2,0]]
  ].map(([deck,text,location,solid])=>{
    const tag=document.createElement('span');
    tag.className=solid?'comparison solid':'comparison';
    tag.textContent=text;markers.append(tag);
    return {tag,deck,location};
  });
  function rebuild(){
    decks.forEach((d,i)=>{
      scene.remove(d.group);
      d.group.traverse(o=>{o.geometry?.dispose();o.material?.dispose();});
      d.tag.remove();
      // Preserve deck identity for feedback pins and keep the registered texture.
      Object.assign(d,makeDeck(bay.geometry[i],i));
    });
    update(selected,mode);
  }
  const ray=new T.Raycaster();
  let activePair;
  const inRange=x=>!bay.boilers||mode==='all'||(x>=activePair.limits[0]&&x<=activePair.limits[1]);
  let selected,mode,pins=[],down,ink=true;
  const locator=document.getElementById('scene-dot');
  function locate(deck,point){
    locator.hidden=!point;
    if(point)marker(locator,P(point).add(decks.find(d=>d.g.deck===deck).group.position));
  }
  function texture(deck,picture,p){
    const d=decks.find(d=>d.g.deck===deck);
    if(!d)return;
    d.texture?.dispose();
    const canvas=document.createElement('canvas'),k=p.pxPerM;
    canvas.width=extent*k;canvas.height=30*k;
    canvas.getContext('2d').drawImage(picture.canvas,picture.pad+(mid-extent/2-p.x0)*k,picture.pad+(p.yTop-15)*k,extent*k,30*k,0,0,extent*k,30*k);
    d.texture=new T.CanvasTexture(canvas);
    d.texture.colorSpace=T.SRGBColorSpace;
    d.texture.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
    if(selected)update(selected,mode);
  }
  document.getElementById('texture').onclick=e=>{
    ink=!ink;
    e.currentTarget.setAttribute('aria-pressed',String(ink));update(selected,mode);
  };
  const marker=(element,v)=>{
    const p=v.clone().project(camera);
    const x=(p.x+1)*el.clientWidth/2,y=(1-p.y)*el.clientHeight/2;
    element.style.left=x+'px';element.style.top=y+'px';
    return {x,y};
  };
  const target=document.getElementById('scene-target');
  let focus;
  function highlight(point){
    focus=point;
    if(bay.partition&&point){
      const group=bay.partition.walls.filter(w=>w.group===bay.partition.active);
      const bounds=new T.Box3();
      for(const w of group)for(const p of [w.start,w.end]){
        for(const d of ['D','C'])bounds.expandByPoint(P([...p,deckZ(d,p[0])]));
      }
      const next=bounds.getCenter(new T.Vector3());
      camera.position.add(next.clone().sub(controls.target));
      controls.target.copy(next);
      camera.zoom=Math.min(2.25,Math.max(1,27/bounds.getSize(new T.Vector3()).length()));
      camera.updateProjectionMatrix();
      controls.update();
    }
    render();
  }
  function render(){
    renderer.render(scene,camera);
    target.hidden=!focus;
    if(focus)marker(target,P(focus).add(decks.find(d=>d.g.deck===selected).group.position));
    const occupied=[];
    for(const {tag,point,deck} of pins){
      tag.hidden=!deck.group.visible||mode==='compare'||!inRange(point[0]);
      if(!tag.hidden)occupied.push(marker(tag,P(point).add(deck.group.position)));
    }
    for(const {deck,tag,location} of captions){
      tag.hidden=mode!=='compare';
      if(!tag.hidden){
        const [x,y]=location();
        marker(tag,P([x,y,deck.g.opening[0][2]]).add(deck.group.position));
      }
    }
    for(const {g,group,tag} of decks){
      tag.hidden=!group.visible||mode==='all';
      // Attach the deck name to the leftmost corner, whichever way the model faces.
      const left=g.outer.filter(p=>!activePair||inRange(p[0])).map(P).reduce((a,b)=>a.clone().project(camera).x<b.clone().project(camera).x?a:b);
      const {x,y}=marker(tag,left.add(group.position));
      let offset=22;
      while(occupied.some(p=>Math.abs(x-offset-p.x)<34&&Math.abs(y-p.y)<32))offset+=34;
      tag.style.marginLeft=-offset+'px';
    }
  }
  function resize(){
    const w=el.clientWidth,h=el.clientHeight;
    if(!w||!h)return;
    renderer.setSize(w,h,false);
    const width=bay.boilers?(mode==='all'?Math.max(114,49*w/h):Math.max(53,(mode==='apart'?55:41)*w/h)):mode==='both'?Math.max(56,43*w/h):bay.partition?Math.max(33,35*w/h):Math.max(44,(mode==='apart'?42:mode==='compare'?40:34)*w/h);
    camera.left=-width/2;camera.right=width/2;camera.top=width*h/w/2;camera.bottom=-camera.top;
    camera.updateProjectionMatrix();render();
  }
  function reset(){
    controls.target.set(0,0,0);
    camera.position.set(-31,32,50);
    if(bay.boilers){
      activePair=bay.boilers.group;
      const [a,b]=activePair.limits;
      if(mode!=='all')controls.target.x=(a+b)/2-mid;
      camera.position.copy(controls.target).add(new T.Vector3(mode==='all'?-9:-22,31,56));
    }else if(mode==='both'){
      controls.target.x=(bay.neighbor.rows[0].ends[1]-bay.rows[0].ends[1])/2;
      camera.position.set(controls.target.x-17,27,55);
    }else if(bay.partition){
      controls.target.copy(P([94.5,0,deckZ('D',94.5)+1]));
      camera.position.copy(controls.target).add(mode==='top'?new T.Vector3(0,55,.01):new T.Vector3(-27,49,34));
    }
    camera.zoom=1;controls.update();resize();
  }
  function update(deck,style){
    const reframe=bay.boilers?activePair!==bay.boilers.group||(mode==='all')!==(style==='all'):(mode==='both')!==(style==='both');
    if(bay.boilers){
      activePair=bay.boilers.group;
      const [a,b]=activePair.limits;
      renderer.clippingPlanes=style==='all'?[]:[
        new T.Plane(new T.Vector3(1,0,0),mid-a+.001),
        new T.Plane(new T.Vector3(-1,0,0),b-mid+.001)
      ];
    }
    selected=deck;mode=style;
    neighbor.visible=mode==='both';
    decks.forEach(({g,group,shell,plate,rim,cut,tag,walls},i)=>{
      for(const {face,line,id} of walls){
        const on=id===bay.partition.active;
        face.material.color.set(on?0xffb338:0x47d1c3);
        face.material.emissive.set(on?0x7d3504:0x093932);
        face.material.opacity=on ? .96 : .76;
        line.material.color.set(on?0xffda90:0x9bfffa);
      }
      const active=selected===g.deck;
      const compare=mode==='compare';
      group.visible=bay.partition?active:compare?(g===upper.g||g===lower.g):mode!=='solo'||active;
      group.position.y=compare?(g===upper.g?9:-9)-(g.outer[0][2]-z0):
        mode==='apart'?(i-(decks.length-1)/2)*4:0;
      shell.visible=mode==='joined'||mode==='both'||mode==='all';
      const mat=plate.material;
      mat.map=ink?decks[i].texture??null:null;
      mat.color.set(bay.partition?0x9eafb3:active||compare?0x72edc4:0x668799);
      const above=!compare&&i>decks.findIndex(d=>d.g.deck===deck);
      mat.transparent=above;mat.depthWrite=!above;
      mat.opacity=above?(shell.visible?.2:.48):1;
      mat.needsUpdate=true;
      rim.material.color.set(active?0xbbfff0:0x9dbec3);
      cut.material.color.set(active?0xffcd74:0xf8af55);
      if(bay.boilers)decks[i].rims.forEach((line,j)=>{
        line.material.color.set(bay.rows[i].cuts[j].n===activePair.n?0xffbc51:0x82b4c2);
      });
      tag.setAttribute('aria-pressed',String(active));
    });
    if(reframe)reset();else resize();
  }
  function annotate(notes,jump){
    pins.forEach(p=>p.tag.remove());pins=[];
    notes.forEach((n,i)=>{
      if(!n.point)return;
      const tag=document.createElement('button');tag.className='pin';
      tag.textContent=String(i+1);tag.title=n.text;tag.onclick=()=>jump(i);
      markers.append(tag);
      pins.push({tag,point:n.point,deck:decks.find(d=>d.g.deck===n.deck)});
    });
    render();
  }
  renderer.domElement.addEventListener('pointerdown',e=>{down=[e.clientX,e.clientY];});
  function pick(e,click){
    if(!click && e.buttons)return;
    const r=el.getBoundingClientRect();
    ray.setFromCamera({x:2*(e.clientX-r.left)/r.width-1,y:1-2*(e.clientY-r.top)/r.height},camera);
    const pin=click&&document.body.classList.contains('pinning');
    const surfaces=decks.filter(d=>d.group.visible).flatMap(d=>bay.partition?
      [d.plate,...d.walls.map(w=>w.face)]:pin&&d.shell.visible?
      [d.plate,...d.shell.children.filter(c=>c.isMesh)]:[d.plate]);
    for(const d of decks)if(d.group.visible&&d.platform)surfaces.push(d.platform);
    const picked=ray.intersectObjects(surfaces,false).find(p=>inRange(p.point.x+mid));
    if(!picked){
      if(!click)hover(null,null);
      if(pin)document.getElementById('prompt').textContent='Click a deck surface or pin the open space on the plan · Esc cancels';
      return;
    }
    if(click&&!pin&&picked.object.userData.partition){
      pickWall(picked.object.userData.partition);return;
    }
    const p=picked.point.sub(decks.find(d=>d.g.deck===picked.object.userData.deck).group.position);
    (click?hit:hover)(picked.object.userData.deck,[p.x+mid,-p.z,p.y+z0]);
  }
  renderer.domElement.addEventListener('pointermove',e=>pick(e,false));
  renderer.domElement.addEventListener('pointerleave',()=>hover(null,null));
  renderer.domElement.addEventListener('pointerup',e=>{
    if(down&&Math.hypot(e.clientX-down[0],e.clientY-down[1])<5)pick(e,true);
    down=null;
  });
  controls.addEventListener('change',render);
  new ResizeObserver(resize).observe(el);
  reset();
  return {update,rebuild,highlight,reset,annotate,texture,locate};
}