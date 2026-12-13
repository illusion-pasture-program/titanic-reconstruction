import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {levels} from '../ship/envelope.js';
import {deckZ} from '../ship/hull.js';
import {liveRoom} from '../../alignment/published-electric.mjs';
import {lineAt} from '../ship/bays.js';

const V=([x,y,z])=>new T.Vector3(x,z,-y);
const closed=p=>[...p,p[0]];
const pairs=p=>p.slice(1).map((q,i)=>[p[i],q]);
const index=d=>levels.indexOf(d);
export function bayScene(canvas,ship,report){
  const renderer=new T.WebGLRenderer({canvas,antialias:true});
  renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.setClearColor(0x0a1b23);
  const scene=new T.Scene(),group=new T.Group();
  const cam=new T.OrthographicCamera(-1,1,1,-1,.01,500);
  const controls=new OrbitControls(cam,canvas);
  const sun=new T.DirectionalLight(0xfff7de,1.6);sun.position.set(-10,24,12);
  scene.add(group,sun,new T.HemisphereLight(0xfffffe,0x94a7cb,1.85));
  const draw=()=>renderer.render(scene,cam);
  controls.addEventListener('change',draw);
  let size=40,centre=new T.Vector3(),eye=new T.Vector3(31,56,54);
  function resize(){
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if(!w||!h)return;
    renderer.setSize(w,h,false);
    const a=w/h,t=size*.5/Math.min(a,1);
    cam.left=-t*a;cam.right=t*a;cam.top=t;cam.bottom=-t;
    cam.updateProjectionMatrix();draw();
  }
  function pose(top=false){
    controls.target.copy(centre);
    cam.position.copy(centre).add(top?new T.Vector3(0,80,.0001):eye);
    cam.zoom=1;controls.update();resize();
  }
  new ResizeObserver(resize).observe(canvas);
  function mesh(faces,color,opacity=1,concave=false){
    if(!faces.length)return;
    const verts=[];
    for(const p of faces){
      if(concave){
        const ind=T.ShapeUtils.triangulateShape(p.map(([x,y])=>new T.Vector2(x,y)),[]);
        for(const t of ind)for(const i of t)verts.push(V(p[i]));
      }else for(let i=2;i<p.length;i++)verts.push(V(p[0]),V(p[i-1]),V(p[i]));
    }
    const g=new T.BufferGeometry().setFromPoints(verts);g.computeVertexNormals();
    group.add(new T.Mesh(g,new T.MeshStandardMaterial({color,side:T.DoubleSide,
      transparent:opacity<1,depthWrite:opacity===1,opacity,polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:1})));
  }
  function lines(paths,color,opacity=1){
    if(!paths.length)return;
    const pts=paths.flatMap(p=>pairs(p).flatMap(pair=>pair.map(V)));
    group.add(new T.LineSegments(new T.BufferGeometry().setFromPoints(pts),
      new T.LineBasicMaterial({color,transparent:opacity<1,opacity})));
  }
  function show(cell,column,focus,stack,reset,pin,readings=[],model=ship,run=null,showRun=true,detail=null){
    for(const m of group.children){m.material.dispose();m.geometry.dispose();}
    group.clear();
    const j=column.indexOf(cell),visible=detail?column.filter(c=>detail.decks.includes(c.d)):run?column.filter(c=>c.d==='C'||c.d==='B'):stack?column:column.slice(Math.max(0,j-1),j+2);
    const pts=visible.flatMap(c=>c.faces.flat()),box=new T.Box3().setFromPoints(pts.map(V));
    centre=box.getCenter(new T.Vector3());
    size=box.getSize(new T.Vector3()).length()*1.04;
    eye.set(31,56,54);
    if(detail){
      centre=V(detail.target);eye.set(...detail.eye);size=detail.size;
      if(detail.trace)lines([detail.trace],0xffad47);
    }
    if(run){
      centre=V(run.up[0]).lerp(V(run.up[1]),.5);
      eye.set(Math.sign(run.footX-run.topX)*78,45,-Math.sign(run.y)*34);
      size=7;
    }
    const [a,b]=cell.x;
    renderer.clippingPlanes=[new T.Plane(new T.Vector3(1,0,0),-box.min.x+.01),
      new T.Plane(new T.Vector3(-1,0,0),box.max.x+.01)];
    // Clip both sides of a longitudinal section. Otherwise the far strip
    // of F beyond the opening looks like a solid floor across the court.
    if(detail?.sectionDepth)renderer.clippingPlanes.push(
      new T.Plane(new T.Vector3(0,0,-1),.01),
      new T.Plane(new T.Vector3(0,0,1),detail.sectionDepth));
    const shown=d=>visible.some(c=>c.d===d);
    for(const c of visible){
      const f=model.floors[index(c.d)],main=c===cell;
      if(run)mesh(c.faces,c.d==='B'?0x709ebf:0x39817c);
      else mesh(c.faces,main?0x5997a6:0x6596b5,main?1:stack?.115:.16);
      mesh(f.joints,0xcb9a67,main?.89:.19);
      for(const hole of c.holes){
        const p=hole.outline.map(([x,y])=>{
          const s=f.strips.find(s=>s.a<=x+.00001&&s.b>=x-.00001);
          return [x,y,s.z(x,y)+.018];
        });
        const hot=hole.name===focus;
        lines([closed(p)],hot?0xffb04e:0xaff8ec,hot||main?1:.48);
        if(hot)mesh(pairs(closed(p)).map(([u,v])=>[u,v,[v[0],v[1],v[2]-.16],[u[0],u[1],u[2]-.16]]),0xffac45);
      }
      if(c.d==='tankTop'&&c.bay==='N-M')for(const bed of liveRoom.beds){
        const base=bed.ring.map(p=>[...p,bed.base]),top=bed.ring.map(p=>[...p,bed.top]);
        mesh([top],0x6fd1c4,1,true);
        mesh(base.map((p,i)=>{const k=(i+1)%base.length;return [p,base[k],top[k],top[i]];}),0x50857f);
      }
      for(const house of model.walls.filter(w=>w.d===c.d)){
        const path=closed(house.ring),top=path.map(([x,y])=>[x,y,deckZ(house.top,x)]);
        const bottom=path.map(([x,y])=>[x,y,deckZ(c.d,x)]);
        mesh(pairs(bottom).map(([p,q],i)=>[p,q,top[i+1],top[i]]),0xe3e9db,main?.47:.16);
        lines([bottom,top],0xffeed1,.6);
      }
      // Show the actual intersection of each standing wall with this surface.
      // A full-height extrusion would invent doors and panel heights.
      for(const ref of [c.aft,c.fore])if(ref.active){
        const segments=[];
        for(const face of c.faces)for(const [u,v] of pairs(closed(face))){
          if([u,v].every(([x,y])=>Math.abs(x-lineAt(ref,y))<.00001))segments.push([u,v]);
        }
        lines(segments,0xffe5ab,main?1:.35);
      }
    }
    for(const s of model.spans)if(shown(s.from)&&shown(s.to)){
      if(['well','machinery'].includes(s.kind)){
        mesh(s.walls,s.trial?0xffad47:0x4cbbaf,s.trial?.42:.53);mesh(s.trunks,0x789ad2,.5);
      }else{
        const hot=s.name===focus;
        lines(s.walls.filter((_,i)=>s.kind!=='shaft'||i%12===0).map(p=>[p[0],p[3]]),hot?0xffac45:0x86caff,.75);
        if(s.trial&&s.base){
          const rim=closed(s.base.map(([x,y,z])=>[x,y,z+.02]));
          lines([rim],hot?0xffac45:0x86caff);
          if(hot)mesh(s.walls,0xffac45,.32);
        }
      }
    }
    const treads=[];
    const step=t=>treads.push(t.polygon.map(p=>[...p,t.z]));
    for(const c of report.climbs)if(shown(c.from)&&shown(c.to)){
      if(c.landing)step({polygon:c.landing,z:c.z});
      for(const f of c.flights)f.treads.forEach(step);
    }
    if(a<report.passage.run[5][0]&&b>report.passage.entry){
      const {floor,run,exits}=report.passage;
      if(shown('tankTop'))mesh([run.map(p=>[...p,floor])],0x91b5b7,1,true);
      for(const t of [...report.spirals.flat(),...exits])if(t.z>=box.min.y-.02&&t.z<=box.max.y+.02)step(t);
    }
    mesh(treads,0xffbd68,1,true);lines(treads.map(closed),0x824d23);
    if(run&&showRun){
      mesh([run.outline],0xff932e,.92);
      lines([closed(run.outline),run.up],0xffdf98);
    }
    // Independent plan readings. Rings deliberately leave the floor intact.
    for(const [x,y,z] of readings){
      const marker=new T.Mesh(new T.RingGeometry(.68,.85,48),
        new T.MeshBasicMaterial({color:0xff9124,depthTest:false,transparent:true,side:T.DoubleSide}));
      marker.rotation.x=-Math.PI/2;marker.position.copy(V([x,y,z]));marker.renderOrder=99;
      group.add(marker);
    }
    if(pin){
      const mark=new T.Mesh(new T.SphereGeometry(.37,20,16),new T.MeshBasicMaterial({color:0xff485e,depthTest:false,transparent:true}));
      mark.position.copy(V(pin));mark.renderOrder=100;group.add(mark);
    }
    if(reset)pose();else draw();
  }
  return {pose,show};
}
