import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {fireParts,colors} from '../ship/fireMesh.js';

export function fireScene(el,on){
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
    fireParts(u,(g,kind,side,turn)=>{
      const color=colors[kind],alpha=({deck:.24,wall:.18,edge:.29,hull:.13,roof:.25,hatch:.13,base:.43})[kind]??1;
      const material=new T.MeshStandardMaterial({color,side:T.DoubleSide,roughness:.74,transparent:alpha<1,opacity:alpha,depthWrite:alpha===1});
      const mesh=new T.Mesh(g,material);
      mesh.userData={kind,side,turn};
      objects.add(mesh);
      let line;
      if(!['rail','post','arrow','hull'].includes(kind)){
        line=new T.LineSegments(new T.EdgesGeometry(g,25),new T.LineBasicMaterial({color,transparent:true,opacity:.76}));
        objects.add(line);
      }
      parts.push({kind,side,turn,mesh,line});
    },{context:true,arrows:true,section:true});
  }
  function update(u,row,o,home){
    if(last!==u){last=u;geometry(u);}
    tags.replaceChildren();markers=[];spot=null;
    const {B,C,D,entry,a,shafts,roof,floor}=u,z=shafts[0].levels;
    const follow=o.follow&&['D','E','F','G','orlop','lowerOrlop'].includes(o.sheet);
    const id=o.whole?'all':follow?({D:'heads',E:'heads',F:'heads',G:'heads',orlop:'trunk',lowerOrlop:'trunk'})[o.sheet]:row.id,section=o.camera==='section',long=o.camera==='side';
    const level=follow?Math.max(0,['D','E','F','G'].indexOf(o.sheet)):0;
    const focus={
      heads:[B-.65,0,z[level]-1.25,10,8],turns:[B-1,0,10.5,10,20],
      trunk:[B-.65,0,8.2,10,9],feet:[a-.7,0,3.6,11,8],
      holds:[(entry+B)/2,0,long?10:4.8,40,22],cross:[C,0,3.6,11,8],
      entry:[D-1,0,3.6,12,9],all:[(entry+B)/2,0,10,40,24]
    }[id];
    let [x,y,h,w,H]=focus;
    const station=id==='entry'?entry:id==='feet'||id==='trunk'||id==='heads'||id==='turns'?shafts[0].x:C;
    if(section){
      x=station;w=id==='entry'?22:station===C?21:11;
      if(id!=='turns'&&id!=='heads'&&id!=='trunk'){h=station===C?5:4;H=station===C?10:8;}
    }
    clips=[];
    const clip=(normal,v)=>clips.push(new T.Plane(new T.Vector3(...normal),v));
    if(section){clip([1,0,0],.15-station);clip([-1,0,0],station+.16);}
    if(long)clip([0,o.focus==='starboard'?-1:1,0],.01);
    if(id==='heads'){
      clip([0,0,1],-z[level+1]+.25);
      if(level)clip([0,0,-1],z[level]+.2);
    }
    if(id==='trunk'){clip([0,0,-1],z[3]+.38);clip([0,0,1],-roof+.15);}
    if(['feet','cross','entry','holds'].includes(id)&&!section&&!(long&&id==='holds'))clip([0,0,-1],roof+1.55);
    if(id==='feet')clip([1,0,0],6-a);
    if(id==='cross'){clip([1,0,0],5-C);clip([-1,0,0],C+5);}
    if(id==='entry')clip([-1,0,0],D+4);
    if(['heads','trunk','turns'].includes(id))clip([1,0,0],5-B);
    renderer.clippingPlanes=clips;
    const layer={rail:'rails',post:'rails',arrow:'arrows',hull:'hull',base:'hull',roof:'roof',deck:'decks',hatch:'decks',wall:'walls',edge:'walls'};
    for(const {kind,side,mesh,line} of parts){
      const key=layer[kind];
      mesh.visible=(kind!=='cut'||section&&o.hull)&&(!key||o[key])&&(!side||!o.focus||side===o.focus);
      if(line)line.visible=mesh.visible;
    }
    function marker(name,p,key){
      const node=document.createElement('button');node.textContent=name;node.onclick=()=>on.select(key);
      tags.append(node);markers.push([node,p]);
    }
    if(!section){
      if(id==='turns'||id==='trunk'||id==='heads'){
        for(const [i,k] of ['D','E','F','G','Orlop','Roof','Floor'].entries()){
          if(Math.abs(z[i]-h)<H*.46&&(id!=='heads'||i===level||i===level+1))marker(k,[a-1.25,2.5,z[i]],i<2?'heads':i<5?'trunk':'feet');
        }
      }else{
        for(const [p,k,key] of [[B,'B','feet'],[C,'C','cross'],[D,'D','entry']]){
          if(Math.abs(p-x)<w*.48)marker(k,[p,0,roof+.95],key);
        }
      }
    }
    if(home){
      const dir=section?[-1,0,.0001]:long?[0,-1,.0001]:o.camera==='top'?[0,-.0001,1]:
        id==='all'||id==='holds'?[.25,-1,.42]:id==='turns'?[-1.5,-.52,.27]:id==='entry'?[-1.5,-.85,1.1]:[-1.25,-.75,1.25];
      span=[w,H];
      orbit.target.set(x,y,h);cam.position.copy(orbit.target).addScaledVector(new T.Vector3(...dir).normalize(),80);
      cam.zoom=1;orbit.update();
    }
    size();
  }
  function hit(e){
    const r=renderer.domElement.getBoundingClientRect();
    ray.setFromCamera({x:2*(e.clientX-r.left)/r.width-1,y:1-2*(e.clientY-r.top)/r.height},cam);
    const hits=ray.intersectObjects(parts.filter(p=>p.mesh.visible).map(p=>p.mesh),false)
      .filter(h=>clips.every(p=>p.distanceToPoint(h.point)>=0));
    return hits.find(h=>h.object.material.opacity===1)??hits[0];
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
