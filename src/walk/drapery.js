import * as T from 'three';
import {gunwaleDepth} from './boats.js';

export const longDress=style=>style===1||style===3||style===6;

// Patterns run waist to hem. The front crosses both thighs and the backs
// of the same rings gather underneath them before falling past the seat.
// [standing Z, depth, seated front X Z, back X Z, half width, fold depth,
// knee influence, ankle influence, edging]. All lengths are local metres.
const pattern=[
  [1.041,.107,.092,.147,-.094,.15,.143,.001,0,0],
  [.983,.139,.128,.122,-.132,.126,.17,.002,.03,0],
  [.937,.154,.163,.131,-.149,.077,.19,.003,.08,0],
  [.889,.162,.213,.143,-.146,.036,.197,.004,.16,0],
  [.83,.168,.267,.151,-.114,.009,.2,.005,.37,0],
  [.776,.171,.324,.156,-.052,.005,.2,.006,.61,0],
  [.701,.177,.376,.148,.024,.004,.197,.006,.8,0],
  [.613,.183,.414,.125,.136,.004,.195,.007,.93,0],
  [.535,.189,.439,.089,.223,.004,.194,.007,1,0],
  [.458,.199,.449,.044,.248,-.002,.195,.009,.93,.08],
  [.375,.213,.457,-.024,.252,-.047,.196,.012,.76,.27],
  [.289,.228,.464,-.107,.249,-.122,.198,.015,.53,.5],
  [.203,.243,.471,-.207,.223,-.211,.201,.018,.3,.72],
  [.131,.257,.476,-.303,.185,-.303,.204,.020,.14,.9],
  [.098,.267,.477,-.345,.176,-.346,.207,.021,.05,.96],
  [.091,.269,.478,-.347,.174,-.348,.208,.021,.03,.98,1],
  [.086,.27,.479,-.352,.172,-.353,.208,.021,.02,.99,1],
  [.079,.271,.479,-.354,.17,-.355,.209,.021,.01,1],
  [.058,.275,.48,-.383,.165,-.386,.21,.022,0,1,.25],
  [.052,.276,.48,-.39,.163,-.393,.21,.022,0,1,.75],
  [.047,.276,.48,-.395,.163,-.398,.21,.022,0,1,.75],
  [.046,.27,.475,-.396,.168,-.397,.204,.021,0,1,0]
];
const shaped=(x,p)=>Math.sign(x)*Math.abs(x)**p;
const mix=(a,b,t)=>a+(b-a)*t;
const low=[0,3,6,8,10,13,20];

// One welded surface. Different thread colours, fold counts and phases
// give the three existing wardrobes different silhouettes.
export function drape(a,style,dye,seated,coarse=false){
  const {position,color,indices,detail}=a,offset=position.length/3;
  const n=coarse?10:48,rows=coarse?low.map(i=>pattern[i]):pattern;
  const cloth=new T.Color(dye),trim=new T.Color(style===1?0xad8262:style===3?0x928378:0x83949a);
  const pleats=style===1?9:style===3?7:8;
  const fit=[];
  for(const [i,[z,r,fx,fz,bx,bz,w,amp,knee,foot,band=0]] of rows.entries()){
    for(let j=0;j<n;j++){
      const u=j*Math.PI*2/n,c=Math.cos(u),s=Math.sin(u);
      const side=shaped(s,.79),front=(1+shaped(c,.78))*.5;
      const hang=Math.min(1,(1.041-z)/.93);
      const phase=pleats*u+.51*style+.78*Math.sin(3*u+hang*1.7)+.35*hang+
        .48*Math.sin(4*u-6*hang);
      const fold=coarse?0:.78*Math.cos(phase)+.22*Math.sin(2*phase+.3)+.22*Math.sin(5*u+style);
      const ripple=amp*fold*(seated?1.16:1);
      const hem=foot*foot*(.006*Math.sin(u*4+style)+ripple*.29+
        (seated?.021*front**3:0));
      const lap=knee*(1-foot)*front;
      const hollow=Math.exp(-((side/.32)**2));
      const x=seated?mix(bx,fx,front)+ripple*c:r*c+1.1*ripple*c;
      const y=(w+(seated?0:.024*hang)+ripple)*side;
      // Ease between the knees, with only a small crease over each ridge.
      const h=seated?mix(bz,fz,front)+hem+lap*(.005-.026*hollow+.009*fold):
        z+hem;
      position.push(x,y,h);
      const shadow=(.99+.245*fold+.045*c)*(i===rows.length-1?.34:1);
      const edge=coarse?0:band*(style===3?.22:.32);
      const tint=cloth.clone().lerp(trim,edge).multiplyScalar(shadow);
      color.push(tint.r,tint.g,tint.b);
      detail.push(0);
      // Upper portion stays attached to the waist. Motion at the knee
      // pulls most strongly on the front of the cloth.
      fit.push(knee*(.25+.75*front),foot,c,side);
      if(i){
        const k=offset+i*n+j,l=offset+i*n+(j+1)%n;
        indices.push(k-n,k,l,k-n,l,l-n);
      }
    }
  }
  // Return the lining up inside the hem. A flat triangle fan across
  // lifted, non-coplanar folds left a black wedge between the boots.
  let hemStart=offset+(rows.length-1)*n;
  if(!coarse){
    for(let j=0;j<n;j++){
      const k=hemStart+j,l=hemStart+(j+1)%n;
      const x=position[k*3],y=position[k*3+1],z=position[k*3+2];
      position.push(mix(x,seated?.34:0,.16),y*.88,z+.137);
      color.push(cloth.r*.22,cloth.g*.22,cloth.b*.22);
      detail.push(0);
      const i=(k-offset)*4;
      fit.push(fit[i],fit[i+1],fit[i+2],fit[i+3]);
      indices.push(k,k+n,l+n,k,l+n,l);
    }
    hemStart+=n;
  }
  for(let j=1;j<n-1;j++)indices.push(hemStart,hemStart+j+1,hemStart+j);
  return fit;
}

export function walkingDress(tailor,style,dye){
  const a=tailor(true),b=tailor(true);
  const fit=drape(a,style,dye,false);
  drape(b,style,dye,true);
  const g=a.finish(),seated=b.finish();
  // Native upper body pivots at .94 standing and .033 above the bench.
  seated.translate(0,0,.94-.033);
  g.setAttribute('seatPosition',seated.attributes.position);
  g.setAttribute('seatNormal',seated.attributes.normal);
  g.setAttribute('clothFit',new T.Float32BufferAttribute(fit,4));
  return g;
}

// Reuse the two existing per-instance motion channels. The static seated
// mesh needs neither a shader variant nor a per-passenger cloth solve.
export function drapePose(sit,hip,shift,left,right,knees,stride,cut){
  const t=sit??0;
  const mean=i=>(left[i]+right[i])*.5;
  const spread=Math.abs(left[0]-right[0])*.5;
  return {
    hull:stride?.boat?.hull,boardTime:stride?.boardTime??0,cut,
    rise:(left[2]-right[2])*.5*(1-t),
    edge:stride?.seatEdge??-2,top:(stride?.seatTop??-2)-hip+.94,
    fit:[t,cut?Math.tanh((left[0]-right[0])*(left[2]-right[2])*17):Math.max(-.06,Math.min(.21,knees.x-.032-.356*t))*(1-t),
      Math.max(-.12,Math.min(.11,knees.z-hip+.45-.474*t))*(1-t),Math.min(.24,spread)],
    ankle:[mean(0)-.34*t,mean(1)-shift,mean(2)-hip+.94-.458*t]
  };
}

export function animateDress(shader,boats,sizes){
  shader.uniforms.loadingPosition={value:boats};
  shader.uniforms.loadingSize={value:sizes};
  shader.vertexShader=`attribute vec3 seatPosition,seatNormal;
    attribute vec4 clothFit,gait;
    uniform vec3 loadingPosition[${Math.max(1,boats.length)}],loadingSize[${Math.max(1,boats.length)}];
  `+shader.vertexShader
    // Every vertex here is fabric. Keep a spare attribute slot on WebGL2.
    .replace('attribute float presence,detail;', 'attribute vec4 presence; const float detail=0.;')
    .replace('coverage=presence;', 'coverage=presence.x;')
    .replace('#include <beginnormal_vertex>',`#include <beginnormal_vertex>
      objectNormal=normalize(mix(objectNormal,seatNormal,gait.x));`)
    .replace('#include <begin_vertex>',`#include <begin_vertex>
      transformed=mix(position,seatPosition,gait.x);
      transformed.xz+=clothFit.x*vec2(presence.w>0.?0.:gait.y,gait.z);
      transformed+=clothFit.y*expression;
      // The mean ankle height alone cuts the boot through the front
      // panel on a high step. Lift the forward folds over the high instep
      // and let the opposite side hang towards the planted foot.
      float raised=abs(identity.y);
      float toe=smoothstep(.14,.84,clothFit.z);
      float sideLift=clamp(2.1*clothFit.w,-1.,1.)*identity.y;
      transformed.z+=clothFit.y*mix(sideLift,raised+.054*smoothstep(.05,.18,raised),toe);
      transformed.x+=clothFit.z*clothFit.y*gait.w*.75;
      // Ease around the near upper corner in local X/Z. Above the seat
      // the cloth gathers on top, below it the folds sweep forwards.
      vec2 gap=transformed.xz-(presence.w>0.?vec2(-2.):identity.zw);
      float across=smoothstep(-.058,.058,gap.x-gap.y);
      float press=max(0.,.002-max(gap.x,gap.y));
      transformed.xz+=press*vec2(across,1.-across)/max(across,1.-across);
      if(presence.y>.5){
        // The thigh can swing far ahead of the other knee. Wrap the
        // lifted panels around both legs instead of their average.
        if(presence.w>0.){
          float carry=smoothstep(-.81,-.52,presence.z)*(1.-smoothstep(2.88,3.51,presence.z));
          float fall=clamp((.94-position.z)/.894,0.,1.);
          vec2 cs=vec2(clothFit.z,clothFit.w);
          vec2 shape=sign(cs)*pow(abs(cs),vec2(.78,.86));
          float centre=.5*(identity.w+identity.z);
          float span=.5*(identity.w-identity.z);
          vec2 target=vec2(centre+span*shape.x,presence.w*shape.y);
          // Keep the pleats and the small inward return at the hem.
          target+=position.xy-cs*vec2(.17+.106*fall,.19+.044*fall);
          vec3 gather=position;
          float pullUp=1.-smoothstep(.02,.35,raised);
          gather.xy=mix(position.xy,target,smoothstep(0.,.33+.095*pullUp,fall));
          float highSide=clamp(.54+cs.x*gait.y*.66+.31*sign(identity.y)*cs.y,0.,1.);
          float pickUp=smoothstep(.018,.13,raised);
          float lift=expression.z+raised*(1.68*highSide-.64)+pickUp*(.093+.084*highSide);
          gather.z+=fall*clamp(lift,0.,.555);
          transformed=mix(transformed,gather,carry);
        }
        // Same sheer and section as boatPoint, evaluated in metres for
        // each fold. Lift over the cap before drawing in the trailing hem.
        int boat=int(presence.y)-1;
        vec3 size=loadingSize[boat];
        vec3 p=(instanceMatrix*vec4(transformed,1.)).xyz-loadingPosition[boat];
        float station=abs(p.x)/size.x;
        float beam=size.y*max(.012,1.-pow(station,2.08));
        float rim=size.z*(1.018+.365*station*station);
        float height=size.z*(1.-.26*pow(station,6.));
        float under=clamp((rim-p.z)/height,0.,1.);
        float wall=beam*(.036+.964*sqrt(1.-under*under));
        float gapY=beam-abs(p.y);
        float pull=smoothstep(.60,1.16,presence.z);
        float over=1.-smoothstep(.069,.241,abs(gapY));
        float caught=max(over,(1.-smoothstep(.06,.24,gapY))*smoothstep(.012,.60,presence.z));
        float raisedBy=max(0.,rim+${gunwaleDepth/2}+.035-p.z);
        float upFold=caught*raisedBy*(1.-smoothstep(1.16,1.68,presence.z));
        float inward=max(0.,abs(p.y)-wall+.057)*pull*(1.-smoothstep(.06,.24,p.z-rim));
        vec3 delta=vec3(0.,-sign(p.y)*inward,upFold);
        // Uniform passenger scale. Undo it along with the heading.
        mat3 basis=mat3(instanceMatrix);
        transformed+=delta*basis/dot(basis[0],basis[0]);
      }`);
}
