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
  const geometry=new T.BufferGeometry();
  const pos=new T.Float32BufferAttribute(new Float32Array(3*seeds.length),3);
  const size=new T.Float32BufferAttribute(new Float32Array(seeds.length),1);
  geometry.setAttribute('position',pos);geometry.setAttribute('radius',size);
  const mat=new T.ShaderMaterial({uniforms,transparent:true,depthWrite:false,
    vertexShader:`
      attribute float radius;
      uniform vec2 pixel;
      void main(){
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        gl_PointSize=clamp(radius/(pixel.y*gl_Position.w),1.,12.);
      }`,
    fragmentShader:`
      uniform sampler2D opaqueDepth;
      uniform float refractScene,brightness;
      uniform vec2 pixel;
      void main(){
        if(refractScene>0.&&texture2D(opaqueDepth,gl_FragCoord.xy*pixel).r<gl_FragCoord.z)discard;
        float d=length(gl_PointCoord-.5);
        gl_FragColor=vec4(vec3(.8,.92,.96)*brightness,.59*(1.-smoothstep(.08,.5,d)));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`});
  const points=new T.Points(geometry,mat);
  points.rotation.x=-Math.PI/2;points.frustumCulled=false;points.renderOrder=2;
  const level=(sim,i)=>i?grid.cells[i].bed+sim.depth[i]:sim.source;
  function update(sim){
    let count=0;
    for(const s of seeds){
      const q=sim.q[s.k];
      if(Math.abs(q)<.022||sim.closed&&s.gate.control)continue;
      const from=q>0?s.a:s.b,to=q>0?s.b:s.a;
      const low=Math.max(level(sim,to),s.gate.sill);
      const h=level(sim,from)-low;
      if(h<.024)continue;
      const jet=Math.sqrt(19.62*h),up=s.up*jet;
      const age=(sim.seconds+s.offset)%.36;
      const lift=up*age-4.905*age*age;
      if(lift<=0)continue;
      const u=Math.sign(q)*(.08+jet*s.speed*age),v=s.drift*jet*age;
      pos.setXYZ(count,s.x+s.nx*u-s.ny*v,s.y+s.ny*u+s.nx*v,low+lift+.01);
      size.setX(count++,s.r);
    }
    geometry.setDrawRange(0,count);pos.needsUpdate=size.needsUpdate=true;
  }
  return {points,update,dispose(){mat.dispose();geometry.dispose();}};
}
