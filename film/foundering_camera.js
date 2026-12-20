async () => {
 const {view,stops}=production, {renderer,camera,propulsion}=view, canvas=renderer.domElement
 const flow=filmFlow
 const clock=propulsion.clock
 const {attitude}=await import('/src/walk/flotation.js')
 const fps=24
 renderer.setPixelRatio(1)
 renderer.setSize(1920,1080,false)
 camera.aspect=16/9
 camera.userData.capturePixels=1920*1080
 camera.userData.filmReflectionSamples=1
 clock.moored()
 let current,encoder,error,buf=[]
 const cfg={codec:'avc1.640028',width:canvas.width,height:canvas.height,framerate:fps,
   bitrate:32000000,latencyMode:'realtime',avc:{format:'annexb'},hardwareAcceleration:'prefer-hardware'}
 if(!(await VideoEncoder.isConfigSupported(cfg)).supported)cfg.hardwareAcceleration='no-preference'
 const surface=Object.create(flow.surface)
 surface.collision=true
 let movie
 surface.reflect=(a,b,c)=>flow.surface.reflect(a,b,c,movie)
 function frame(s,i){
   const u=Math.min(i/(s.count-1),1),v=u*(.65+.35*u*(3-2*u))
   const t=s.times?.[i]??(s.start+u*(s.end-s.start))
   const [x,y,z,h,k,w,f]=s.poses?.[i]??s.a.map((a,j)=>a+(s.b[j]-a)*v)
   const p=s.d?{x,y,z:s.floor??z-1.6,d:s.d}:stops.find(a=>a.id==='boat').p
   const cut=current!==s.key
   if(cut){
     view.setMode(s.d?'walk':'outside',p.d,p)
     view.lighting(2)
     current=s.key
   }
   movie=7+(s.at+i)/fps
   clock.advance(1/fps)
   flow.sim.seek(t,!cut)
   if(s.d)view.look(p,h,k,z)
   else{
     const target=camera.position.clone().set(h,w,-k)
     if(s.track){
       const {rotation,shift}=attitude(flow.sim.pose)
       target.applyQuaternion(rotation).add(shift)
     }
     camera.position.set(x,z,-y)
     camera.lookAt(target)
   }
   camera.fov=f??w
   camera.updateProjectionMatrix()
   camera.updateMatrixWorld()
   flow.update(p,false)
   view.render(movie,true,surface)
 }
 window.still=(s,i)=>{
   frame(s,i)
   return canvas.toDataURL('image/jpeg',.94).split(',')[1]
 }
 window.roll=async(s,i0,n,last)=>{
   if(!i0){
     error=null
     buf=[]
     encoder=new VideoEncoder({output:c=>{let b=new Uint8Array(c.byteLength);c.copyTo(b);buf.push(b)},error:e=>error=e})
     encoder.configure(cfg)
   }
   for(let i=i0;i<i0+n;i++){
     while(encoder.encodeQueueSize>4&&!error)await new Promise(ok=>setTimeout(ok,3))
     if(error)throw error
     frame(s,i)
     const raw=new VideoFrame(canvas,{timestamp:Math.round(i*1e6/fps),duration:Math.round(1e6/fps)})
     encoder.encode(raw,{keyFrame:i%96===0})
     raw.close()
   }
   if(last){await encoder.flush();encoder.close()}
   if(error)throw error
   let bytes=''
   for(const b of buf)for(let j=0;j<b.length;j+=24000)bytes+=String.fromCharCode(...b.subarray(j,j+24000))
   buf=[]
   return btoa(bytes)
 }
 return [cfg.hardwareAcceleration,view.state,stops.filter(s=>s.id?.includes('boiler')).map(s=>[s.id,s.p.x,s.p.y,s.p.z,s.heading,s.pitch])]
}
