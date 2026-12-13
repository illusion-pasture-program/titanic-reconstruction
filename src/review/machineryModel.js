import * as T from 'three';
import {mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {defaults} from './uptakeSources.js';
import {tankTopZ} from '../ship/structures.js';

const P=([x,y,z])=>new T.Vector3(x-114.5,z-10,-y);
const unpack=p=>[p.x+114.5,-p.z,p.y+10];
export function machineryModel(el,m,bay,hit,hover,pose=defaults){
  const scene=new T.Scene(),ortho=new T.OrthographicCamera(-20,20,20,-20,.1,300);
  const workshop=new T.PerspectiveCamera(38,1,.1,300);
  let camera=ortho;
  const renderer=new T.WebGLRenderer({antialias:true,alpha:true});
  renderer.setPixelRatio(Math.min(2,devicePixelRatio));
  el.append(renderer.domElement);
  const controls=new OrbitControls(camera,renderer.domElement);
  controls.minZoom=.6;controls.maxZoom=8;
  const addGroup=()=>{const g=new T.Group();scene.add(g);return g;};
  const banks=[addGroup(),addGroup()],ducts=addGroup(),casework=addGroup(),ship=addGroup();
  const light=(x,y,z,n,color)=>{
    const a=new T.DirectionalLight(color,n);a.position.set(x,y,z);scene.add(a);
  };
  scene.add(new T.HemisphereLight(0xf3ffff,0x536576,1.65));
  light(-32,41,23,2.15,0xffedd2);light(30,18,-15,1.6,0xc2ecff);
  const steel=0x88afbe,rim=0x3e6476,base=0x243d49,bronze=0xdb9346;
  function solid(group,geometry,color,opacity=1){
    const mat=new T.MeshStandardMaterial({color,metalness:.22,roughness:.55,side:T.DoubleSide,
      opacity,transparent:opacity<1,depthWrite:opacity===1});
    const obj=new T.Mesh(geometry,mat);
    group.add(obj);return obj;
  }
  function faces(group,tris,color,opacity=1){
    const g=new T.BufferGeometry().setFromPoints(tris.flat().map(P));g.computeVertexNormals();
    return solid(group,g,color,opacity);
  }
  function stroke(group,points,color,opacity=1){
    const line=new T.Line(new T.BufferGeometry().setFromPoints(points.map(P)),
      new T.LineBasicMaterial({color,opacity,transparent:true,depthWrite:false}));
    group.add(line);
  }
  function barrel(group,x,y,z,r,length,color){
    const obj=solid(group,new T.CylinderGeometry(r,r,length,64),color);
    obj.rotation.z=Math.PI/2;
    obj.position.copy(P([x,y,z]));
  }
  function band(group,x,y,z,r,t,color){
    const obj=solid(group,new T.TorusGeometry(r,t,8,64),color);
    obj.rotation.y=Math.PI/2;
    obj.position.copy(P([x,y,z]));
  }
  // Curved saddles meet the underside of each shell and follow the wing
  // of the inner bottom at the two edges of the foot.
  function seat(group,x,cy,axis,r){
    const w=.15,parts=[];
    const q=(a,b,c,d)=>parts.push([a,b,c],[a,c,d]);
    let prev;
    for(let i=0;i<=16;i++){
      const dy=1.44*(i/8-1),y=cy+dy,z=axis-Math.sqrt(r*r-dy*dy);
      const row=[[x-w,y,tankTopZ(x-w,y)],[x+w,y,tankTopZ(x+w,y)],[x+w,y,z],[x-w,y,z]];
      if(prev)for(let k=0;k<4;k++)q(prev[k],prev[(k+1)%4],row[(k+1)%4],row[k]);
      if(!i||i===16)q(...row);
      prev=row;
    }
    faces(group,parts,rim);
  }
  for(const {room,l,r,axis,cy,radius,feet} of m.shells){
    const group=banks[room-1];
    barrel(group,(l+r)/2,cy,axis,radius,r-l,steel);
    for(const sign of [-1,1]){
      const end=sign<0?l:r;
      band(group,end-sign*.055,cy,axis,radius-.045,.068,rim);
      band(group,end-sign*.017,cy,axis,radius-.18,.025,base);
      if(room===1&&sign<0)barrel(group,end-.01,cy,axis,radius-.24,.025,0x688fa2);
    }
    if(room===2)for(const v of [.35,.64])band(group,l+(r-l)*v,cy,axis,radius,.028,rim);
    for(const f of feet)seat(group,f.x,cy,axis,radius);
  }
  for(const branch of m.branches){
    if(branch.runs){
      // Smooth each bent sheet separately so its long folds stay crisp.
      for(let panel=0;panel<4;panel++){
        const tris=branch.runs.flatMap(run=>run.panels[panel]);
        const g=mergeVertices(new T.BufferGeometry().setFromPoints(tris.flat().map(P)));
        g.computeVertexNormals();
        const plate=solid(ducts,g,panel%2?bronze:0x935226);
        plate.material.roughness=.86;
      }
      faces(ducts,branch.runs.flatMap(run=>run.base),bronze);
    }else faces(ducts,branch.faces,bronze);
    for(const edge of branch.edges)stroke(ducts,edge,0xffca7e,.85);
  }
  const collar=mergeVertices(new T.BufferGeometry().setFromPoints(m.collar.faces.flat().map(P)));
  collar.computeVertexNormals();
  solid(ducts,collar,0xb87036);
  for(const ring of m.collar.rings)stroke(ducts,[...ring,ring[0]],0xffdd96);
  // Reuse the actual review bay, clipped to K–H, including the J return.
  const [lo,hi]=bay.boilers.groups[0].limits;
  const local=t=>t.every(([x])=>x>=lo-.0001&&x<=hi+.0001);
  for(const g of bay.geometry){
    for(const [tris,color,opacity] of [[g.plates,0x72e7c2,.17],[g.hull,0x69bcc6,.08],
      [g.ends,0x87bdc6,.15],[g.tank,0x548899,.86]])faces(ship,tris.filter(local),color,opacity);
    for(const line of g.ribs.filter(local))stroke(ship,line,0x9dcfd7,.6);
    for(const ring of g.rings.filter(local))stroke(ship,ring,0x73f5cf,.95);
    const target=g.deck==='G'?ship:casework;
    faces(target,g.walls.filter(local),0x62c8ff,.095);
    faces(target,g.trunks.filter(local),0x6698cd,.10);
    for(const line of g.risers.filter(local))stroke(target,line,0x86d7ff,.69);
    if(g.deck!=='G')for(const ring of g.rings.filter(local))stroke(casework,ring,0x8dd9ff,.65);
  }
  let style='assembly',view='orbit',pin,notes=[];
  function locate(node,p){
    node.hidden=!p;
    if(!p)return;
    const pos=P(p).project(camera);
    node.style.left=(1+pos.x)*el.clientWidth/2+'px';
    node.style.top=(1-pos.y)*el.clientHeight/2+'px';
  }
  const render=()=>{
    renderer.render(scene,camera);
    for(const {button,p} of notes)locate(button,p);
    locate(document.getElementById('scene-dot'),pin);
  };
  controls.addEventListener('change',render);
  function resize(){
    const w=el.clientWidth,h=el.clientHeight;
    if(!w||!h)return;
    renderer.setSize(w,h,false);
    if(camera===workshop){
      camera.aspect=w/h;
      camera.fov=T.MathUtils.radToDeg(2*Math.atan(Math.max(24,41/camera.aspect)/(2*pose.distance)));
    }else{
      const width=Math.max(view==='orbit'?42:33,(view==='plan'?30:view==='orbit'?35:23)*w/h);
      camera.left=-width/2;camera.right=width/2;
      camera.top=width*h/w/2;camera.bottom=-camera.top;
    }
    camera.updateProjectionMatrix();
    render();
  }
  function reset(angle='orbit'){
    view=angle;
    camera=angle==='photo'?workshop:ortho;
    controls.object=camera;
    // Use the same physical camera direction as the reference tool.
    // This pane auto-frames the assembly independently of the scan crop.
    controls.target.set(0,style==='banks'?-5:angle==='photo'&&style==='ducts'?1.6:0,0);
    const yaw=T.MathUtils.degToRad(pose.yaw),tilt=T.MathUtils.degToRad(pose.tilt);
    const direction=new T.Vector3(Math.cos(yaw)*Math.cos(tilt),Math.sin(tilt),-Math.sin(yaw)*Math.cos(tilt));
    if(angle==='photo')camera.up.set(0,1,0).applyAxisAngle(direction,T.MathUtils.degToRad(pose.roll));
    camera.position.copy(controls.target).add(angle==='plan'?new T.Vector3(0,62,.001):
      angle==='elevation'?new T.Vector3(0,0,65):
      angle==='photo'?direction.multiplyScalar(pose.distance):new T.Vector3(-44,25,47));
    camera.zoom=1;controls.update();resize();
  }
  function update(mode){
    style=mode;
    for(const bank of banks)bank.visible=mode!=='ducts';
    ducts.visible=mode!=='banks';
    casework.visible=mode==='casing'||mode==='bay';
    ship.visible=mode==='bay';
    render();
  }
  const ray=new T.Raycaster();
  let down;
  function surface(){
    return ray.intersectObjects([...banks,ducts,ship,casework].filter(g=>g.visible),true)
      .find(h=>h.object.isMesh&&h.object.material.opacity>.4);
  }
  // A plate point determines only two coordinates. Resolve the third
  // from the frontmost surface in that drawing's projection.
  function fromPlate(p,profile){
    if(!p)return locatePlate(null);
    const [x,y,z]=p;
    ray.set(P(profile?[x,-50,z]:[x,y,50]),profile?new T.Vector3(0,0,-1):new T.Vector3(0,-1,0));
    const h=surface();
    locatePlate(h?unpack(h.point):null);
  }
  function locatePlate(p){pin=p;locate(document.getElementById('scene-dot'),p);}
  function pick(e,click){
    const rect=el.getBoundingClientRect();
    ray.setFromCamera({x:(e.clientX-rect.left)/rect.width*2-1,y:1-(e.clientY-rect.top)/rect.height*2},camera);
    const p=surface();
    if(click&&p)hit(unpack(p.point));
    else hover(p?unpack(p.point):null);
  }
  renderer.domElement.onpointerdown=e=>down=[e.clientX,e.clientY];
  renderer.domElement.onpointerup=e=>{if(down&&Math.hypot(e.clientX-down[0],e.clientY-down[1])<4)pick(e,true);down=null;};
  renderer.domElement.onpointermove=e=>{if(!e.buttons)pick(e,false);};
  renderer.domElement.onpointerleave=()=>hover(null);
  new ResizeObserver(resize).observe(el);
  reset();
  return {reset,update,locate:fromPlate,annotate(list,jump){
    notes.forEach(n=>n.button.remove());notes=[];
    list.forEach((note,i)=>{
      if(note.view!=='model')return;
      const button=document.createElement('button');
      button.className='pin';button.title=note.text;button.textContent=i+1;
      button.onclick=()=>jump(i);
      document.getElementById('markers').append(button);
      notes.push({button,p:note.point});
    });
    render();
  }};
}
