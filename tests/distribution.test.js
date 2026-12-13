import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync,existsSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import config from '../vite.config.js';
import {releaseIdentity} from '../alignment/calibration-source.mjs';
import {deckSource} from '../alignment/deck-source.mjs';
import {fitSource} from '../alignment/stern-source.mjs';

const read=p=>JSON.parse(readFileSync(p));
const root=process.cwd();

test('Every published sheet and measurement plot is available and reproducible',()=>{
  for(const plan of Object.values(read('evidence/plans/index.json').plans)){
    assert.ok(existsSync('evidence/plans/'+plan.file),plan.file);
  }
  execFileSync(process.execPath,['tools/measurement-plots.mjs']);
});

test('A digest change invalidates each calibration association',()=>{
  for(const [unit,{accepted,compiled}] of Object.entries(read('data/evidence/scope-map.json'))){
    assert.match(accepted,/^[a-f0-9]{64}$/);
    assert.match(compiled,/^[a-f0-9]{64}$/);
    assert.equal(releaseIdentity(root,unit,compiled),accepted);
    const changed=(compiled[0]==='0'?'1':'0')+compiled.slice(1);
    assert.equal(releaseIdentity(root,unit,changed),changed);
  }
});

test('The review APIs resolve the accepted revisions and the four comparison proposals',async()=>{
  const routes=new Map();
  const prefix='/api/review-draft/';
  const use=(path,handler)=>{
    if(!path?.startsWith?.(prefix))return;
    assert.ok(!routes.has(path),path);
    routes.set(path,handler);
  };
  for(const plugin of config.plugins)await plugin.configureServer?.({middlewares:{use}});
  const drafts=new Set(['rudder-fit','aft-hatches','stern-tunnels','galley']);
  assert.equal(routes.size,27);
  for(const [path,handle] of routes){
    const id=path.slice(prefix.length);
    let response;
    await handle({method:'GET'},{
      writeHead:code=>assert.equal(code,200,id),end:s=>{response=JSON.parse(s);}
    });
    assert.equal(response.revision,234,id);
    if(drafts.has(id)){
      assert.equal(response.status,'draft',id);
      if(id==='rudder-fit')assert.equal(response.scope,fitSource(root).scope);
      continue;
    }
    const accepted=read('data/accepted/'+id+'.json');
    assert.equal(response.status,'approved',id);
    assert.equal(response.scope,accepted.applied?.scope??accepted.scope,id);
    assert.deepEqual(response.confirmed,accepted.confirmed,id);
    assert.equal(response.version,accepted.version,id);
    assert.equal(accepted.approval.scope,accepted.scope,id);
    assert.equal(accepted.approval.draftVersion+1,accepted.version,id);
  }
  assert.equal(deckSource(root).scope,read('data/accepted/deck-fit.json').scope);
});

