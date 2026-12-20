import * as T from 'three';
import {Batch} from './batch.js';
import {fireWatch} from '../ship/fireWatch.js';

// The fixed front has a recessed firing slot over the ashpit. Put the
// incandescent bed above the bars and leave the opening below them dark.
function fireMaterial(time){
  return new T.ShaderMaterial({
    side:T.DoubleSide,uniforms:{seconds:time},
    vertexShader:`
      attribute vec3 burn;
      varying vec2 state;
      varying vec3 local;
      void main(){
        local=position;state=burn.xy;
        if(local.x>.16)local.x-=.29*burn.z;
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(local,1.);
      }`,
    fragmentShader:`
      varying vec2 state;
      varying vec3 local;
      uniform float seconds;
      float hash(vec2 p){
        vec3 q=fract(p.xyx*vec3(.1031,.103,.0973));
        q+=dot(q,q.yzx+33.33);
        return fract((q.x+q.y)*q.z);
      }
      float noise(vec2 p){
        vec2 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);
        return mix(mix(hash(i),hash(i+vec2(1,0)),u.x),
          mix(hash(i+vec2(0,1)),hash(i+1.),u.x),u.y);
      }
      void main(){
        float t=seconds+state.y;
        vec2 p=vec2(local.y+state.y,local.x+local.z);
        float coal=noise(p*32.)*.58+noise(p*81.)*.28+noise(p*190.)*.14;
        float z=max(0.,local.z);
        vec2 q=vec2(p.x*11.,z*5.-t*2.8);
        q.x+=noise(q*.77+t*.31)*2.;
        float flame=.64*noise(q)+.36*noise(2.4*q);
        float tongue=smoothstep(.18,.67,flame-.92*z);
        float v=mix(smoothstep(.29,.74,coal)*(.67+.3*flame),.24+1.03*tongue,smoothstep(.014,.11,z));
        if(local.z<-.05){
          // Char at the lip, glimpsed between individual iron bars.
          v*=.52*smoothstep(.39,.73,coal)*smoothstep(.01,.026,abs(mod(local.y,.059)-.0295));
        }
        vec3 fire=vec3(7.8*v,2.1*v*v,.39*pow(v,4.))*state.x;
        gl_FragColor=vec4(vec3(.003)+fire,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
}

export function firingDisplay(parent,plant,palette){
  const watch=fireWatch(plant),count=watch.fires.length;
  const root=new T.Group();root.visible=false;root.name='Firing doors and grates';parent.add(root);
  const time={value:0},burn=new T.InstancedBufferAttribute(new Float32Array(3*count),3);
  const b=new Batch();
  b.face('coal',[[-.25,-.434,-.029],[-.25,.434,-.029],[-.25,.434,.32],[-.25,-.434,.32]]);
  b.face('coal',[[-.56,-.452,-.028],[.095,-.452,-.028],[.095,.452,-.028],[-.56,.452,-.028]]);
  b.face('coal',[[.161,-.215,.027],[.161,.215,.027],[.161,.215,.274],[.161,-.215,.274]]);
  b.face('coal',[[.113,-.414,-.108],[.113,.414,-.108],[.113,.414,-.057],[.113,-.414,-.057]]);
  const coal=b.finish({coal:fireMaterial(time)}).children[0];
  coal.geometry.setAttribute('burn',burn);
  const bed=new T.InstancedMesh(coal.geometry,coal.material,count);
  bed.name='Coal fires';root.add(bed);
  const flap=new Batch();
  // Counterweighted flap pivots about the top edge of the firing slot.
  for(const s of [-1,1])flap.box('iron',0,s*.156,-.239,.024,.12,.232);
  for(const [z,h] of [[-.239,.066],[-.147,.027],[-.096,.089]])flap.box('iron',0,0,z,.024,.194,h);
  flap.rod('gunmetal',[.007,-.248,0],[.007,.248,0],.017,12);
  flap.box('gunmetal',.016,0,-.047,.012,.383,.017);
  for(const y of [-.157,.157]){
    flap.rod('gunmetal',[.012,y,-.179],[.032,y,-.179],.015,6,.015,1,true);
  }
  const shutters=flap.finish(palette).children.map(part=>{
    const mesh=new T.InstancedMesh(part.geometry,part.material,count);
    mesh.name='Firing flap · '+part.name;mesh.receiveShadow=true;
    root.add(mesh);return mesh;
  });
  const poses=watch.fires.map((f,i)=>{
    const m=new T.Matrix4().makeRotationZ(f.s>0?0:Math.PI).setPosition(f.x,f.y,f.z);
    bed.setMatrixAt(i,m);
    return m.multiply(new T.Matrix4().makeTranslation(.213,0,.275));
  });
  const matrix=new T.Matrix4();
  function update(clock,flood,visible){
    watch.update(clock,flood);
    root.visible=visible;
    if(!visible)return;
    time.value=clock.elapsed;
    watch.fires.forEach((f,i)=>{
      burn.setXYZ(i,f.heat,i*.731,f.open);
      matrix.makeRotationY(f.open*1.49).premultiply(poses[i]);
      for(const part of shutters)part.setMatrixAt(i,matrix);
    });
    burn.needsUpdate=true;
    for(const part of shutters)part.instanceMatrix.needsUpdate=true;
  }
  return {watch,root,update};
}
