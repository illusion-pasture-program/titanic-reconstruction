import {hydraulicRun} from '../ship/hydraulicRun.js';

self.onmessage=({data})=>{
  try{
    const run=hydraulicRun(...data.input,{isolateAt:data.isolateAt,progress:value=>self.postMessage({value})});
    // Transfer the large arrays. No rendering primitives, room objects
    // or functions are cloned into the solver.
    const buffers=run.frames.flatMap(f=>[f.loads.buffer,f.rates.buffer]);
    buffers.push(run.air.samples.buffer,run.air.bubbles.buffer);
    self.postMessage({run},buffers);
  }catch(error){self.postMessage({error:error.message});}
};
