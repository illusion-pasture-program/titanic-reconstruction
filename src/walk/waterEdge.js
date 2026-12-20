// Depth and the retained-film marker have the same units in the GPU
// attributes, the deck atlas, immersion and the interactive ripple mask.
export const minWater=.001;
export const filmLimit=-.001;
export const hasWater=(depth,energy)=>depth>=minWater&&energy>=filmLimit;

// Both cameras sample the same contact line in ship coordinates.
// Convert a small lateral excursion into depth using the local depth
// gradient. A still, uniformly shallow sheet must not break into holes.
export const waterEdge=`
bool liquid(vec2 flow){return flow.x>=${minWater}&&flow.y>=${filmLimit};}
  float edgeHash(vec2 p){
    vec3 a=fract(vec3(p.xyx)*vec3(.1031,.11369,.13787));
    a+=dot(a,a.yzx+19.19);return fract((a.x+a.y)*a.z);
  }
  float edgeNoise(vec2 p){
    vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
    return mix(mix(edgeHash(i),edgeHash(i+vec2(1,0)),f.x),
               mix(edgeHash(i+vec2(0,1)),edgeHash(i+1.),f.x),f.y);
  }
  // Swash foam.wgsl, adapted for the ship's two advected phases.
  // Move the handover from patch to patch. A phase always has zero
  // weight when its coordinates reset, even at a fast sill jet.
  float foamPhase(float weight,vec2 p){
    float s=.5*(sin(p.x*5.1+2.*sin(p.y*2.3))+sin(p.y*4.3+2.*sin(p.x*1.9+1.7)));
    float start=.04+.52*(.5+.5*s*(1.5-.5*s*s));
    return smoothstep(start,start+.4,weight);
  }
  float aeration(float h,float energy,vec2 velocity,float fleck,float lace){
    // Only moving, shallow fronts and turbulent discharges entrain air.
    // Drift is the local surface velocity estimate, in metres per second.
    float speed=length(velocity);
    float fr=speed*inversesqrt(9.81*max(.01,h));
    float tip=smoothstep(.25,.9,speed)*smoothstep(.55,1.35,fr);
    float density=smoothstep(.003,.032,h)*(.46*tip+.84*smoothstep(.22,1.63,energy));
    if(density<.015)return 0.;
    // Swash foam_profile and foam_scatter. Use the measured flow as a
    // source proxy instead of maintaining a second grid of foam history.
    float amount=density/(1.+.22*density);
    float mean=1.25*amount-.12+.3*log(density/(density+.15));
    float thickness=mean+(.28+.32*amount)*((lace-.5)*3.7+(fleck-.5)*1.45);
    float tau=2.5*max(thickness-.36,0.);
    return min(1.,1.2*tau/(1.+tau))*smoothstep(.04,.35,density);
  }
  // Follow the actual horizontal flow in ship X / starboard coordinates.
  // Blending staggered phases bounds stretch without a visible reset.
  float advectedWash(vec2 p,vec2 velocity,float seconds,out vec2 a,out vec2 b,out vec2 swell){
    float phase=fract(seconds*1.22);
    swell=vec2(edgeNoise(p*2.71+seconds*.45),edgeNoise(p.yx*4.38-seconds*.57))-.5;
    vec2 eddy=p+.18*swell;
    a=eddy-velocity*(phase-.5)*.82;
    b=eddy-velocity*(fract(phase+.5)-.5)*.82;
    return foamPhase(abs(phase*2.-1.),p);
  }
  float bubbleCover(float h,float energy,vec2 speed,float churn,float fleck,float lace,float bubbles){
    float froth=smoothstep(.81,1.02,churn*.58+fleck*.36+lace*.41);
    float foam=max(aeration(h,energy,speed,fleck,lace),churn*(.11+.78*froth));
    // Sheets of foam break into ribbons around the rolling front.
    float bubble=smoothstep(.27,.66,bubbles+.32*(lace-.5));
    float web=smoothstep(.46,.76,.62*lace+.23*fleck+.27*bubbles);
    float ribbon=churn*web*(.35+.54*bubble)*smoothstep(.002,.02,h);
    return max(ribbon,foam*(.42+.58*bubble));
  }
float edgeDepth(vec2 p,float h,float seconds){
  vec2 dx=dFdx(p),dy=dFdy(p);
  vec2 dh=vec2(dFdx(h),dFdy(h));
  float det=dx.x*dy.y-dy.x*dx.y;
  vec2 gradient=vec2(dh.x*dy.y-dh.y*dx.y,dh.y*dx.x-dh.x*dy.x);
  float g=length(gradient)/max(1.e-10,abs(det));
  float scale=min(.06,.24*g)*smoothstep(.005,.05,g);
  if(scale<.00001||h>.125||h<=0.)return h;
  vec2 drift=vec2(seconds*.27,-seconds*.17);
  vec2 curl=vec2(edgeNoise(p*2.1+drift),edgeNoise(p.yx*2.7-drift))-.5;
  vec2 q=p+.2*curl;
  float wash=.45*edgeNoise(q*1.32+drift)+.29*edgeNoise(q*3.4-drift.yx)
            +.17*edgeNoise(q*7.7-drift)+.09*edgeNoise(q*17.+2.*drift);
  float retreat=scale*smoothstep(.23,.77,wash)*(1.-smoothstep(.045,.125,h));
  return max(h*.35,h-retreat);
}
`;
