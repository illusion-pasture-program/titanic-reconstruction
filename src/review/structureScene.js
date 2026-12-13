import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {structureParts,materials} from '../ship/structureMesh.js';
import {level,profiles} from '../ship/structureReviews.js';
import {selected} from './structurePaper.js';

export function structureScene(el,on){
  const renderer=new T.WebGLRenderer({antialias:true,alpha:true});
  renderer.setPixelRatio(Math.min(devicePixelRatio,2));
  el.prepend(renderer.domElement);
  const scene=new T.Scene(),cam=new T.OrthographicCamera(-5,5,5,-5,.01,260);
  cam.up.set(0,0,1);
  const orbit=new OrbitControls(cam,renderer.domElement);
  const sun=new T.DirectionalLight(0xfff1d4,2.1);
  sun.position.set(-2,-5,8);
  const rim=new T.DirectionalLight(0xc4efff,1.5);rim.position.set(4,7,4);
  const objects=new T.Group(),ray=new T.Raycaster();
  scene.add(objects,sun,rim,new T.HemisphereLight(0xfff7e8,0x72879a,1.7));
  const tags=el.querySelector('#markers'),dot=el.querySelector('#scene-dot');
  let markers=[],spot,span=[10,10],down,last,parts=[],clips=[];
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
    const width=Math.max(span[0],span[1]*w/h);
    renderer.setSize(w,h,false);
    Object.assign(cam,{left:-width/2,right:width/2,top:width*h/w/2,bottom:-width*h/w/2});
    cam.updateProjectionMatrix();render();
  }
  new ResizeObserver(size).observe(el);
  function geometry(u){
    for(const m of objects.children){m.geometry.dispose();m.material.dispose();}
    objects.clear();parts=[];
    structureParts(u,(g,kind,key,d)=>{
      const [color,alpha]=materials[kind];
      const mat=new T.MeshStandardMaterial({color,side:T.DoubleSide,roughness:.74,transparent:alpha<1,opacity:alpha,depthWrite:alpha>.9});
      const mesh=new T.Mesh(g,mat);
      mesh.userData={kind,key,d};objects.add(mesh);
      let line;
      if(!['arrow','rail','hull'].includes(kind)){
        line=new T.LineSegments(new T.EdgesGeometry(g,18),new T.LineBasicMaterial({color,transparent:true,opacity:.74}));
        objects.add(line);
      }
      parts.push({kind,key,d,mesh,line});
    },true);
  }
  // A transverse view looks directly along the plating. Clipping alone
  // leaves the edges of thin walls invisible. Intersect each visible
  // triangle with the station and trace its actual cut on the section.
  let sectionX=null;
  const cuts=new T.Group();scene.add(cuts);
  function sectionAt(x){
    sectionX=x;
    for(const c of cuts.children){c.geometry.dispose();c.material.dispose();}
    cuts.clear();
    if(x===null)return;
    const byKind={};
    for(const {mesh,kind} of parts){
      if(!mesh.visible||kind==='station'||kind==='arrow')continue;
      const {index,attributes:{position:p}}=mesh.geometry;
      const at=i=>new T.Vector3().fromBufferAttribute(p,index?index.getX(i):i);
      const lines=byKind[kind]??=[];
      for(let i=0;i<(index?.count??p.count);i+=3){
        const tri=[at(i),at(i+1),at(i+2)],hit=[];
        for(let j=0;j<3;j++){
          const a=tri[j],b=tri[(j+1)%3];
          if((a.x<=x)!==(b.x<=x))hit.push(a.clone().lerp(b,(x-a.x)/(b.x-a.x)));
        }
        if(hit.length===2)lines.push(...hit);
      }
    }
    for(const [kind,pts] of Object.entries(byKind)){
      if(!pts.length)continue;
      const cut=new T.LineSegments(new T.BufferGeometry().setFromPoints(pts),
        new T.LineBasicMaterial({color:materials[kind][0],depthTest:false,transparent:true}));
      cut.renderOrder=4;cuts.add(cut);
    }
  }
  function update(u,row,o,home){
    if(last!==u){last=u;geometry(u);}
    tags.replaceChildren();markers=[];spot=null;
    const section=o.camera==='section',long=o.camera==='side',top=o.camera==='top';
    const rows=selected(u,row,o),tunnel=u.kind==='tunnels',stairs=u.kind==='stairs';
    const keys=new Set(rows.map(q=>q.key)),plan=!profiles.includes(o.sheet);
    const active=level(o.sheet),local=!o.whole&&plan&&o.follow;
    const bounds=new T.Box3();
    const layer={rail:'rails',arrow:'arrows',wall:'walls',jamb:'walls',deck:'decks',roof:'roof',hull:'hull',station:'stations'};
    for(const {kind,key,d,mesh,line} of parts){
      const include=tunnel||!key||keys.has(key);
      mesh.visible=include&&(!layer[kind]||o[layer[kind]])&&(!local||stairs||tunnel||!key||d===active||active==='orlop'&&d==='G'&&!u.cuts.some(c=>c.key===key&&c.d===active));
      if(line)line.visible=mesh.visible;
      if(mesh.visible&&!['hull','station','arrow'].includes(kind))bounds.expandByObject(mesh);
    }
    const center=bounds.getCenter(new T.Vector3()),dims=bounds.getSize(new T.Vector3());
    if(tunnel&&!o.whole&&row.id==='end'){
      center.x=u.values.fan.x;dims.set(10,7,7);
    }
    if(section&&u.kind==='cargo'){
      const focus=rows.find(q=>q.key===row.id)??rows[0];
      if(focus)center.x=(focus.a+focus.b)/2;
    }
    if(tunnel&&section)center.x=row.id==='end'?u.values.fan.x:u.divisions[0][1][0];
    if(section&&o.hull&&!tunnel&&!o.focus){
      const shell=parts.find(p=>p.kind==='hull');
      if(shell){
        const outer=new T.Box3();
        for(const p of parts)if(p.kind==='hull')outer.expandByObject(p.mesh);
        dims.y=outer.getSize(new T.Vector3()).y;center.y=0;
      }
    }
    sectionAt(section?center.x+.001:null);
    clips=[];
    const clip=(normal,v)=>clips.push(new T.Plane(new T.Vector3(...normal),v));
    if(section){clip([1,0,0],.26-center.x);clip([-1,0,0],center.x+.26);}
    if(long&&!stairs&&!tunnel)clip([0,1,0],-center.y);
    renderer.clippingPlanes=clips;
    if(home){
      const dir=section?[-1,0,.0001]:long?[0,-1,.0001]:top?[0,-.0001,1]:
        tunnel?[.46,-1,.85]:stairs?[u.id==='aft-third'?-1:1,-.76,1.1]:[-.95,-1,.74];
      const {x,y,z}=dims;
      span=section?[y+2,z+2]:top?[x+2,y+2]:long?[x+2,z+2]:
        [Math.hypot(x,y)+2,Math.hypot(x,y)*.58+z+2];
      orbit.target.copy(center);cam.position.copy(center).addScaledVector(new T.Vector3(...dir).normalize(),80);
      cam.zoom=1;orbit.update();
    }
    if((!top&&!tunnel&&!o.whole)||(section&&u.kind==='wings')){
      const seen=new Set();
      for(const q of rows){
        if(seen.has(q.d)||(!meshVisible(q)))continue;
        seen.add(q.d);
        const node=document.createElement('button');node.textContent=q.d==='lowerOrlop'?'Lower':q.d;
        node.onclick=()=>on.select(q.d);tags.append(node);markers.push([node,section?[center.x,0,q.z]:[q.a-.45,q.lo,q.z]]);
      }
    }
    function meshVisible(q){return parts.some(p=>p.key===q.key&&p.d===q.d&&p.mesh.visible);}
    size();
  }
  function hit(e){
    const r=renderer.domElement.getBoundingClientRect();
    ray.setFromCamera({x:2*(e.clientX-r.left)/r.width-1,y:1-2*(e.clientY-r.top)/r.height},cam);
    const hits=ray.intersectObjects(parts.filter(p=>p.mesh.visible).map(p=>p.mesh),false)
      .filter(h=>clips.every(p=>p.distanceToPoint(h.point)>=0));
    const hit=hits.find(h=>h.object.material.opacity===1)??hits[0];
    if(hit||sectionX===null)return hit;
    const point=ray.ray.intersectPlane(new T.Plane(new T.Vector3(1,0,0),-sectionX),new T.Vector3());
    if(point)return {point,object:{userData:{}}};
  }
  const canvas=renderer.domElement;
  canvas.onpointerdown=e=>down=[e.clientX,e.clientY];
  canvas.onpointermove=e=>{if(!e.buttons)on.locate(hit(e)?.point.toArray());};
  canvas.onpointerleave=()=>on.locate();
  canvas.onpointerup=e=>{
    if(!down||Math.hypot(e.clientX-down[0],e.clientY-down[1])>4)return;
    const h=hit(e);if(h)on.pick(h.point.toArray(),h.object.userData);
  };
  return {update,locate(p){spot=p;render();}};
}
