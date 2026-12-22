import {deckZ,X_STERN,X_BOW} from '../ship/hull.js';
import {platingTop} from '../ship/platingTop.js';
import {shellBreadth} from '../ship/sidelights.js';
import {mid} from '../ship/floodHydro.js';
import {Matrix4,Data3DTexture,LinearFilter,RedFormat,ShaderChunk,Vector3,Vector4,DataTexture,FloatType,RGBAFormat} from 'three';
import {height,stripAt} from './structure.js';
import {levels} from '../ship/envelope.js';
import {bakeLampsWasm} from './wasmAccel.js';

// Store diffuse light in ship coordinates once, independent of the eye.
// RGB is the flux-weighted direction to the lamps. Alpha is sqrt(flux).
// This keeps the cost per pixel constant even down a full-length alley.
export function bakeLamps(lamps,floor,limit=512){
  const nx=Math.min(512,limit),ny=96,nz=96;
  const wasmBytes=bakeLampsWasm(lamps,floor,nx);
  if(wasmBytes){
    const texture=new Data3DTexture(wasmBytes,nx,ny,nz);
    texture.minFilter=texture.magFilter=LinearFilter;
    texture.needsUpdate=true;
    return texture;
  }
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

// Approximate the diffuse sky reaching enclosed spaces. Only the shell
// lights admit a local daylight pool here. Keep the exposed decks clear.
export function daylight(ports){
  const w=256,h=64,d=64,dx=288/w,dy=36/h,dz=36/d;
  const bytes=new Uint8Array(w*h*d).fill(255);
  const at=(i,j,k)=>i+w*(j+h*k);
  for(let i=0;i<w;i++){
    const x=(i+.5)*dx-12;
    if(x<=X_STERN||x>=X_BOW)continue;
    const top=platingTop(x),g=deckZ('G',x);
    for(let k=0;k<d;k++){
      const z=(k+.5)*dz-1;
      if(z>=top)break;
      const width=shellBreadth(x,z);
      const sky=Math.min(.77,.048+.048*Math.max(0,z-g));
      for(let j=0;j<h;j++){
        const gap=width-Math.abs((j+.5)*dy-18);
        // Pad the interior by one filtering footprint below the waterline.
        // Otherwise the outside texels leak through the curved bilge.
        const reach=Math.max(0,Math.min(1,(g-z)/2));
        const inside=Math.max(0,Math.min(1,(gap+1.36*reach)/.62));
        bytes[at(i,j,k)]=Math.round(255*(1-(1-sky)*inside));
      }
    }
  }
  for(const p of ports){
    const a=Math.floor((p.x+12)/dx),b=Math.floor((p.y+18)/dy),c=Math.floor((p.z+1)/dz);
    for(let k=c-3;k<=c+3;k++)for(let j=b-8;j<=b+8;j++)for(let i=a-3;i<=a+3;i++){
      if(i<0||i>=w||j<0||j>=h||k<0||k>=d)continue;
      const x=(i+.5)*dx-12-p.x,y=(j+.5)*dy-18-p.y,z=(k+.5)*dz-1-p.z;
      const gain=p.w*p.b*4/(.63+x*x+.39*y*y+1.7*z*z);
      const n=at(i,j,k);
      bytes[n]=Math.min(255,bytes[n]+Math.round(255*gain));
    }
  }
  const map=new Data3DTexture(bytes,w,h,d);
  map.format=RedFormat;map.minFilter=map.magFilter=LinearFilter;map.needsUpdate=true;
  return map;
}

// Resolve the aisle from the shaded surface. A bunker doorway can frame
// either bank even when the eye is in neither aisle.
export function fireAtlas(){
  const rows=Array.from({length:11},()=>new Vector4(0,0,0,0));
  const data=new Float32Array(15*rows.length*4);
  const map=new DataTexture(data,15,rows.length,RGBAFormat,FloatType);
  function update(aisles){
    for(const [j,row] of rows.entries()){
      const a=aisles[j];
      if(!a){row.w=0;continue;}
      row.set(a.x,a.s,Math.abs(a.limit-a.x),a.fires.length);
      a.fires.forEach((f,i)=>data.set([f.y,f.z+.116,f.heat,f.open],4*(15*j+i)));
    }
    if(aisles.length)map.needsUpdate=true;
  }
  return {map,rows,update};
}
const declarations=`
uniform highp sampler3D shipLamps,shipSky;
uniform float shipStrength,shipPower,reservePower;
uniform vec4 cabinAir,finishType;
uniform float filmClock;
uniform vec4 fireRows[11];
uniform highp sampler2D fireGrates;
uniform vec3 darkRoom;
uniform mat4 toShip;
uniform vec4 pastSea[9];
uniform highp sampler2D wallFilm,deckContact;
uniform vec4 filmArea;
`;
// Sample just outside the solid, along the normal facing this room.
// Work before physical lighting so the darker finish catches real lamps.
// Diffuse absorption, wet roughness, wicking, finish class. The same
// properties apply across decks, independent of room or photo variant.
export function finishResponse(name){
  if(/carpet|rug|canvas|cloth|velvet|fabric|linen|silk|rope|towel/i.test(name))return [.58,.51,1,1];
  if(/walnut|mahogany|oak|teak|grain|pine|wood|parquet|joinery/i.test(name))return [.39,.19,.72,2];
  if(/bronze|brass|gunmetal|gold|nickel|copper/i.test(name))return [.09,.125,.04,3];
  if(/glass|window|pane$|litPort/i.test(name))return [.055,.085,0,4];
  if(/china|enamel|tile|marble/i.test(name))return [.08,.105,.08,5];
  return [.27,.17,.21,0];
}
const wetFinish=`
if(filmArea.z>0.||pastSea[0].w>0.){
  vec3 worldAt=cameraPosition-vViewPosition*mat3(viewMatrix);
  vec3 grainAt=pastSea[0].w>0.?(toShip*vec4(worldAt,1.)).xyz:vec3(worldAt.x,-worldAt.z,worldAt.y);
  float fiber=sin(dot(grainAt,vec3(117.,79.,331.))+1.3*sin(dot(grainAt,vec3(8.,19.,7.))));
  float detail=sin(dot(grainAt,vec3(719.,657.,828.)));
  float resolved=1.-smoothstep(.002,.018,length(fwidth(grainAt)));
  if(finishType.w==1.){
    float nap=dot(normalize(vViewPosition)*mat3(viewMatrix),vec3(.88,0.,.475));
    diffuseColor.rgb*=1.+.046*nap+.049*resolved*detail;
  }else if(finishType.w==2.){
    roughnessFactor=clamp(roughnessFactor+.049*resolved*fiber,.08,1.);
  }else if(finishType.w==3.){
    float wear=resolved*pow(max(0.,fiber),18.)*(.5+.5*detail);
    roughnessFactor+=.15*wear;
    diffuseColor.rgb*=1.-wear*vec3(.07,.055,.023);
  }else if(finishType.w==4.&&cabinAir.y>.68){
    float fogged=smoothstep(.68,.98,cabinAir.y)*smoothstep(2.,22.,cabinAir.x);
    roughnessFactor=mix(roughnessFactor,.57,fogged*(.84+.1*fiber*resolved));
    diffuseColor.a+=fogged*.12*(1.-diffuseColor.a);
  }else if(finishType.w==5.){
    roughnessFactor=min(roughnessFactor,.2+.011*resolved*fiber);
  }
}
if(pastSea[0].w>0.){
  vec3 point=cameraPosition-vViewPosition*mat3(viewMatrix);
  vec3 local=(toShip*vec4(point,1.)).xyz;
  float streak=.018*sin(41.*local.x+18.*local.y)+.012*sin(71.*local.x-82.*local.y);
  float wet=0.;
  for(int i=0;i<9;i++){
    float head=dot(pastSea[i].xyz,vec3(local.xy,1.))-local.z;
    wet=max(wet,pastSea[i].w*smoothstep(-.066,.018,head+streak));
  }
  vec2 at=(local.xy+vec2(12.,16.))/vec2(288.,32.);
  float datum=texture2D(deckContact,at).r;
  if(datum!=0.){
    float head=datum+dot(pastSea[0].xy,local.xy-vec2(${mid},0.))-local.z;
    wet=datum>0.?smoothstep(-.066,.018,head+streak):0.;
  }
  float grazing=pow(1.-abs(dot(nonPerturbedNormal,normalize(vViewPosition))),3.);
  diffuseColor.rgb*=1.-finishType.x*wet;
  roughnessFactor=mix(roughnessFactor,min(roughnessFactor,finishType.y),wet);
  diffuseColor.rgb+=wet*grazing*vec3(.07,.105,.14);
  // Broken highlights along wet platework under the dim sky.
  float runnels=.5+.5*sin(local.x*43.+sin(local.z*2.+local.x*12.)+local.y*17.);
  totalEmissiveRadiance+=wet*(.22+grazing)*(.55+.45*runnels)*vec3(.004,.008,.011);
}
if(filmArea.z>0.){
  vec3 point=cameraPosition-vViewPosition*mat3(viewMatrix);
  vec3 outward=nonPerturbedNormal*mat3(viewMatrix);
  vec2 deckPoint=vec2(point.x,-point.z);
  vec2 faceDir=vec2(outward.x,-outward.z);
  vec2 uv=(deckPoint+.081*faceDir-filmArea.xy)*filmArea.z;
  vec2 margin=min(uv,1.-uv);
  float edge=min(margin.x,margin.y);
  if(edge>0.&&outward.y>-.68){
    vec4 mark=texture2D(wallFilm,uv);
    // At a re-entrant corner the nearest texel can be the perpendicular
    // barrier. Search along this face, never through the wall behind it.
    if(mark.b==0.&&abs(outward.y)<.68){
      vec2 tangent=vec2(outward.z,outward.x)*filmArea.w*1.35;
      vec4 left=texture2D(wallFilm,uv-tangent),right=texture2D(wallFilm,uv+tangent);
      mark=left.b>right.b?left:right;
      if(mark.b==0.)mark=texture2D(wallFilm,uv+faceDir*filmArea.w*2.);
    }
    if(mark.b>0.&&point.y>mark.a-.55){
      float grain=.005*sin(dot(deckPoint,vec2(35.,27.)))+.003*sin(dot(deckPoint,vec2(87.,-91.)));
      float z=point.y+grain;
      float rise=mix(mark.a,mark.r,finishType.z);
      float damp=mark.r<0.?0.:1.-smoothstep(rise-.014,rise+.014,z);
      float lateral=dot(deckPoint,vec2(1.618,1.));
      float strand=sin(82.*lateral+1.2*sin(26.*lateral+z*4.));
      float drip=pow(max(0.,strand),10.)*(.5+.5*sin(z*38.+filmClock*3.8+9.*lateral));
      float stain=pow(mark.b,1.7-1.23*finishType.z)*(1.-smoothstep(mark.g-.038,mark.g+.006,z));
      float amount=max(damp,stain)*smoothstep(0.,.12,edge)*smoothstep(mark.a-.55,mark.a-.24,z);
      diffuseColor.rgb*=1.-finishType.x*amount*vec3(1.,.94,.88);
      totalEmissiveRadiance*=1.-.47*amount;
      roughnessFactor=mix(roughnessFactor,min(finishType.y,roughnessFactor),amount*(.88+.12*drip));
    }
  }
}
#include <lights_physical_fragment>`;
const begin=`
totalEmissiveRadiance*=shipPower;
vec3 wp=cameraPosition-vViewPosition*mat3(viewMatrix);
vec3 shipPoint=vec3(wp.x,-wp.z,wp.y);
vec3 scaleShip=vec3(288.,36.,36.);
vec3 gridPoint=(shipPoint+vec3(12.,18.,1.))/scaleShip;
vec3 wn=normal*mat3(viewMatrix);
float skyAccess=shipStrength>0.?texture(shipSky,gridPoint+.6*vec3(wn.x,-wn.z,wn.y)/scaleShip).r:1.;
`+ShaderChunk.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );',
  'getDirectionalLightInfo( directionalLight, directLight ); directLight.color*=smoothstep(.15,.95,skyAccess);');
const finish=`
if(shipStrength>0.){
  vec3 n=geometryNormal*mat3(viewMatrix);
  n=vec3(n.x,-n.z,n.y);
  vec4 f=texture(shipLamps,gridPoint+.18*n/scaleShip);
  vec3 dir=(f.rgb*255.-128.)/127.;
  float facing=max(0.,dot(n,dir));
  float safety=reservePower*max(0.,1.-shipPower);
  float power=f.a*(255./72.)*(shipPower+.22*safety);
  bool outage=shipPoint.x>darkRoom.x&&shipPoint.x<darkRoom.y&&shipPoint.z<darkRoom.z;
  if(outage)power=0.;
  float below=1.-smoothstep(8.,13.,shipPoint.z);
  if(outage)skyAccess*=.15;
  irradiance*=skyAccess;
  radiance*=skyAccess+.075*below;
  iblIrradiance*=skyAccess+.075*below;
  float fill=.12+.88*shipPower+.13*safety;
  irradiance+=vec3(.205,.2,.203)*below*(outage?.12:fill);
  vec3 eyeDir=(geometryViewDir*mat3(viewMatrix)).xzy*vec3(1.,-1.,1.);
  vec3 warm=vec3(1.,.61,.32);
  float mist=.23*max(0.,cabinAir.y-.76)+cabinAir.z*.38;
  float fog=1.-exp(-mist*min(24.,length(vViewPosition)));
  totalEmissiveRadiance+=fog*mix(vec3(.095,.118,.122),warm*.31,clamp(power,0.,1.));
  irradiance*=1.-.48*fog;
  float haze=below*(1.-exp(-.009*length(vViewPosition)));
  totalEmissiveRadiance+=haze*vec3(.052,.049,.045)*(outage?.08:fill);
  float specularLamp=max(0.,dot(reflect(-dir,n),eyeDir));
  reflectedLight.directSpecular+=warm*below*power*power*material.specularColor*
    (.39*pow(specularLamp,12.)+.025*facing);
  irradiance+=mix(vec3(1.,.655,.335),vec3(1.,.57,.268),below)*
    mix(shipStrength,1.45,below)*power*power*(.22+.78*facing);
  if(shipPoint.z<7. && shipPoint.x>100. && shipPoint.x<201.)for(int j=0;j<11;j++){
    vec4 fireRow=fireRows[j];
    float front=fireRow.y*(shipPoint.x-fireRow.x);
    if(fireRow.w<.5 || front<=-.47 || front>=fireRow.z)continue;
    vec3 lit=vec3(0.);
    for(int i=0;i<15;i++){
      if(float(i)>=fireRow.w)break;
      vec4 q=texelFetch(fireGrates,ivec2(i,j),0);
      vec3 r=vec3((.39-front)*fireRow.y,q.x-shipPoint.y,q.y-shipPoint.z);
      float d2=dot(r,r);
      if(d2>10.)continue;
      vec3 l=r*inversesqrt(.01+d2);
      float beam=.43+.57*max(0.,-fireRow.y*l.x);
      float shade=max(dot(l,n),0.);
      float spec=pow(max(0.,dot(reflect(-l,n),eyeDir)),16.);
      float powerFire=q.z*(1.19+q.w*11.)*beam*pow(1.-.1*d2,2.)/(.09+d2);
      lit+=mix(vec3(1.,.114,.014),vec3(1.,.287,.036),q.w)*powerFire*(.21+.79*shade+.73*spec);
    }
    // Scattering in the stokers' aisle. A small contribution from
    // suspended dust catches both the work lamps and the open fire.
    float scatter=1.-exp(-.022*length(vViewPosition));
    totalEmissiveRadiance+=scatter*(warm*(outage?.001:.027+.023*power)+min(lit,vec3(3.))*.054);
    irradiance+=lit;
    reflectedLight.directSpecular+=lit*material.specularColor*.15;
    break;
  }
}
#include <lights_fragment_end>`;

// Trilinear filtering reaches one texel beyond the last lit cell centre.
// Keep that support under the deck overhead on both CPU and WASM paths.
// The raised part of a saloon is narrower than the room below. Its
// chandeliers must not illuminate the outside of the coaming.
export function shieldDeckLamps(model,lamps){
  return lamps.map(t=>{
    const panels=t.r.coffers;
    if(panels?.length){
      const r={a:Math.min(...panels.map(p=>p.a)),b:Math.max(...panels.map(p=>p.b)),
        lo:Math.min(...panels.map(p=>p.lo)),hi:Math.max(...panels.map(p=>p.hi))};
      return {...t,r};
    }
    const index=levels.indexOf(t.d);
    if(index<0||index===levels.length-1)return t;
    const roof=stripAt(model,levels[index+1],t.x);
    if(!roof||roof.width(t.x)<Math.abs(t.y))return t;
    const top=roof.z(t.x,t.y),limit=top-36/96-.035;
    if(t.z>=top||(t.mount??t.z+.38)<=limit)return t;
    return {...t,mount:limit};
  });
}

export function cabinLight(model,root,lamps,renderer){
  const gl=renderer.getContext();
  const map=bakeLamps(shieldDeckLamps(model,lamps),t=>height(model,t.d,t.x,t.y),gl.getParameter(gl.MAX_3D_TEXTURE_SIZE));
  const cabinAir={value:new Vector4(0,0,0,0)},filmClock={value:0},reservePower={value:1};
  const shipPower={value:1},strength={value:0},sky=daylight(model.ports);
  const pastSea={value:Array.from({length:9},()=>new Vector4(0,0,0,0))};
  const toShip={value:new Matrix4()},deckContact={value:null};
  const atlas=fireAtlas(),filmArea={value:new Vector4(0,0,0,0)},wallFilm={value:null};
  const darkRoom=new Vector3();
  const five=model.houses.tankTop.plant.banks.find(b=>b.room===5);
  const materials=new Set();
  function install(group){
    group.traverse(o=>{
      const m=o.material;
      if(!m?.isMeshStandardMaterial||materials.has(m))return;
      materials.add(m);
      const finishType={value:new Vector4(...finishResponse(o.name.split(' · ').at(-1)))};
      const prior=m.onBeforeCompile,key=m.customProgramCacheKey();
      m.customProgramCacheKey=()=>key+'/ship-light';
      m.onBeforeCompile=function(shader,renderer){
        prior.call(this,shader,renderer);
        Object.assign(shader.uniforms,{shipLamps:{value:map},shipSky:{value:sky},shipStrength:strength,shipPower,
          reservePower,cabinAir,filmClock,finishType,wallFilm,filmArea,pastSea,toShip,deckContact,fireRows:{value:atlas.rows},fireGrates:{value:atlas.map},darkRoom:{value:darkRoom}});
        shader.fragmentShader=declarations+shader.fragmentShader.replace('#include <lights_fragment_begin>',begin)
          .replace('#include <lights_physical_fragment>',wetFinish)
          .replace('#include <lights_fragment_end>',finish);
      };
    });
  }
  install(root);
  return {install,set(walk,time){strength.value=walk?[.71,1.08,1.85][time]:0;},
    power(value,reserve=value){shipPower.value=value;reservePower.value=reserve;},
    air(sample,t){
      filmClock.value=t%4096;
      if(sample)cabinAir.value.set(sample.temperature,sample.humidity,sample.smoke,sample.speed);
      else cabinAir.value.set(0,0,0,0);
    },
    exposure(poses,contact){
      deckContact.value=poses?contact??null:null;
      pastSea.value[0].w=0;
      if(!poses)return;
      root.updateMatrix();
      toShip.value.copy(root.matrix).invert();
      poses.forEach((p,i)=>pastSea.value[i].set(p.sx,p.sy,p.d-mid*p.sx,Math.exp((p.time-poses[0].time)/720)));
    },
    wetting(patch){
      wallFilm.value=patch?.film??null;
      if(patch)filmArea.value=patch.area;
      else if(filmArea.value.z)filmArea.value=new Vector4(0,0,0,0);
    },
    fire(aisles,dark){
      darkRoom.set(five.space.a,five.space.b,dark?five.axis+3:0);
      atlas.update(aisles);
    }};
}
