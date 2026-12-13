import {bayIndex} from './bays.js';

// Derived working coordinates only. Recompile after any parent change.
// Keep the published envelope export and all review notes separate.
export function accessExport(model){
  const {ship,report,runs,areas,checks,walks,remaining,conflicts,net,study}=model;
  return {
    revision:report.revision,scope:model.scope,publication:false,
    axes:'Metres from AP, positive forward, port and up from keel',
    warning:'Trial only. Riser counts and directions marked inferred remain hypotheses. A supported path does not establish an escape route.',
    parents:bayIndex(net),
    surfaces:ship.floors.map(({d,faces,changes,joints})=>({d,faces,changes,joints})),
    cuts:ship.cuts,spans:ship.spans,contacts:ship.contacts,climbs:report.climbs,
    spirals:report.spirals,passage:report.passage,
    proposals:(model.observed??runs).map(({c,route,...q})=>({...q,climb:route.i})),
    areas,checks,walks,conflicts,remaining,
    documentaryLinks:study.links
  };
}
