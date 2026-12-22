import * as T from 'three';
import {SHIP} from '../ship/shipDef.js';
import {signalAt,signals} from '../ship/evacuation.js';
import {attitude} from './flotation.js';
import {iceberg} from './iceberg.js';
import {bergAt,extinction} from '../ship/manoeuvre.js';
export {travel} from '../ship/manoeuvre.js';
export {iceberg};

// Short ballistic jets off the same contact line as the surface wash.
// The shader uses replay time so pausing or seeking also freezes the spray.
function breakingSpray(ice,wash){
  const radii=ice.userData.waterline.image.data,xyz=[],seeds=[];
  for(let j=0;j<radii.length;j++){
    const a=(j+.5)*2*Math.PI/radii.length;
    for(let i=0;i<5;i++){
      const r=radii[j]/5+.09+.075*i;
      xyz.push(r*Math.cos(a),0,r*Math.sin(a));
      seeds.push((j*.61803399+i*.2721)%1,(j*.717+i*.4888)%1);
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  geo.setAttribute('seed',new T.Float32BufferAttribute(seeds,2));
  const spray=new T.Points(geo,new T.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms:{wash:{value:wash},day:{value:0}},
    vertexShader:`
      uniform vec4 wash;
      attribute vec2 seed;
      varying float alpha;
      void main(){
        float surge=.5+.5*sin(wash.w*2.9+dot(position.xz,vec2(.62,.83)));
        float impact=(1.-smoothstep(0.,9.,abs(wash.w-1.)))*(1.-smoothstep(-23.,-12.,position.z));
        float speed=(1.55+surge*1.3+2.4*impact)*(.45+.55*seed.x);
        float phase=fract(wash.w/(2.*speed/9.81)+seed.y);
        float age=phase*2.*speed/9.81;
        vec3 p=position;
        p.y+=age*(speed-4.905*age);
        p.xz+=normalize(p.xz)*age*(.48+1.8*seed.y);
        vec4 v=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*v;
        gl_PointSize=clamp((60.+116.*seed.x)/max(1.,-v.z),1.,12.);
        alpha=(.24+.48*surge)*(1.-smoothstep(.5,1.,phase));
      }`,
    fragmentShader:`
      uniform float day;
      varying float alpha;
      void main(){
        float r=length(gl_PointCoord-.5);
        gl_FragColor=vec4(vec3(.69,.83,.93)*mix(.24,1.,day),alpha*(1.-smoothstep(.07,.5,r)));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  }));
  spray.renderOrder=65;
  ice.add(spray);
  return spray;
}

function stars(){
  const geo=new T.BufferGeometry();
  const pos=new T.BufferAttribute(new Float32Array(3*240),3),flux=new T.BufferAttribute(new Float32Array(240),1);
  geo.setAttribute('position',pos);geo.setAttribute('flux',flux);
  const mat=new T.ShaderMaterial({
    transparent:true,blending:T.AdditiveBlending,depthWrite:false,
    vertexShader:`
      attribute float flux;
      varying float signalGain;
      void main(){
        vec4 v=modelViewMatrix*vec4(position,1.);
        gl_Position=projectionMatrix*v;
        gl_PointSize=clamp(3.6+sqrt(flux)*850./max(5.,-v.z),3.,36.);
        signalGain=flux;
      }`,
    fragmentShader:`
      varying float signalGain;
      void main(){
        float r=length(gl_PointCoord-.5)*2.;
        gl_FragColor=vec4(1.,.96,.85,signalGain*(exp(-3.8*r)+.9*exp(-34.*r*r))*(1.-smoothstep(.69,1.,r)));
      }`
  });
  const points=new T.Points(geo,mat);
  points.frustumCulled=false;points.renderOrder=77;
  return {points,pos,flux};
}
export function atlantic(scene,model,water){
  const expanse=new T.Group(),ice=iceberg();
  const {points,pos,flux}=stars();
  const glow=new T.PointLight(0xfff5df,0,430,2);
  const cutter=model.boats.find(p=>p.id==='1');
  expanse.name='Atlantic · 14–15 April';expanse.matrixAutoUpdate=false;
  expanse.add(ice,points,glow);scene.add(expanse);
  const position=water.uniforms.signal.value;
  const wash=water.uniforms.iceWash.value;
  water.uniforms.iceRadius.value=ice.userData.waterline;
  const spray=breakingSpray(ice,wash);
  function update(mode,flood,night,openAir=true){
    const active=flood?.collision&&(mode==='outside'||mode==='walk');
    expanse.visible=!!active;
    glow.intensity=0;position.w=0;wash.z=0;
    if(!active)return;
    const p=flood.pose,t=p.time;
    expanse.matrix.identity();
    if(mode==='walk'){
      const {rotation,shift}=attitude(p);
      expanse.matrix.makeRotationFromQuaternion(rotation).setPosition(shift).invert();
    }
    expanse.matrixWorldNeedsUpdate=true;
    const berg=bergAt(t);
    ice.position.set(berg.x,SHIP.draft,berg.z);
    ice.rotation.y=water.uniforms.iceYaw.value=berg.yaw;
    ice.material.transparent=true;
    const range=ice.position.length();
    // Once astern the unlit berg recedes into the dark beyond the wake.
    const aft=night?T.MathUtils.smoothstep(-berg.x,0,160):0;
    ice.material.opacity=1-T.MathUtils.smoothstep(range,410-310*aft,extinction-405*aft);
    ice.visible=ice.material.opacity>0;
    wash.set(ice.position.x,ice.position.z,ice.material.opacity,t);
    spray.visible=ice.position.x>-160&&ice.position.x<432;
    spray.material.uniforms.day.value=night?0:1;
    let n=0;
    const dot=(x,y,z,w)=>{pos.setXYZ(n,x,y,z);flux.setX(n++,w);};
    // Angular proxy at the horizon for the light about half a point
    // off the port bow. No identity or precise range inferred.
    if(night&&t>900){
      const a=Math.PI/32;
      for(let i=0;i<2;i++)dot(135+1710*Math.cos(a),SHIP.draft+3+i*1.12,-1710*Math.sin(a)-i*2.4,.56+.08*Math.sin(t*1.3));
    }
    const shot=signalAt(t);
    if(shot){
      const start=signals.findLast(s=>s<=t);
      const {rotation,shift}=attitude(flood.history(start));
      const from=new T.Vector3(cutter.x,cutter.z+.48,cutter.edge-.38).applyQuaternion(rotation).add(shift);
      const {age,fall,height,flash}=shot;
      const x=from.x+age*1.2,y=from.y+height,z=from.z+.65*age;
      glow.position.set(x,y,z);
      if(openAir)glow.intensity=flash*51000;
      position.set(x,y,z,flash);
      if(age<3.5){
        for(let i=0;i<35;i++){
          const u=age-i*.013;
          if(u>=0)dot(from.x+u*1.2,from.y+49*u-4.905*u*u,from.z+.65*u,(1-i/35)**2);
        }
      }else{
        for(let i=0;i<72;i++){
          const h=(i+.5)/36-1,a=i*2.39996;
          const reach=(.54+.46*Math.sin(75*i)**2)*18*(1-Math.exp(-fall*.91));
          const r=reach*Math.sqrt(1-h*h);
          for(let k=0;k<3;k++){
            const f=1-k*.035;
            dot(x+r*Math.cos(a)*f,y+reach*h*f+k*.12*fall,z+r*Math.sin(a)*f,
              Math.min(1,flash*3)*(.83+.17*Math.sin(i*3+fall*17))/(1+k));
          }
        }
      }
    }
    geoUpdate();
    function geoUpdate(){
      points.visible=n>0;points.geometry.setDrawRange(0,n);
      if(n)pos.needsUpdate=flux.needsUpdate=true;
    }
  }
  return Object.assign(update,{iceGeometry:ice.geometry});
}
