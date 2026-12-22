import * as T from 'three';
import {waterEdge} from './waterEdge.js';
import {reflectFrame} from './reflection.js';
import {inside} from '../ship/partitions.js';
import {eyeHeight} from './navigation.js';
import {ripplePatch} from './ripples.js';
import {spray,footSpray,impactSpray} from './floodSpray.js';

// q is discharge per metre of opening. Limit the visible crest to a
// fraction of the available velocity head, even at the first thin spill.
export function stairFlow(q,h,head){
  const depth=Math.max(.001,h,Math.cbrt(q*q/9.81));
  const speed=q/depth;
  return {speed,lift:.12*Math.min(Math.max(0,head),speed*speed/19.62)};
}

// Surface vertices share depth and velocity within one room only.
// In particular a flooded adjoining room cannot lift a dry floor across
// the wall. Only open thresholds blend the two waterlines.
export function skin(grid){
  const {cells,at,xs,ys,hole}=grid;
  const pos=[],indices=[],nodes=[],keys=new Map();
  function node(i,j,room){
    const {at,xs,ys}=grid.branches?.get(room)??grid;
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
  const approach=[],seams=[],supply=[];
  let stair;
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
    stair={row,cuts,lip};
    for(let i=1;i<row.length;i++)for(let j=1;j<cuts.length;j++)
      quad(row[i-1][j-1],row[i][j-1],row[i][j],row[i-1][j]);
  }else{
    // Share the upstream vertices so the normal turns continuously
    // through the accelerating water, including the last row at the sill.
    const pool=new Map();
    function corner(x,y){
      const key=x+'/'+y;
      if(!pool.has(key)){
        const i=fixed(x,y);
        pool.set(key,i);supply[i]=grid.supply.sample(x,y);
      }
      return pool.get(key);
    }
    for(const [x,y,u,v] of grid.reservoir)quad(corner(x,y),corner(u,y),corner(u,v),corner(x,v));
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
    const w=Math.max(0,1-Math.abs(f)/.34);
    const {delay,bed}=grid.branches?.has(t.room)?grid.supply.sample(t.cx-.08*t.nx,t.cy-.08*t.ny):{delay:0};
    lips.push({i,t,a,b,s,delay,bed,weight:w*w*(3-2*w)});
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
  // Sample the actual stair triangles, including the rolling crest,
  // so crossing a deck label cannot change the water at the eye.
  function stairLevel(x,y){
    const {row,cuts,lip}=stair;
    const i=Math.max(1,lip.findIndex(v=>v>=x)),j=Math.max(1,cuts.findIndex(v=>v>=y));
    const u=(x-lip[i-1])/(lip[i]-lip[i-1]),v=(y-cuts[j-1])/(cuts[j]-cuts[j-1]);
    const a=p.getZ(row[i-1][j-1]),b=p.getZ(row[i][j-1]),c=p.getZ(row[i][j]),d=p.getZ(row[i-1][j]);
    return a*(1-Math.max(u,v))+c*Math.min(u,v)+(u>v?b:d)*Math.abs(u-v);
  }
  return {geometry,stairLevel,update(sim){
    vx.fill(0);vy.fill(0);drift.array.fill(0);
    for(let i=0;i<currents.length;i++){
      const {a,b,x,y}=currents[i],q=sim.q[i]*.5;
      vx[a]+=x*q;vy[a]+=y*q;vx[b]+=x*q;vy[b]+=y*q;
    }
    for(let i=0;i<nodes.length;i++){
      const ids=nodes[i];
      if(!ids){
        const feed=supply[i],bed=feed?.bed??grid.sill;
        const z=sim.upstream?.(p.getX(i),p.getY(i))??(feed?sim.supply(sim.seconds,feed.delay,bed):sim.source);
        p.setZ(i,Math.max(bed,z));data.setXY(i,hole?1:Math.max(0,z-bed),.32);continue;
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
      // The velocity head at the lip is kinetic energy, not extra
      // standing water against the back wall. Match the adjacent pool
      // at the back, then run up smoothly along the flight. Let the
      // speed drive shear and aeration instead of a transverse wedge.
      const q=sim.q[flux]??0;
      const {speed,lift}=stairFlow(q,data.getX(front),head-level);
      const side=adjacent!=null&&data.getX(adjacent)>.001?p.getZ(adjacent):level;
      const end=blend*blend*(3-2*blend);
      const weight=end/(end+(1-end)*(1-lateral*lateral)+1e-7);
      const crest=lift*16*blend*blend*(1-blend)*(1-blend)*(1-lateral);
      p.setZ(i,Math.min(head,level+(side-level)*weight+crest));
      const shear=Math.sqrt(19.62*Math.abs(level-side))*lateral;
      const spread=(1-.48*end)*(1-.36*lateral*lateral);
      data.setXY(i,1,Math.min(1.5,Math.abs(speed)*.51*spread+shear*.34));
      drift.setXY(i,Math.min(1.8,Math.max(-1.8,speed))*spread,-.33*shear);
    }
    const level=(k,delay,bed)=>k?cells[k].bed+sim.depth[k]:delay?sim.supply(sim.seconds,delay,bed):sim.source;
    for(const {i,t,a,b,s,weight,delay,bed} of lips){
      const open=sim.angle(t);
      if(!open||sim.seconds<delay)continue;
      const lo=level(a,delay,bed),hi=level(b,delay,bed);
      if(Math.max(lo,hi)<=t.z+.015)continue;
      const drop=Math.abs(hi-lo);
      const across=Math.min(1,Math.abs(s)*2/t.span);
      const crest=(lo+hi)*.5+(.14-.084*across*across)*drop;
      const shift=(crest-p.getZ(i))*weight*open;
      p.setZ(i,p.getZ(i)+shift);
      data.setXY(i,Math.max(0,data.getX(i)+shift),Math.max(data.getY(i),open*weight*Math.min(1.62,drop*7.5)));
      // Match the normal component on both sides, including the
      // prescribed reservoir where there are no velocity samples.
      const jet=open*Math.sign(lo-hi)*Math.min(1.4,.62*Math.sqrt(19.62*drop))*(1-.37*across*across);
      drift.setXY(i,drift.getX(i)*(1-weight)+weight*jet*t.nx,
        drift.getY(i)*(1-weight)-weight*jet*t.ny);
    }
    for(const {i,match} of seams){
      if(data.getX(match)<=.001)continue;
      p.setZ(i,p.getZ(match));
      data.setY(match,Math.max(data.getY(match),data.getY(i)*.84));
      data.copyAt(i,data,match);drift.copyAt(i,drift,match);
    }
    p.needsUpdate=data.needsUpdate=drift.needsUpdate=true;
    geometry.computeVertexNormals();
  }};
}

const interaction=`
  uniform sampler2D ripples;
  uniform vec4 fieldArea;
  uniform float interact;
  uniform vec2 heightRange;
  vec2 localUV(vec2 p){return (p-fieldArea.xy)*fieldArea.z;}
  float windowWeight(vec2 uv){
    vec2 edge=min(uv,1.-uv);
    return interact*smoothstep(.015,.14,min(edge.x,edge.y));
  }
  float elevation(vec2 uv){
    return (texture2D(ripples,uv).r-128./255.)*(255./2300.);
  }
`;
const vertexShader=`${interaction}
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
    // The ship mesh has T junctions. Interpolating a nonlinear lift
    // over unequal edge spans tears it open. Keep its detail per pixel.
    #ifdef LOCAL_GRID
    float wave=sin(p.x*14.+p.y*9.-clock*4.)*.5+sin(p.y*25.-p.x*5.+clock*3.)*.32+
      sin(p.x*21.+p.y*32.-clock*5.)*.18;
    p.z+=clamp(flow.x*.25,0.,.012)*wave*(.23+clamp(flow.y*1.3,0.,1.));
    vec2 uv=localUV(position.xy);
    float ripple=elevation(uv)*windowWeight(uv)*smoothstep(heightRange.x,heightRange.x+.18,p.z)*(1.-smoothstep(heightRange.y-.18,heightRange.y,p.z));
    p.z+=clamp(ripple,-.32*flow.x,.32*flow.x);
    #endif
    wp=(modelMatrix*vec4(p,1.)).xyz;
    gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
  }`;
const fragmentShader=`${interaction}
  uniform vec2 clipRange;
  float distanceAt(float z){
    return clipRange.x*clipRange.y/mix(clipRange.y,clipRange.x,z);
  }
  varying vec3 slope;
  varying vec2 speed;
  varying vec3 wp;
  varying vec2 current;
  uniform float clock,hasReflection,brightness;
  uniform mat4 mirrorVP;
  uniform sampler2D reflected,behind,opaqueDepth;
  uniform vec2 pixel;
  uniform mat4 projectionMatrix;
  uniform float refractScene;
  ${waterEdge}
  void main(){
    float jet=1.-smoothstep(.64,.985,normalize(slope).y);
    vec2 p=wp.xz+jet*vec2(.26,.13)*(wp.y+clock*1.65);
    float edge=edgeDepth(wp.xz,current.x,clock);
    vec2 uvScene=gl_FragCoord.xy*pixel;
    float gap=1.;
    if(refractScene>0.){
      float z=texture2D(opaqueDepth,uvScene).r;
      if(z<gl_FragCoord.z)discard;
      gap=distanceAt(z)-distanceAt(gl_FragCoord.z);
    }
    float h=mix(edge,current.x,max(jet,step(.001,-current.y))),s=clamp(current.y,0.,2.),film=clamp(-current.y,0.,1.);
    vec2 a,b,swell;
    float blend=advectedWash(p,speed,clock,a,b,swell);
    vec2 eddy=p+.18*swell;
    float fleck=mix(edgeNoise(a*67.),edgeNoise(b*67.),blend);
    float fringe=.0014*fleck+.004*smoothstep(.21,.83,edgeNoise(eddy*4.));
    // Small tongues of wash feather the front within its wet footprint.
    float wash=edgeNoise(eddy*3.7+clock*vec2(.52,-.26));
    fringe+=.009*wash*wash*smoothstep(.01,.12,s+length(speed));
    if(!liquid(current)&&film<.001)discard;
    fringe=min(fringe,h*.32);
    h=max(h,0.);
    vec3 eye=normalize(cameraPosition-wp);
    vec3 n=normalize(slope);
    if(n.y<0.)n=-n;
    float t=clock;
    vec2 d=mix(vec2(edgeNoise(a*9.+t*.3),edgeNoise(a.yx*12.-t*.4)),
               vec2(edgeNoise(b*9.+t*.3),edgeNoise(b.yx*12.-t*.4)),blend)-.5;
    vec2 curl=p+.059*d+.11*vec2(edgeNoise(p*2.+t*.21),edgeNoise(p.yx*3.-t*.16));
    d+=.73*(vec2(edgeNoise(curl*17.-t*.8),edgeNoise(curl.yx*23.+t*.72))-.5);
    vec2 at=localUV(vec2(wp.x,-wp.z));
    vec4 local=texture2D(ripples,at);
    float fade=windowWeight(at)*local.a*smoothstep(heightRange.x,heightRange.x+.18,wp.y)*(1.-smoothstep(heightRange.y-.18,heightRange.y,wp.y));
    vec2 dx=vec2(fieldArea.w,0.);
    vec2 grad=vec2(elevation(at-dx)-elevation(at+dx),
                   elevation(at+dx.yx)-elevation(at-dx.yx))*(.5*fieldArea.z/fieldArea.w);
    float wake=local.g*fade;
    float crest=smoothstep(.012,.155,length(grad))*fade;
    d+=swell*.82;
    float bank=local.b*fade;
    // The local solver supplies directional waves and transported
    // foam at the actual wet contact, including individual chair legs.
    float rim=(1.-smoothstep(.002,.048,gap))*smoothstep(.03,.10,h);
    d+=grad*fade*20.+(vec2(fleck,edgeNoise(curl*41.))-.5)*wake*1.6;
    // A wet film lies flat. Fade the ripples as the water runs out.
    d*=smoothstep(.001,.026,h)*(1.-.41*wake);
    n=normalize(n+vec3(d.x,0.,d.y)*(.059+s*.092));
    float mu=clamp(dot(n,eye),0.,1.);
    float fres=.045+.94*pow(1.-mu,3.2);
    vec4 coord=mirrorVP*vec4(wp,1.);
    vec2 uv=.5+.5*coord.xy/max(coord.w,.001)+d*(.016+.023*s);
    vec3 reflection=texture2D(reflected,clamp(uv,.001,.999)).rgb;
    float valid=hasReflection*smoothstep(0.,.03,min(min(uv.x,uv.y),min(1.-uv.x,1.-uv.y)));
    reflection=mix(vec3(.32,.37,.36)*brightness,reflection,valid);
    float absorb=1.-exp(-2.9*h/max(.18,mu));
    vec3 body=mix(vec3(.105,.225,.195),vec3(.012,.069,.079),absorb)*brightness;
    float lace=mix(edgeNoise(a*18.+d),edgeNoise(b*18.+d),blend);
    float churn=clamp(wake*.82+crest*.38+bank*s*.44+rim*.12,0.,1.);
    float bubbles=mix(edgeNoise(a*103.+swell),edgeNoise(b*103.+swell),blend);
    float foam=bubbleCover(h,s,speed,churn,fleck,lace,bubbles);
    fres=min(.99,fres+.08*rim+.065*bank+.145*crest);
    float glint=pow(max(0.,dot(n,normalize(eye+vec3(.36,.86,-.22)))),410.);
    vec3 rgb=mix(body,reflection,.15+.8*fres);
    if(eye.y<0.){
      float window=smoothstep(.59,.74,-dot(eye,n));
      rgb=mix(vec3(.014,.082,.085),vec3(.38,.48,.43),window)*brightness;
    }
    if(refractScene>0.){
      vec2 shift=(d*(.012+s*.011)+vec2(0.,.023))*smoothstep(0.,.21,min(h,gap));
      vec2 hit=clamp(uvScene+shift,.001,.999);
      if(texture2D(opaqueDepth,hit).r<=gl_FragCoord.z)hit=uvScene;
      vec3 floorCol=texture2D(behind,hit).rgb;
      vec3 trans=exp(-vec3(3.8,2.15,1.63)*min(h/max(.32,mu),gap));
      vec3 through=mix(body,floorCol*vec3(.63,.79,.86),trans);
      rgb=mix(through,reflection,.095+.885*fres);
      if(dot(eye,slope)<0.){
        // At grazing incidence the submerged side reflects the room.
        // Project the reflected ray into the opaque pass instead of
        // filling the entire underside with a constant tint.
        vec3 ray=reflect(-eye,n);
        vec4 clip=projectionMatrix*vec4(mat3(viewMatrix)*ray,0.);
        vec2 lookup=clamp(.5+.5*clip.xy/max(.12,clip.w),.002,.998);
        float window=smoothstep(.60,.72,-dot(eye,n));
        vec3 bounce=texture2D(behind,lookup).rgb*vec3(.41,.73,.76);
        rgb=mix(bounce+.11*body,floorCol,window);
      }
    }
    rgb+=vec3(.95,.9,.75)*(glint*.31+rim*(.01+.045*fleck)+.022*bank)*brightness;
    rgb+=vec3(.062,.114,.12)*brightness*(crest*.35+churn*.28+min(1.,s)*.35);
    rgb=mix(rgb,vec3(.69,.81,.78)*brightness,foam*.83);
    float alpha=clamp(.26+.64*absorb+fres*.79+foam,.0,.97)*smoothstep(.0007,.005,h);
    if(eye.y<0.)alpha*=1.-.68*smoothstep(.59,.74,-dot(eye,n));
    if(refractScene>0.)alpha=smoothstep(.0007+fringe,.021+.012*wash,h);
    if(jet>0.){
      float across=dot(wp.xz,normalize(vec2(-slope.z,slope.x)));
      float streak=edgeNoise(vec2(across*50.+swell.x*3.,(wp.y+clock*1.9)*6.));
      float frothJet=smoothstep(.31,.87,.61*streak+.39*lace);
      rgb=mix(rgb,mix(vec3(.064,.092,.093),vec3(.63,.71,.67),frothJet)*brightness,.88*jet);
      // Aerated runoff separates into strands as it falls. Fade its
      // thinner paths rather than drawing a single white rectangle.
      float strands=edgeNoise(vec2(across*19.+swell.x,(wp.y+clock*2.8)*1.9));
      alpha*=mix(1.,(.26+.53*frothJet)*smoothstep(.06,.49,strands+.9*h),jet);
    }
    if(film>0.){
      float damp=film*(.67+.33*edgeNoise(p*16.));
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
  const patch=ripplePatch();
  const uniforms={heightRange:{value:new T.Vector2()},fieldArea:{value:patch.area},ripples:{value:patch.texture},interact:{value:0},
    clipRange:{value:new T.Vector2()},clock:{value:0},hasReflection:{value:0},brightness:{value:1},
    mirrorVP:{value:new T.Matrix4()},reflected:{value:target.texture},
    pixel:{value:new T.Vector2()},refractScene:{value:0},behind:{value:null},opaqueDepth:{value:null}};
  const material=new T.ShaderMaterial({vertexShader,fragmentShader,uniforms,
    defines:section?{}:{LOCAL_GRID:1},transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true});
  const mesh=new T.Mesh(surface.geometry,material);
  mesh.name='Flood water';mesh.rotation.x=-Math.PI/2;mesh.frustumCulled=false;
  const overlay=new T.Scene();
  const jets=section?null:spray(grid,uniforms),splash=footSpray(uniforms);
  overlay.add(mesh,splash.points);
  if(jets)overlay.add(jets.points);
  const impacts=section?impactSpray(uniforms):null;
  if(impacts)overlay.add(...impacts.points);
  const posts=view.shell?.rails.flatMap(group=>group.userData.waterPosts??[])??[];
  let last=-1,light=-1,level=-1,closed=null,fireFrame=-1;
  const pose=new T.Matrix4(),axis=new T.Vector3(),eye=new T.Vector3(),gaze=new T.Quaternion();
  let revision,blocked=null;
  function reflect(camera,renderer,scene,normal,rippleTime=sim.seconds){
    // The viewer changes deck halfway up a stair, inside the same
    // sight line. Let opaque floors occlude water on adjoining decks.
    mesh.visible=view.state.mode==='walk'||!!section&&view.state.mode==='slice';
    if(!mesh.visible)return;
    if(section&&section.blocked!==blocked){blocked=section.blocked;light=-1;}
    if(grid&&(sim.closed!==closed||revision!==sim.revision)){
      last=light=-1;closed=sim.closed;revision=sim.revision;
      blocked=grid.doors.filter(t=>sim.angle(t)<.1);
    }
    if(section||sim.seconds!==last){
      surface.update(sim);jets?.update(sim);last=sim.seconds;
    }
    uniforms.clock.value=rippleTime;
    const power=sim.pose?.systems;
    const gain=power?.bus??1;
    uniforms.brightness.value=[1,.78,.53][view.state.time]*(view.state.time===2?
      .19+.81*gain+.16*((power?.safety??1)-gain):1);
    impacts?.update(surface.impacts,rippleTime,camera.position);
    const {cut,mode}=view.state;
    uniforms.interact.value=mode==='walk'?1:0;
    const feet=camera.position.y-eyeHeight;
    uniforms.heightRange.value.set(feet-.36,feet+2.28);
    const time=view.water.uniforms.rippleClock.value;
    splash.points.visible=mode==='walk';
    if(mode==='walk')patch.update({time,seconds:sim.seconds,jump:sim.jump,splash,footfalls:view.people?.footfalls,
      x:camera.position.x,y:-camera.position.z,feet,d:grid?.d??cut,
      geometry:surface.geometry,walls:section?.walls??view.waterPlans[grid?.d??cut]?.walls,
      parts:view.fittings?.group.children,posts,door:blocked,impacts:surface.impacts});
    if(mode==='walk')splash.update(time);
    const here=grid?.locate(camera.position.x,-camera.position.z);
    const z=section?section.level(camera):here&&sim.depth[here]>.01?grid.cells[here].bed+sim.depth[here]:
      Math.min(sim.source,grid.sill+sim.volume(grid.mail?undefined:grid.focus)/grid.floorArea);
    camera.updateMatrixWorld();
    const fire=section&&view.state.cut==='tankTop'?Math.floor(view.propulsion.clock.elapsed*5):-1;
    // Reproject the cached image with its own VP until the reflected
    // eye or water plane moves visibly. Full accuracy for movie cameras.
    // Motion parallel to a tilted water plane changes its height at
    // the eye, even if the plane itself hasn't moved. Compare at the
    // same point, and tighten the movement budget near immersion.
    const moving=section&&mode==='walk'&&camera.userData.capturePixels==null;
    // The 768 px mirror is reprojected each frame. Allow a longer
    // baseline above the pool, shrinking it at the immersion boundary.
    const travel=moving?T.MathUtils.clamp((camera.position.y-z)*.19,.02,.28):0;
    const fixed=pose.equals(camera.matrixWorld)||moving&&camera.position.y-z>.09&&eye.y-level>.09&&
      eye.distanceToSquared(camera.position)<travel*travel&&Math.abs(gaze.dot(camera.quaternion))>.99996&&
      axis.distanceToSquared(normal)<.00001;
    const slope=moving?((camera.position.x-eye.x)*axis.x+(camera.position.z-eye.z)*axis.z)/Math.max(.01,axis.y):0;
    const height=level-slope;
    if(light===view.state.time&&fixed&&Math.abs(height-z)<.018&&fire===fireFrame&&
       (camera.position.y>z+.003)===(eye.y>level+.003))return;
    eye.copy(camera.position);gaze.copy(camera.quaternion);if(normal)axis.copy(normal);
    fireFrame=fire;
    level=z;pose.copy(camera.matrixWorld);light=view.state.time;
    uniforms.hasReflection.value=0;
    if(level<0||camera.position.y<=level+.003||!reflectFrame(camera,mirror,level,normal))return;
    uniforms.mirrorVP.value.multiplyMatrices(mirror.projectionMatrix,mirror.matrixWorldInverse);
    const prev=renderer.getRenderTarget();
    mesh.visible=false;
    try{
      renderer.setRenderTarget(target);renderer.clear();renderer.render(scene,mirror);
      uniforms.hasReflection.value=T.MathUtils.smoothstep(camera.position.y-level,.003,.09);
    }finally{renderer.setRenderTarget(prev);mesh.visible=true;}
  }
  function immersion(camera){
    const x=camera.position.x,y=-camera.position.z,cut=view.state.cut;
    const {hole,below}=grid;
    if(hole&&x>=hole.a&&x<=hole.b&&y>=hole.lo&&y<=hole.hi)
      return surface.stairLevel(x,y);
    if(cut===below?.d&&below&&inside([x,y],below.ring))return sim.source;
    if(cut!==grid.d)return -60;
    const k=grid.locate(x,y);
    if(k)return sim.depth[k]>.002?grid.cells[k].bed+sim.depth[k]:-60;
    if(grid.supply?.point(x,y)){
      const {delay,bed}=grid.supply.sample(x,y);
      const level=sim.supply(sim.seconds,delay,bed);
      if(level>bed)return level;
    }
    return -60;
  }
  function draw(renderer,camera,frame,under=false){
    if(!mesh.visible)return;
    uniforms.clipRange.value.set(camera.near,camera.far);
    uniforms.refractScene.value=frame?1:0;
    // With an opaque colour/depth input the shader composites refraction
    // itself. Keep only the closest sheet along each sight line.
    material.depthWrite=!!frame||under;
    uniforms.behind.value=frame?.texture??null;
    uniforms.opaqueDepth.value=frame?.depthTexture??null;
    const size=renderer.getDrawingBufferSize(uniforms.pixel.value);
    size.set(1/size.x,1/size.y);
    const auto=renderer.autoClear;
    renderer.autoClear=false;
    try{renderer.render(overlay,camera);}finally{renderer.autoClear=auto;}
  }
  return {reflect,draw,immersion,wetting:patch,dispose(){splash.dispose();impacts?.dispose();patch.dispose();jets?.dispose();surface.geometry.dispose();material.dispose();target.dispose();}};
}
