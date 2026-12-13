import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {structureModel} from '../ship/structureModel.js';
import {structureParts} from '../ship/structureMesh.js';
import {ids,reviews} from '../ship/structureReviews.js';
import {proposalFrame,previousFrame} from '../../alignment/macro-profile.mjs';

const $=id=>document.getElementById(id);
const cm=x=>Math.round(x*100)+' cm';
const width=x=>x.toFixed(2)+' m';
export function setupComparison(fit,decisions){
  const picker=$('group'),dialog=$('build'),canvas=$('compiled');
  for(const id of ids)picker.add(new Option(reviews[id].number+' · '+reviews[id].title,id));
  let camera,scene,renderer,controls,radius,center,groups,mode='both3',side=false;
  function init(){
    renderer=new T.WebGLRenderer({canvas,antialias:true});
    renderer.setPixelRatio(Math.min(2,devicePixelRatio));
    renderer.setClearColor(0x0a171c);
    scene=new T.Scene();
    camera=new T.OrthographicCamera(-1,1,1,-1,.01,500);
    camera.up.set(0,0,1);
    controls=new OrbitControls(camera,canvas);
    controls.addEventListener('change',render);
    const sun=new T.DirectionalLight(0xffffff,2.1);
    sun.position.set(4,-6,9);
    scene.add(sun,new T.AmbientLight(0xffffff,1.25));
  }
  function render(){if(dialog.open)renderer.render(scene,camera);}
  function resize(){
    if(!dialog.open||!radius)return;
    const w=canvas.clientWidth,h=canvas.clientHeight,aspect=w/h;
    renderer.setSize(w,h,false);
    const scale=radius/Math.min(1,aspect);
    Object.assign(camera,{left:-scale*aspect,right:scale*aspect,top:scale,bottom:-scale});
    camera.updateProjectionMatrix();render();
  }
  function home(flat){
    if(!center)return;
    side=flat;camera.zoom=1;
    controls.target.copy(center);
    camera.position.copy(center).addScaledVector(flat?new T.Vector3(0,-1,0):new T.Vector3(.55,-1,.42),radius*3);
    controls.update();resize();
  }
  function show(id){
    mode=id;
    for(const k of ['old3','new3','both3'])$(k).classList.toggle('active',k===id);
    if(!groups)return;
    groups.forEach((group,i)=>{
      group.visible=id==='both3'||i===(id==='old3'?0:1);
      for(const mesh of group.children){
        const ghost=!i&&id==='both3';
        if(mesh.isLineSegments){mesh.visible=ghost;continue;}
        mesh.visible=!ghost;
        mesh.material.opacity=mesh.userData.alpha;
        mesh.material.depthWrite=!ghost&&mesh.userData.alpha>.6;
        mesh.renderOrder=ghost?2:0;
      }
    });
    render();
  }
  function clear(){
    for(const group of groups??[]){
      scene.remove(group);
      for(const mesh of group.children){mesh.geometry.dispose();mesh.material.dispose();}
    }
    groups=null;center=null;radius=0;
  }
  function build(){
    clear();
    const id=picker.value,record=decisions[id],edits=record.edits;
    try{
      const frame=proposalFrame();
      const pair=[structureModel(fit,id,edits,previousFrame()),structureModel(fit,id,edits,frame)];
      const box=new T.Box3();
      groups=[new T.Group(),new T.Group()];
      const vertices=[];
      pair.forEach((model,i)=>{
        const group=groups[i],points=[];
        structureParts(model,(g,kind,key,d)=>{
          // Isolate No. 5 below G so the header and jambs are legible.
          if(model.cargoAccess&&(key!=='h5'||!['wall','jamb'].includes(kind)||d!=='orlop')){
            g.dispose();return;
          }
          const alpha=['wall','partition'].includes(kind)?.44:1;
          const material=new T.MeshStandardMaterial({color:i?0x67e2bf:0xff9666,side:T.DoubleSide,transparent:true,roughness:.72});
          const mesh=new T.Mesh(g,material);
          mesh.userData.alpha=alpha;
          group.add(mesh);
          if(i===0){
            const edge=new T.LineSegments(new T.EdgesGeometry(g,25),
              new T.LineBasicMaterial({color:0xff9963,transparent:true,opacity:.8,depthWrite:false}));
            edge.renderOrder=3;group.add(edge);
          }
          const array=g.attributes.position.array;
          for(let k=2;k<array.length;k+=3)points.push(array[k]);
        },false,i?frame:previousFrame());
        vertices.push(points);scene.add(group);box.expandByObject(group);
      });
      if(box.isEmpty())throw Error('No parts in this configuration');
      const [a,b]=pair;
      let peak=0;
      if(vertices[0].length!==vertices[1].length)throw Error('Mesh topology changed. Inspect both versions.');
      for(let k=0;k<vertices[0].length;k++)peak=Math.max(peak,Math.abs(vertices[0][k]-vertices[1][k]));
      let detail='Largest vertical movement '+cm(peak)+'.';
      if(a.cargoAccess){
        const h=m=>width(m.cargoAccess.top-m.cargoAccess.z);
        detail+=' No. 5 clear height '+h(a)+' → '+h(b)+'. Door width '+width(b.cargoAccess.right-b.cargoAccess.left)+', height '+width(b.cargoAccess.height)+'.';
      }else if(a.flights.length){
        const rise=m=>Math.round(1000*(m.flights[0].high-m.flights[0].z)/m.flights[0].n);
        detail+=' First C–D flight · '+a.flights[0].n+' risers · '+rise(a)+' → '+rise(b)+' mm each. Riser count is inferred.';
      }else if(!peak)detail+=' These partitions follow the tank top and the separate orlop flat.';
      $('result').textContent=(record.status==='approved'?'Approved inputs':'Draft inputs')+' · '+detail;
      center=box.getCenter(new T.Vector3());radius=box.getSize(new T.Vector3()).length()*.54;
      home(side);show(mode);
    }catch(e){clear();render();$('result').textContent='Rebuild conflict · '+e.message;}
  }
  $('rebuild').disabled=false;
  $('rebuild').onclick=()=>{
    dialog.showModal();
    if(!renderer)init();
    picker.value=({datum:'wing-hatches',aft:'aft-hatches',bow:'forward-third',step:'forward-hatches'})[new URLSearchParams(location.search).get('check')];
    build();
  };
  picker.onchange=build;
  $('side').onclick=()=>home(true);$('orbit').onclick=()=>home(false);
  for(const k of ['old3','new3','both3'])$(k).onclick=()=>show(k);
  $('close').onclick=()=>dialog.close();dialog.onclose=clear;
  window.addEventListener('resize',resize);
}