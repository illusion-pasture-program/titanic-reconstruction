// Batch clothing, fitted lifebelts, dresses and carried objects into instanced draw calls.
import * as T from 'three';
import {longDress,animateDress} from './drapery.js';
import {morningProps} from './morningProps.js';
import {garment,coatColour} from './figures.js';
import {animateCrowd,animateCutout,walkingCycle} from './crowdMotion.js';

export function actorBatch(group,rigs=[],beltFor){
  const caches=new Map();
  const fabric=new T.MeshLambertMaterial({vertexColors:true});
  // Use depth-writing coverage for the short transitions. No sorting
  // against glass, water and overlapping coats, even in the mirror.
  fabric.onBeforeCompile=s=>{
    s.vertexShader=`attribute float presence,detail;
      attribute vec4 identity;
      attribute vec3 expression;
      varying float coverage;
    `+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      coverage=presence;
      if(detail==3.)transformed.z=mix(transformed.z,.113,expression.x);
      if(detail==4.)transformed.z+=expression.y*(.30*abs(position.y)-.009);
      if(detail==5.)transformed.z+=(position.z-.055)*expression.z*2.;
      if(detail==6.)transformed.z-=expression.z*.008;
      if(detail==7.||detail==8.){
        if(identity.w<(detail==7.?.5:1.5))transformed*=0.;
      }
      if(detail==9.){
        transformed.z=.15+(position.z-.15)*(.81+.42*identity.y);
        transformed.xy*=.91+.18*identity.x;
      }
    `).replace('#include <color_vertex>',`#include <color_vertex>
      if(detail==0.||detail>=9.){
        float dye=(identity.x-.5)*(1.-smoothstep(.14,.45,color.r));
        vColor.rgb*=1.+vec3(.91,.36,-.51)*dye;
      }
      if(detail==1.)vColor.rgb*=mix(vec3(.59,.46,.42),vec3(1.34,1.27,1.21),identity.y);
      if(detail==2.||detail==4.||detail==7.||detail==8.)
        vColor.rgb=vColor.rgb*(.67+identity.z)+instanceColor*.26*smoothstep(.59,1.,identity.z);
    `);
    s.fragmentShader='varying float coverage;\n'+s.fragmentShader.replace('#include <clipping_planes_fragment>',
      `#include <clipping_planes_fragment>
       if(coverage<1. && coverage<fract(52.982 * fract(dot(gl_FragCoord.xy,vec2(.06711,.00584)))))discard;`);
  };
  const beltMaterial=fabric.clone();
  const beltRotation=new T.Quaternion();
  beltMaterial.onBeforeCompile=s=>{
    fabric.onBeforeCompile(s);
    s.vertexShader='attribute vec3 seatPosition,seatNormal;\n'+s.vertexShader
      .replace('#include <beginnormal_vertex>',`#include <beginnormal_vertex>
        objectNormal=normalize(mix(objectNormal,seatNormal,expression.x));`)
      .replace('#include <begin_vertex>',`#include <begin_vertex>
        transformed=mix(position,seatPosition,expression.x);
        if(expression.y>0.){
          // Follow the same spine as poseRig. The instance already
          // carries .71 of the turn. Correct the difference at each
          // joint, with gentle transitions between adjacent vertebrae.
          vec3 bend=identity.yzw;
          float spacing=expression.y/3.;
          vec3 weights=smoothstep(vec3(.5,1.5,2.5),vec3(1.5,2.5,3.5),
            vec3(transformed.z/spacing));
          float turn=-.36+.1625*(weights.x+weights.y+weights.z);
          float pivot=.1625*spacing*dot(weights,vec3(1.,2.,3.));
          vec3 delta=cross(bend,turn*transformed-vec3(0.,0.,pivot));
          transformed+=delta+.5*turn*cross(bend,delta);
        }`);
  };
  const fittedMaterial=beltMaterial.clone();
  fittedMaterial.onBeforeCompile=beltMaterial.onBeforeCompile;
  fittedMaterial.side=T.DoubleSide;
  const dressMaterial=fabric.clone();
  const indices=new Map(rigs.map(({p},i)=>[p,i+1]));
  const boats=rigs.map(({p,loading})=>new T.Vector3(p.x,loading?.y,loading?.z));
  const sizes=rigs.map(({p})=>new T.Vector3(p.length/2,p.beam/2,p.depth));
  dressMaterial.onBeforeCompile=s=>{fabric.onBeforeCompile(s);animateDress(s,boats,sizes);};
  const gaitMaterial=fabric.clone(),impostor=fabric.clone(),cycle=walkingCycle();
  gaitMaterial.onBeforeCompile=s=>{fabric.onBeforeCompile(s);animateCrowd(s,cycle);};
  impostor.onBeforeCompile=s=>{fabric.onBeforeCompile(s);animateCutout(s);};
  const tint=new T.Color(),wool=new T.Color();
  let brightness=0,lit=1,shade=1;
  let person,act;
  function dress(seed,lamps,profile,action){
    person=profile;act=action;
    lit=lamps;
    shade=.83+.27*Math.sin(seed*3.64);
  }
  function put(key,style,transform,weight,gait,settle=0,bend=0){
    if(weight<=0)return;
    const id=key+style;
    let mesh=caches.get(id);
    if(!mesh){
      // Use the full resolution coat's cut at every distance, even
      // when the small crowd meshes arrive first.
      const fitted=key.startsWith('cork');
      const pattern=fitted?beltFor(style):null;
      if(fitted&&!pattern)return;
      const shape=garment(key,style,pattern);
      if(fitted&&!shape.attributes.seatPosition){
        shape.setAttribute('seatPosition',shape.attributes.position);
        shape.setAttribute('seatNormal',shape.attributes.normal);
      }
      // Bound buffers by the complement even in a packed passage.
      const cap=key==='digit'?128*15:key==='palm'||key==='wrist'?128:
        ['trouser','shin','calf','shoe','boot','stocking','sleeve','cuff'].includes(key)?4414:2207;
      for(const [name,n] of [['presence',key==='skirt'?4:1],['identity',4],['expression',3]]){
        shape.setAttribute(name,new T.InstancedBufferAttribute(new Float32Array(cap*n),n).setUsage(T.DynamicDrawUsage));
      }
      if(gait)shape.setAttribute('gait',new T.InstancedBufferAttribute(new Float32Array(cap*4),4).setUsage(T.DynamicDrawUsage));
      const material=key==='impostor'?impostor:key==='skirt'?dressMaterial:
        fitted?fittedMaterial:key==='belt'&&longDress(style)?beltMaterial:gait?gaitMaterial:fabric;
      mesh=new T.InstancedMesh(shape,material,cap);
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
      mesh.name='Ship’s company · '+id;mesh.count=0;mesh.frustumCulled=false;
      caches.set(id,mesh);group.add(mesh);
    }
    const i=mesh.count++;
    mesh.setMatrixAt(i,transform);
    const k=brightness*lit;
    mesh.setColorAt(i,tint.setRGB(1+2.75*k,1+1.68*k,1+.63*k).multiplyScalar(shade));
    const a=mesh.geometry.attributes;
    a.presence.setX(i,weight);
    a.identity.setXYZW(i,person?.colour??.5,person?.skin??.55,person?.hair??.32,
      person&&!person.child&&person.colour>.53?(person.nerve<.33?2:1):0);
    if(key==='skirt'){
      // Fabric uses the skin channel for the step and hair channels for the seat.
      a.identity.setY(i,gait.rise);
      a.identity.setZ(i,gait.cut?.back??gait.edge);
      a.identity.setW(i,gait.cut?.front??gait.top);
      a.gait.setXYZW(i,...gait.fit);
      a.presence.setY(i,indices.get(gait.hull)??0);
      a.presence.setZ(i,gait.boardTime);
      a.presence.setW(i,gait.cut?.width??0);
      a.expression.setXYZ(i,...gait.ankle);
    }else if(key.startsWith('cork')){
      if(typeof bend==='number')a.identity.setXYZW(i,.5,0,bend,0);
      else{
        const q=beltRotation.setFromRotationMatrix(bend);
        const sign=q.w<0?-2:2;
        a.identity.setXYZW(i,.5,sign*q.x,sign*q.y,sign*q.z);
      }
      a.expression.setXYZ(i,settle,beltFor(style).spine,0);
    }else if(mesh.material===beltMaterial){
      a.expression.setXYZ(i,settle,0,0);
    }else if(gait){
      a.gait.setXYZW(i,...gait);
      if(key==='impostor'){
        wool.setHex(coatColour(act.style));
        a.expression.setXYZ(i,wool.r,wool.g,wool.b);
      }else a.expression.setXYZ(i,act.roll,act.lean,act.brace);
    }else a.expression.setXYZ(i,act?.blink??0,act?.strain??0,act?.mouth??0);
  }
  function start(night,power){
    // The deck lamps light people on the ship. Into the water the
    // occupants lose the warm contribution along with the boat.
    brightness=night?power:0;
    for(const m of caches.values())m.count=0;
  }
  function finish(){
    for(const m of caches.values()){
      m.visible=m.count>0;
      if(!m.count)continue;
      for(const a of [m.instanceMatrix,m.instanceColor,m.geometry.attributes.presence,m.geometry.attributes.identity,m.geometry.attributes.expression,m.geometry.attributes.gait]){
        if(!a)continue;
        a.clearUpdateRanges();a.addUpdateRange(0,a.itemSize*m.count);a.needsUpdate=true;
      }
    }
  }
  return {put,start,finish,dress,props:morningProps(group)};
}
