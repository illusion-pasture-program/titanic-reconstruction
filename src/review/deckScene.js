import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
const $=id=>document.getElementById(id);
const mint=0x73e9c3,gold=0xffb057,steel=0x78bada;
export function compare(step,report){
  const dialog=$('build'),canvas=$('compiled');
  const renderer=new T.WebGLRenderer({canvas,antialias:true});
  renderer.setPixelRatio(Math.min(devicePixelRatio,2));
  renderer.setClearColor(0x091a22);
  const section=!!report.trial.path||!!report.draw&&!(step.plan??(step.group===0));
  const scene=new T.Scene(),cam=new T.OrthographicCamera(-1,1,1,-1,.01,500);
  const orbit=new OrbitControls(cam,canvas);
  const render=()=>renderer.render(scene,cam);
  const xyz=([x,y,z])=>new T.Vector3(x,z,-y);
  function line(points,color,loop=false){
    const geo=new T.BufferGeometry().setFromPoints(points.map(xyz));
    const mat=new T.LineBasicMaterial({color});
    scene.add(loop?new T.LineLoop(geo,mat):new T.Line(geo,mat));
  }
  function face(points,color,opacity=.72){
    const geo=new T.BufferGeometry().setFromPoints(points.map(xyz));geo.setIndex([0,1,2,0,2,3]);
    scene.add(new T.Mesh(geo,new T.MeshBasicMaterial({color,side:T.DoubleSide,transparent:true,opacity,depthWrite:false})));
    line(points,color,true);
  }
  function clear(){for(const o of [...scene.children]){o.geometry.dispose();o.material.dispose();scene.remove(o);}}
  const angleInput=$('swingAngle');
  $('doorSwing').hidden=!report.hasDoors?.(step);
  angleInput.value=32;
  $('degrees').textContent='32°';
  let current,overview=false;
  function draw(r){
    current=r;
    clear();
    const trial=r===report.trial;
    $('new').classList.toggle('active',trial);$('old').classList.toggle('active',!trial);
    if(report.draw){
      $('meaning').textContent=report.draw(step,trial,{face,line,overview,angle:+angleInput.value});
    }else if(section){
      const across=1.3;
      const sheet=(a,b,colour,opacity)=>face([[a[0],-across,a[1]],[a[0],across,a[1]],[b[0],across,b[1]],[b[0],-across,b[1]]],colour,opacity);
      for(let i=1;i<r.path.length;i++){
        const a=r.path[i-1],b=r.path[i];
        if(a[0]===b[0]&&a[1]===b[1])continue;
        const selected=i===(step.id==='top'?2:4);
        sheet(a,b,selected?gold:steel,selected?.95:.38);
      }
      for(const [z,x] of [[r.top,r.x],[r.g,r.x+r.dx],[r.bottom,r.x]])sheet([r.x-2.9,z],[x,z],mint,.21);
      line([[r.x,0,r.top],[r.x,0,r.bottom]],0x92a4ac);
      $('meaning').textContent=trial?'Orange marks the selected ledge. The middle face extends '+r.dx.toFixed(2)+' m toward the bow. Only a narrow slice is shown. The transverse extent is unknown.':
        'The earlier model carried M straight down. The nearby floors are shown for orientation.';
    }else if(step.id==='casing'){
      for(const g of r.rings){
        line(g.opening,g.deck==='G'?mint:steel);
        line(g.adjacent,steel);
        if(g.platform.length)face(g.platform.slice(0,4),gold);
        const {r:row}=r.bays[g.deck],z=g.opening[0][2];
        if(g.deck==='G'||g.deck==='F')for(const x of [row.x0,row.x1])for(const y of [row.y0,row.y1])
          line([[x,y,z],[x,y,r.rings[r.rings.indexOf(g)+1].opening[0][2]]],0x397886);
      }
      $('meaning').textContent='G opening in teal · '+(2*r.bays.G.r.y1).toFixed(2)+' m wide. The gold platform ends at L. The upper outlines show how the two wells narrow.';
    }else{
      const forward=step.id==='forward',grand=step.id==='grand';
      const flight=(a,b,z,high,width,count)=>{
        const dx=b[0]-a[0],dy=b[1]-a[1],k=width/2/Math.hypot(dx,dy);
        for(let j=0;j<count;j++){
          const pt=(t,s)=>[a[0]+dx*t+dy*k*s,a[1]+dy*t-dx*k*s,z+(high-z)*(j+1)/count];
          face([pt(j/count,-1),pt(j/count,1),pt((j+1)/count,1),pt((j+1)/count,-1)],steel,.41);
        }
      };
      if(forward){
        for(const f of r.structures.find(o=>o.id==='forward-third').flights.filter(f=>f.key.endsWith('S'))){
          flight([f.start,f.y],[f.end,f.y],f.z,f.high,f.clear,f.n);
          if(!['F','G'].includes(f.d))continue;
          const o=r.controls['ink.forward-third.'+f.d+'.0'];
          const z=(f.z+f.high)/2+.16;
          for(const [x,tone] of [[o.xy[0],gold],[o.value,mint]])
            face([[x-.035,f.lo-.25,z],[x+.035,f.lo-.25,z],[x+.035,f.hi+.25,z],[x-.035,f.hi+.25,z]],tone,1);
        }
      }else{
        const unit=r.units.find(o=>o.core===(grand?'grand':'second'));
        for(const rise of unit.rises.filter(o=>(grand?['E','F']:['C','D']).includes(o.d))){
          face(rise.landing.map(p=>[...p,rise.z]),grand?steel:mint,.46);
          for(const f of rise.flights)for(const t of f.treads){
            const {front,back,z}=t;
            for(let j=1;j<front.length;j++)face([front[j-1],front[j],back[j],back[j-1]].map(p=>[...p,z]),steel,.55);
          }
          const o=r.controls[grand?rise.d==='F'?'ink.grand.F.0':'ink.grand.E.1':'ink.second.'+rise.d+'.0'];
          if(grand){
            for(const f of rise.flights.filter(f=>f.start[0]===f.finish[0])){
              for(const [x,tone] of [[o.xy[0],gold],[o.value,mint]]){
                for(const t of f.treads){
                  const a=t.front[0][1],b=t.back[0][1],z=t.z+.035;
                  face([[x-.034,a,z],[x+.034,a,z],[x+.034,b,z],[x-.034,b,z]],tone,1);
                }
              }
            }
          }else line([[o.xy[0],-3,rise.z],[o.xy[0],3,rise.z]],gold);
        }
      }
      $('meaning').textContent=grand?'Teal follows the 3D left edges of the two upper returns and the lower cross flight. Gold shows where those edges appear on paper.':
        forward?'On the two lower flights, teal marks the 3D midpoint and gold marks the printed midpoint. The flights above give context.':
        'Teal shows the landings. Gold shows the printed landing edges.';
    }
  }
  let height;
  function resize(){
    if(!dialog.open)return;
    const w=canvas.clientWidth,h=canvas.clientHeight;
    renderer.setSize(w,h,false);
    const half=Math.max(height,height*1.55*h/w)/2;
    cam.top=half;cam.bottom=-half;cam.right=half*w/h;cam.left=-cam.right;cam.updateProjectionMatrix();render();
  }
  function pose(top){
    if(report.overview&&step.plan&&overview===top){
      overview=!top;draw(current);
    }
    const bounds=new T.Box3().setFromObject(scene);
    bounds.getCenter(orbit.target);
    height=bounds.getSize(new T.Vector3()).length()*(step.id==='casing'?.82:1.08);
    // Looking along the F cross flight hides its left edge behind the treads.
    const angle=section?new T.Vector3(38,26,85):step.id==='grand'?new T.Vector3(-56,87,46):new T.Vector3(22,60,80);
    cam.position.copy(orbit.target).add(top?(section?new T.Vector3(0,0,100):new T.Vector3(0,100,.001)):angle);
    const focus=top&&report.focus?.(step);
    if(focus){
      orbit.target.copy(xyz(focus.center));
      cam.position.copy(orbit.target).add(section?new T.Vector3(0,0,100):new T.Vector3(0,100,.001));
      const aspect=canvas.clientWidth/canvas.clientHeight;
      height=Math.max(focus.height,focus.width/aspect)/Math.max(1,1.55/aspect);
    }
    cam.zoom=1;orbit.update();resize();
  }
  $('caption').textContent=step.title+' · 3D comparison';
  dialog.showModal();
  draw(report.trial);pose(!!report.focus);
  orbit.addEventListener('change',render);
  const observer=new ResizeObserver(resize);observer.observe(canvas);
  $('old').onclick=()=>{draw(report.before);render();};
  $('new').onclick=()=>{draw(report.trial);render();};
  $('plan').onclick=()=>pose(true);$('iso').onclick=()=>pose(false);
  angleInput.oninput=()=>{
    $('degrees').textContent=angleInput.value+'°';
    draw(current);render();
  };
  dialog.onclose=()=>{angleInput.oninput=null;observer.disconnect();orbit.dispose();clear();renderer.dispose();};
}