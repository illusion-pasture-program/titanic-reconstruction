import {execFileSync} from 'node:child_process';
import {mkdirSync,readFileSync} from 'node:fs';
import {windows} from '../src/review/structureRun.js';
const {sources}=JSON.parse(readFileSync('data/evidence/plan-registration.json'));
mkdirSync('evidence/structure-run',{recursive:true});
for(const [key,[source,x,y,w,h]] of Object.entries(windows)){
  execFileSync('ffmpeg',['-v','error','-i',sources[source],
    '-vf','crop='+[w,h,x,y].join(':')+':exact=1','-frames:v','1','-y','evidence/structure-run/'+key+'.png'],{windowsHide:true});
}