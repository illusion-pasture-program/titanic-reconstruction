import {bridgeGlass,bridgeShell} from '../ship/bridgeSide.js';
import * as T from 'three';
import {Batch,raise,polygon} from './batch.js';
import {height} from './structure.js';
import {LayoutConflict} from '../ship/relativeLayout.js';

// The two plates b164_f1 and b164_f2 show different lamps. Read down
// from the cap to the bracket relative to the lower band at the hounds.
// The aft object is labelled a docking lamp. Do not illuminate it as
// a second steaming light. Housing, cage and bracket shapes are trials.
export function mastFittings(t){
  const fore=t.id==='fore';
  const z=t.top-(t.top-t.hounds)*(fore?(206-31)/(272-31):(366-29)/(271-29));
  const dir=fore?1:-1;
  if(!(z>t.z+2&&z<t.upper-.5))throw new LayoutConflict(t.id+'mast/light','Z','No bracket height');
  return {z,x:t.station(z)+dir*(t.radius(z)+.51),y:0,dir,post:t,kind:fore?'electric':'docking'};
}

export function wingLamp(m,r){
  const x=r.x,y=r.y+r.side*.41,z=height(m,'boat',x,y)+r.rise+.295;
  if(y<r.lo+.17||y>r.hi-.17)throw new LayoutConflict(r.id+'/light','Y','Off wing roof');
  return {x,y,z,side:r.side,kind:r.side>0?'portLamp':'starLamp'};
}

export function beamCount({a,b}){return Math.ceil((b-a)/1.2);}
export const brightPort=p=>(Math.round(p.u)+Math.round(p.v))%5!==0;
export const brightCabin=o=>o.type==='window'&&o.axis==='X'&&Math.abs(o.k)>13&&o.glass==='glass'&&
  [...o.owner.id].reduce((t,c)=>t*31+c.charCodeAt(0)|0,0)%4!==0;

// Trial globes on every fifth underside beam. Leave the outboard
// waterway, end screens and forward bridge wings clear.
export function weatherLighting(m){
  const {boat:{a,b,inner},A}=m.weather;
  const n=beamCount(m.weather.boat);
  if(n<6||inner<A.inner-.4||inner<2)throw new LayoutConflict('A/exterior lighting','XY','No supported run');
  const walk=[];
  for(const side of [-1,1])for(let j=3;j<n-2;j+=5){
    const x=a+j*(b-a)/n,y=side*(inner-.825);
    if(x<=A.a||x>=A.b||x>=m.houses.boat.cabs[0].a-.22)continue;
    const z=height(m,'boat',x,y)-.384;
    if(z-height(m,'A',x,y)<2.16)throw new LayoutConflict('A/promenade/'+j,'Z','Lamp below headroom');
    const r={a:x-4.3,b:x+4.3,lo:Math.min(y-.9*side,side*inner),hi:Math.max(y-.9*side,side*inner)};
    walk.push({x,y,z,r,d:'A',side,watts:1.84,kind:'promenade'});
  }
  const wings=m.houses.boat.cabs.map(t=>wingLamp(m,t));
  const poles=Object.values(m.poles).map(mastFittings);
  return {walk,wings,poles};
}

function lantern(b,q){
  const {x,y,z,post:t,kind,dir}=q;
  const a=[x,y,z-.205],c=[x,y,z+.21];
  b.beam('iron',[t.station(a[2]),0,a[2]],a,.352,.062);
  b.beam('iron',[t.station(z-.628),0,z-.628],a,.054,.056);
  b.rod('gunmetal',raise(a,-.032),raise(a,.041),.234,16,.198,1,true);
  b.rod(kind==='electric'?'seaLamp':'glass',raise(a,.041),c,.166,16,.166,1,true);
  for(let j=0;j<7;j++){
    const p=raise(a,.052+j*.049);
    b.rod('brass',p,raise(p,.009),.173,16);
  }
  b.rod('iron',c,raise(c,.136),.218,16,.066,1,true);
  b.rod('brass',raise(c,.136),raise(c,.201),.046,10,.046,1,true);
  b.box('iron',x-.168*dir,y,z,.032,.23,.4);
}
function bell(b,t){
  const dia=15*.0254,x=t.station(t.cage.high)+.515,z=t.cage.high+.216;
  const at=(u,h)=>[x+u,0,z+h];
  const rim=(s,h)=>polygon(x,0,z+h,s*dia,s*dia,24);
  b.beam('iron',[t.station(z+.39),0,z+.39],at(.06,.39),.053);
  b.rod('brass',at(0,.283),at(0,.388),.027,10);
  const shape=[[.5,0],[.503,.024],[.419,.048],[.321,.137],[.292,.241],[.226,.281],[.056,.303]];
  for(let i=1;i<shape.length;i++)b.loft('brass',rim(...shape[i-1]),rim(...shape[i]));
  b.rod('gunmetal',at(0,.299),at(0,-.035),.018,8);
  b.rod('bronze',at(0,-.03),at(0,-.083),.044,12,.042,1,true);
  b.rod('rope',at(0,-.083),at(.11,-.366),.014,7);
}

export function makeWeatherLights(m,palette,parent){
  const b=new Batch(),{walk,poles,wings}=m.weatherLights;
  for(const t of poles)lantern(b,t);
  bell(b,m.poles.fore);
  for(const {x,y,z} of walk){
    const p=[x,y,z];
    b.rod('iron',raise(p,.075),raise(p,.153),.134,12,.069,1,true);
    b.rod('paint',raise(p,.054),raise(p,.086),.149,14,.129,1,true);
    b.rod('seaLamp',raise(p,-.019),raise(p,.054),.074,14,.107,1,true);
    b.rod('brass',raise(p,-.032),raise(p,-.019),.047,10,.081,1,true);
  }
  const group=b.finish(palette,'Mast fittings and promenade lamps');
  parent.add(group);

  // A single depth-tested draw for photographic light scatter. The
  // normal check keeps the opposite side dark at grazing angles.
  const pos=[],col=[],normal=[],sizes=[],essential=[];
  function glow(p,c,r,dir,backup=0){
    pos.push(...p);col.push(...c);normal.push(...dir);sizes.push(r);essential.push(backup);
  }
  for(const {x,y,z,side} of walk)glow([x,y,z],[.83,.47,.184],2.16,[0,side,0],.18);
  for(const {x,y,z,side} of wings)glow([x,y,z],side>0?[2.7,.044,.01]:[.024,2.25,.57],3.7,[.55,side,0],1);
  for(const {x,y,z,kind} of poles)if(kind==='electric')glow([x,y,z],[3.6,2.89,1.95],4.75,[1,0,0],1);
  for(const p of m.ports)if(brightPort(p))glow([p.x,p.y,p.z],[.43,.203,.054],1.61,[0,p.side,0]);
  for(const o of m.houses.B.openings.filter(brightCabin)){
    const z=height(m,'B',o.centre,o.k)+bridgeGlass(o).z;
    glow([o.centre,bridgeShell(o.centre,o.k),z],[.53,.231,.069],2.42,[0,Math.sign(o.k),0]);
  }
  for(const side of [-1,1])for(const t of m.weather.windows){
    const z=height(m,'A',t.x)+t.sill+.5*t.h;
    glow([t.x,side*m.weather.width,z],[.32,.156,.053],2.79,[0,side,0]);
  }
  const geo=new T.BufferGeometry();
  for(const [tag,v,k] of [['position',pos,3],['tint',col,3],['outward',normal,3],['span',sizes,1],['backup',essential,1]])
    geo.setAttribute(tag,new T.Float32BufferAttribute(v,k));
  const material=new T.ShaderMaterial({
    uniforms:{power:{value:0},standby:{value:0},size:{value:1}},
    depthWrite:false,transparent:true,blending:T.AdditiveBlending,
    vertexShader:`
      attribute vec3 tint,outward;
      attribute float span,backup;
      uniform float power,size,standby;
      varying vec3 c;
      void main(){
        vec4 p=modelViewMatrix*vec4(position,1.);
        float angle=dot(normalMatrix*outward,normalize(-p.xyz));
        float d=max(1.,-p.z);
        float fall=smoothstep(-.15,.45,angle)*smoothstep(1.2,5.,d);
        p.xyz-=normalize(p.xyz)*.237;
        gl_Position=projectionMatrix*p;
        gl_PointSize=clamp(size*span*projectionMatrix[1][1]/d,5.,66.);
        c=tint*(power+standby*backup)*fall;
      }`,
    fragmentShader:`
      varying vec3 c;
      void main(){
        float r=length(gl_PointCoord-.5)*2.;
        float f=exp(-r*5.)*(1.-smoothstep(.61,1.,r))+.38*exp(-72.*r*r);
        gl_FragColor=vec4(c*f,1.);
      }`
  });
  const dots=new T.Points(geo,material);
  dots.renderOrder=75;group.add(dots);
  return (time,mode,screenHeight,power=1,safety=power)=>{
    const strength=[0,.39,1][time]*safety;
    const main=[0,.39,1][time]*power;
    dots.visible=!!strength&&mode==='outside';
    material.uniforms.power.value=main;
    material.uniforms.standby.value=strength-main;
    material.uniforms.size.value=screenHeight*.5;
    palette.seaLamp.emissiveIntensity=.05+main*4;
    palette.starLamp.emissiveIntensity=palette.portLamp.emissiveIntensity=strength*3;
  };
}
