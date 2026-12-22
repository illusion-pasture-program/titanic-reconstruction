import * as T from 'three';
import {GTAOPass} from 'three/addons/postprocessing/GTAOPass.js';
import {FullScreenQuad} from 'three/addons/postprocessing/Pass.js';

// Render the ship only once. The contact shading uses this frame's resolved
// depth, keeping cabin details, clipped treads and alpha windows consistent.
export function optics(renderer,scene,camera){
  const gl=renderer.getContext();
  if(!gl.getExtension('EXT_color_buffer_float'))return null;
  const samples=gl.getInternalformatParameter(gl.RENDERBUFFER,gl.RGBA16F,gl.SAMPLES);
  const depth=new T.DepthTexture(1,1);
  const color=new T.WebGLRenderTarget(1,1,{depthTexture:depth,type:T.HalfFloatType,
    samples:samples.find(q=>q<=4)??0});
  const shade=new GTAOPass(scene,camera,1,1,{depthTexture:depth});
  shade.output=GTAOPass.OUTPUT.Off;
  shade.updateGtaoMaterial({samples:8,radius:.69,scale:1.89,thickness:.94,distanceExponent:1.6,distanceFallOff:.91});
  shade.updatePdMaterial({radius:4,radiusExponent:1.8,lumaPhi:3,depthPhi:.67,normalPhi:5,samples:8});
  const shader=new T.ShaderMaterial({
    uniforms:{zMap:{value:depth},unproject:{value:new T.Matrix4()},eye:{value:camera.position},
      hotAir:{value:new T.Vector4()},sources:{value:Array.from({length:15},()=>new T.Vector4())},
      frame:{value:color.texture},contact:{value:shade.pdRenderTarget.texture},stepSize:{value:new T.Vector2()}},
    depthWrite:true,depthTest:true,depthFunc:T.AlwaysDepth,
    vertexShader:`
      varying vec2 st;
      void main(){
        st=uv;gl_Position=vec4(position.xy,0.,1.);
      }
    `,
    fragmentShader:`
      varying vec2 st;
      uniform sampler2D frame;
      uniform sampler2D contact;
      uniform vec2 stepSize;
      uniform sampler2D zMap;
      uniform mat4 unproject;
      uniform vec3 eye;
      uniform vec4 hotAir,sources[15];
      // Intersect the visible ray with the heated air just outside
      // the firing slots. Never refract a nearer handrail or pendant.
      vec2 shimmer(){
        if(hotAir.w==0.)return vec2(0.);
        vec4 hit=unproject*vec4(st*2.-1.,texture2D(zMap,st).r*2.-1.,1.);
        vec3 v=hit.xyz/hit.w-eye;
        if(abs(v.x)<.001)return vec2(0.);
        float u=(hotAir.x-eye.x)/v.x;
        if(u<=0.||u>=1.)return vec2(0.);
        vec3 point=eye+v*u;
        vec2 p=vec2(-point.z,point.y);
        float k=0.;
        for(int i=0;i<15;i++){
          if(float(i)>=hotAir.w)break;
          vec4 src=sources[i];
          vec2 d=p-src.xy;
          float w=.24+.15*max(0.,d.y);
          float beam=1.-smoothstep(.1,w,abs(d.x));
          k+=beam*smoothstep(-.14,.19,d.y)*(1.-smoothstep(.25,1.37,d.y))*src.z*(.24+src.w);
        }
        float t=hotAir.y;
        vec2 a=p*vec2(28.,15.)-vec2(0.,t*5.);
        vec2 curl=sin(a+2.2*sin(a.yx*1.76+t*2.3))+sin(2.35*a+t)*.4;
        return stepSize*curl*k*min(.76,1.6/max(.5,length(v)*u));
      }
      void main(){
        vec2 ray=st+shimmer();
        vec3 rgb=texture2D(frame,ray).rgb;
        float ao=texture2D(contact,ray).r;
        vec3 v=rgb*mix(.16,1.,ao);
        vec3 glow=vec3(0.);
        vec2 dir=vec2(.75,.662);
        for(int i=1;i<=12;i++){
          vec2 off=dir*stepSize*float(i);
          dir=mat2(-.737,.675,-.675,-.737)*dir;
          vec3 nearby=texture2D(frame,ray+off).rgb;
          glow+=clamp(nearby-1.06,0.,4.);
        }
        vec2 q=st-.5;
        v=(v+glow*.005)*(1.015-.36*dot(q,q));
        gl_FragDepth=texture2D(zMap,st).r;
        gl_FragColor=vec4(v,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `
  });
  const composite=new FullScreenQuad(shader);
  function size(){
    const {x,y}=renderer.getDrawingBufferSize(new T.Vector2());
    const factor=Math.min(1,Math.sqrt((camera.userData.capturePixels??2800000)/(x*y)));
    const w=Math.max(1,Math.floor(x*factor)),h=Math.max(1,Math.floor(y*factor));
    color.setSize(w,h);
    shade.setSize(Math.ceil(w*.52),Math.ceil(h*.52));
    shader.uniforms.stepSize.value.set(1/w,1/h);
  }
  function render(flood,row,seconds){
    const output=renderer.getRenderTarget();
    const t0=performance.now();
    renderer.setRenderTarget(color);
    renderer.render(scene,camera);
    const t1=performance.now(),calls=renderer.info.render.calls,tris=renderer.info.render.triangles;
    shade.render(renderer,null,color);
    const t2=performance.now();
    renderer.setRenderTarget(output);
    const {hotAir,unproject,sources}=shader.uniforms;
    hotAir.value.w=0;
    if(row){
      hotAir.value.set(row.x+row.s*.46,seconds,0,row.fires.length);
      row.fires.forEach((f,i)=>sources.value[i].set(f.y,f.z+.13,f.heat,f.open));
      unproject.value.multiplyMatrices(camera.matrixWorld,camera.projectionMatrixInverse);
    }
    composite.render(renderer);
    flood?.draw(renderer,camera,color);
    scene.userData.perf={sceneMs:t1-t0,gtaoMs:t2-t1,postMs:performance.now()-t2,calls,tris};
  }
  return {size,render};
}
