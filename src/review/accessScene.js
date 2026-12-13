import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {elevation} from '../ship/escapeStudy.js';
import {levels} from '../ship/envelope.js';
import {flight,connectedFlights} from '../ship/access.js';

const vector=([x,y,z])=>new T.Vector3(x,z,-y);
const close=p=>[...p,p[0]];

function stairPolygons(c){
  const faces=c.flights.flatMap(f=>f.treads.map(t=>t.polygon.map(p=>[...p,t.z])));
  if(c.landing)faces.push(c.landing.map(p=>[...p,c.z]));
  return faces;
}

function bounds(points){
  const x=points.map(p=>p[0]),y=points.map(p=>p[1]);
  return {a:Math.min(...x),b:Math.max(...x),lo:Math.min(...y),hi:Math.max(...y)};
}
const overlaps=(p,r,pad=0)=>p.a<r.b+pad&&p.b>r.a-pad&&p.lo<r.hi+pad&&p.hi>r.lo-pad;

// Decide which rises belong in the cutaway before clipping the surrounding
// decks. A single overlapping flight brings its entire landing and returns.
export function accessFrame(model,q,stack){
  const runs=stack?connectedFlights(model.runs,q):[q];
  const local=bounds(runs.flatMap(t=>t.corners));
  const climbs=model.report.climbs;
  const adjacent=stack?climbs.filter(c=>!c.trial&&runs.some(t=>
    (c.from===t.to||c.to===t.from)&&c.flights.some(f=>f.treads.some(step=>overlaps(bounds(step.polygon),t))))):[];
  const focus=[...runs.map(r=>r.c),...adjacent];
  const low=Math.min(...focus.map(c=>levels.indexOf(c.from)));
  const high=Math.max(...focus.map(c=>levels.indexOf(c.to)));
  const range=levels.slice(low,high+1);
  const rises=climbs.filter(c=>range.includes(c.from)&&range.includes(c.to)&&
    (focus.includes(c)||stairPolygons(c).some(p=>overlaps(bounds(p),local,1))));
  const points=rises.flatMap(c=>stairPolygons(c).flat());
  // Both directions share the same camera, even when the user has orbited.
  for(const t of runs)for(const p of [...t.approaches,...(t.reverse?.approaches??[])])
    for(const [a,b] of p.p)points.push([a,b,elevation(model.ship,p.d,a,b)+.012]);
  const box=bounds(points),x=(box.a+box.b)/2,y=(box.lo+box.hi)/2;
  const z=(Math.min(...rises.map(c=>c.bottom))+Math.max(...rises.map(c=>c.top)))/2;
  // Enclose the stair vertices at every orbit angle, including narrow panes.
  const radius=Math.max(...points.map(([a,b,h])=>Math.hypot(a-x,b-y,h-z)));
  return {range,rises,x,y,z,dx:(box.b-box.a)/2+.65,dy:(box.hi-box.lo)/2+.75,
    size:2*radius+.72,returnView:adjacent.some(c=>c.flights.length>1)};
}

export function accessScene(el,model){
  const scene=new T.Scene(),objects=new T.Group(),camera=new T.OrthographicCamera(-1,1,1,-1,.05,220);
  const render=new T.WebGLRenderer({canvas:el,antialias:true});
  render.setClearColor(0x0d232c);render.setPixelRatio(Math.min(devicePixelRatio,2));
  const controls=new OrbitControls(camera,el);
  controls.minZoom=.25;controls.maxZoom=10;
  const sun=new T.DirectionalLight(0xfff2da,1.8);
  sun.position.set(-6,17,4);
  scene.add(objects,sun,new T.HemisphereLight(0xfffafa,0xbcd7ea,1.9));
  const draw=()=>render.render(scene,camera);
  controls.addEventListener('change',draw);
  let size=6,centre,eye;
  function resize(){
    const w=el.clientWidth,h=el.clientHeight;
    if(!w||!h)return;
    render.setSize(w,h,false);
    const a=w/h,b=size*.5/Math.min(1,a);
    Object.assign(camera,{left:-a*b,right:a*b,top:b,bottom:-b});
    camera.updateProjectionMatrix();draw();
  }
  new ResizeObserver(resize).observe(el);
  function reset(top=false){
    camera.zoom=1;controls.target.copy(centre);
    camera.position.copy(centre).add(top?new T.Vector3(0,60,.001):eye);
    controls.update();resize();
  }
  function mesh(polys,color,opacity=1){
    const vertices=[];
    for(const p of polys)for(let j=2;j<p.length;j++)vertices.push(vector(p[0]),vector(p[j-1]),vector(p[j]));
    if(!vertices.length)return;
    const g=new T.BufferGeometry().setFromPoints(vertices);
    g.computeVertexNormals();
    objects.add(new T.Mesh(g,new T.MeshStandardMaterial({side:T.DoubleSide,color,
      opacity,transparent:opacity<1,depthWrite:opacity===1,polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:1})));
  }
  function lines(paths,color){
    const g=new T.BufferGeometry().setFromPoints(paths.flatMap(p=>p.slice(1).flatMap((a,j)=>[vector(p[j]),vector(a)])));
    objects.add(new T.LineSegments(g,new T.LineBasicMaterial({color})));
  }
  function show(q,reverse,stack,reframe=true){
    for(const o of objects.children){o.geometry.dispose();o.material.dispose();}objects.clear();
    const {ship}=model;
    const frame=accessFrame(model,q,stack);
    const {range,rises,x,y,z,dx,dy}=frame;
    centre=vector([x,y,z]);size=frame.size;
    eye=frame.returnView?new T.Vector3(50*q.sign,5,-8):
      q.across?new T.Vector3(-50,28,19):new T.Vector3(-20*q.sign,29,49);
    render.clippingPlanes=[new T.Plane(new T.Vector3(1,0,0),dx-x),new T.Plane(new T.Vector3(-1,0,0),dx+x),
      new T.Plane(new T.Vector3(0,0,1),dy+y),new T.Plane(new T.Vector3(0,0,-1),dy-y)];
    for(const d of range){
      const f=ship.floors.find(f=>f.d===d);
      const at=([a,b])=>[a,b,elevation(ship,d,a,b)+.006];
      mesh([...f.faces,...f.changes].filter(p=>p[0][0]<x+dx&&p[1][0]>x-dx),0x568394,d===range[0]?.67:.25);
      for(const h of f.holes.filter(h=>h.a<x+dx&&h.b>x-dx&&h.hi>y-dy&&h.lo<y+dy)){
        const rim=close(h.outline.map(at));
        lines([rim],h.name===q.id?0xffce88:0x99c4cf);
        mesh(rim.slice(1).map(([a,b,z],j)=>{
          const [u,v,h]=rim[j];return [[a,b,z],[u,v,h],[u,v,h-.075],[a,b,z-.075]];
        }),0x7bb3bf,.62);
      }
      if(stack&&!reverse)for(const w of model.walks.filter(w=>w.d===d))
        mesh(w.parts.map(p=>p.polygon.map(at)),0x53efbf,.5);
    }
    for(const c of rises){
      const hot=c.name===q.id;
      const rise=hot&&reverse?flight(ship,q,-q.sign):c;
      const polygons=stairPolygons(rise);
      mesh(polygons,hot?0xffab46:0x86c6d1,hot?1:.72);
      lines(polygons.map(close),hot?0x693811:0x447989);
      if(!hot)continue;
      const steps=rise.flights[0].treads;
      const sides=steps.flatMap(({polygon:p,z},j)=>{
        const z0=j?steps[j-1].z:rise.bottom;
        const quad=(a,b)=>[[...p[a],z0],[...p[b],z0],[...p[b],z],[...p[a],z]];
        return [q.across?quad(0,1):quad(0,3)];
      });
      const end=steps.at(-1);
      sides.push((q.across?[3,2,2,3]:[1,2,2,1]).map((j,k)=>[...end.polygon[j],k<2?end.z:rise.top]));
      mesh(sides,0xc57631);
      const ends=reverse?q.reverse.approaches:q.approaches;
      for(const p of ends)mesh([p.p.map(([u,v])=>[u,v,elevation(ship,p.d,u,v)+.012])],p.clear?0x54efb6:0xff4a4a,.77);
    }
    if(reframe)reset();else draw();
    return frame;
  }
  return {show,reset};
}
