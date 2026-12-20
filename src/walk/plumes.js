import * as T from 'three';
import {flueCentre,escapePoint,whistleJets} from '../ship/fireWatch.js';
import {attitude} from './flotation.js';

const fract=x=>x-Math.floor(x);
const random=i=>fract(43758.5453*Math.sin(i*78.233+31.73));


// Rise velocity falls as the jet entrains cool air. Drift builds as the
// parcels take up the apparent wind. Dimensions are metres and seconds.
export function travel(age,way,draft,steam){
  const lag=steam?.37:.84;
  const drift=age-lag*(1-Math.exp(-age/lag));
  const rise=steam?3.85*Math.log1p(4.8*age):(5.25+4.05*draft)*Math.log1p(age)+.62*age;
  return [-(3.6+way)*drift,1.52*drift,rise];
}

function turbulence(){
  const n=128,bytes=new Uint8Array(n*n);
  for(let i=0;i<bytes.length;i++)bytes[i]=Math.floor(256*random(i));
  const t=new T.DataTexture(bytes,n,n,T.RedFormat);
  t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;
  t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.needsUpdate=true;
  return t;
}

function cloudBatch(root,capacity){
  const g=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(2,2));
  function attribute(name){
    const a=new T.InstancedBufferAttribute(new Float32Array(capacity*4),4);
    g.setAttribute(name,a.setUsage(T.DynamicDrawUsage));return a;
  }
  const centres=attribute('parcel'),params=attribute('puff');
  const uniforms={field:{value:turbulence()},lamps:{value:0},sunlight:{value:1},sun:{value:new T.Vector3()}};
  const material=new T.ShaderMaterial({uniforms,depthWrite:false,transparent:true,
    vertexShader:`
      attribute vec4 parcel,puff;
      varying vec2 st;
      varying vec4 params;
      void main(){
        vec4 p=modelViewMatrix*vec4(parcel.xyz,1.);
        p.xy+=position.xy*parcel.w;
        st=position.xy;params=puff;
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:`
      uniform sampler2D field;
      uniform float sunlight,lamps;
      uniform vec3 sun;
      varying vec2 st;
      varying vec4 params;
      float f(vec2 p){return texture2D(field,p/128.).r;}
      void main(){
        float r2=dot(st,st);
        if(r2>=1.)discard;
        float a=params.z+.21*params.w;
        vec2 p=mat2(cos(a),sin(a),-sin(a),cos(a))*st*2.7+params.z*51.;
        float q=.51*f(p)+.28*f(p*2.4)+.14*f(p*5.2)+.07*f(p*11.9);
        float thickness=max(0.,1.-r2+(q-.54)*1.42);
        float tau=params.x*thickness*thickness*(1.-smoothstep(.61,1.,r2));
        vec3 normal=vec3(st,sqrt(1.-r2));
        float light=.46+.54*dot(normal,mat3(viewMatrix)*sun)+.62*(q-.5);
        vec3 soot=mix(vec3(.026,.025,.026),vec3(.26,.259,.252),light);
        vec3 vapour=vec3(.53,.59,.68)+light*.66;
        vec3 rgb=mix(soot,vapour,params.y);
        // Condensation inside the stokehold scatters the working lights.
        vec3 ambient=mix(vec3(.043,.061,.106),vec3(1.),sunlight);
        rgb*=mix(ambient,vec3(.54,.44,.34),lamps);
        gl_FragColor=vec4(rgb,1.-exp(-tau));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`});
  const mesh=new T.Mesh(g,material);
  mesh.visible=false;mesh.frustumCulled=false;mesh.raycast=()=>{};mesh.name='Exhaust and condensate';
  root.add(mesh);
  const eye=new T.Vector3(),items=[];
  function begin(camera,water,lamps){
    uniforms.lamps.value=lamps;
    root.updateWorldMatrix(true,false);
    root.worldToLocal(eye.copy(camera.position));
    uniforms.sunlight.value=water.uniforms.light.value;
    uniforms.sun.value.copy(water.uniforms.sun.value);
    items.length=0;
  }
  function add(x,y,z,r,density,vapour,seed,age){
    if(density<.0005)return;
    const dist=(x-eye.x)**2+(y-eye.y)**2+(z-eye.z)**2;
    items.push({x,y,z,r,density,vapour,seed,age,dist});
  }
  function end(){
    items.sort((a,b)=>b.dist-a.dist);
    g.instanceCount=items.length;
    mesh.visible=!!items.length;
    for(const [i,t] of items.entries()){
      centres.setXYZW(i,t.x,t.y,t.z,t.r);
      params.setXYZW(i,t.density,t.vapour,t.seed,t.age);
    }
    centres.needsUpdate=params.needsUpdate=true;
  }
  return {begin,add,end,mesh};
}

export function plumes(root,model,watch){
  const clouds=cloudBatch(root,1600);
  const outlets=watch.groups.map(group=>{
    const f=model.funnels.stack[4-group.n];
    return {group,whistles:whistleJets(f),lip:flueCentre(f),pipes:[escapePoint(f,-1),escapePoint(f,1)]};
  });
  const galley=flueCentre(model.funnels.stack[0]);
  const vec=new T.Vector3(),rotation=new T.Quaternion();
  const history=[];
  function update(clock,mode,camera,water,flood,rows=[]){
    const outside=mode==='outside'||mode==='walk'&&camera.position.y>13;
    clouds.begin(camera,water,rows.length?(watch.state.dark?.16:1):0);
    const t=clock.elapsed;
    if(history.length&&history.at(-1).time>t)history.length=0;
    while(history.length&&history[0].time<t-3)history.shift();
    if(!history.length||t-history.at(-1).time>=.025)history.push({time:t,lift:clock.relief});
    rotation.identity();
    if(flood?.pose)rotation.copy(attitude(flood.pose).rotation).invert();
    // Sample parcels by their birth time so a pause freezes the whole
    // plume. A fresh cohort starts inside the lip as the oldest dissolves.
    function trail(origin,source,amount,steam=false,small=false,whistle=false){
      const life=whistle?1.9:steam?2.6:small?5:12;
      const count=whistle?45:steam?100:small?42:126;
      if(amount<.001)return;
      for(let j=0;j<count;j++){
        const age=fract(t/life+(j+.37*source)/count)*life;
        const birth=t-age,seed=random(Math.round(birth*count/life+source*.37)+source*987);
        let flow=amount;
        if(whistle){
          if(birth<clock.whistle||birth>clock.whistle+3.2)continue;
        }else if(steam){
          flow*=Math.max(watch.state.lift,history.findLast(item=>item.time<=birth)?.lift??0);
          if(flow<.001)continue;
        }
        const [dx,dy,dz]=travel(age,clock.way,clock.draft,steam);
        const roll=Math.sin(1.47*birth+source)+.53*Math.sin(3.5*birth-source);
        const scale=whistle?.52:small?.49:1;
        const spread=steam?.04+age*.64:scale*(.71+.35*age);
        const size=steam?.37+age*1.59:scale*(2.91+age*.89);
        const r=size*(.82+.43*seed);
        const density=flow*(steam?.79:.24)*(1-age/life)**1.72*(.86+.26*roll);
        vec.set(dx+spread*Math.sin(35*seed),dz*scale+spread*(seed-.5+(steam?0:.66*roll)),-dy-spread*(roll+Math.sin(78*seed))).applyQuaternion(rotation);
        clouds.add(origin[0]+vec.x,origin[1]-vec.z,origin[2]+vec.y-(steam?0:scale*.39),
          r,density,steam?1:small?.62:0,seed*6.283,age);
      }
    }
    if(outside){
      for(const {group,lip,pipes,whistles} of outlets){
        trail(lip,group.n,group.fraction*(.55+1.32*clock.draft));
        if(watch.state.lift>0||history.some(item=>item.lift>.001)){
          for(const [i,pipe] of pipes.entries())trail(pipe,group.n*10+i,group.active[i],true);
        }
        if(t-clock.whistle<5.1&&watch.groups.some(g=>g.fraction>0)){
          for(const [i,point] of whistles.entries())trail(point,group.n*100+i,.56,true,false,true);
        }
      }
      // No boiler uptake serves No. 4. A faint galley haze only.
      trail(galley,4,.118,false,true);
    }
    for(const row of rows)for(const [i,f] of row.fires.entries()){
      if(!f.vapour)continue;
      for(let j=0;j<24;j++){
        const seed=random(i*24+j+row.x*37);
        const u=fract(t*(.31+.15*seed)+j/24+i*.437);
        const roll=Math.sin(t*1.56+f.y*2-u*4);
        clouds.add(f.x+f.s*(.24+u*(.43+.36*seed+.24*roll)),
          f.y+.35*Math.sin(34*seed+u*3)+u*.42*roll,(f.vapourZ??f.level)+u*(1.62+.69*seed),
          .24+u*(.76+.27*seed),.58*f.vapour*(1-u)**1.6,1,seed*6.28,u);
      }
    }
    clouds.end();
  }
  return {update,mesh:clouds.mesh};
}
