import * as T from 'three';
import {levelFoot} from './footsteps.js';
import {gait,swingArm} from './promenade.js';

// One loop for every body size. Rotation and translation in the sagittal
// plane take a vertex from the bind pose directly into the posed limb.
// A planted shoe gets the same target as a full rig at the same distance.
const frames=32,bones=12;
export function walkingCycle(){
  const data=new Float32Array(frames*bones*4);
  for(let i=0;i<frames;i++){
    const step=i*1.08/frames;
    const stride=gait(i/frames,1);
    const bob=.045+stride.rise;
    function bind(id,angle,h,x,z){
      const c=Math.cos(angle),s=Math.sin(angle);
      data.set([c,s,x+s*h,z-c*h],4*(i+(id-10)*frames));
    }
    bind(10,0,0,0,bob);
    bind(19,0,0,0,bob);
    for(let j=0;j<2;j++){
      const [x,,lift]=levelFoot(step,1,j?-1:1,1);
      const hip=.887+bob,z=.075+lift;
      const l=Math.hypot(x,z-hip);
      const thigh=Math.atan2(x,hip-z)+Math.acos(Math.min(1,(.451**2+l*l-.414**2)/(.902*l)));
      const kx=.451*Math.sin(thigh),kz=hip-.451*Math.cos(thigh);
      bind(11+j,thigh,.887,0,hip);
      bind(13+j,Math.atan2(x-kx,kz-z),.436,kx,kz);
      bind(20+j,0,0,x,lift);
      // Project the same elbow and wrist onto this simpler rig's XZ plane.
      const shoulder=new T.Vector3(),elbow=new T.Vector3(),wrist=new T.Vector3();
      swingArm(stride,j?-1:1,shoulder,wrist,elbow);
      const arm=Math.atan2(elbow.x,-elbow.z);
      const fore=Math.atan2(wrist.x-elbow.x,elbow.z-wrist.z);
      bind(15+j,arm,1.377,0,1.377+bob);
      bind(17+j,fore,1.046,.331*Math.sin(arm),1.377+bob-.331*Math.cos(arm));
    }
  }
  const texture=new T.DataTexture(data,frames,bones,T.RGBAFormat,T.FloatType);
  texture.needsUpdate=true;
  return texture;
}

export function animateCrowd(shader,texture){
  shader.uniforms.steps={value:texture};
  shader.vertexShader=`uniform highp sampler2D steps;
    attribute vec4 gait;
  `+shader.vertexShader.replace('#include <beginnormal_vertex>',`#include <beginnormal_vertex>
    float tick=fract(gait.x)*32.;
    ivec2 cell=ivec2(int(tick),int(detail)-10);
    vec4 a=texelFetch(steps,cell,0);
    vec4 b=texelFetch(steps,ivec2((cell.x+1)%32,cell.y),0);
    vec4 limb=mix(vec4(1.,0.,0.,0.),mix(a,b,fract(tick)),gait.y);
    mat2 swing=mat2(limb.x,limb.y,-limb.y,limb.x);
    objectNormal.xz=swing*objectNormal.xz;
  `).replace('#include <begin_vertex>',`#include <begin_vertex>
    transformed.xz=swing*position.xz+limb.zw;
    if(detail==19.){
      float c=cos(gait.w),s=sin(gait.w);
      transformed.xy=mat2(c,s,-s,c)*transformed.xy;
    }
    // Match the close resting height without detaching the soles.
    if(detail<20.)transformed.z+=.05*(1.-gait.y)*clamp((position.z-.075)/.812,0.,1.);
    transformed.y*=gait.z;
    transformed.y+=expression.x*max(0.,transformed.z-.89);
    transformed.x+=expression.y*max(0.,transformed.z-.89);
    if(detail>=15.&&detail<=18.){
      if(expression.z<0.){
        float elbow=clamp((1.377-position.z)/.331,0.,1.);
        float wrist=clamp((1.046-position.z)/.30,0.,1.);
        transformed.x=.11*elbow+.24*wrist;
        transformed.y-=sign(position.y)*.11*wrist;
        transformed.z+=.29*wrist;
        transformed.x+=position.x;
      }else transformed.y+=sign(position.y)*expression.z*max(0.,1.377-position.z);
    }
  `);
}

// Beyond 80 metres the torso spans a handful of pixels. One upright
// cutout per person. Project the stride across the view and narrow the
// shoulders in profile. Keep real depth for the rails, waves and fog.
export function animateCutout(shader){
  const vary='varying vec2 silhouette; varying vec4 poseData; varying vec3 wool;\n';
  shader.vertexShader=vary+'attribute vec4 gait;\n'+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
    silhouette=position.yz;
    poseData=gait;
    wool=expression;
    transformed.z-=.029*abs(gait.x)*position.z;
  `);
  shader.fragmentShader=vary+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    float x=silhouette.x, z=silhouette.y;
    float width=.154+.094*abs(poseData.y);
    vec3 pigment=wool;
    if(z>1.63){
      if(abs(x)>.14-(z-1.63)*.39)discard;
    }else if(z>1.47){
      if(abs(x)>.089)discard;
      pigment=mix(vec3(.066,.038,.026),vec3(.54,.284,.16),smoothstep(-.6,.18,poseData.y));
    }else if(z>.7){
      if(abs(x)>width+.032*step(z,1.22))discard;
      if(poseData.z>.5&&z>.96&&z<1.39&&abs(x)<.169*abs(poseData.y)+.023)
        pigment=vec3(.77,.72,.61);
    }else if(poseData.w>.5&&z>.08){
      if(abs(x)>.25-.09*z)discard;
    }else{
      float spread=.099*poseData.y+(.89-z)*poseData.x*.36;
      if(abs(abs(x)-abs(spread))>.078)discard;
      pigment=vec3(.022,.026,.032);
    }
    diffuseColor.rgb*=pigment;
  `);
}
