import {Data3DTexture,LinearFilter} from 'three';
import {height} from './structure.js';

// Store diffuse light in ship coordinates once, independent of the eye.
// RGB is the flux-weighted direction to the lamps. Alpha is sqrt(flux).
// This keeps the cost per pixel constant even down a full-length alley.
export function bakeLamps(lamps,floor,limit=512){
  const nx=Math.min(512,limit),ny=96,nz=96;
  const dx=288/nx,dy=36/ny,dz=36/nz;
  const field=new Float32Array(nx*ny*nz*4);
  const range=(lo,hi,step,n)=>[Math.max(0,Math.ceil(lo/step-.5)),Math.min(n-1,Math.floor(hi/step-.5))];
  for(const t of lamps){
    const {x,y,z,r,watts}=t;
    const [a,b]=range(Math.max(x-5,r.a-.06)+12,Math.min(x+5,r.b+.06)+12,dx,nx);
    const [l,h]=range(Math.max(y-5,r.lo-.06)+18,Math.min(y+5,r.hi+.06)+18,dy,ny);
    const [p,q]=range(Math.max(floor(t)-.04,z-5)+1,(t.mount??z+.38)+1,dz,nz);
    for(let k=p;k<=q;k++)for(let j=l;j<=h;j++){
      const w=z+1-(k+.5)*dz,v=y+18-(j+.5)*dy;
      for(let i=a;i<=b;i++){
        const u=x+12-(i+.5)*dx,d2=u*u+v*v+w*w;
        if(d2>=25)continue;
        const f=watts*(1-(d2/25)**2)**2/(.36+d2);
        const n=4*(i+nx*(j+ny*k)),s=f/Math.sqrt(.04+d2);
        field[n]+=s*u;field[n+1]+=s*v;field[n+2]+=s*w;field[n+3]+=f;
      }
    }
  }
  const bytes=new Uint8Array(nx*ny*nz*4);
  for(let i=0;i<field.length;i+=4){
    const f=field[i+3];
    if(f===0){bytes[i]=bytes[i+1]=bytes[i+2]=128;continue;}
    for(let j=0;j<3;j++)bytes[i+j]=Math.round(128+127*field[i+j]/f);
    bytes[i+3]=Math.min(255,Math.round(72*Math.sqrt(f)));
  }
  const texture=new Data3DTexture(bytes,nx,ny,nz);
  texture.minFilter=texture.magFilter=LinearFilter;
  texture.needsUpdate=true;
  return texture;
}

export function cabinLight(model,root,lamps,renderer){
  const gl=renderer.getContext();
  const map=bakeLamps(lamps,t=>height(model,t.d,t.x,t.y),gl.getParameter(gl.MAX_3D_TEXTURE_SIZE));
  const strength={value:0};
  const materials=new Set();
  root.traverse(o=>{if(o.material?.isMeshStandardMaterial)materials.add(o.material);});
  for(const m of materials){
    const prior=m.onBeforeCompile;
    const key=m.customProgramCacheKey();
    m.customProgramCacheKey=()=>key+'/ship-light';
    m.onBeforeCompile=function(shader,renderer){
      prior.call(this,shader,renderer);
      shader.uniforms.shipLamps={value:map};
      shader.uniforms.shipStrength=strength;
      shader.fragmentShader='uniform highp sampler3D shipLamps;\nuniform float shipStrength;\n'+shader.fragmentShader.replace(
        '#include <lights_fragment_end>',`
        if(shipStrength>0.0){
          vec3 n=geometryNormal*mat3(viewMatrix);
          vec3 p=cameraPosition-vViewPosition*mat3(viewMatrix)+0.20*n;
          vec3 uvw=(vec3(p.x,-p.z,p.y)+vec3(12.,18.,1.))/vec3(288.,36.,36.);
          vec4 f=texture(shipLamps,uvw);
          vec3 dir=(f.rgb*255.-128.)/127.;
          float facing=max(0.,dot(vec3(n.x,-n.z,n.y),dir));
          float power=f.a*(255./72.);
          irradiance+=vec3(1.,.655,.335)*shipStrength*power*power*(.26+.74*facing);
        }
        #include <lights_fragment_end>`);
    };
  }
  return (walk,time)=>{strength.value=walk?[.61,1.08,1.85][time]:0;};
}
