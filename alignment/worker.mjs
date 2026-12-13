import {applyEnvelope} from './published-envelope.mjs';
import {fullAlignment as published} from './published-electric.mjs';
import {fullAlignment} from './published-hatches.mjs';
self.onmessage=({data})=>{
  const result=(data.preview?fullAlignment:published)(data,data.stairs,data.aft,data.fire,data.approvedStructures);
  self.postMessage({job:data.job,...applyEnvelope(result,data,data.envelope)});
};
