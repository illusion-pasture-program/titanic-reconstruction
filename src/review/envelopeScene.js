import {sectionAt} from '../ship/shipSections.js';
import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {levels} from '../ship/envelope.js';
import {currentFrame,mPanels,liveRoom} from '../../alignment/published-electric.mjs';
import {SHIP} from '../ship/shipDef.js';
import {deckZ,halfBreadth,hullTop,X_STERN,X_BOW,keelZ} from '../ship/hull.js';
import {tankTopZ,bulkheadX,bulkheadTop} from '../ship/structures.js';
const $=id=>document.getElementById(id);
const V=([x,y,z])=>new T.Vector3(x,z,-y);
const range=(a,b,n)=>Array.from({length:n+1},(_,i)=>a+(b-a)*i/n);
const pairs=a=>a.slice(1).map((b,i)=>[a[i],b]);
const sides=ring=>pairs([...ring,ring[0]]);
const name=d=>({tankTop:'Tank top',lowerOrlop:'Lower orlop',orlop:'Orlop',boat:'Boat deck'})[d]??d+' deck';
const ink=0xffaa4e,light=0x9ff3e1;
const trim=(q,i)=>q.map(([x,y,z])=>[x,y,z+i]);

export function explore(step,r){
  const dialog=$('build'),canvas=$('compiled');
  const renderer=new T.WebGLRenderer({canvas,antialias:true});
  renderer.setClearColor(0x081921);renderer.setPixelRatio(Math.min(devicePixelRatio,2));
  const cam=new T.OrthographicCamera(-1,1,1,-1,.01,1200);
  const controls=new OrbitControls(cam,canvas),scene=new T.Scene(),paper=new T.Group();
  scene.add(paper,new T.HemisphereLight(0xf6fcff,0x5984a7,1.75));
  const sun=new T.DirectionalLight(0xfff3df,1.8);sun.position.set(-12,28,14);scene.add(sun);
  const render=()=>renderer.render(scene,cam);
  const [home,x,y,width]=step.focus;
  let slicing=step.id==='section';
  let level=slicing?'boat':home,whole=false,mode='angle',walls=true,showSpans=true,spread=false,only=false;
  const bar=document.createElement('div');bar.className='bar';bar.style.gap='6px';
  const select=document.createElement('select');select.setAttribute('aria-label','Highest deck');
  for(const d of levels.slice().reverse())select.add(new Option(name(d),d));
  const make=(title,fn)=>{
    const button=document.createElement('button');button.textContent=title;button.style.padding='7px 9px';button.onclick=fn;bar.append(button);return button;
  };
  bar.append(select);
  const single=make('Isolate deck',()=>{only=!only;spread=false;build();});
  const separate=make('Spread decks',()=>{spread=!spread;only=false;build();});
  const shell=make('Walls & hull',()=>{walls=!walls;build(false);});
  const spans=make('Connections',()=>{showSpans=!showSpans;build(false);});
  const cutButton=make('Cutaway',()=>{
    slicing=!slicing;whole=only=spread=false;mode='angle';level=slicing?'boat':home;build();
  });
  make('Side',()=>pose('side'));
  $('caption').after(bar);$('caption').parentElement.style.flexWrap='wrap';
  $('old').textContent='This area';$('new').textContent='Whole ship';$('plan').textContent='Top';$('iso').textContent='Angled';
  $('old').onclick=()=>{slicing=false;whole=false;level=home;spread=false;only=false;mode='angle';build();};
  $('new').onclick=()=>{slicing=false;whole=true;level='boat';mode='angle';only=false;build();};
  $('plan').onclick=()=>pose('top');$('iso').onclick=()=>pose('angle');
  $('doorSwing').hidden=true;
  const index=d=>levels.indexOf(d);
  function faces(quads,color,opacity=1){
    if(!quads.length)return;
    const geo=new T.BufferGeometry().setFromPoints(quads.flatMap(([a,b,c,d])=>(d?[a,b,c,c,d,a]:[a,b,c]).map(V)));
    geo.computeVertexNormals();
    paper.add(new T.Mesh(geo,new T.MeshStandardMaterial({color,roughness:.88,side:T.DoubleSide,
      opacity,transparent:opacity<1,depthWrite:opacity===1,polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:1})));
  }
  function lines(paths,color,opacity=1){
    const pts=paths.flatMap(path=>pairs(path).flat().map(V));
    if(!pts.length)return;
    paper.add(new T.LineSegments(new T.BufferGeometry().setFromPoints(pts),
      new T.LineBasicMaterial({color,transparent:opacity<1,opacity})));
  }
  function clear(){
    for(const o of paper.children){o.geometry.dispose();o.material.dispose();}
    paper.clear();
  }
  const delta=d=>spread?index(d)*3.2:0;
  const active=d=>index(d)<=index(level)&&(!only||d===level);
  function build(reset=true){
    clear();select.value=level;
    if(spread||only)slicing=false;
    cutButton.classList.toggle('active',slicing);
    renderer.clippingPlanes=slicing?[new T.Plane(new T.Vector3(1,0,0),-x+.001),new T.Plane(new T.Vector3(-1,0,0),x+16)]:[];
    $('caption').textContent=(whole?'Ship':step.title)+(r.published?' · Published':' · Trial');
    for(const [btn,on] of [[single,only],[separate,spread],[shell,walls],[spans,showSpans&&!spread&&!only],[$('old'),!whole],[$('new'),whole]])btn.classList.toggle('active',on);
    const upper=index(level),at=delta(level);
    for(const [i,f] of r.model.floors.entries()){
      if(!active(f.d)||!whole&&!slicing&&i<upper-2)continue;
      const offset=delta(f.d),main=i===upper;
      const base=main?0x448b91:[0x27495e,0x36576c,0x456e7e][i%3];
      faces(f.faces.map(q=>trim(q,offset)),base);
      faces([...f.changes,...f.joints].map(q=>trim(q,offset)),0xd69c57);
      lines(f.edges.map(e=>trim([...e.points,e.points[0]],offset+.01)),main?light:0x90b0c3,.9);
      const rims=[],focus=[],curbs=[],accent=[];
      for(const c of f.holes){
        const path=c.outline.map(([u,v])=>[u,v,offset+f.strips.find(t=>u>=t.a-1e-6&&u<=t.b+1e-6).z(u,v)+.02]);
        const highlight=main&&(whole?c.trial:f.d===home&&(
          step.id==='apron'?c.r:({wall:'No. 2 hatch',gallery:'Gallery air space',seam:'engine casing'})[step.id]===c.name));
        (highlight?focus:rims).push([...path,path[0]]);
        for(const [a,b] of sides(path))(highlight?accent:curbs).push([a,b,...trim([b,a],highlight?-.34:-.14)]);
      }
      if(!whole&&main&&home===level&&step.group>0&&step.id!=='frontage'){
        for(const e of f.edges)for(const [a,b] of sides(trim(e.points,offset+.02))){
          if(Math.abs((a[0]+b[0])/2-x)<width*.52)accent.push([a,b,...trim([b,a],-.38)]);
        }
      }
      faces(curbs,0x1f3d4a);faces(accent,ink);
      lines(rims,0xd1e2eb);lines(focus,ink);
    }
    spans.disabled=spread||only;
    if(showSpans&&!spread&&!only){
      const solid=[],trunks=[],guides=[],platform=[];
      for(const s of r.spans){
        if(!active(s.to)||!whole&&!slicing&&index(s.from)<upper-2)continue;
        if(s.kind==='machinery'||s.kind==='well'){
          solid.push(...s.walls);trunks.push(...s.trunks);
          if(s.platformRim?.length)platform.push(s.platformRim);
        }else{
          const stride=s.kind==='shaft'?12:1;
          for(let i=0;i<s.walls.length;i+=stride)guides.push([s.walls[i][0],s.walls[i][3]]);
        }
      }
      faces(solid,0x5bc8b6,.58);faces(trunks,0x8cb6fe,.47);
      lines(guides,0x8ed6ff,.84);lines(platform,0xffbf70);
    }
    if(walls){
      for(const {d,top,ring} of r.model.walls){
        if(!active(d))continue;
        const up=ring.map(([x,y])=>[x,y,deckZ(top,x)+delta(d)]);
        const bottom=ring.map(([x,y])=>[x,y,deckZ(d,x)+delta(d)]);
        faces(up.map((p,i)=>[bottom[i],bottom[(i+1)%up.length],up[(i+1)%up.length],p]),!whole&&step.id==='frontage'&&d===home?ink:0xd4dbd7,.82);
        lines([[...up,up[0]]],0xffdc9a);
      }
      if(!only&&!spread){
        const shellFaces=[],frames=[];
        const topAt=u=>Math.min(hullTop(u),level==='tankTop'?tankTopZ(u)??0:
          level==='orlop'||level==='lowerOrlop'?currentFrame.level(level==='orlop'?'orlop':'lower orlop',u)??0:deckZ(level,u));
        for(const b of SHIP.bulkheads){
          const a=tankTopZ(b.x),h=Math.min(topAt(b.x),bulkheadTop(b));
          if(h<=a)continue;
          const heights=range(a,h,28);
          const door=r.passage.openings.find(o=>Math.abs(b.x-o.x)<1e-5);
          if(door)heights.push(...[door.top,r.passage.floor].filter(z=>z>a&&z<h));
          const step=SHIP.bulkheadSteps[b.id];
          if(step){
            const z=deckZ(step.from,b.x)-.05;
            if(a<z&&z<h)heights.push(z-1e-6,z);
          }
          heights.sort((a,b)=>a-b);
          if(b.id==='M'){frames.push(...mPanels(liveRoom,heights).filter(q=>q.every(p=>p[2]<=h+1e-6)));continue;}
          const path=heights.map(z=>{const u=bulkheadX(b,z),w=halfBreadth(u,z);return [[u,-w,z],[u,w,z]];});
          for(const [[p,q],[s,t]] of pairs(path)){
            if(door&&p[2]>=r.passage.floor&&s[2]<=door.top){
              const edge=([u,,z],sign)=>[u,sign*door.half,z];
              frames.push([p,edge(p,-1),edge(s,-1),s],[edge(p,1),q,t,edge(s,1)]);
            }else frames.push([p,q,t,s]);
          }
        }
        faces(frames,0x82cbe1,.29);
        if((whole||slicing)&&upper>=index('G')){
          for(const sign of [-1,1]){
            const sections=range(X_STERN,X_BOW,540).map(u=>range(keelZ(u),topAt(u),24).map(z=>[u,sign*halfBreadth(u,z),z]));
            for(const [a,b] of pairs(sections))for(let j=1;j<a.length;j++)if(a[j][1]||b[j][1]||a[j-1][1]||b[j-1][1])shellFaces.push([a[j-1],a[j],b[j],b[j-1]]);
          }
          faces(shellFaces,0x76a7c6,.18);
        }
      }
    }
    if(!spread&&!only){
      const land=[],steps=[],noses=[];
      function tread({polygon,z}){
        const p=polygon.map(([x,y])=>[x,y,z]);
        for(const tri of T.ShapeUtils.triangulateShape(p.map(([x,y])=>new T.Vector2(x,y)),[])){
          steps.push(tri.map(i=>p[i]));
        }
        noses.push([...p,p[0]]);
      }
      for(const c of r.climbs)if(active(c.to)&&(whole||slicing||index(c.from)>=upper-2)){
        if(c.landing)land.push(c.landing.map(p=>[...p,c.z]));
        for(const f of c.flights)f.treads.forEach(tread);
      }
      if(upper>0&&(whole||slicing||upper<=2)){
        const {run,floor,roof,entry,D,a,w,h}=r.passage;
        const section=(l,u,b,z)=>[[l,-b,z],[u,-b,z],[u,b,z],[l,b,z]];
        faces([section(entry,D,h,floor),section(D,a,w,floor),section(a,run[5][0],-run[4][1],floor)],0x849caa);
        if(walls){
          faces([section(entry,D,h,roof),section(D,a,w,roof)],0xbadcd9,.48);
          faces(pairs(run).map(([a,b])=>[[...a,floor],[...b,floor],[...b,roof],[...a,roof]]),0x7db4ca,.3);
        }
      }
      if(active('D')&&(whole||slicing||upper<=index('D')+2))r.passage.exits.forEach(tread);
      for(const shaft of r.spirals){
        const u=shaft[0].polygon[0][0];
        if(!whole&&!slicing&&upper>index('D')+2)continue;
        const strip=r.model.floors[upper].strips.find(t=>t.a<=u&&t.b>=u);
        if(strip||upper>index('C'))shaft.filter(q=>!strip||q.z<=strip.z(u)+.001).forEach(tread);
      }
      faces(land,0xe7ae63);faces(steps,0xe9ba78);lines(noses,0x7b5733);
    }
    const f=r.model.floors[upper];
    $('meaning').textContent=name(level)+' · '+f.holes.length+' opening contours. '+(spread?'Display spacing adds 3.2 m per level. ':only?'One floor shown. ':'')+
      'Orange marks the proposal. Gold shows steps. Teal walls enclose machinery. Blue lines show shaft limits. Q / A changes level.';
    if(slicing){
      const path=sectionAt(r,x).segments;
      const lift=q=>q.pts.map(([y,z])=>[x,y,z]);
      lines(path.filter(q=>q.kind==='floor'&&active(q.name)&&q.name!==home).map(lift),0xc2fffb);
      lines(path.filter(q=>q.kind==='floor'&&active(q.name)&&q.name===home).map(lift),ink);
      $('meaning').textContent='Cut at '+x.toFixed(2)+' m from AP · Looking forward through 16 m. Orange shows '+name(home)+'. Q / A changes the highest visible level.';
    }
    if(reset)pose(mode);else render();
  }
  function pose(next){
    mode=next;
    const z=level==='tankTop'?1.6:level==='orlop'||level==='lowerOrlop'?6:deckZ(level,x);
    const center=slicing?[x+5,0,z*.50]:whole?[126,0,(z+delta(level))*(only?.98:.53)]:[x,y,z+delta(level)-(only||mode==='top'?0:2)];
    controls.target.copy(V(center));
    cam.position.copy(controls.target).add(mode==='top'?new T.Vector3(0,430,.0001):
      mode==='side'?new T.Vector3(0,0,430):slicing?new T.Vector3(-407,145,155):whole?new T.Vector3(-157,179,385):new T.Vector3(-150,325,277));
    cam.zoom=1;controls.update();resize();
  }
  function resize(){
    const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;
    renderer.setSize(w,h,false);
    const full=slicing?49:whole?283:width*1.38;
    const a=Math.max(full*h/w,slicing?39:whole?(spread?104:73):width*.94)/2;
    cam.top=a;cam.bottom=-a;cam.left=-a*w/h;cam.right=a*w/h;
    cam.updateProjectionMatrix();render();
  }
  select.onchange=()=>{level=select.value;build();};
  const change=e=>{
    if(!['q','a'].includes(e.key.toLowerCase()))return;
    const i=index(level)+(e.key.toLowerCase()==='q'?1:-1);
    if(levels[i]){level=levels[i];build();}
  };
  dialog.showModal();build();controls.addEventListener('change',render);
  dialog.addEventListener('keydown',change);
  const observer=new ResizeObserver(resize);observer.observe(canvas);
  dialog.onclose=()=>{clear();bar.remove();observer.disconnect();controls.dispose();renderer.dispose();dialog.removeEventListener('keydown',change);};
}