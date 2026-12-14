import * as T from 'three';
import {waterMirror} from './reflection.js';
import {SHIP} from '../ship/shipDef.js';
import {X_BOW,X_STERN} from '../ship/hull.js';
import {shellBreadth} from '../ship/sidelights.js';

// The surface ends at the ship. A solid 4 km plane would also flood
// every hold, lower stair and engine room the camera visits below G.
export function seaGeometry(){
  const geometry=new T.BufferGeometry(),verts=[];
  function strip(x,u,w,h){
    for(const s of [-1,1]){
      const a=[x,w*s,0],b=[u,h*s,0],c=[u,2000*s,0],d=[x,2000*s,0];
      verts.push(...a,...b,...c,...c,...d,...a);
    }
  }
  let prev=-2000,width=0;
  const n=Math.ceil((X_BOW-X_STERN)/.25);
  for(let j=0;j<=n;j++){
    const x=X_STERN+(X_BOW-X_STERN)*j/n;
    const y=Math.max(0,shellBreadth(x,SHIP.draft)-.018);
    strip(prev,x,width,y);prev=x;width=y;
  }
  strip(prev,2000,width,0);
  geometry.setAttribute('position',new T.Float32BufferAttribute(verts,3));
  return geometry;
}

const noise=`
float hash21(vec2 p){
  vec3 p3=fract(p.xyx*.1031);
  p3+=dot(p3,p3.yzx+33.33);
  return fract((p3.x+p3.y)*p3.z);
}
float noise(vec2 p){
  vec2 i=floor(p), f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(hash21(i),hash21(i+vec2(1,0)),f.x),
    mix(hash21(i+vec2(0,1)),hash21(i+1.),f.x),f.y);
}
float roll(vec2 p){
  float x=0.;
  mat2 m=mat2(1.64,1.15,-1.15,1.64);
  x+=.52*noise(p);p=m*p;
  x+=.26*noise(p);p=m*p;
  x+=.135*noise(p);p=m*p;
  x+=.07*noise(p);return x;
}
`;
const vs=`
varying vec3 pos;
void main(){
  vec4 point=modelMatrix*vec4(position,1.);
  pos=point.xyz;
  gl_Position=projectionMatrix*viewMatrix*point;
}
`;
const skyCode=`
varying vec3 pos;
uniform mat4 horizon;
uniform vec3 sun;
uniform float light;
uniform vec3 haze;
`+noise+`
void main(){
  vec3 d=mat3(horizon)*normalize(pos-cameraPosition);
  float t=max(d.y,0.),glow=max(0.,dot(d,sun));
  float dusk=smoothstep(.07,.34,light)*(1.-smoothstep(.42,.8,light));
  vec3 zen=mix(vec3(.0018,.004,.012),vec3(.055,.205,.48),light);
  vec3 air=mix(zen,haze,exp(-t*5.1));
  air+=vec3(.64,.31,.11)*dusk*pow(1.-t,8.);
  air+=vec3(.44,.35,.24)*pow(glow,6.)*light;
  vec2 cloudUV=d.xz/(.024+t)*vec2(.85,1.4)+vec2(3.25,1.7);
  vec2 warp=vec2(roll(cloudUV*.61),roll(cloudUV*.97));
  vec2 p=cloudUV+warp*.65;
  float body=.67*roll(p)+.24*roll(p*3.83)+.09*roll(p*12.1);
  float filaments=roll(cloudUV*vec2(.6,6.1)+2.75*warp);
  float f=smoothstep(.471,.637,body);
  vec3 mist=mix(vec3(.016,.021,.039),vec3(.52,.62,.74),light);
  vec3 cloud=mix(mist,vec3(1.56,1.5,1.42)*light+.025,
    clamp(1.-smoothstep(.506,.715,body)+.19*(filaments-.5),0.,1.));
  cloud+=dusk*vec3(.6,.195,.061)*(.32+pow(glow,4.));
  float fade=smoothstep(.05,.225,t);
  vec3 col=mix(air,cloud,clamp(f+.4*smoothstep(.56,.79,filaments),0.,1.)*fade);
  col=mix(haze,col,smoothstep(-.004,.072,t));
  col+=vec3(1.,.75,.48)*(.36*pow(glow,24.)+1.6*pow(glow,950.)+16.*smoothstep(.99992,.99998,glow))*min(light*3.,1.);
  vec2 stars=d.xz/(1.+d.y)*595.;
  float star=step(.995,hash21(floor(stars)))*(1.-smoothstep(.02,.38,length(fract(stars)-.5)));
  col+=vec3(.7,.84,1.)*star*fade*(1.-smoothstep(.02,.15,light));
  gl_FragColor=vec4(col,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;
const waterCode=`
varying vec3 pos;
uniform vec3 sun;
uniform float light;
uniform vec3 haze;
uniform float time;
uniform sampler2D mirrorMap;
uniform mat4 mirrorVP;
uniform float mirrorStrength;
`+noise+`
float swell(vec2 p,float detail){
  vec2 q=vec2(p.x+.26*p.y,p.y-.26*p.x);
  q+=vec2(.17,.72)*(roll(p*.18+time*.02)*3.5+roll(p*.029)*18.);
  float h=.109*sin(dot(q,vec2(.63,1.61))+time*1.48)
    +.068*sin(dot(q,vec2(.23,2.85))+time*1.83)
    +.115*sin(dot(q,vec2(.34,.41))+time*.95);
  return .48*h+.162*roll(q*vec2(.37,1.05)+vec2(.04,.41)*time)
    +detail*(.037*roll(q*vec2(1.67,4.2)-time*.47)+.009*roll(q*vec2(4.25,11.)+time*.63));
}
void main(){
  vec3 v=normalize(cameraPosition-pos);
  float dist=distance(cameraPosition,pos);
  float s=max(.065,.00165*dist);
  float detail=1.-smoothstep(55.,343.,dist);
  float h=swell(pos.xz,detail);
  vec2 grad=(vec2(swell(pos.xz+vec2(s,0.),detail),swell(pos.xz+vec2(0.,s),detail))-h)/s;
  float visibility=1.-smoothstep(233.,696.,dist);
  grad*=visibility;
  vec3 n=normalize(vec3(-grad.x*.46,1.,-grad.y*.46));
  float fres=.035+.965*pow(1.-clamp(abs(dot(v,n)),0.,1.),4.35);
  float spark=max(0.,dot(reflect(-sun,n),v));
  float hull=1.-smoothstep(11.,29.,length(vec2(max(abs(pos.x-125.)-104.,0.),pos.z)));
  vec3 base=mix(vec3(.0006,.003,.006),vec3(.002,.046,.073),light)*(.79+1.6*h-.59*hull);
  vec3 reflected=mix(haze,vec3(.06,.2,.29)*light,smoothstep(.0,.49,v.y));
  if(mirrorStrength>0.){
    vec4 clip=mirrorVP*vec4(pos,1.);
    vec2 uv=.5*clip.xy/clip.w+.5;
    vec2 shift=vec2(grad.x+grad.y*.22,grad.y+grad.x*.18)*vec2(.018,.073);
    shift.y+=.009*h;
    vec2 pick=clamp(uv+shift,.003,.997);
    vec3 real=textureLod(mirrorMap,pick,.67).rgb;
    real+=textureLod(mirrorMap,clamp(uv+.72*shift,.003,.997),1.12).rgb;
    float edge=smoothstep(-.044,.001,min(min(uv.x,1.-uv.x),min(uv.y,1.-uv.y)));
    reflected=mix(reflected,real*.5,edge);
  }
  vec3 atten=mix(vec3(.82,.73,.67),vec3(.49,.61,.75),smoothstep(.02,.8,light));
  vec3 col=mix(base,reflected*atten,clamp(fres*.89+.06,0.,1.));
  col+=vec3(.016,.053,.072)*(1.-hull)*light*(.67+h*1.35);
  col+=mix(vec3(1.,.48,.15),vec3(1.,.88,.74),light)*light*(pow(spark,128.)*.41+pow(spark,1050.)*7.);
  col=mix(col,haze,smoothstep(200.,1250.,dist));
  gl_FragColor=vec4(col,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;
export function seascape(scene){
  const uniforms={time:{value:0},sun:{value:new T.Vector3()},light:{value:1},haze:{value:new T.Color()}};
  uniforms.horizon={value:new T.Matrix4()};
  const mirror=waterMirror(SHIP.draft,uniforms);
  const mat=fragmentShader=>new T.ShaderMaterial({vertexShader:vs,fragmentShader,uniforms,side:T.DoubleSide});
  const sky=new T.Mesh(new T.SphereGeometry(2600,32,16),mat(skyCode));
  const ocean=new T.Mesh(seaGeometry(),mat(waterCode));
  ocean.rotation.x=-Math.PI/2;ocean.position.y=SHIP.draft;
  sky.material.depthWrite=false;sky.renderOrder=50;
  scene.add(sky,ocean);
  function update(t,cam){
    uniforms.time.value=t;sky.position.copy(cam.position);
  }
  return {uniforms,update,ocean,sky,mirror};
}
