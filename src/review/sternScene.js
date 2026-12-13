import {rudder} from '../ship/rudder.js';
import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {halfBreadth,xAft,hullTop} from '../ship/hull.js';
import {SHIP} from '../ship/shipDef.js';
import {current,bladeX} from '../ship/sternStudy.js';

export function sternScene(dialog){
  const $=id=>document.getElementById(id);
  const canvas=$('compiled');
  const renderer=new T.WebGLRenderer({canvas,antialias:true});
  renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.setClearColor(0x09191f);
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.1,200);
  camera.up.set(0,0,1);
  const controls=new OrbitControls(camera,canvas);
  const light=new T.DirectionalLight(0xffffff,2.4);
  light.position.set(-6,-9,13);scene.add(light,new T.AmbientLight(0xffffff,1.4));
  const mesh=(geometry,color,opacity=1)=>{
    const m=new T.Mesh(geometry,new T.MeshStandardMaterial({color,side:T.DoubleSide,transparent:opacity<1,opacity,roughness:.72}));
    scene.add(m);return m;
  };
  function stroke(coords,color){
    const g=new T.BufferGeometry().setFromPoints(coords.map(p=>new T.Vector3(...p)));
    const m=new T.Line(g,new T.LineBasicMaterial({color}));
    scene.add(m);return m;
  }
  // Sample the production hull functions on both sides, ending at P.
  const end=SHIP.bulkheads.find(b=>b.id==='P').x;
  for(const sign of [-1,1]){
    const pos=[],indices=[];
    for(let j=0;j<=200;j++){
      const z=j*.125,a=xAft(z);
      for(let i=0;i<=120;i++){
        const x=a+(end-a)*i/120,level=Math.min(z,hullTop(x));
        pos.push(x,sign*halfBreadth(x,level),level);
        const k=j*121+i;
        if(i&&j)indices.push(k-122,k-121,k,k-122,k,k-1);
      }
    }
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    g.setIndex(indices);g.computeVertexNormals();mesh(g,0x274952,.79);
    for(const z of [2,5,8,11,14,17,19,20.39,22.51,23.5]){
      const a=xAft(z);
      stroke(Array.from({length:121},(_,i)=>{
        const x=a+(end-a)*i/120;return [x,sign*(halfBreadth(x,z)+.015),z];
      }),0x63858a);
    }
  }
  stroke(Array.from({length:245},(_,i)=>[xAft(i/10),0,i/10]),0x9bbabf);
  const thick=SHIP.appendages.rudder.thickness;
  function blade(points,colour){
    const shape=new T.Shape(points.map(([x,z])=>new T.Vector2(x,z)));
    const g=new T.ExtrudeGeometry(shape,{depth:thick,bevelEnabled:false});
    g.translate(0,0,-thick/2);g.rotateX(Math.PI/2);
    const m=mesh(g,colour);
    const edges=[-1,1].map(sign=>stroke([...points,points[0]].map(([x,z])=>[x,sign*(thick/2+.015),z]),colour));
    return (show,solid)=>{m.visible=show&&solid;for(const e of edges)e.visible=show;};
  }
  const live=blade(current,0xff884c),proposal=blade(rudder.outline,0x64dfc1);
  function render(){if(dialog.open)renderer.render(scene,camera);}
  function resize(){
    if(!dialog.open)return;
    const w=canvas.clientWidth,h=canvas.clientHeight;
    renderer.setSize(w,h,false);
    const r=Math.max(15,12*h/w);
    Object.assign(camera,{left:-r*w/h,right:r*w/h,top:r,bottom:-r});
    camera.updateProjectionMatrix();render();
  }
  function home(side){
    controls.target.set(-1.3,0,12.2);camera.zoom=1;
    camera.position.copy(controls.target).add(side?new T.Vector3(0,-46,0):new T.Vector3(-26,-44,8));
    controls.update();resize();
  }
  function mode(id){
    for(const key of ['old3','new3','both3'])$(key).classList.toggle('active',key===id);
    live(id!=='new3',id==='old3');proposal(id!=='old3',true);render();
  }
  const delta=Math.round(100*(bladeX(current,4)-bladeX(rudder.outline,4)));
  const narrow=Math.round(100*(bladeX(rudder.outline,15)-bladeX(current,15)));
  $('result').textContent='At 4 m above the keel the live blade reaches '+delta+' cm farther aft. At 15 m it is '+narrow+' cm narrower.';
  for(const k of ['old3','new3','both3'])$(k).onclick=()=>mode(k);
  $('side').onclick=()=>home(true);$('orbit').onclick=()=>home(false);
  controls.addEventListener('change',render);new ResizeObserver(resize).observe(canvas);
  home(true);mode('both3');
}
