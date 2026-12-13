import * as T from 'three';
import {height} from './structure.js';
import {raise} from './batch.js';

function ceramic(g,n,r){
  const m=n/12;
  g.fillStyle='#949794';g.fillRect(0,0,n,n);
  for(let i=0;i<12;i++)for(let j=0;j<12;j++){
    g.fillStyle='hsl('+(161+12*r())+' 15% '+(86+9*r())+'%)';
    g.fillRect(i*m,j*m,m-1.45,m-1.45);
    g.fillStyle='#fff9';g.fillRect(i*m,j*m,m-1.45,1.9);
  }
}

// View-dependent approximation of the pale ceiling and two dark side
// rails in Fig. 88. Only the reflected light ripples. The water stays at
// a single elevation while the real coping follows the sheer of F deck.
export function poolPalette(mat,tile,q){
  const enamel=tile(512,1.8288,1.8288,ceramic);
  const surface=new T.ShaderMaterial({
    uniforms:{time:{value:0},origin:{value:new T.Vector3(q.x,q.y,q.line)},
      halfSize:{value:new T.Vector2(q.length/2,q.width/2)}},
    transparent:true,depthWrite:false,side:T.DoubleSide,
    vertexShader:`
      varying vec3 p;
      void main(){ p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); }`,
    fragmentShader:`
      varying vec3 p;
      uniform vec3 origin;
      uniform vec2 halfSize;
      uniform float time;
      void main(){
        vec2 a=p.xy-origin.xy;
        vec3 look=normalize(p-vec3(cameraPosition.x,-cameraPosition.z,cameraPosition.y));
        vec2 w=vec2(.0);
        for(int j=0;j<7;j++){
          float k=float(j)+1.;
          vec2 d=vec2(cos(8.7*k),sin(8.7*k));
          w+=d*cos(dot(d,a)*k*9.125+sin(a.x*k+time)+time*sqrt(k)*2.7)*.021;
        }
        vec3 normal=normalize(vec3(w,1.));
        vec3 ray=reflect(look,normal);
        vec2 dist=(sign(ray.xy)*(halfSize+vec2(1.4,.88))-a)/(ray.xy+vec2(.00001));
        float t=min(dist.x,dist.y);
        vec2 roof=a+2.95*ray.xy/max(.01,ray.z);
        float coffer=smoothstep(.06,.11,abs(fract(roof.x/.78)-.5));
        float sky=ray.z*t>2.95?.71+.42*coffer:.54;
        float reach=(halfSize.y*sign(ray.y)-a.y)/(ray.y+.00001);
        float edge=a.x+ray.x*reach;
        if(abs(edge)<halfSize.x){
          float h=reach*ray.z;
          if(abs(h-1.19)<.079||abs(fract(edge/1.524)-.5)<.028)sky*=.12;
          if(abs(h-1.94)<.14&&abs(fract(edge/1.68)-.5)<.091)sky=2.44;
        }
        float f=.063+.91*pow(1.-max(0.,dot(-look,normal)),4.);
        vec3 water=vec3(.022,.244,.276)+.09*vec3(1.3*w.y+1.8*w.x);
        gl_FragColor=vec4(mix(water,sky*vec3(1.,.99,.96),f),.48+.5*f);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
  return {bathWater:surface,ceramic:mat(0xffffff,.28,.035,enamel,{bumpMap:enamel,bumpScale:.002}),
    underTile:mat(0x66bbb7,.34,.07,enamel,{emissive:0x115557,emissiveIntensity:.4})};
}

export function drawPool(b,m,d){
  const q=m.baths.pool,{a,b:end,lo,hi,outline,bottom,line}=q;
  const base=outline.map(([x,y])=>[x,y,bottom]);
  const rim=outline.map(([x,y],i)=>[x,y,q.rim[i]]);
  if(d==='G'){
    b.prism('steel',base.map(p=>raise(p,-.09)),.08);
    for(let i=0;i<4;i++){
      const j=(i+1)%4;
      const outside=p=>[p[0]+(i%2===1?.054*Math.sign(p[0]-q.x):0),
        p[1]+(i%2===0?.054*Math.sign(p[1]-q.y):0),p[2]];
      b.face('steel',[base[i],base[j],rim[j],rim[i]].map(outside));
    }
    for(let i=0;i<=10;i++){
      const x=a+(end-a)*i/10;
      b.box('gunmetal',x,q.y,height(m,'G',x),.081,q.width+.122,bottom-height(m,'G',x)-.071);
    }
    return;
  }
  const wet=outline.map(([x,y])=>[x,y,line]);
  b.face('underTile',base);
  b.loft('underTile',base,wet,[.45,.45,.94,.94]);
  b.loft('ceramic',wet,rim);
  b.face('bathWater',wet);
  for(let j=0;j<4;j++){
    const u=rim[j],v=rim[(j+1)%4];
    b.beam('china',u,v,.123,.092);
    b.beam('white',raise(u,-.169),raise(v,-.169),.058,.048);
  }
  for(const y of [lo,hi]){
    const point=(x,h)=>[x,y,height(m,'F',x)+h];
    for(let i=0;i<=12;i++){
      const x=a+q.length*i/12;
      b.rod('white',point(x,0),point(x,.92),.016);
      b.rod('paint',point(x,0),point(x,.122),.034,8,.025);
      if(i%2===1){
        b.rod('white',point(x,.88),[x,y,height(m,'E',x)-.086],.054,12);
        b.rod('paint',point(x,.91),point(x,1.04),.074,12,.054);
      }
    }
    for(const z of [.31,.615,.94])
      b.rod(z===.94?'dark':'white',point(a,z),point(end,z),z===.94?.049:.012,12);
  }
  for(const [x,s] of [[a,1],[end,-1]]){
    const z=height(m,'F',x);
    const pt=(y,t)=>[x+s*t*1.405,lo+y,z+(bottom-z)*t];
    for(const y of [.144,.824])b.beam('dark',pt(y,0),pt(y,1),.049,.092);
    for(let i=1;i<9;i++){
      const [u,v,h]=pt(.484,i/9);
      b.box('walnut',u,v,h-.036,.168,.651,.044);
    }
  }
}
