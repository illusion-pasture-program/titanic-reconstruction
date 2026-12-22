import * as T from 'three';
import {nightSky} from './nightSky.js';
import {waterEdge} from './waterEdge.js';
import {FullScreenQuad} from 'three/addons/postprocessing/Pass.js';
import {waves} from './oceanBands.js';
import {waterMirror} from './reflection.js';
import {SHIP} from '../ship/shipDef.js';
import {X_BOW,X_STERN} from '../ship/hull.js';
import {shellBreadth} from '../ship/sidelights.js';

// The surface ends at the ship. A solid 4 km plane would also flood
// every hold, lower stair and engine room the camera visits below G.
export function seaGeometry(){
  const geometry=new T.BufferGeometry(),verts=[],offsets=[];
  function strip(x,u,w,h){
    for(const s of [-1,1]){
      const a=[x,w*s,0],b=[u,h*s,0],c=[u,2000*s,0],d=[x,2000*s,0];
      verts.push(...a,...b,...c,...c,...d,...a);
      offsets.push(0,0,2000-h,2000-h,2000-w,0);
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
  geometry.setAttribute('offHull',new T.Float32BufferAttribute(offsets,1));
  return geometry;
}

// Both sinking views use this grid. The shared contact map clips it
// along the moving shell and around protected deck surfaces.
export function offshoreGeometry(afloat){
  const xs=[],ys=[0],positions=[],indices=[],offsets=[];
  const n=Math.ceil(X_BOW-X_STERN);
  for(let i=0;i<=n;i++)xs.push(X_STERN+(X_BOW-X_STERN)*i/n);
  for(let r=1;r<2000;r=r*1.14+1){
    xs.unshift(X_STERN-r);xs.push(X_BOW+r);
  }
  xs.unshift(X_STERN-2000);xs.push(X_BOW+2000);
  for(let r=1;r<2000;r+=1+.17*Math.max(0,r-10))ys.push(r);
  ys.push(2000);
  const row=ys.length;
  for(const side of [-1,1])for(const [i,x] of xs.entries()){
    // Allow a small overlap under the flare so a trough cannot expose
    // daylight at the joint. With a flood pose the ship moves instead.
    const w=afloat||x<=X_STERN||x>=X_BOW?0:
      Math.max(0,Math.min(shellBreadth(x,SHIP.draft),shellBreadth(x,SHIP.draft-.36))-.15);
    for(const [j,y] of ys.entries()){
      const k=positions.length/3;
      positions.push(x,side*(w+y),0);
      offsets.push(y);
      if(i&&j){
        if(side>0)indices.push(k-row-1,k-1,k,k,k-row,k-row-1);
        else indices.push(k-row-1,k,k-1,k,k-row-1,k-row);
      }
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  g.setAttribute('offHull',new T.Float32BufferAttribute(offsets,1));
  g.setIndex(indices);
  g.userData.grid={xs,ys};
  return g;
}

// Match the long-wave phase on the displaced grid and the shorter
// normal-only waves. Wrap in double precision before uploading to WebGL.
export function waveUniforms(){
  const bands=waves.map(([x,z,a,p])=>new T.Vector4(x,z,a,p));
  return {bands,update(t,distance=0,scale=1){
    for(let i=0;i<bands.length;i++){
      const w=waves[i];
      bands[i].z=w[2]*scale;
      bands[i].w=(w[3]-w[4]*t+w[0]*distance)%(2*Math.PI);
    }
  }};
}
const spectrum=`
uniform vec4 bands[${waves.length}];
uniform float lift,way,oceanDrift,rippleClock;
varying float rim;
float oceanHeight(vec2 p){
  float h=0.;
  for(int i=0;i<10;i++){
    vec4 b=bands[i];
    h+=b.z*cos(dot(b.xy,p)+b.w);
  }
  return h;
}
vec2 wake(vec3 pos,float side){
  // WateryJS bowWaveHeight, shortened to the pressure crest and
  // stern hollow. Use this hull's actual waterline and taper the
  // velocity head for its fine entrance. Swap ends when backing.
  float x=way>0.?pos.x:${SHIP.lengthBP}-pos.x;
  float s=${SHIP.lengthBP}-x;
  float ahead=max(0.,-s),aft=max(0.,-x);
  float d=length(vec2(side,1.26*ahead));
  float k=9.81/max(way*way,.25);
  float run=max(0.,s);
  float head=way*way/19.62*smoothstep(.5,2.,abs(way));
  float crest=(1.05*exp(-run/4.5)+.42*cos(k*run*.93+.35)*exp(-run/15.))*exp(-d/2.3);
  float hollow=.55*exp(-x*x/18.-length(vec2(side,.63*aft))/3.2);
  float trail=exp(-aft/100.)*(1.-smoothstep(-1.,5.,x));
  float edge=abs(abs(pos.z)-(.28*aft+4.));
  float stern=trail*(.68*exp(-edge*.55)+.4*exp(-abs(pos.z)/(3.+aft*.06)));
  return vec2(head*(.068*crest-.041*hollow+.016*stern),
    (max(0.,crest)+stern+hollow)*min(1.,.15*head));
}
`;
const seaCoordinates=`
uniform mat4 horizon,waterToShip;
uniform vec3 seaOffset;
uniform float maskDecks;
vec3 offshore(vec3 p){return mat3(horizon)*p+seaOffset;}
`;
const oceanVertex=spectrum+seaCoordinates+`
#ifdef DECK_FIELD
attribute vec2 flow,drift;
varying vec2 localFlow,localVelocity;
#else
attribute float offHull;
#endif
varying vec3 pos;
void main(){
  pos=(modelMatrix*vec4(position,1.)).xyz;
  #ifdef DECK_FIELD
  localFlow=flow;localVelocity=drift;
  rim=0.;
  #else
  rim=offHull;
  if(lift>0.){
    // The hydraulic boundary is mean sea level. Fade only the
    // displacement over the hull so a crest cannot enter a dry room.
    vec3 sea=offshore(pos);
    vec2 local=(waterToShip*vec4(pos,1.)).xy;
    float reach=length(max(abs(local-vec2(130.,0.))-vec2(141.,16.),0.));
    float swell=maskDecks>0.?smoothstep(0.,9.,reach):1.;
    pos+=vec3(0.,swell*oceanHeight(sea.xz),0.)*mat3(horizon);
    if(abs(way)>.5)pos.y+=wake(pos,rim).x;
  }
  #endif
  gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);
}
`;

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
uniform mat3 skyBasis;
uniform sampler2D starLight;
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
  // Clear, moonless night. Suppress the daylight cloud deck and solar
  // halo together, including in the sky reflected in the Atlantic.
  float night=1.-smoothstep(.012,.075,light);
  // Unresolved starlight rotates with the catalogue. The low, long
  // sight line brightens toward the horizon and veils the star field.
  vec3 eq=d*skyBasis;
  vec2 uv=vec2(atan(eq.y,eq.x)*.15915494,.5+asin(clamp(eq.z,-1.,1.))*.31830989);
  float faint=texture2D(starLight,uv).r;
  vec3 dark=mix(vec3(.0039,.0045,.0053)+vec3(.0033,.00355,.00385)*faint,haze,exp(-t*5.6));
  col=mix(col,dark,night);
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
uniform vec4 signal;
uniform vec4 oars[2];
uniform float boatCount;
uniform vec4 boatPos[20];
uniform vec4 boatDim[20];
uniform vec4 iceWash;
uniform float iceYaw;
uniform sampler2D iceRadius;
uniform sampler2D mirrorMap;
uniform mat4 mirrorVP;
uniform float mirrorStrength;
uniform sampler2D bottomDepth;
uniform vec4 depthRange;
uniform sampler2D deckContact,hullSection;
#ifdef DECK_FIELD
varying vec2 localFlow,localVelocity;
#endif
`+noise+spectrum+seaCoordinates+waterEdge+`
void main(){
  #ifdef DECK_FIELD
  vec3 localPoint=(waterToShip*vec4(pos,1.)).xyz;
  float shallow=edgeDepth(vec2(localPoint.x,-localPoint.y),localFlow.x,rippleClock);
  if(!liquid(localFlow))discard;
  #else
  // Clip before shading either face, including the underside seen by
  // a submerged eye. Opaque depth alone cannot keep a sea out of a room.
  if(maskDecks>0.){
    vec3 body=(waterToShip*vec4(pos,1.)).xyz;
    vec2 uv=(body.xy+vec2(12.,16.))/vec2(288.,32.);
    if(all(greaterThan(uv,vec2(0.)))&&all(lessThan(uv,vec2(1.)))){
      if(texture2D(deckContact,uv).r!=0.)discard;
      float x=uv.x*2304.-.5;
      vec2 p=vec2((floor(x)+.5)/2304.,.5);
      vec3 a=texture2D(hullSection,p).xyz,b=texture2D(hullSection,p+vec2(1./2304.,0.)).xyz;
      vec2 shell=mix(a.xy,b.xy,fract(x));
      if(body.z<(fract(x)<.5?a.z:b.z)&&body.y>shell.x&&body.y<shell.y)discard;
    }
  }
  #endif
  vec3 v=normalize(cameraPosition-pos);
  float dist=distance(cameraPosition,pos);
  vec3 sea=offshore(pos);
  vec2 p=sea.xz;
  // Filter each band against the world footprint of this pixel.
  vec2 dx=dFdx(p),dy=dFdy(p);
  // Bend the short crests in patches to break up the regular pattern
  // of a sparse spectrum. Long waves stay locked to the geometry.
  vec2 q=p+vec2(oceanDrift,0.);
  // Oblique layers travel at different rates. Coprime patch scales
  // keep the short crests from lining up across a long sight line.
  mat2 turn=mat2(.8,.6,-.6,.8);
  vec2 a=turn*q/17.+rippleClock*vec2(.011,.025);
  vec2 c=turn*turn*q/29.-rippleClock*vec2(.007,.016);
  vec2 e=q/43.+rippleClock*vec2(.019,-.005);
  vec2 shear=vec2(noise(a*5.+noise(e*9.)),noise(c*8.+noise(a*3.)))-.5;
  vec2 warp=shear+.39*(vec2(noise(c*29.+shear),noise(a*17.-shear))-.5);
  vec2 micro=vec2(noise(71.*a+warp),noise(113.*c-warp))-.5;
  vec2 grad=vec2(0.);
  for(int i=0;i<${waves.length};i++){
    vec4 b=bands[i];
    float footprint=max(abs(dot(dx,b.xy)),abs(dot(dy,b.xy)));
    float keep=1.-smoothstep(.6,3.,footprint);
    vec2 at=i<10?p:p+warp*(i<15?.76:.48)+(i<17?shear:turn*micro*.21);
    grad-=b.xy*(b.z*keep*sin(dot(b.xy,at)+b.w));
  }
  grad+=.066*micro*(1.-smoothstep(.04,.42,max(length(dx),length(dy))));
  grad*=1.-smoothstep(330.,920.,dist);
  float h=lift>0.?sea.y-${SHIP.draft}:0.;
  float agitation=abs(way)>.5&&rim<90.?wake(pos,rim).y:0.;
  float iceFoam=0.;
  // A nearby blade only roughens the existing ocean. Its contact
  // comes from the same wave height used for the boat's heave.
  #ifndef DECK_FIELD
  // The berg is stationary in the sea frame. Let broken wavelets
  // wash in and out along its own shoreline, enhanced on the ship side.
  vec2 ice=p-iceWash.xy;
  if(iceWash.z>0.&&dot(ice,ice)<2025.){
    float ca=cos(iceYaw),sa=sin(iceYaw);
    ice=mat2(ca,sa,-sa,ca)*ice;
    float azimuth=atan(ice.y,ice.x)/6.2831853;
    float coast=51.*texture2D(iceRadius,vec2(azimuth,.5)).r;
    float d=length(ice)-coast;
    float surge=.5+.5*sin(iceWash.w*2.9+dot(ice,vec2(.62,.83))+warp.x*3.);
    float contact=1.-smoothstep(.08,.8+surge*1.55+warp.y,abs(d-.22));
    float impact=(1.-smoothstep(0.,9.,abs(iceWash.w-1.)))*(1.-smoothstep(-23.,-12.,ice.y));
    // A short reflected pulse travels out from the ice after contact.
    float age=clamp(iceWash.w,0.,10.);
    float pulse=impact*smoothstep(0.,.4,age)*exp(-abs(d-2.4*age)*.89);
    grad+=.12*pulse*ice/max(1.,length(ice));
    iceFoam=iceWash.z*(contact*(.32+.56*surge+.8*impact)+.41*pulse);
    agitation+=iceFoam;
  }
  if(oars[0].z+oars[1].z>0.){
    for(int j=0;j<2;j++){
      vec2 d=p-oars[j].xy;
      if(dot(d,d)<1.){
        float r=length(d)+.014;
        float hit=oars[j].z*(1.-smoothstep(.04,.92,r));
        grad+=hit*d/r*.102*sin(27.*r-oars[j].w+micro.x*.41);
        agitation+=hit*.58*(1.-smoothstep(.05,.42,r));
      }
    }
  }
  // Floating lifeboats: keep interiors dry, add hull-side lapping, bow push wave & Kelvin V-wake.
  if(boatCount>.5){
    for(int bi=0;bi<20;bi++){
      if(float(bi)>=boatCount)break;
      vec4 bp=boatPos[bi],bd=boatDim[bi];
      vec2 rel=p-bp.xy;
      if(dot(rel,rel)>900.)continue;
      float lx=rel.x*bp.z+rel.y*bp.w;
      float ly=-rel.x*bp.w+rel.y*bp.z;
      float hl=bd.x,hb=bd.y,spd=bd.z;
      float t=lx/max(hl,.5);
      // Mirror boatPoint's rising keel and curved sections at this load.
      float u=min(1.,abs(t)),bottom=.26*pow(u,6.);
      float h=clamp((bd.w-.018-.365*u*u-bottom)/(1.-bottom),0.,1.);
      float hullW=hb*(1.-pow(u,2.08))*(.036+.964*sqrt(h*(2.-h)));
      if(h>0.&&abs(ly)<hullW-.018)discard;
      if(abs(t)<1.08){
        float sd=max(0.,abs(ly)-hullW);
        if(sd<1.1){
          float lap=(1.-smoothstep(0.,.75,sd))*(1.-smoothstep(.9,1.08,abs(t)));
          float wave=sin(sd*14.-rippleClock*3.8+lx*1.4+warp.x*2.);
          vec2 sideDir=normalize(vec2(-bp.w,bp.z)*(ly>=0.?1.:-1.));
          grad+=sideDir*lap*(.055+.07*spd)*wave;
          agitation+=lap*(.22+.38*spd+.12*max(0.,wave));
        }
      }
      if(spd>.03){
        float bowX=lx-hl*.88;
        if(bowX>-hl*1.6&&bowX<4.5){
          float ahead=max(0.,bowX),sweep=max(0.,-bowX);
          float arm=abs(abs(ly)-(hb*.18+sweep*.44));
          float collar=exp(-ahead*1.65)*exp(-arm*1.85)*exp(-sweep*.22);
          float crest=cos(arm*8.5-rippleClock*4.2)*collar;
          vec2 outDir=normalize(rel+vec2(1e-5));
          grad+=outDir*spd*(.16*collar+.09*crest);
          agitation+=spd*collar*.78;
        }
        float aft=-lx-hl*.55;
        if(aft>0.&&aft<24.){
          float fade=exp(-aft/(8.+10.*spd))*smoothstep(0.,1.2,aft);
          float vDist=abs(abs(ly)-(hb*.62+aft*.36));
          float vArm=exp(-vDist*(1.55/(1.+aft*.045)))*fade;
          float chop=sin(vDist*7.2-aft*2.4+rippleClock*4.2);
          float trail=exp(-abs(ly)/(.55+aft*.075))*exp(-aft/(5.5+7.*spd));
          vec2 wakeDir=normalize(vec2(-bp.w*(ly>=0.?1.:-1.),bp.z*(ly>=0.?1.:-1.))-bp.zw*.35);
          grad+=wakeDir*spd*vArm*(.11+.06*chop);
          agitation+=spd*(.62*vArm+.48*trail);
        }
      }
    }
  }
  // Waterline lapping & foam along Titanic's hull sides even once headway drops to zero.
  if(rim<2.4){
    float shipLap=1.-smoothstep(.05,1.85,rim);
    float swellWave=sin(rim*9.5-rippleClock*2.8+pos.x*.45+warp.x*3.2);
    grad+=vec2(0.,pos.z>=0.?1.:-1.)*shipLap*.065*swellWave;
    agitation+=shipLap*(.22+.18*max(0.,swellWave));
  }
  #endif
  grad+=agitation*.46*warp;
  #ifdef DECK_FIELD
  vec2 shipUV=vec2(localPoint.x,-localPoint.y),first,second,swell;
  float blend=advectedWash(shipUV,localVelocity,rippleClock,first,second,swell);
  float energy=clamp(localFlow.y,0.,1.5);
  float fleck=mix(edgeNoise(first*67.),edgeNoise(second*67.),blend);
  float trails=mix(edgeNoise(first*18.+swell),edgeNoise(second*18.+swell),blend);
  float bubbles=mix(edgeNoise(first*103.+swell),edgeNoise(second*103.+swell),blend);
  float churn=clamp(.72*energy+.28*length(localVelocity),0.,1.);
  float airCover=bubbleCover(shallow,energy,localVelocity,churn,fleck,trails,bubbles);
  // Short wind waves lose energy in a film or under a foam blanket.
  grad*=mix(.18,1.,smoothstep(.004,.29,shallow))*(1.-.6*airCover);
  grad+=(micro+vec2(trails,fleck)-.5)*energy*.085*smoothstep(.002,.048,shallow);
  #endif
  vec3 n=normalize(vec3(-grad.x,1.,-grad.y)*mat3(horizon));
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
  if(lift>0.&&!gl_FrontFacing){
    // Snell's window. Outside the critical angle the underside
    // reflects the immersed hull and deep water.
    vec3 through=refract(-v,-n,1.333);
    float open=smoothstep(.629,.698,-dot(n,v));
    float high=max(0.,through.y);
    vec3 windowLight=mix(haze,vec3(.12,.33,.55)*light,sqrt(high))+
      vec3(1.,.92,.74)*light*smoothstep(.012,.075,light)*pow(max(0.,dot(through,sun)),180.)*4.;
    vec3 deep=vec3(.006,.043,.057)*(.055+light);
    vec3 under=mix(deep,deep+reflected*vec3(.18,.46,.52),mirrorStrength);
    gl_FragColor=vec4(mix(under,windowLight,open),1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    return;
  }
  vec3 atten=mix(vec3(.82,.73,.67),vec3(.49,.61,.75),smoothstep(.02,.8,light));
  vec3 col=mix(base,reflected*atten,clamp(fres*.89+.06,0.,1.));
  col+=vec3(.016,.053,.072)*(1.-hull)*light*(.67+h*1.35);
  col+=mix(vec3(1.,.48,.15),vec3(1.,.88,.74),light)*light*smoothstep(.012,.075,light)*(pow(spark,128.)*.41+pow(spark,1050.)*7.);
  if(agitation>.004){
    float lace=noise(q*2.+warp)+.5*noise(q*7.3);
    float air=smoothstep(.16,.94,agitation*(lace+.54));
    col=mix(col,vec3(.73,.84,.86)*(.012+.99*light+.106*min(1.,iceFoam)),air*.88);
  }
  // On board we know the cambered deck elevation. From offshore,
  // measure the ray segment from the surface to the nearest solid.
  float opacity=1.;
  float depth=100.;
  float mu=max(.18,abs(dot(n,v)));
  if(depthRange.x>0.){

    float z=texture2D(bottomDepth,gl_FragCoord.xy*depthRange.zw).x;
    float a=depthRange.x,b=depthRange.y;
    float path=dist*(b-gl_FragCoord.z*(b-a))/max(.00001,b-z*(b-a))-dist;
    depth=max(.0,path*mu);
    #ifdef DECK_FIELD
    depth=min(depth,shallow);
    #endif
  }
  if(depth<4.){
    float lace=smoothstep(.36,.86,noise(p*12.+warp+grad*5.)+.18*noise(q*41.));
    // A broken advancing edge leaves wet wood visible between fingers.
    float wash=noise(3.7*p+warp*1.7+vec2(rippleClock*.47,0.));
    depth*=1.+(.32*(wash-.5)+.14*(lace-.5))*(1.-smoothstep(.015,.12,depth));
    float cover=smoothstep(.0004,.009,depth);
    float foam=lace*(1.-smoothstep(.018,.23,depth))*smoothstep(.001,.022,depth);
    #ifdef DECK_FIELD
    foam=max(foam,airCover*smoothstep(.002,.035,depth)*(1.-smoothstep(.45,1.4,depth)));
    #endif
    float path=depth/mu;
    opacity=cover*(1.-(1.-.32*fres)*exp(-1.12*path));
    float ripple=pow(max(0.,1.-abs(wash+depth*1.9-.73)*3.),3.);
    col+=vec3(.028,.053,.067)*(.38+ripple)*exp(-1.2*path);
    opacity=mix(opacity,1.,.33*foam);
    col+=vec3(.016,.045,.046)*(.3+light)*exp(-1.6*path);
    col=mix(col,vec3(.54,.63,.61)*(.28+.72*light),foam*(.42+.51*ripple));
  }
  if(signal.w>0.){
    vec3 l=signal.xyz-sea;
    float glint=pow(max(0.,dot(reflect(-normalize(l),mat3(horizon)*n),mat3(horizon)*v)),196.);
    col+=vec3(1.,.93,.79)*signal.w*(.005+glint*3.7)/(1.+dot(l,l)*.00002);
  }
  col=mix(col,haze,smoothstep(200.,1250.,dist));
  gl_FragColor=vec4(col,opacity);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;
export function seascape(scene){
  const field=waveUniforms();
  const uniforms={maskDecks:{value:0},waterToShip:{value:new T.Matrix4()},deckContact:{value:null},bottomDepth:{value:null},depthRange:{value:new T.Vector4()},bands:{value:field.bands},lift:{value:0},way:{value:0},oceanDrift:{value:0},rippleClock:{value:0},
    sun:{value:new T.Vector3()},light:{value:1},haze:{value:new T.Color()}};
  uniforms.signal={value:new T.Vector4(0,0,0,0)};
  uniforms.oars={value:[new T.Vector4(),new T.Vector4()]};
  uniforms.boatCount={value:0};
  uniforms.boatPos={value:Array.from({length:20},()=>new T.Vector4())};
  uniforms.boatDim={value:Array.from({length:20},()=>new T.Vector4())};
  uniforms.iceWash={value:new T.Vector4(0,0,0,0)};
  uniforms.iceYaw={value:0};
  uniforms.iceRadius={value:null};
  uniforms.horizon={value:new T.Matrix4()};
  uniforms.seaOffset={value:new T.Vector3()};
  uniforms.hullSection={value:null};
  const mirror=waterMirror(SHIP.draft,uniforms);
  const mat=(fragmentShader,vertexShader=vs)=>new T.ShaderMaterial({vertexShader,fragmentShader,uniforms,side:T.DoubleSide});
  const catalog=nightSky(uniforms);
  uniforms.skyBasis=catalog.basis;
  uniforms.starLight={value:catalog.background};
  const sky=new T.Mesh(new T.SphereGeometry(2600,32,16),mat(skyCode));
  const ocean=new T.Mesh(seaGeometry(),mat(waterCode,oceanVertex));
  ocean.rotation.x=-Math.PI/2;ocean.position.y=SHIP.draft;
  sky.material.depthWrite=false;sky.renderOrder=50;
  sky.add(catalog.stars);
  scene.add(sky,ocean);
  function update(t,cam,clock,elapsed=0,historical=false){
    catalog.update(elapsed);
    if(ocean.visible){
      const distance=clock?.distance??0;
      field.update(t,distance,historical?.32:1);
      uniforms.oceanDrift.value=distance+.27*t;
      uniforms.rippleClock.value=t;
      uniforms.way.value=clock?.way??0;
    }
    sky.position.copy(cam.position);
  }
  // Sample the same triangle used by oceanVertex, including the
  // pressure wave. Evaluating the spectrum at the eye instead misses
  // the interpolated waterline on the coarser offshore grid.
  const local=new T.Vector3();
  let contact;
  function elevation({x,z}){
    const g=ocean.geometry,grid=g.userData.grid;
    if(!grid)return 0;
    if(contact){
      // Look up the ship point covered by this world-space ray. Dry
      // protection suppresses the underwater pass even below sea datum.
      local.set(x,SHIP.draft,z).applyMatrix4(uniforms.waterToShip.value);
      const h=contact.at(local.x,local.y);
      if(h<0)return -Infinity;
      if(h>0)return (h-local.z)/uniforms.waterToShip.value.elements[6];
    }
    const {xs,ys}=grid,row=ys.length;
    const lower=(a,v)=>T.MathUtils.clamp(a.findLastIndex(q=>q<=v),0,a.length-2);
    const i=lower(xs,x),col=((z>0?0:xs.length)+i)*row,p=g.attributes.position;
    const u=T.MathUtils.clamp((x-p.getX(col))/(p.getX(col+row)-p.getX(col)),0,1);
    const offset=Math.abs(z)-Math.abs(T.MathUtils.lerp(p.getY(col),p.getY(col+row),u));
    const j=lower(ys,offset),v=T.MathUtils.clamp((offset-ys[j])/(ys[j+1]-ys[j]),0,1);
    const at=k=>height(p.getX(k),-p.getY(k),g.attributes.offHull.getX(k));
    const k=col+j;
    return (1-Math.max(u,v))*at(k)+Math.min(u,v)*at(k+row+1)+Math.abs(u-v)*at(k+(u>v?row:1));
  }
  function height(x,z,side){
    let h=0;
    for(let i=0;i<10;i++){
      const b=field.bands[i];
      h+=b.z*Math.cos(b.x*x+b.y*z+b.w);
    }
    if(contact){
      local.set(x,SHIP.draft,z).applyMatrix4(uniforms.waterToShip.value);
      const reach=Math.hypot(Math.max(0,Math.abs(local.x-130)-141),Math.max(0,Math.abs(local.y)-16));
      h*=T.MathUtils.smoothstep(reach,0,9);
    }
    const way=uniforms.way.value;
    if(Math.abs(way)>.5){
      const aft=way>0?x:SHIP.lengthBP-x,s=SHIP.lengthBP-aft,run=Math.max(0,s),tail=Math.max(0,-aft);
      const head=way*way/19.62*T.MathUtils.smoothstep(Math.abs(way),.5,2);
      const crest=(1.05*Math.exp(-run/4.5)+.42*Math.cos(9.81/(way*way)*run*.93+.35)*Math.exp(-run/15))*
        Math.exp(-Math.hypot(side,1.26*Math.max(0,-s))/2.3);
      const hollow=.55*Math.exp(-aft*aft/18-Math.hypot(side,.63*tail)/3.2);
      const trail=Math.exp(-tail/100)*(1-T.MathUtils.smoothstep(aft,-1,5));
      const stern=trail*(.68*Math.exp(-Math.abs(Math.abs(z)-(.28*tail+4))*.55)+.4*Math.exp(-Math.abs(z)/(3+tail*.06)));
      h+=head*(.068*crest-.041*hollow+.016*stern);
    }
    return h;
  }
  // Draw the dry ship once. A resolved depth texture lets water pick
  // up the actual planks, gratings and fittings through a thin wash.
  let bottom,copy,top,film,onDeck;
  const size=new T.Vector2();
  function afloat(renderer,camera,exhaust,flood,root){
    if(!bottom){
      bottom=new T.WebGLRenderTarget(1,1,{samples:2,depthTexture:new T.DepthTexture(1,1),
        type:renderer.extensions.has('EXT_color_buffer_float')?T.HalfFloatType:T.UnsignedByteType});
      copy=new FullScreenQuad(new T.ShaderMaterial({
        uniforms:{color:{value:bottom.texture},depth:{value:bottom.depthTexture}},
        depthFunc:T.AlwaysDepth,
        vertexShader:`varying vec2 st;
          void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}`,
        fragmentShader:`varying vec2 st;
          uniform sampler2D color,depth;
          void main(){
            gl_FragColor=texture2D(color,st);
            gl_FragDepth=texture2D(depth,st).x;
            #include <tonemapping_fragment>
            #include <colorspace_fragment>
          }`
      }));
      top=new T.Scene();
      film=new T.Mesh(ocean.geometry,mat(waterCode,oceanVertex));
      film.material.transparent=film.material.forceSinglePass=true;
      film.matrixAutoUpdate=false;film.frustumCulled=false;top.add(film);
      // In an exterior view shade the same deck vertices as the open
      // Atlantic, using their resolved hydraulic depth and turbulence.
      const wash=mat(waterCode,oceanVertex);
      wash.defines={DECK_FIELD:1};
      wash.transparent=wash.forceSinglePass=true;
      onDeck=new T.Mesh(ocean.geometry,wash);
      onDeck.matrixAutoUpdate=false;onDeck.frustumCulled=false;top.add(onDeck);
    }
    renderer.getDrawingBufferSize(size);
    bottom.setSize(size.x,size.y);
    const prev=renderer.getRenderTarget(),auto=renderer.autoClear;
    const emitting=exhaust?.visible;
    try{
      // Translucent plumes do not write depth. Composite them against
      // the finished sea and hull, or the horizon cuts right through them.
      if(emitting)exhaust.visible=false;
      ocean.visible=false;
      renderer.setRenderTarget(bottom);
      renderer.render(scene,camera);
      renderer.setRenderTarget(prev);
      copy.render(renderer);
      renderer.autoClear=false;
      ocean.updateMatrixWorld();
      film.geometry=ocean.geometry;film.matrix.copy(ocean.matrixWorld);film.matrixWorldNeedsUpdate=true;
      uniforms.depthRange.value.set(camera.near,camera.far,1/size.x,1/size.y);
      uniforms.bottomDepth.value=bottom.depthTexture;
      onDeck.visible=!!flood?.contact&&flood.geometry.drawRange.count>0;
      if(onDeck.visible){
        onDeck.geometry=flood.geometry;
        onDeck.matrix.copy(root.matrixWorld);onDeck.matrixWorldNeedsUpdate=true;
      }
      renderer.render(top,camera);
      if(emitting){
        exhaust.visible=true;
        renderer.render(exhaust,camera);
      }
    }finally{
      if(emitting)exhaust.visible=true;
      uniforms.depthRange.value.x=0;
      uniforms.bottomDepth.value=null;
      renderer.autoClear=auto;ocean.visible=true;renderer.setRenderTarget(prev);
    }
  }
  function boundary(root,flood){
    contact=flood?.contact;
    uniforms.maskDecks.value=contact?1:0;
    uniforms.deckContact.value=contact?.texture??null;
    uniforms.hullSection.value=contact?.hull??null;
    if(!contact)return;
    contact.update(flood.pose);
    root.updateWorldMatrix(true,false);
    uniforms.waterToShip.value.copy(root.matrixWorld).invert();
  }
  return {uniforms,update,ocean,sky,mirror,elevation,afloat,boundary};
}
