import {gzipSync} from 'node:zlib';
import {writeFileSync} from 'node:fs';
import {compileWalk} from '../src/walk/assembly.js';
import {generateGrid,packGrid} from '../src/walk/routeGrid.js';
import spec from '../data/evidence/reconcile-spec.json' with {type:'json'};

const {nav}=await compileWalk(spec),gen=generateGrid(nav);
let previous,grid;
for(;;){
  const {value,done}=gen.next();
  if(done){grid=value;break;}
  if(value!==previous){previous=value;console.log(value,Math.round(performance.now()/1000));}
}
const out=packGrid(nav,grid);
console.log(out.count,'walkable points,',out.extra.length,'overlaps,',out.runs.length,'runs');
writeFileSync(new URL('../data/walk-grid.gz',import.meta.url),gzipSync(JSON.stringify(out),{level:9}));
