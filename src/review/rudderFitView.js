import {outerHalfBreadth,xAft,hullTop} from '../ship/hull.js';
import {SHIP} from '../ship/shipDef.js';
import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {fit,photoRows,photoScale} from '../ship/rudderFit.js';
import {parts} from '../ship/rudderFitMesh.js';

const $=id=>document.getElementById(id);
function context(c){
  const d=Math.min(2,devicePixelRatio);
  c.width=c.clientWidth*d;c.height=c.clientHeight*d;
  const g=c.getContext('2d');g.scale(d,d);
  return g;
}
function stroke(g,a,b,color,width){
  g.beginPath();g.moveTo(...a);g.lineTo(...b);g.lineWidth=width;g.strokeStyle=color;g.stroke();
}
function mark(g,[x,y],label,dx,dy=0){
  const w=g.canvas.clientWidth,h=g.canvas.clientHeight;
  if(x<0||x>w||y<0||y>h)return;
  g.font='bold 14px Segoe UI, sans-serif';g.textAlign='center';
  const r=Math.max(12,g.measureText(label).width/2+9);
  const a=Math.max(r+3,Math.min(w-r-3,x+dx)),b=Math.max(15,Math.min(h-15,y+dy));
  const length=Math.hypot(x-a,y-b)||1,stop=[x+(a-x)*8/length,y+(b-y)*8/length];
  stroke(g,[a,b],stop,'#fff',4);stroke(g,[a,b],stop,'#005c51',2);
  g.fillStyle='#064f47';g.beginPath();g.roundRect(a-r,b-12,2*r,24,9);g.fill();
  g.lineWidth=1;g.strokeStyle='white';g.stroke();g.fillStyle='white';g.fillText(label,a,b+5);
}
function dot(g,p){
  if(!p)return;
  g.beginPath();g.arc(...p,7,0,2*Math.PI);g.fillStyle='#be3157';g.fill();g.strokeStyle='#fff';g.lineWidth=2;g.stroke();
}
const lead=(w,dir)=>Math.min(75,w*.14)*dir;
// Context only. Use the same shell surface and aperture as the ship viewer,
// cutting at bulkhead P. These faces never participate in feedback picking.
function sternShell(){
  const group=new T.Group(),end=SHIP.bulkheads.find(b=>b.id==='P').x;
  const mat=new T.MeshStandardMaterial({color:0x36535f,side:T.DoubleSide,roughness:.8});
  for(const side of [-1,1]){
    const v=[],idx=[],n=181;
    for(let j=0;j<=250;j++){
      const z=j/10,start=xAft(z);
      for(let i=0;i<n;i++){
        const x=start+(end-start)*i/(n-1),level=Math.min(z,hullTop(x));
        const width=outerHalfBreadth(x,level);
        v.push(x,side*width,level);
        const a=j*n+i;
        if(!i||!j||[a,a-1,a-n,a-n-1].every(k=>Math.abs(v[3*k+1])<1e-7))continue;
        idx.push(a-n-1,a-n,a,a-n-1,a,a-1);
      }
    }
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(v,3));
    g.setIndex(idx);g.computeVertexNormals();group.add(new T.Mesh(g,mat));
  }
  return group;
}
export function fitView(pin){
  const paper=$('drawing'),canvas=$('model'),marks=$('markers');
  const renderer=new T.WebGLRenderer({canvas,antialias:true});
  renderer.setPixelRatio(Math.min(2,devicePixelRatio));renderer.setClearColor(0x142c34);
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-5,5,5,-5,.1,200);
  let controls=new OrbitControls(camera,canvas);
  const light=new T.DirectionalLight(0xfffaee,2.25);
  light.position.set(-4,-7,10);scene.add(light,new T.AmbientLight(0xe1f3ff,1.65));
  const shell=sternShell();shell.visible=false;scene.add(shell);
  $('shell').onclick=()=>{
    shell.visible=!shell.visible;
    $('shell').setAttribute('aria-pressed',shell.visible);
    $('shell').textContent=shell.visible?'Hide hull':'Show hull';render();
  };
  const meshes=[];
  parts((role,id,geom)=>{
    const m=new T.Mesh(geom,new T.MeshStandardMaterial({side:T.DoubleSide,roughness:.65}));
    m.userData={role,id};scene.add(m);meshes.push(m);
  });
  let step,img,ink=false,pinning=false,marker=null,zoom=1,dx=0,dy=0,drag,raw,whole=false,height;
  function draw(){
    if(!step||!paper.clientWidth)return;
    const g=context(paper),w=paper.clientWidth,h=paper.clientHeight;
    const [u,v,rw,rh]=step.crop,k=zoom*Math.min(w/rw,h/rh);
    const map=([a,b])=>[w/2+(a-u)*k+dx,h/2+(b-v)*k+dy];
    raw=(x,y)=>[u+(x-w/2-dx)/k,v+(y-h/2-dy)/k];
    g.drawImage(img,...map([0,0]),img.width*k,img.height*k);
    if(ink)return;
    const areas={ribs:[1111,509,169,395],eyes:[511,483,120,844],section:[790,764,323,110],heel:[471,694,174,210]};
    const [a,b,c,d]=areas[step.id];
    g.fillStyle='rgba(6,24,31,.47)';g.beginPath();g.rect(0,0,w,h);g.roundRect(...map([a,b]),c*k,d*k,12);g.fill('evenodd');
    const add=(p,name,side=1,dy=0)=>mark(g,map(p),name,lead(w,side),dy);
    if(step.id==='ribs')photoRows.forEach((p,i)=>add(p,i+1));
    if(step.id==='eyes')fit.bearings.forEach(p=>add([594,p.row],p.id));
    if(step.id==='section'){add([812,821],'Tip',1,-52);add([1076,821],'Pin',-1,52);}
    if(step.id==='heel'){add([556,833],'Hinge',-1,-28);add([550,871],'Support',1,22);}
    if(marker?.pixel)dot(g,map(marker.pixel));
  }
  const project=p=>{
    const v=new T.Vector3(...p).project(camera);
    return [(v.x+1)*canvas.clientWidth/2,(1-v.y)*canvas.clientHeight/2];
  };
  function render(){
    if(!step||!canvas.clientWidth)return;
    renderer.render(scene,camera);
    const g=context(marks);
    if(ink)return;
    const add=(p,name,side=1,dy=0)=>mark(g,project(p),name,lead(canvas.clientWidth,side),dy);
    if(!whole){
      if(step.id==='ribs')fit.ribs.forEach(({z,id})=>add([fit.tip(z),0,z],id));
      if(step.id==='eyes')fit.bearings.forEach(({joint,id})=>add([0,0,joint],id));
      if(step.id==='section'){add([fit.tip(fit.ribs[2].z),0,fit.ribs[2].z],'Tip',1,-52);add([fit.axis,0,fit.ribs[2].z],'Pin',-1,52);}
      if(step.id==='heel'){add([fit.axis,-.32,1.79],'Hinge',-1,-28);add([fit.axis,-.12,.95],'Support',1,22);}
    }
    if(marker?.point)dot(g,project(marker.point));
  }
  function resize(){
    if(!step||!canvas.clientHeight)return;
    const w=canvas.clientWidth,h=canvas.clientHeight;
    renderer.setSize(w,h,false);
    const v=Math.max(height,(whole?9:step.id==='section'?6.24:step.id==='heel'?5.06:6.7)*h/w)/2;
    Object.assign(camera,{left:-v*w/h,right:v*w/h,top:v,bottom:-v});
    camera.updateProjectionMatrix();render();
  }
  function frame(all){
    whole=all;shell.visible=whole;$('shell').hidden=!whole;$('shell').textContent='Hide hull';$('shell').setAttribute('aria-pressed',whole);
    const k=step.id,section=k==='section'&&!whole;
    const first=fit.ribs[0].z,pitch=photoScale;
    const [x,z,h,v]=whole?[.1,10.1,23,[-14,-40,6]]:{
      ribs:[-1.85,first-(step.crop[1]-photoRows[0][1])*pitch,step.crop[3]*pitch,[0,42,0]],eyes:[-.46,8.33,16.16,[0,-42,0]],
      section:[-2.16,8.73,2.816,[0,0,42]],heel:[-.49,2.09,4.2,[0,-42,0]]
    }[k];
    height=h;
    for(const m of meshes){
      const {role,id}=m.userData;
      m.visible=!section||id===3&&['rib','eye','cap','pin'].includes(role);
      const active=whole||section||k==='ribs'&&role==='rib'||k==='eyes'&&id&&role!=='rib'||k==='heel'&&(id===6||role==='post');
      const fixed=['seat','post','heel'].includes(role);
      m.material.color.set(active?(fixed?0xeab36d:role==='pin'?0xf6f4d1:role==='web'?0x3f727b:role==='rib'?0x59dcba:0x41b69d):role==='web'?0x42616d:0x64808a);
    }
    $('view').textContent=whole?'Proposal · Orbit':section?'Proposal · Rib 3 from above':'Proposal · Side view';
    $('orbit').classList.toggle('active',whole);$('orbit').textContent=whole?'Back to check':'Whole assembly';
    controls.target.set(x,0,z);camera.up.set(0,section?1:0,section?0:1);
    camera.position.copy(controls.target).add(new T.Vector3(...v));camera.zoom=1;
    camera.lookAt(controls.target);
    // OrbitControls caches the up axis at construction.
    controls.dispose();
    controls=new OrbitControls(camera,canvas);controls.target.set(x,0,z);
    controls.enabled=!pinning;
    controls.addEventListener('change',render);controls.update();resize();
  }
  function home(){zoom=1;dx=dy=0;draw();frame(false);}
  paper.onwheel=e=>{
    e.preventDefault();
    const next=Math.min(6,Math.max(.45,zoom*Math.exp(-e.deltaY*.0012))),r=next/zoom;
    dx=dx*r+(1-r)*(e.offsetX-paper.clientWidth/2);dy=dy*r+(1-r)*(e.offsetY-paper.clientHeight/2);
    zoom=next;draw();
  };
  paper.onpointerdown=e=>{
    if(pinning){
      const p=raw(e.offsetX,e.offsetY).map(x=>Math.round(x*10)/10);
      if(p[0]>=0&&p[0]<img.width&&p[1]>=0&&p[1]<img.height)pin({pixel:p});
      return;
    }
    drag=[e.clientX-dx,e.clientY-dy];paper.setPointerCapture(e.pointerId);
  };
  paper.onlostpointercapture=()=>drag=null;
  paper.onpointermove=e=>{if(drag){dx=e.clientX-drag[0];dy=e.clientY-drag[1];draw();}};
  canvas.addEventListener('pointerdown',e=>{
    if(!pinning)return;
    e.stopImmediatePropagation();
    const ray=new T.Raycaster();
    ray.setFromCamera({x:2*e.offsetX/canvas.clientWidth-1,y:1-2*e.offsetY/canvas.clientHeight},camera);
    const hit=ray.intersectObjects(meshes.filter(m=>m.visible),false)[0];
    if(hit)pin({point:hit.point.toArray(),...hit.object.userData});
    else $('message').textContent='Click directly on a part to attach a pin.';
  },true);
  new ResizeObserver(()=>{draw();resize();}).observe(paper);
  new ResizeObserver(resize).observe(canvas);
  return {
    show(s,image,n){step=s;img=image;marker=n;home();},
    home,orbit(){if(whole)home();else frame(true);},
    guides(hidden){ink=hidden;draw();render();},
    pinMode(on){pinning=on;controls.enabled=!on;},
    mark(n){marker=n;draw();render();}
  };
}
