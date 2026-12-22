import * as T from 'three';
import {escapedAir} from '../ship/ventilation.js';
import {line} from '../ship/floodHydro.js';
import {shellBreadth} from '../ship/sidelights.js';
import {hullTop} from '../ship/hull.js';

// One depth-tested point batch for bubbles emitted at shell openings.
// Positions are analytic in replay time, including after a backwards seek.
export function ventCloud(view,map,run){
  const air=run.air,cap=3200;
  if(!air)return;
  const g=new T.BufferGeometry();
  const pos=new T.BufferAttribute(new Float32Array(3*cap),3).setUsage(T.DynamicDrawUsage);
  const size=new T.BufferAttribute(new Float32Array(cap),1).setUsage(T.DynamicDrawUsage);
  g.setAttribute('position',pos);g.setAttribute('diameter',size);
  const mat=new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    uniforms:{scale:{value:1}},
    vertexShader:`
      uniform float scale;
      attribute float diameter;
      varying float fade;
      void main(){
        vec4 p=modelViewMatrix*vec4(position,1.);
        gl_Position=projectionMatrix*p;
        float r=scale*diameter*projectionMatrix[1][1]/max(.08,-p.z);
        gl_PointSize=clamp(r,1.3,42.);
        fade=smoothstep(.13,1.75,r);
      }`,
    fragmentShader:`
      varying float fade;
      void main(){
        vec2 v=gl_PointCoord*2.-1.;
        float r=length(v);
        float glint=exp(-18.*dot(v+vec2(.32,.51),v+vec2(.32,.51)));
        float edge=smoothstep(.32,.79,r)*(1.-smoothstep(.79,1.,r));
        gl_FragColor=vec4(vec3(.33,.68,.73)*(.48+edge)+glint,fade*(.072+.54*edge+.37*glint));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
  const swarm=new T.Points(g,mat);
  swarm.name='Displaced air · shell openings';swarm.frustumCulled=false;
  swarm.visible=false;view.root.add(swarm);
  const fract=x=>x-Math.floor(x);
  function update(p){
    let n=0;
    swarm.visible=false;g.setDrawRange(0,0);
    if(view.state.mode!=='outside'||view.camera.position.y>19)return;
    for(let j=0;j<air.ports.length&&n<cap;j++){
      const e=map.links[air.ports[j]],s=Math.sign(e.y);
      const top=e.sill+e.h,depth=line(p,e.x,e.y)-top;
      if(depth<=.008||depth>9)continue;
      const duration=Math.min(18,depth/.23);
      if(!escapedAir(air,p.time,j)&&!escapedAir(air,Math.max(0,p.time-duration/2),j)&&
        !escapedAir(air,Math.max(0,p.time-duration),j))continue;
      for(let k=0;k<112&&n<cap;k++){
        const seed=k*11.154+j*81.73;
        const age=duration*fract(p.time/duration+seed*.1973);
        const rate=escapedAir(air,Math.max(0,p.time-age),j);
        if(rate<=0||fract(seed*3.23)>Math.min(1,Math.sqrt(rate*68)))continue;
        const rise=age*(.24+.17*fract(seed*1.754));
        const z=top+rise;
        const x=e.x-.08*age-p.sx*rise+.093*Math.sin(seed+age*4.1);
        const width=shellBreadth(x,Math.min(hullTop(x)-.02,z));
        const y=s*(Math.max(Math.abs(e.y),width)+.033+.055*age+.034*Math.sin(seed+age*7));
        if(z>line(p,x,y))continue;
        pos.setXYZ(n,x,y,z);
        size.setX(n++,(.009+.037*fract(seed*5.57))*(1+.05*rise));
      }
    }
    if(!n)return;
    g.setDrawRange(0,n);mat.uniforms.scale.value=view.renderer.domElement.height*.5;
    pos.needsUpdate=size.needsUpdate=true;
    swarm.visible=true;
  }
  return {update,dispose(){swarm.removeFromParent();g.dispose();mat.dispose();}};
}
