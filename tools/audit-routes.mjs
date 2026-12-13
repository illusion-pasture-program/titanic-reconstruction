import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import spec from '../data/evidence/reconcile-spec.json' with {type:'json'};
import {compileWalk} from '../src/walk/assembly.js';
import {destinations} from '../src/walk/places.js';
import {itinerary} from '../src/walk/journey.js';
import {network} from '../src/walk/routes.js';
import {unpackGrid} from '../src/walk/routeGrid.js';

const {model,nav}=await compileWalk(spec);
const cache=JSON.parse(gunzipSync(readFileSync(new URL('../data/walk-grid.gz',import.meta.url))));
const grid=unpackGrid(nav,cache);
if(!grid)throw Error('Recompile with node tools/walk-grid.mjs');
const list=destinations(model,nav),graph=network(model,nav,grid,list);
const start=list.find(t=>t.id===(process.argv[2]??'grand-A'));
if(!start)throw Error('Unknown origin');
const tree=graph.search(start.p),replay=process.argv.includes('--replay');
let longest=0,far,hits=0;
const isolated=[],failed=[...graph.issues];
for(const t of list){
  if(!tree.reaches(t.p)){isolated.push(t);continue;}
  if(replay){
    try{
      const trip=itinerary(model,nav,tree.path(t.p));
      if(trip.metres>longest){longest=trip.metres;far=t.id;}
    }catch(error){failed.push([t.id,error.message]);continue;}
  }
  hits++;
}
console.log(start.id,replay?'replayed':'connected',hits,'of',list.length,'destinations.');
if(replay)console.log('Longest path',far,Math.round(longest),'m');
console.log('Outside this component');
for(const [d,places] of Object.entries(Object.groupBy(isolated,t=>t.d)))
  console.log(d,places.length,places.map(t=>t.id).join(' '));
if(failed.length){console.error('Failed',failed);process.exitCode=1;}
