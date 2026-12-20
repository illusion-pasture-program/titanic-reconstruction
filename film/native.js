// Capture the live walkthrough, without a HUD. Only the physics clock is accelerated.
import {calculateFlood} from '/src/walk/floodCalculation.js'
import {watchPoint} from '/src/walk/floodWalk.js'
import {doorView} from '/src/walk/watertight.js'
import {engineClock} from '/src/ship/engineMotion.js'
import {floodGrid} from '/src/walk/floodGrid.js'
import {shipWater} from '/src/walk/shipWater.js'

export async function setup({model,view,panels,nav}){
 const canvas=view.renderer.domElement
 view.camera.userData.filmReflectionSamples=4
 const {map,run}=await calculateFlood(model,panels,'ship',new AbortController().signal,()=>{})
 const flow=shipWater(model,view,map,run,floodGrid(model,'mail'))
 const engine=view.propulsion.clock
 const references={}
 function record(name,viewpoint,arrival){
   if(!viewpoint)return
   const {p:{x,y,z,d},heading,pitch}=viewpoint
   references[name]={x,y,z,d,heading,pitch,arrival}
 }
 for(const id of ['mail','g-forward-CB-16','cabin-d-7','c-lamp-keeper']){
   const room=Object.values(model.houses).find(h=>h.ids.has(id))?.ids.get(id)
   const patch=id==='mail'?flow.mail:flow.cabin(room)
   if(patch)record(id,watchPoint(patch.grid,nav,id),patch.arrival)
 }
 for(const gate of run.gates.filter(g=>g.vertical)){
   record('gate-'+gate.ref,doorView(nav,gate),gate.close+gate.duration)
 }

 const capture=document.createElement('canvas')
 const ctx=capture.getContext('2d',{alpha:false})
 window.nativeShot=(s,samples,width)=>{
   if(capture.width!==width){
     capture.width=width
     capture.height=width*9/16
     ctx.imageSmoothingEnabled=true
     ctx.imageSmoothingQuality='high'
   }
   for(const [j,[t,seconds,clock]] of samples.entries()){
     window.take(s,t,clock,false,v=>{
       let surface=null
       const time=Math.max(0,clock-7+(s.engineStart??0)),rpm=s.rpm??0
       if(engine.wings[0].order!==rpm||engine.elapsed>time)engine.restore(engineClock(rpm).record())
       engine.advance(time-engine.elapsed)
       if(seconds!=null){
         flow.sim.seek(seconds)
         flow.update({x:v[0],y:v[1],z:s.floor??v[2]-1.6,d:view.state.cut},false)
         // Keep the live deck mesh, wetting, immersion and exposure
         // lookups when overriding the clock for a camera pass.
         surface=Object.create(flow.surface)
         surface.collision=true
         surface.reflect=(...args)=>flow.surface.reflect(...args,clock)
       }
       view.render(clock,true,surface)
     })
     ctx.globalAlpha=1/(j+1)
     ctx.drawImage(canvas,0,0,capture.width,capture.height)
   }
   return capture.toDataURL('image/jpeg',.995).split(',')[1]
 }
 return {end:run.end,reason:run.reason,references,cells:map.cells.length}
}
