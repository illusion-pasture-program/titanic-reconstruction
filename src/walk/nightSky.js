import * as T from 'three';
import {approachHeading,departure,morningHour} from './voyageTime.js';
import catalog from '../../data/evidence/atlantic-sky-1912.json' with {type:'json'};

// Heading after turning approximately two points to port. The
// simulation supplies heel and trim, but has no subsequent yaw record.
export const collisionHeading=243.5;
export function horizonBasis(time,heading=collisionHeading,out=new T.Matrix3()){
  const angle=catalog.sidereal+time*2*Math.PI/86164.0905;
  const s=Math.sin(angle),c=Math.cos(angle),lat=catalog.latitude;
  const a=Math.sin(lat),b=Math.cos(lat),h=heading*Math.PI/180;
  const f=Math.cos(h),r=Math.sin(h);
  // Equator of date -> forward, up, starboard in the level Atlantic frame.
  return out.set(-a*c*f-s*r,-a*s*f+c*r,b*f,
                  b*c,b*s,a,
                  -s*f+a*c*r,c*f+a*s*r,-b*r);
}

export function equatorial(ra,dec){
  return new T.Vector3(Math.cos(ra)*Math.cos(dec),Math.sin(ra)*Math.cos(dec),Math.sin(dec));
}

// Approximate 14 April sunlight. Use ship time as local solar time and
// the reconstruction's Atlantic latitude and intact westbound heading.
const declination=23.44*Math.sin(2*Math.PI*(105-81)/366)*Math.PI/180;
const hourAngle=(morningHour-12)*Math.PI/12;
export const morningSun=equatorial(catalog.sidereal-hourAngle,declination)
  .applyMatrix3(horizonBasis(0,approachHeading(departure))).toArray();

export function nightSky({horizon,light}){
  const points=[],motion=[],photometry=[];
  for(const [ra,dec,mag,bv,endRA,endDec] of [...catalog.stars,...Object.values(catalog.planets)]){
    const v=equatorial(ra,dec);
    points.push(...v.toArray());
    if(endRA==null)motion.push(0,0,0);
    else motion.push(...equatorial(endRA,endDec).sub(v).toArray());
    photometry.push(mag,bv);
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(points,3));
  geometry.setAttribute('motion',new T.Float32BufferAttribute(motion,3));
  geometry.setAttribute('photometry',new T.Float32BufferAttribute(photometry,2));
  const basis={value:horizonBasis(0)},phase={value:0};
  const {pixels,width,height}=catalog.background;
  const background=new T.DataTexture(new Uint8Array(pixels),width,height,T.RedFormat);
  background.wrapS=T.RepeatWrapping;
  background.minFilter=background.magFilter=T.LinearFilter;
  background.needsUpdate=true;
  const material=new T.ShaderMaterial({
    uniforms:{horizon,light,basis,phase},depthWrite:false,transparent:true,blending:T.AdditiveBlending,
    vertexShader:`
      uniform mat4 horizon;
      uniform mat3 basis;
      uniform float phase,light;
      attribute vec3 motion;
      attribute vec2 photometry;
      varying vec3 flux;
      void main(){
        vec3 level=basis*normalize(position+motion*phase);
        float alt=degrees(asin(clamp(level.y,-1.,1.)));
        // Standard near-sea-level refraction (arcminutes), then
        // Kasten-Young relative air mass with clear maritime extinction.
        float h=max(-1.,alt);
        float bend=1.02/tan(radians(h+10.3/(h+5.11)))/60.;
        float apparent=alt+bend;
        if(apparent<=0.){
          gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=1.;flux=vec3(0.);return;
        }
        float y=sin(radians(apparent));
        float mass=1./(y+.50572*pow(apparent+6.07995,-1.6364));
        float mag=photometry.x+.16*mass;
        float bv=photometry.y+.045*(mass-1.);
        vec3 tint=mix(vec3(.72,.84,1.),vec3(1.,.95,.87),smoothstep(-.25,.7,bv));
        tint=mix(tint,vec3(1.,.58,.32),smoothstep(.7,1.95,bv));
        // Compress the stellar magnitude range for the film exposure.
        float brightness=pow(10.,-.235*(mag-1.65));
        flux=tint*brightness*(1.-smoothstep(5.55,6.65,mag))*(1.-smoothstep(.012,.075,light));
        level.xz*=cos(radians(apparent))/max(.00001,cos(radians(alt)));
        level.y=y;
        vec3 dir=level*mat3(horizon);
        gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*dir*2590.,1.);
        gl_PointSize=5.+3.*clamp(brightness,0.,1.);
      }`,
    fragmentShader:`
      varying vec3 flux;
      void main(){
        vec2 p=gl_PointCoord-.5;
        float d=dot(p,p);
        gl_FragColor=vec4(flux*(exp(-41.*d)+.047*exp(-16.*d)),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
  const stars=new T.Points(geometry,material);
  // Transparent draw list starts after the opaque sky. Let smoke and glass attenuate stars.
  stars.frustumCulled=false;stars.renderOrder=-1;
  return {stars,basis,background,update(time){
    stars.visible=light.value<.075;
    phase.value=Math.min(1,Math.max(0,time/catalog.seconds));
    horizonBasis(time,approachHeading(time),basis.value);
  }};
}
