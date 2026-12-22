import * as T from 'three';
import {ImprovedNoise} from 'three/addons/math/ImprovedNoise.js';

const tau=2*Math.PI,around=320;
const smooth=T.MathUtils.smoothstep;
const field=new ImprovedNoise();
const noise=(x,y,z)=>field.noise(x+13.61,y-7.18,z+19.46);
const bell=u=>Math.exp(-u*u);

// Lee estimated around 60 ft above the water, passing to starboard.
// The silhouette, fractures and underwater footprint are conjectural.
// Concentrate the samples on the exposed cliff and the waterline notch.
// [mean elevation, fraction of beam, subdivisions from previous section]
const profile=[
  [-42,0,0],[-39,.45,5],[-26,.89,7],[-11,1.12,7],[-4,1.07,5],
  [-1.4,.99,4],[0,.93,4],[1.2,.974,5],[4,.927,8],[11,.902,15],
  [14,.873,7],[16,.81,5],[17,.74,6],[17.8,.36,13],[18,0,18]
];

// A tilted high shoulder, a broken saddle and a lower shelf. Fault
// planes cut through the cap and continue down the face as blue clefts.
function surface(a,h,r){
  const c=Math.cos(a),s=Math.sin(a);
  const box=(c**4+s**4)**(-.125);
  const radius=r*box*(1+.095*Math.sin(3*a+.38)+.061*Math.cos(5*a-.84));
  const u=30*c*radius,v=25.7*s*radius;
  const rough=noise(u*.19,h*.16,v*.19);
  const warp=1.28*noise(u*.09,h*.076,v*.091)+.26*rough;
  const x=u+.19*h,vary=.7*noise(u*.08,h*.03,v*.08);
  const f=x-.51*v+.18*h+warp;
  const fault=bell((f+7)/1.24)+.82*bell((f-12)/.93)+.58*bell((f+23)/.89);
  const split=x+.33*v-.27*h+.31*warp;
  const step=smooth(split,-17,-16)-smooth(split,-12,-11.3)+smooth(f,-1,.2)-smooth(f,4,4.7);
  const cross=bell((v+.29*x-.14*h+4+warp)/1.12);
  const cut=fault+.68*cross+.44*bell((split+16.6)/.73);
  const shoulder=smooth(f,-7,-4)*smooth(x,6,10);
  const shelf=smooth(-x+.38*v,12,20);
  const above=Math.min(1,Math.max(0,h/17));
  const cap=smooth(h,3,16);
  const ridge=1.2-Math.min(3.4,Math.abs(.28*x-.06*v+.39));
  const height=14.65-3.55*shoulder-4.4*shelf+1.26*step-2.5*smooth(v,3,21)
    +ridge+.095*(x-v)+2.3*noise(u*.075,v*.063,5)+.74*rough;
  const fold=.9*Math.sin(5*a+.08*h)+.48*Math.cos(9*a-.09*h);
  const y=h+(Math.max(5,height-5.6*cut*cap)-18)*above+
    Math.min(1,r*4)*smooth(Math.abs(h),0,4)*(.62*fold+.34*warp+.18*rough);
  const column=noise((x+.05*h)*.25,h*.03,(v-.11*h)*.25);
  const face=1-smooth(h,14,18);
  const gouge=bell((h-1.4-vary)*.92)*smooth(column,-.52,.22);
  const lip=bell((h-2.1+vary)*.59)*smooth(-x-.61*v,4,23);
  const planes=.76*smooth(column,-.07,.071)+.46*smooth(rough,.1,.21)-.52;
  const erosion=planes+1.36*column+1.12*warp+.79*rough+.64*noise(u*.67,h*.54,v*.67)
    +1.48*step-(2.2+1.5*above)*cut-1.38*gouge+1.52*lip;
  const dr=Math.min(1,r*4)*(erosion*face+(1-face)*.22*rough);
  // A projecting, fractured lip above the starboard well deck. Keep
  // the original waterline section for the contact texture.
  const lipReach=smooth(-s,.65,.96)*bell((x+10)/11)*smooth(y,12.2,14.3)*(1-smooth(y,14.3,16));
  return [x+c*dr,y,Math.max(-33.48,v+.08*h+s*dr-2.35*lipReach)];
}

// Sample the sea-level ring by intersecting rays with its straight edges.
// Encode in 20 cm increments for both sea.js and breakingSpray.
function coast(points,start){
  const radii=new Uint8Array(1024);
  for(let i=0;i<around;i++){
    const a=3*(start+i),b=3*(start+(i+1)%around);
    const x=points[a],z=points[a+2],u=points[b],v=points[b+2];
    const left=Math.atan2(z,x),arc=Math.atan2(x*v-z*u,x*u+z*v);
    const k=radii.length/tau;
    for(let j=Math.ceil(Math.min(left,left+arc)*k-.5);j<Math.max(left,left+arc)*k-.5;j++){
      const angle=(j+.5)/k,index=(j+radii.length)%radii.length;
      const distance=(x*v-z*u)/(Math.cos(angle)*(v-z)-Math.sin(angle)*(u-x));
      radii[index]=Math.max(radii[index],Math.round(5*distance));
    }
  }
  const texture=new T.DataTexture(radii,radii.length,1,T.RedFormat);
  texture.minFilter=texture.magFilter=T.LinearFilter;
  texture.wrapS=T.RepeatWrapping;texture.needsUpdate=true;
  return texture;
}

function relief(){
  const points=[],indices=[];
  let line;
  for(let k=1;k<profile.length;k++){
    const [h0,r0]=profile[k-1],[h1,r1,n]=profile[k];
    for(let j=k===1?0:1;j<=n;j++){
      const t=j/n,h=h0+t*(h1-h0),r=r0+t*(r1-r0);
      const start=points.length/3;
      if(h===0)line=start;
      if(!start){points.push(...surface(0,h,r));continue;}
      const tip=k===profile.length-1&&j===n;
      if(tip)points.push(...surface(0,h,0));
      for(let i=0;i<around;i++){
        if(!tip)points.push(...surface(tau*i/around,h,r));
        const a=start+i,b=start+(i+1)%around;
        if(start===1)indices.push(0,a,b);
        else if(tip)indices.push(a-around,start,b-around);
        else indices.push(a-around,a,b-around,b-around,a,b);
      }
    }
  }
  const geo=new T.BufferGeometry();
  geo.setIndex(indices);
  geo.setAttribute('position',new T.Float32BufferAttribute(points,3));
  geo.computeVertexNormals();
  return {geo,waterline:coast(points,line)};
}

// Approximate sky occlusion with nearby horizons. This is baked in
// local space, so it is stable with camera distance and replay speed.
function exposure(geo){
  const {position:p,normal:n}=geo.attributes;
  const data=new Float32Array(p.count*2);
  for(let i=1;i<p.count-1;i++){
    const row=i-(i-1)%around,col=i-row;
    let shade=0;
    for(const step of [1,4,12]){
      for(const j of [row+(col+step)%around,row+(col+around-step)%around,i+step*around,i-step*around]){
        if(j<1||j>=p.count-1)continue;
        const x=p.getX(j)-p.getX(i),y=p.getY(j)-p.getY(i),z=p.getZ(j)-p.getZ(i);
        const dot=x*n.getX(i)+y*n.getY(i)+z*n.getZ(i);
        if(dot>0)shade+=dot/Math.sqrt(x*x+y*y+z*z+.01);
      }
    }
    data[2*i]=Math.exp(-.28*shade);
    data[2*i+1]=smooth(n.getY(i),.07,.95);
  }
  data[0]=.4;data[data.length-2]=data[data.length-1]=1;
  geo.setAttribute('iceExposure',new T.BufferAttribute(data,2));
}

export function iceberg(){
  const {geo,waterline}=relief();
  exposure(geo);
  const ice=new T.Mesh(geo,iceMaterial());
  ice.userData.waterline=waterline;
  return ice;
}

// A small seamless volume of cloud and grain. Sampling it in metres
// avoids both UV seams and the pinching of a spherical projection.
// Inspired by WateryJS's solid ice study. This is a native WebGL
// material, lit by the same lights and environment as the ship.
export function iceMaterial(){
  const size=32,bytes=new Uint8Array(4*size**3);
  let seed=1912;
  for(let i=0;i<bytes.length;i++){
    seed=(Math.imul(1664525,seed)+1013904223)>>>0;
    bytes[i]=seed>>>24;
  }
  const volume=new T.Data3DTexture(bytes,size,size,size);
  volume.wrapS=volume.wrapT=volume.wrapR=T.RepeatWrapping;
  volume.minFilter=volume.magFilter=T.LinearFilter;
  volume.needsUpdate=true;
  const material=new T.MeshStandardMaterial({roughness:.62,envMapIntensity:.23});
  material.addEventListener('dispose',()=>volume.dispose());
  material.onBeforeCompile=shader=>{
    shader.uniforms.iceVolume={value:volume};
    shader.vertexShader=`
      attribute vec2 iceExposure;
      varying vec3 icePoint;
      varying vec2 skyAccess;
    `+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      icePoint=position;
      #ifdef USE_INSTANCING
        icePoint=(instanceMatrix*vec4(position,1.)).xzy;
      #endif
      skyAccess=iceExposure;
    `);
    shader.fragmentShader=`
      uniform highp sampler3D iceVolume;
      varying vec3 icePoint;
      varying vec2 skyAccess;

      vec4 matter(vec3 p,float footprint){
        // Filter out grains approaching the size of a screen pixel.
        vec3 cell=floor(p),f=fract(p);
        vec3 uv=(cell+f*f*(3.-2.*f)+.5)/32.;
        return (texture(iceVolume,uv)-.5)*(1.-smoothstep(.38,1.25,footprint));
      }
    `+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec3 p=icePoint;
      float pixel=max(length(dFdx(p)),length(dFdy(p)));
      vec4 broad=matter(p*.31,pixel*.31);
      vec3 q=p+.82*broad.xyz;
      vec4 cloudy=matter(q*1.18,pixel*1.18);
      vec4 chips=matter(q*3.73+.64*cloudy.xyz,pixel*3.73);
      vec4 grain=matter(p*12.61,pixel*12.61);
      vec4 frost=matter(p*37.1,pixel*37.1);
      // Follow dipping layers through the block. Irregular air-rich
      // layers are white and interleaved with sheets of clearer blue ice.
      float level=dot(p,vec3(.19,.94,-.17))+.61*broad.a+.14*cloudy.a+.035*chips.r;
      vec4 layer=matter(vec3(q.x*.21,level*3.25,q.z*.21),pixel*3.25);
      float seam=smoothstep(.19,.34,layer.g+.15*cloudy.r);
      float wash=1.-smoothstep(.09,2.7,p.y+.7*broad.b+.2*cloudy.b);
      float snow=smoothstep(.46,.88,skyAccess.y+.34*broad.r+.21*cloudy.a+.18*chips.a)*(1.-wash);
      float porous=clamp(.43+broad.g*.84+cloudy.g*.43+.41*layer.r+.19*chips.r+.12*grain.a,0.,1.);
      float open=clamp(skyAccess.x+.097*chips.g+.044*grain.g,.075,1.);
      // Tight fractures and a bright scattering rim in the chipped edges.
      float crack=abs(dot(p,vec3(.82,-.14,.53))+broad.a*.48+cloudy.r*.16+.045*chips.b);
      float fault=abs(fract(crack*.175+.31)-.5);
      float vein=(1.-smoothstep(.001,.006+.19*pixel,fault))*
        smoothstep(-.27,.27,cloudy.a+broad.b)*(1.-smoothstep(.06,.39,pixel));
      float clearIce=clamp(.56-porous*.53+seam*.25+.47*wash+.6*(1.-open),0.,1.);
      vec3 deep=vec3(.05,.37,.54);
      vec3 white=vec3(.87,.94,.99);
      vec3 color=mix(white,deep,clearIce);
      color=mix(color,white,.53*vein+.67*snow);
      color*=vec3(open*sqrt(open),open,sqrt(open));
      color*=.90+.17*porous+.12*chips.r+.093*grain.r+.073*frost.b;
      diffuseColor.rgb*=color;
    `).replace('#include <roughnessmap_fragment>',`
      #include <roughnessmap_fragment>
      roughnessFactor=mix(.25,.87,clamp(.39+snow-.38*wash+.26*chips.a,0.,1.));
    `).replace('#include <normal_fragment_maps>',`
      #include <normal_fragment_maps>
      // Surface gradient in view space, independent of the mesh grid.
      float bump=(.081*cloudy.r+.047*chips.g+.013*grain.b+.0042*frost.r-.009*seam-.006*vein)*(1.-.55*snow);
      vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition);
      vec3 u=cross(dy,normal),v=cross(normal,dx);
      float det=dot(dx,u);
      vec3 slope=(u*dFdx(bump)+v*dFdy(bump))*sign(det)/max(abs(det),1.e-7);
      normal=normalize(normal-slope);
    `);
  };
  return material;
}
