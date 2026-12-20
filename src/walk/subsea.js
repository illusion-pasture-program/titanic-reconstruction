import * as T from 'three';
import {FullScreenQuad} from 'three/addons/postprocessing/Pass.js';
import {SHIP} from '../ship/shipDef.js';

// The ocean and enclosed flooding share a distance buffer.
// Reconstruct distance along the ray, not axial depth. The first surface
// ends the path through the water, even when looking up through the sea.
export function submergedView(renderer,water){
  const hdr=renderer.extensions.has('EXT_color_buffer_float');
  const target=new T.WebGLRenderTarget(1,1,{depthTexture:new T.DepthTexture(1,1),
    type:hdr?T.HalfFloatType:T.UnsignedByteType,samples:2});
  const size=new T.Vector2();
  const uniforms={frame:{value:target.texture},depth:{value:target.depthTexture},
    rayMatrix:{value:new T.Matrix4()},origin:{value:new T.Vector3()},surface:{value:0},
    interior:{value:0},grade:{value:new T.Vector2()},
    light:water.uniforms.light,sun:water.uniforms.sun,clock:{value:0}};
  const quad=new FullScreenQuad(new T.ShaderMaterial({
    uniforms,depthTest:false,depthWrite:false,
    vertexShader:`
      varying vec2 st;
      void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}
    `,
    fragmentShader:`
      varying vec2 st;
      uniform sampler2D frame,depth;
      uniform mat4 rayMatrix;
      uniform vec3 origin,sun;
      uniform float light,surface,clock,interior;
      uniform vec2 grade;
      float hash(vec2 p){
        vec3 a=fract(vec3(p.xyx)*vec3(.1031,.11369,.13787));
        a+=dot(a,a.yzx+19.19);return fract((a.x+a.y)*a.z);
      }
      float noise(vec2 p){
        vec2 f=fract(p),i=floor(p);
        f=f*f*(3.-2.*f);
        return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
          mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
      }
      float focus(vec2 p){
        vec2 q=p+.57*sin(p.yx*1.56+clock*.62)+.34*sin(p*3.13-clock*.84);
        float l=abs(noise(q*1.85)+.35*noise(q*3.8)-.69);
        return 1.-smoothstep(.006,.074,l);
      }
      // Drifting particles on three widely separated scales. Project
      // each layer into world space so it stays put during a camera turn.
      float plankton(vec3 point,float radius){
        vec3 p=point*radius;
        vec2 i=floor(p.xy)+floor(p.z)*vec2(7.43,19.79);
        float id=hash(i);
        vec3 c=fract(p)-.16-.68*vec3(id,hash(i+23.),hash(i-7.));
        return smoothstep(.26,1.,id)*(1.-smoothstep(.016,.087,length(c)));
      }
      void main(){
        float z=texture2D(depth,st).x;
        vec4 world=rayMatrix*vec4(st*2.-1.,z*2.-1.,1.);
        vec3 hit=world.xyz/world.w;
        vec3 dir=normalize(hit-origin);
        vec4 nearP=rayMatrix*vec4(st*2.-1.,-1.,1.);
        vec3 at=nearP.xyz/nearP.w;
        // Intersect the tilted surface at the near plane, separately
        // for every ray. A narrow meniscus rides the moving contact line.
        float edge=at.y-surface-dot(at.xz-origin.xz,grade);
        edge+=.0024*sin(14.*st.x+clock*3.1)+.0012*sin(33.*st.x-clock*4.2);
        float width=max(.0009,fwidth(edge)*1.5);
        float wet=1.-smoothstep(-width,width,edge);
        float meniscus=1.-smoothstep(.0,.0038,abs(edge));
        vec3 raw=texture2D(frame,st).rgb;
        float path=min(175.,length(hit-origin));
        float down=max(0.,surface-origin.y);
        float deep=max(0.,surface+dot(hit.xz-origin.xz,grade)-hit.y);
        float exposure=.055+.945*light;
        vec3 skyLight=normalize(vec3(sun.x,sun.y+.6,sun.z));
        float glint=max(0.,dot(dir,skyLight));
        float volume=exp(-.048*down);
        float up=smoothstep(-.78,1.,dir.y);
        vec3 haze=mix(vec3(.0009,.006,.013),vec3(.026,.24,.30),up*up)+vec3(.002,.016,.042)*(1.-light);
        haze+=vec3(.036,.105,.104)*pow(glint,8.);
        // Surface fluctuations modulate sunlight along submerged rays.
        vec2 lightUV=origin.xz+skyLight.xz*down/skyLight.y;
        vec2 slope=dir.xz-skyLight.xz*dir.y/skyLight.y;
        float beams=0.;
        for(int j=0;j<6;j++){
          float s=(float(j)+.5)/6.;
          vec2 p=(lightUV+slope*min(34.,path)*s)*.23;
          beams+=noise(p+clock*vec2(.045,.018))+.32*noise(p*2.91-clock*.066);
        }
        float shafts=clamp(beams/6.-.58,-.3,.55);
        haze*=exposure*volume*(1.+shafts*(.43+glint*1.7));
        vec3 scatter=exp(-path*vec3(.084,.043,.035));
        vec3 beam=exp(-min(45.,deep)*vec3(.103,.052,.043));
        if(interior>.5){
          // Limited light from the fixtures and the open stair above.
          // Sediment shortens the visible path inside a flooded room.
          haze=mix(vec3(.002,.016,.021),vec3(.035,.185,.172),up*up)*exposure*volume;
          scatter=exp(-path*vec3(.69,.34,.29));
          beam=vec3(.37,.71,.77)*exp(-deep*vec3(.44,.23,.18));
        }
        if(interior<.5&&deep>.08&&path<55.){
          vec2 proj=hit.xz+skyLight.xz*deep/skyLight.y;
          float caustic=focus(proj*.49)*focus(proj.yx*.35+3.2);
          beam*=1.+light*caustic*(2.15-interior)*exp(-deep*.078)*(1.-smoothstep(25.,55.,path));
        }
        vec3 water=raw*beam*scatter+haze*(1.-scatter);
        vec3 drift=origin+vec3(clock*.047,-clock*.016,clock*.023);
        float motes=plankton(drift+dir*1.6,12.)*smoothstep(1.,2.,path)
          +plankton(drift+dir*4.3,8.)*.51*smoothstep(3.,5.,path)
          +plankton(drift+dir*8.,5.)*.22*smoothstep(6.,9.,path);
        water+=vec3(.21,.45,.47)*motes*volume*exposure*.42;
        vec3 color=mix(raw,water,wet);
        color=mix(color,color*.54+vec3(.009,.018,.019),meniscus);
        gl_FragColor=vec4(color,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `
  }));
  return function draw(scene,camera,t,flood=null,level=0,renderFrame=null){
    renderer.getDrawingBufferSize(size);
    target.setSize(size.x,size.y);
    const prior=renderer.getRenderTarget();
    renderer.setRenderTarget(target);
    try{
      if(renderFrame)renderFrame();
      else{
        renderer.render(scene,camera);
        flood?.draw(renderer,camera,null,true);
      }
    }finally{renderer.setRenderTarget(prior);}
    uniforms.rayMatrix.value.multiplyMatrices(camera.matrixWorld,camera.projectionMatrixInverse);
    uniforms.origin.value.copy(camera.position);
    uniforms.interior.value=flood?1:0;
    uniforms.grade.value.set(flood?.pose?.sx??0,-(flood?.pose?.sy??0));
    uniforms.surface.value=flood?level:SHIP.draft+Math.max(-60,water.elevation(camera.position));
    uniforms.clock.value=t;
    quad.render(renderer);
  };
}
