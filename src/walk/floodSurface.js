import * as T from 'three';
import {reflectFrame} from './reflection.js';
import {spray} from './floodSpray.js';

// Surface vertices share depth and velocity within one room only.
// In particular a flooded adjoining room cannot lift a dry floor across
// the wall. Only open thresholds blend the two waterlines.
export function skin(grid){
  const {cells,at,xs,ys,hole}=grid;
  const pos=[],indices=[],nodes=[],keys=new Map();
  function node(i,j,room){
    const key=(i+j*xs.length)*grid.rooms.length+grid.rooms.indexOf(room);
    if(keys.has(key))return keys.get(key);
    const ids=[at(i,j),at(i-1,j),at(i,j-1),at(i-1,j-1)].filter(n=>n&&cells[n].room===room);
    const id=nodes.length;keys.set(key,id);
    pos.push(xs[i],ys[j],0);nodes.push(ids);
    return id;
  }
  function quad(a,b,c,d){indices.push(a,b,c,a,c,d);}
  for(let k=1;k<cells.length;k++){
    const {i,j,room}=cells[k];
    quad(node(i,j,room),node(i+1,j,room),node(i+1,j+1,room),node(i,j+1,room));
  }
  // Sample the approach to the stair lip as well as the opening itself.
  function fixed(x,y,ids=null){
    const n=nodes.length;nodes.push(ids);pos.push(x,y,0);return n;
  }
  const approach=[],seams=[];
  if(hole){
    const inlet=new Map(grid.edges.map((e,k)=>[e,k]).filter(([e])=>!e.a).map(([e,k])=>[e.b,k]));
    const cuts=ys.filter(y=>y>=hole.lo&&y<=hole.hi);
    const lip=xs.filter(x=>x>=hole.a&&x<=hole.b);
    const side=ys.indexOf(hole.hi),end=xs.indexOf(hole.b);
    const row=lip.map(x=>cuts.map(y=>{
      const i=fixed(x,y);
      const dest=grid.locate(hole.b+.04,Math.max(hole.lo+.01,Math.min(hole.hi-.01,y)));
      // The supply head is a hydraulic boundary condition. At the two
      // exposed edges meet the actual wet surface at its own elevation.
      const xi=xs.indexOf(x),yi=ys.indexOf(y);
      const across=at(Math.min(xi,end-1),side);
      const adjacent=across?node(xi,side,cells[across].room):null;
      const front=dest?node(end,yi,cells[dest].room):null;
      if(dest)approach.push({i,front,adjacent,flux:inlet.get(dest),blend:(hole.b-x)/(hole.b-hole.a),
        lateral:(y-hole.lo)/(hole.hi-hole.lo)});
      const match=x===hole.b?front:y===hole.hi?adjacent:null;
      if(match!=null)seams.push({i,match});
      return i;
    }));
    for(let i=1;i<row.length;i++)for(let j=1;j<cuts.length;j++)
      quad(row[i-1][j-1],row[i][j-1],row[i][j],row[i-1][j]);
  }else for(const [x,y,u,v] of grid.reservoir){
    quad(fixed(x,y),fixed(u,y),fixed(u,v),fixed(x,v));
  }
  // Reconstruct the falling sheet in the last few centimetres on
  // either side of the sill. Co-located vertices agree at the jamb.
  const lips=[];
  for(const t of grid.doors)for(let i=0;i<nodes.length;i++){
    const x=pos[i*3]-t.cx,y=pos[i*3+1]-t.cy;
    const s=x*t.dx+y*t.dy,f=x*t.nx+y*t.ny;
    if(Math.abs(s)>t.width*.5+.035||Math.abs(f)>.34)continue;
    const u=Math.min(t.span*.44,Math.max(-t.span*.44,s));
    const sample=k=>grid.locate(t.cx+u*t.dx+k*t.nx,t.cy+u*t.dy+k*t.ny);
    const a=sample(-.069),b=sample(.069);
    if(hole&&(!a||!b))continue;
    lips.push({i,t,a,b,weight:Math.exp(-Math.abs(f)*10)});
  }
  const geometry=new T.BufferGeometry();
  const p=new T.Float32BufferAttribute(pos,3),data=new T.Float32BufferAttribute(new Float32Array(nodes.length*2),2);
  const drift=new T.Float32BufferAttribute(new Float32Array(nodes.length*2),2);
  const vx=new Float32Array(cells.length),vy=new Float32Array(cells.length);
  const currents=grid.edges.map(({a,b})=>{
    if(!a)return {a,b,x:hole?1:grid.control.nx,y:hole?0:grid.control.ny};
    return {a,b,x:Math.sign(cells[b].x-cells[a].x),y:Math.sign(cells[b].y-cells[a].y)};
  });
  for(const attr of [p,data,drift])attr.setUsage(T.DynamicDrawUsage);
  geometry.setAttribute('position',p);geometry.setAttribute('flow',data);
  geometry.setAttribute('drift',drift);geometry.setIndex(indices);
  return {geometry,update(sim){
    vx.fill(0);vy.fill(0);
    for(let i=0;i<currents.length;i++){
      const {a,b,x,y}=currents[i],q=sim.q[i]*.5;
      vx[a]+=x*q;vy[a]+=y*q;vx[b]+=x*q;vy[b]+=y*q;
    }
    for(let i=0;i<nodes.length;i++){
      const ids=nodes[i];
      if(!ids){
        const z=sim.upstream?.(p.getX(i),p.getY(i))??sim.source;
        p.setZ(i,z);data.setXY(i,hole?1:Math.max(0,z-grid.sill+.01),.32);continue;
      }
      let z=0,h=0,v=0,x=0,y=0;
      for(const n of ids){
        h+=sim.depth[n];z+=cells[n].bed;v+=sim.energy[n];
        x+=vx[n];y+=vy[n];
      }
      const scale=1/Math.max(h+.02*ids.length,Math.hypot(x,y));
      drift.setXY(i,x*scale,-y*scale);
      p.setZ(i,(z+h)/ids.length+.0015);
      data.setXY(i,h/ids.length,v/ids.length);
    }
    for(const {i,front,adjacent,flux,blend,lateral} of approach){
      const level=p.getZ(front);
      const head=sim.upstream?.(p.getX(i),p.getY(i))??sim.source;
      // Pressure consumed by the stair throat is not a standing column
      // above the landing. Bound the surface rise by the discharge's
      // velocity head, using critical depth at the thin advancing front.
      const q=sim.q[flux]??0;
      const depth=Math.max(.001,data.getX(front),Math.cbrt(q*q/9.81));
      const speed=q/depth;
      const rise=Math.min(speed*speed/19.62,Math.max(0,head-level));
      const side=adjacent!=null&&data.getX(adjacent)>.001?p.getZ(adjacent):level;
      const weight=lateral*blend/(blend+1-lateral+.00001);
      p.setZ(i,Math.min(head,level+(side-level)*weight+rise*blend*(1-lateral)));
      data.setXY(i,1,.08+Math.min(1.2,Math.abs(speed)*.55));
      drift.setXY(i,Math.min(1,Math.max(-1,speed)),0);
    }
    const level=k=>k?cells[k].bed+sim.depth[k]:sim.source;
    for(const {i,t,a,b,weight} of lips){
      if(sim.closed&&t===grid.control)continue;
      const lo=level(a),hi=level(b);
      if(Math.max(lo,hi)<=t.z+.015)continue;
      const drop=Math.abs(hi-lo);
      const crest=(lo+hi)*.5+.14*drop;
      const shift=(crest-p.getZ(i))*weight;
      p.setZ(i,p.getZ(i)+shift);
      data.setXY(i,Math.max(0,data.getX(i)+shift),Math.max(data.getY(i),weight*Math.min(1.9,drop*9)));
    }
    for(const {i,match} of seams){
      if(data.getX(match)<=.001)continue;
      p.setZ(i,p.getZ(match));
      data.copyAt(i,data,match);drift.copyAt(i,drift,match);
    }
    p.needsUpdate=data.needsUpdate=drift.needsUpdate=true;
    geometry.computeVertexNormals();
  }};
}

const vertexShader=`
  attribute vec2 flow;
  attribute vec2 drift;
  varying vec3 slope;
  varying vec2 speed;
  varying vec3 wp;
  varying vec2 current;
  uniform float clock;
  void main(){
    current=flow;
    slope=mat3(modelMatrix)*normal;
    speed=drift;
    vec3 p=position;
    float wave=sin(p.x*14.+p.y*9.-clock*4.)*.5+sin(p.y*25.-p.x*5.+clock*3.)*.32+
      sin(p.x*21.+p.y*32.-clock*5.)*.18;
    p.z+=min(.012,flow.x*.25)*wave*(.23+clamp(flow.y*1.3,0.,1.));
    wp=(modelMatrix*vec4(p,1.)).xyz;
    gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
  }`;
const fragmentShader=`
  varying vec3 slope;
  varying vec2 speed;
  varying vec3 wp;
  varying vec2 current;
  uniform float clock,hasReflection,brightness;
  uniform mat4 mirrorVP;
  uniform sampler2D reflected,behind,opaqueDepth;
  uniform vec2 pixel;
  uniform float refractScene;
  float hash(vec2 p){
    vec3 a=fract(vec3(p.xyx)*vec3(.1031,.11369,.13787));
    a+=dot(a,a.yzx+19.19);return fract((a.x+a.y)*a.z);
  }
  float noise(vec2 p){
    vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
    return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
               mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
  }
  void main(){
    vec2 p=wp.xz;
    vec2 uvScene=gl_FragCoord.xy*pixel;
    if(refractScene>0. && texture2D(opaqueDepth,uvScene).r<gl_FragCoord.z)discard;
    float h=current.x,s=clamp(current.y,0.,2.),film=clamp(-current.y,0.,1.);
    // Crossfade two short advection intervals so gradients around
    // furniture never stretch the ripple pattern indefinitely.
    float phase=fract(clock*1.22);
    vec2 a=p-speed*(phase-.5)*.54,b=p-speed*(fract(phase+.5)-.5)*.54;
    float blend=abs(phase*2.-1.);
    float fleck=mix(noise(a*67.),noise(b*67.),blend);
    if(h<.0007+.0014*fleck&&film<.01)discard;
    vec3 eye=normalize(cameraPosition-wp);
    vec3 n=normalize(slope);
    if(n.y<0.)n=-n;
    float t=clock;
    vec2 d=mix(vec2(noise(a*9.+t*.3),noise(a.yx*12.-t*.4)),
               vec2(noise(b*9.+t*.3),noise(b.yx*12.-t*.4)),blend)-.5;
    d+=.45*vec2(sin(dot(p,vec2(17.,31.))+t*4.+d.y*3.),
                 sin(dot(p,vec2(-32.,22.))-t*3.+d.x*2.));
    d+=.23*vec2(sin(p.x*85.+p.y*16.+t*7.),cos(p.y*76.-t*5.+p.x*12.));
    n=normalize(n+vec3(d.x,0.,d.y)*(.043+s*.106));
    float mu=clamp(dot(n,eye),0.,1.);
    float fres=.045+.94*pow(1.-mu,3.2);
    vec4 coord=mirrorVP*vec4(wp,1.);
    vec2 uv=.5+.5*coord.xy/max(coord.w,.001)+d*(.008+.025*s);
    vec3 reflection=texture2D(reflected,clamp(uv,.001,.999)).rgb;
    float valid=hasReflection*smoothstep(0.,.03,min(min(uv.x,uv.y),min(1.-uv.x,1.-uv.y)));
    reflection=mix(vec3(.32,.37,.36)*brightness,reflection,valid);
    float absorb=1.-exp(-2.9*h/max(.18,mu));
    vec3 body=mix(vec3(.105,.225,.195),vec3(.012,.069,.079),absorb)*brightness;
    float foam=smoothstep(.65,1.57,s)*smoothstep(.46,.85,.48*fleck+.52*mix(noise(a*24.+d),noise(b*24.+d),blend));
    float glint=pow(max(0.,dot(n,normalize(eye+vec3(.36,.86,-.22)))),86.);
    vec3 rgb=mix(body,reflection,.15+.8*fres);
    if(refractScene>0.){
      vec2 shift=(d*(.009+s*.014)+vec2(0.,.029))*smoothstep(0.,.23,h);
      vec2 hit=clamp(uvScene+shift,.001,.999);
      if(texture2D(opaqueDepth,hit).r<=gl_FragCoord.z)hit=uvScene;
      vec3 floorCol=texture2D(behind,hit).rgb;
      vec3 trans=exp(-vec3(3.8,2.15,1.63)*h/max(.32,mu));
      vec3 through=mix(body,floorCol*vec3(.63,.79,.86),trans);
      rgb=mix(through,reflection,.095+.885*fres);
    }
    rgb+=vec3(.95,.9,.75)*glint*.37*brightness;
    rgb=mix(rgb,vec3(.79,.88,.84)*brightness,foam*.89);
    float alpha=clamp(.26+.64*absorb+fres*.79+foam,.0,.97)*smoothstep(.0007,.005,h);
    if(refractScene>0.)alpha=smoothstep(.0007,.005,h);
    if(film>0.){
      float damp=film*(.67+.33*noise(p*16.));
      vec3 coat=mix(vec3(.022,.031,.035)*brightness,reflection,.12+.5*fres);
      rgb=mix(rgb,coat,1.-smoothstep(.002,.009,h));
      alpha=max(alpha*smoothstep(.002,.009,h),damp*(.32+.40*fres));
    }
    gl_FragColor=vec4(rgb,alpha);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;

export function floodSurface(view,grid,sim,section=null){
  const surface=section??skin(grid),mirror=new T.PerspectiveCamera();
  const target=new T.WebGLRenderTarget(768,480,{samples:view.camera.userData.filmReflectionSamples??0,type:view.renderer.extensions.has('EXT_color_buffer_float')?T.HalfFloatType:T.UnsignedByteType});
  const uniforms={clock:{value:0},hasReflection:{value:0},brightness:{value:1},
    mirrorVP:{value:new T.Matrix4()},reflected:{value:target.texture},
    pixel:{value:new T.Vector2()},refractScene:{value:0},behind:{value:null},opaqueDepth:{value:null}};
  const material=new T.ShaderMaterial({vertexShader,fragmentShader,uniforms,
    transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true});
  const mesh=new T.Mesh(surface.geometry,material);
  mesh.name='Flood water';mesh.rotation.x=-Math.PI/2;mesh.frustumCulled=false;
  const overlay=new T.Scene();
  const jets=section?null:spray(grid,uniforms);
  overlay.add(mesh);
  if(jets)overlay.add(jets.points);
  let last=-1,light=-1,level=-1,closed=null;
  const pose=new T.Matrix4();
  function reflect(camera,renderer,scene,normal,rippleTime=sim.seconds){
    mesh.visible=section?['slice','walk'].includes(view.state.mode):
      view.state.mode==='walk'&&view.state.cut===grid.d;
    if(!mesh.visible)return;
    if(sim.closed!==closed){last=light=-1;closed=sim.closed;}
    if(section||sim.seconds!==last){
      surface.update(sim);jets?.update(sim);last=sim.seconds;
    }
    uniforms.clock.value=rippleTime;
    const here=grid?.locate(camera.position.x,-camera.position.z);
    const z=section?section.level(camera):here&&sim.depth[here]>.01?grid.cells[here].bed+sim.depth[here]:
      Math.min(sim.source,grid.sill+sim.volume()/grid.floorArea);
    camera.updateMatrixWorld();
    if(light===view.state.time&&pose.equals(camera.matrixWorld)&&Math.abs(level-z)<.018)return;
    level=z;pose.copy(camera.matrixWorld);light=view.state.time;
    uniforms.brightness.value=[1,.78,.53][light];
    uniforms.hasReflection.value=0;
    if(level<0||camera.position.y<=level+.08||!reflectFrame(camera,mirror,level,normal))return;
    uniforms.mirrorVP.value.multiplyMatrices(mirror.projectionMatrix,mirror.matrixWorldInverse);
    const prev=renderer.getRenderTarget();
    mesh.visible=false;
    try{
      renderer.setRenderTarget(target);renderer.clear();renderer.render(scene,mirror);
      uniforms.hasReflection.value=1;
    }finally{renderer.setRenderTarget(prev);mesh.visible=true;}
  }
  function draw(renderer,camera,frame){
    if(!mesh.visible)return;
    uniforms.refractScene.value=frame?1:0;
    // With an opaque colour/depth input the shader composites refraction
    // itself. Keep only the closest sheet along each sight line.
    material.depthWrite=!!frame;
    uniforms.behind.value=frame?.texture??null;
    uniforms.opaqueDepth.value=frame?.depthTexture??null;
    const size=renderer.getDrawingBufferSize(uniforms.pixel.value);
    size.set(1/size.x,1/size.y);
    const auto=renderer.autoClear;
    renderer.autoClear=false;
    try{renderer.render(overlay,camera);}finally{renderer.autoClear=auto;}
  }
  return {reflect,draw,dispose(){jets?.dispose();surface.geometry.dispose();material.dispose();target.dispose();}};
}
