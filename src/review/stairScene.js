import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {plate,pieces,rails,uphill} from '../ship/stairMesh.js';
import {rect,label} from '../ship/stairAnchors.js';
import {deckZ} from '../ship/hull.js';

export function stairScene(el,select,locate){
  const renderer=new T.WebGLRenderer({antialias:true,alpha:true});
  renderer.setPixelRatio(Math.min(2,devicePixelRatio));
  el.prepend(renderer.domElement);
  const scene=new T.Scene(),cam=new T.OrthographicCamera(-5,5,5,-5,.01,180);
  cam.up.set(0,0,1);
  const orbit=new OrbitControls(cam,renderer.domElement);
  const light=new T.DirectionalLight(0xfff0da,2.15);
  light.position.set(-5,-4,10);
  const rim=new T.DirectionalLight(0x9aefff,1.5);
  rim.position.set(7,4,5);
  scene.add(light,rim,new T.HemisphereLight(0xfff5e6,0x8798af,1.7));
  const objects=new T.Group(),ray=new T.Raycaster();
  scene.add(objects);
  const tags=el.querySelector('#markers'),dot=el.querySelector('#scene-dot');
  let center,unit,rise,options,span=11,markers=[],spot,down;
  function render(){
    renderer.render(scene,cam);
    function position(node,p){
      const q=new T.Vector3(...p).project(cam);
      node.style.left=(q.x+1)*50+'%';node.style.top=(1-q.y)*50+'%';
    }
    for(const [node,p] of markers)position(node,p);
    dot.hidden=!spot;if(spot)position(dot,spot);
  }
  orbit.addEventListener('change',render);
  function size(){
    const w=el.clientWidth,h=el.clientHeight;
    if(!w||!h)return;
    const width=Math.max(span*w/h,options?.stack?11:12);
    renderer.setSize(w,h,false);
    Object.assign(cam,{left:-width/2,right:width/2,top:width*h/w/2,bottom:-width*h/w/2});
    cam.updateProjectionMatrix();render();
  }
  new ResizeObserver(size).observe(el);
  function reset(view){
    // Look into the after switchback from the bow so the landing
    // cannot hide the lower starboard flight.
    const from=unit.grand?[-1.55,-.82]:unit.aft?[.78,-1.4]:[-1.12,-1.3];
    const direction=view==='top'?[0,-.001,1]:view==='side'?[0,-1,.001]:
      [...from,options.stack?.59:unit.aft&&!unit.grand?1.95:1.44];
    orbit.target.copy(center);cam.position.copy(center).addScaledVector(new T.Vector3(...direction),28);
    cam.zoom=1;orbit.update();size();
  }
  function add(geo,color,meta={},opacity=1,flat=false){
    const material=flat?new T.MeshBasicMaterial({color}):new T.MeshStandardMaterial({color,roughness:.72,side:T.DoubleSide});
    if(opacity<1)Object.assign(material,{transparent:true,opacity,depthWrite:false});
    const obj=new T.Mesh(geo,material);
    obj.userData=meta;objects.add(obj);return obj;
  }
  function outline(geo,color){
    objects.add(new T.LineSegments(new T.EdgesGeometry(geo,25),new T.LineBasicMaterial({color,transparent:true,opacity:.53})));
  }
  function marker(name,p,r){
    const el=document.createElement('button');
    el.textContent=name;el.onclick=()=>select(r,null);
    tags.append(el);markers.push([el,p]);
  }
  function update(u,r,o,home=false){
    for(const m of objects.children){m.geometry.dispose();m.material.dispose();}
    objects.clear();markers=[];tags.replaceChildren();spot=null;
    unit=u;rise=r;options=o;
    const {lift,edge,foot,end,grand}=u;
    const rows=o.stack?u.rises:[r];
    const low=rows.at(-1).bottom,high=rows[0].topZ;
    const prev=center;
    center=new T.Vector3((foot+end)/2+(grand&&!u.aft ? .48 : 0),0,(low+high)/2);
    span=o.stack?(u.aft?(grand?11:16):22):9.6;
    const [a,b]=lift?.x??[foot,end],w=lift?.halfBreadth;
    if(lift&&o.lift&&(!grand||!r.lower||o.stack)){
      const geo=plate(rect(a,-w,b,w),high,grand?Math.max(low,deckZ('E',a)):low);
      add(geo,0x5fa3d6,{lift:true},.15);outline(geo,0x80ceff);
      if(grand)for(const y of [-w/3,w/3]){
        const glass=plate(rect(a,y,b,y+.015),high,Math.max(low,deckZ('E',a)));
        add(glass,0x5893aa,{lift:true},.22);outline(glass,0x6ea5be);
      }
    }
    if(u.aft&&!grand&&o.decks&&rows.at(-1).d>'C'){
      const wall=plate(rect(u.wall-.04,-u.hatchHalfWidth,u.wall,u.hatchHalfWidth),Math.min(high,deckZ('C',u.wall)),low);
      add(wall,0xb274b4,{wall:true},.25);outline(wall,0xde99d9);
    }else if(!u.aft&&!grand&&o.decks&&low<deckZ('D',u.wall)){
      const wall=plate(rect(u.wall,-edge-.4,u.wall+.04,edge+.4),Math.min(high,deckZ('D',u.wall)),low);
      add(wall,0xb274b4,{wall:true},.25);outline(wall,0xde99d9);
    }
    const shown=new Set();
    for(const row of rows){
      const current=r.id===row.id;
      const alpha=current?1:.36;
      const meta=f=>({row,f});
      const fade=f=>o.focus&&current&&o.focus!==(f?.name??'Landing');
      for(const {polygon,z,base,flight:f,front} of pieces(row)){
        const mesh=plate(polygon,z,base);
        const dim=fade(f);
        add(mesh,!f?0x43af99:f.first?0xc78247:0xf1b968,meta(f),dim?.12:alpha);
        if(!dim&&current)outline(mesh,0x50392a);
        if(front&&current&&!dim){
          const edge=new T.BufferGeometry().setFromPoints(front.map(([x,y])=>new T.Vector3(x,y,z+.006)));
          objects.add(new T.Line(edge,new T.LineBasicMaterial({color:0xffdc8c})));
        }
      }
      if(o.rails)rails(row,(g,f,post)=>add(g,post?0x405661:0xffd58a,meta(f),fade(f)?.1:alpha));
      if(current&&o.arrows)for(const f of row.flights)if(!fade(f)){
        for(const g of uphill(f))add(g,f.first?0x91ffef:0xffffff,meta(f),1,true);
      }
      for(const d of [row.d,row.top]){
        if(shown.has(d))continue;
        shown.add(d);
        const y=edge+.86;
        const z=deckZ(d,foot);
        const start=grand&&d>='E'&&d!=='boat'?u.rises[4].foot:foot;
        const ext=grand?b:end;
        if(o.decks){
          // Local landing aprons. Keep the lift and the entire stairwell open.
          const cuts=[rect(start-1.22,-y,start,y),rect(start,edge,ext,y),rect(start,-y,ext,-edge),rect(ext,-y,ext+.58,y)];
          if(u.aft&&!grand&&d!=='B')cuts.shift();
          if(grand&&d==='F')cuts.push(rect(u.turn,-edge,end,-u.base.cross));
          // Close the spandrels between the curved first nosing and
          // the straight deck edge on each side of the centre line.
          const fan=u.rises.find(t=>t.d===d&&t.v.curve);
          if(fan){
            const f=fan.flights.find(t=>t.name==='Centre');
            const arc=f.first?f.treads[0].front:f.treads.at(-1).back;
            for(const points of [arc.slice(0,9),arc.slice(8).reverse()]){
              cuts.push([...points,[start,points[0][1]]]);
            }
          }
          for(const cut of cuts){
            const geo=plate(cut,0,-.09),p=geo.getAttribute('position');
            for(let i=0;i<p.count;i++)p.setZ(i,deckZ(d,p.getX(i))+p.getZ(i));
            geo.computeVertexNormals();
            add(geo,0x47727c,{row},o.stack?.12:d===row.top?.19:.45);outline(geo,0x64949c);
          }
        }
        if(current||o.stack)marker(label(d),[start-1.22,edge+.42,z],u.rises.find(t=>t.d===d)??u.rises[0]);
      }
    }
    if(home||!prev)reset();
    else{
      const delta=center.clone().sub(prev);orbit.target.add(delta);cam.position.add(delta);orbit.update();size();
    }
  }
  function hit(e){
    const r=el.getBoundingClientRect();
    ray.setFromCamera({x:2*(e.clientX-r.left)/r.width-1,y:1-2*(e.clientY-r.top)/r.height},cam);
    const hits=ray.intersectObjects(objects.children,false).filter(h=>h.object.isMesh);
    return hits.find(h=>h.object.userData.row)??hits[0];
  }
  const canvas=renderer.domElement;
  canvas.onpointerdown=e=>{down=[e.clientX,e.clientY];};
  canvas.onpointermove=e=>{if(!e.buttons)locate(hit(e)?.point.toArray());};
  canvas.onpointerleave=()=>locate();
  canvas.onclick=e=>{
    if(!down||Math.hypot(e.clientX-down[0],e.clientY-down[1])>4)return;
    const h=hit(e);if(!h)return;
    const {row,f}=h.object.userData;
    select(row??rise,f?.name,h.point.toArray());
  };
  return {reset,update,locate(p){spot=p;render();}};
}
