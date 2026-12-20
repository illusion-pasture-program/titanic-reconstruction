import * as T from 'three';

// Visual tracers for the aerated jet downstream of each opening. Launch
// velocity follows hydraulic head, timing is deterministic for review pins.
// The solver already accounted for the water carried by each jet.
export function spray(grid,uniforms){
  const seeds=[];
  let seed=713;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  grid.edges.forEach(({a,b,gate,width},k)=>{
    if(!gate)return;
    const t=gate.door,c=grid.cells[b],hole=grid.hole;
    const dx=t?.dx??0,dy=t?.dy??1;
    const x=t?.cx??hole.b,y=t?.cy??hole.lo;
    const nx=dy*Math.sign(c.x-x),ny=dx*Math.sign(c.y-y);
    const s=(c.x-x)*dx+(c.y-y)*dy;
    for(let i=0;i<Math.round(width*310);i++){
      const v=s+(random()-.5)*width;
      if(t&&Math.abs(v)>t.span*.47)continue;
      seeds.push({x:x+dx*v,y:y+dy*v,nx,ny,a,b,k,gate,offset:random(),
        up:.12+random()**2*.41,speed:.22+random()*.45,drift:(random()-.5)*.4,r:.002+random()*.009});
    }
  });
  const {pos,size,points,commit,dispose}=droplets(seeds.length,uniforms);
  const level=(sim,i)=>i?grid.cells[i].bed+sim.depth[i]:sim.source;
  function update(sim){
    let count=0;
    for(const s of seeds){
      const q=sim.q[s.k];
      if(Math.abs(q)<.022||s.gate.door&&!sim.angle(s.gate.door))continue;
      const from=q>0?s.a:s.b,to=q>0?s.b:s.a;
      const low=Math.max(level(sim,to),s.gate.sill);
      const h=(!from&&s.gate.delay?sim.supply(sim.seconds,s.gate.delay,s.gate.bed):level(sim,from))-low;
      if(h<.024)continue;
      const jet=Math.sqrt(19.62*h),up=s.up*jet;
      const age=(sim.seconds+s.offset)%.36;
      const lift=up*age-4.905*age*age;
      if(lift<=0)continue;
      const u=Math.sign(q)*(.08+jet*s.speed*age),v=s.drift*jet*age;
      pos.setXYZ(count,s.x+s.nx*u-s.ny*v,s.y+s.ny*u+s.nx*v,low+lift+.01);
      size.setX(count++,s.r);
    }
    commit(count);
  }
  return {points,update,dispose};
}

// The sheet owns the discharge. Only its aerated fringe splashes back.
// Stable seeds keep the arcs continuous when the recording is scrubbed.
export function impactSpray(uniforms){
  const drops=droplets(2600,uniforms),mist=droplets(400,uniforms,true);
  const hash=k=>{
    k=Math.imul(k^(k>>>16),0x45d9f3b);
    k=Math.imul(k^(k>>>16),0x45d9f3b);
    return ((k^(k>>>16))>>>0)/4294967296;
  };
  function update(sources,time,eye){
    let count=0,haze=0;
    for(const {id,x,y,z,nx,ny,reach,width,fall,speed,rate} of sources){
      const dist=Math.hypot(x-eye.x,y+eye.z,z-eye.y);
      if(dist>18)continue;
      const impact=Math.sqrt(speed*speed+19.62*fall);
      const n=Math.ceil(Math.min(740,rate*1350)*Math.min(1,5/dist));
      for(let j=0;j<n&&count<drops.size.count;j++){
        const key=id*8192+8*j;
        const fog=j%6===0&&haze<mist.size.count;
        const up=Math.min(3.2,impact*(.09+.47*hash(key)**2));
        const u=(time/(fog?.82:2*up/9.81)+hash(key+1))%1;
        const age=u*2*up/9.81;
        const side=(hash(key+2)-.5);
        const along=reach*(.79+.33*hash(key+3))+(fog?.31*u:age*impact*(.05+.32*hash(key+4)));
        const across=side*width*1.18+impact*age*(.24*side+.43*(hash(key+5)-.5));
        const lift=fog?.06+u*(.14+.25*hash(key+6)):age*(up-4.905*age);
        const layer=fog?mist:drops,i=fog?haze++:count++;
        layer.pos.setXYZ(i,x+along*nx-across*ny,y+along*ny+across*nx,z+.008+lift);
        layer.size.setX(i,fog?(.13+.21*u)*Math.sin(Math.PI*u):.002+.008*hash(key+7)**2);
      }
    }
    drops.commit(count);mist.commit(haze);
  }
  return {points:[mist.points,drops.points],update,dispose(){drops.dispose();mist.dispose();}};
}

function droplets(capacity,uniforms,mist=false){
  const geometry=new T.BufferGeometry();
  const pos=new T.Float32BufferAttribute(new Float32Array(3*capacity),3);
  const size=new T.Float32BufferAttribute(new Float32Array(capacity),1);
  geometry.setAttribute('position',pos);geometry.setAttribute('radius',size);
  const mat=new T.ShaderMaterial({uniforms,defines:mist?{MIST:1}:{},transparent:true,depthWrite:false,
    vertexShader:`
      attribute float radius;
      uniform vec2 pixel;
      void main(){
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        gl_PointSize=clamp(radius/(pixel.y*gl_Position.w),1.,${mist?'135.':'12.'});
      }`,
    fragmentShader:`
      uniform sampler2D opaqueDepth;
      uniform float refractScene,brightness;
      uniform vec2 pixel;
      void main(){
        if(refractScene>0.&&texture2D(opaqueDepth,gl_FragCoord.xy*pixel).r<gl_FragCoord.z)discard;
        float d=length(gl_PointCoord-.5);
        #ifdef MIST
          gl_FragColor=vec4(vec3(.56,.68,.69)*brightness,.073*(1.-smoothstep(.0,.5,d)));
        #else
          gl_FragColor=vec4(vec3(.8,.92,.96)*brightness,.59*(1.-smoothstep(.08,.5,d)));
        #endif
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`});
  const points=new T.Points(geometry,mat);
  points.rotation.x=-Math.PI/2;points.frustumCulled=false;points.renderOrder=2;
  function commit(count){
    geometry.setDrawRange(0,count);pos.needsUpdate=size.needsUpdate=true;
  }
  return {pos,size,points,commit,dispose(){mat.dispose();geometry.dispose();}};
}

// A short ballistic fan at each footfall. Two fixed buffers suffice for
// overlapping steps. Height is measured from the local free surface.
export function footSpray(uniforms){
  const n=38;
  const {pos,size,points,commit,dispose}=droplets(n*2,uniforms);
  const steps=[];
  function launch(time,x,y,z,dx,dy,strength){
    if(steps.length===2)steps.shift();
    steps.push({time,x,y,z,dx,dy,strength});
  }
  function update(now){
    let count=0;
    while(steps.length&&now-steps[0].time>.45)steps.shift();
    for(const {time,x,y,z,dx,dy,strength} of steps){
      for(let i=0;i<n;i++){
        const age=now-time-.072*(i*.382%1);
        if(age<=0)continue;
        const a=2.4*i+time,up=(.57+1.12*(i*.721%1))*Math.sqrt(strength);
        const lift=up*age-4.905*age*age;
        if(lift<=0)continue;
        const r=.073+age*strength*(.24+.64*(i*.277%1));
        const u=.86*strength*age+r*Math.cos(a),v=r*Math.sin(a);
        pos.setXYZ(count,x+dx*u-dy*v,y+dy*u+dx*v,z+lift);
        size.setX(count++,.003+.009*(i*.513%1));
      }
    }
    commit(count);
  }
  return {points,launch,update,dispose,clear(){steps.length=0;}};
}
