import {execFileSync} from 'node:child_process';
import {mkdirSync,readFileSync} from 'node:fs';
import {edgeWindows as windows} from '../src/review/fEdges.js';
const {sources}=JSON.parse(readFileSync('data/evidence/plan-registration.json'));
mkdirSync('evidence/f-edges',{recursive:true});
for(const [key,[source,x,y,w,h]] of Object.entries(windows)){
  execFileSync('ffmpeg',['-v','error','-i',sources[source],
    '-vf','crop='+[w,h,x,y].join(':')+':exact=1','-frames:v','1','-y','evidence/f-edges/'+key+'.png'],{windowsHide:true});
}