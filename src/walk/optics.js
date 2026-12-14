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
  shade.updateGtaoMaterial({samples:12,radius:.69,scale:1.89,thickness:.94,distanceExponent:1.6,distanceFallOff:.91});
  shade.updatePdMaterial({radius:4,radiusExponent:1.8,lumaPhi:3,depthPhi:.67,normalPhi:5,samples:12});
  const shader=new T.ShaderMaterial({
    uniforms:{frame:{value:color.texture},contact:{value:shade.pdRenderTarget.texture},stepSize:{value:new T.Vector2()}},
    depthWrite:false,depthTest:false,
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
      void main(){
        vec3 rgb=texture2D(frame,st).rgb;
        float ao=texture2D(contact,st).r;
        vec3 v=rgb*mix(.16,1.,ao);
        vec3 glow=vec3(0.);
        vec2 dir=vec2(.75,.662);
        for(int i=1;i<=12;i++){
          vec2 off=dir*stepSize*float(i);
          dir=mat2(-.737,.675,-.675,-.737)*dir;
          vec3 nearby=texture2D(frame,st+off).rgb;
          glow+=clamp(nearby-1.06,0.,4.);
        }
        vec2 q=st-.5;
        v=(v+glow*.005)*(1.015-.36*dot(q,q));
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
    shade.setSize(Math.ceil(w*.68),Math.ceil(h*.68));
    shader.uniforms.stepSize.value.set(1/w,1/h);
  }
  function render(flood){
    renderer.setRenderTarget(color);
    renderer.render(scene,camera);
    shade.render(renderer,null,color);
    renderer.setRenderTarget(null);
    composite.render(renderer);
    flood?.draw(renderer,camera,color);
  }
  return {size,render};
}
