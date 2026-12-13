import {execFileSync} from 'node:child_process';
import {mkdirSync,readFileSync} from 'node:fs';
import {sections} from '../src/ship/wallM.js';
const {sources}=JSON.parse(readFileSync('data/evidence/plan-registration.json'));
mkdirSync('evidence/wall-m',{recursive:true});
for(const [key,s] of Object.entries(sections)){
  const [x,y,w,h]=s.window;
  execFileSync('ffmpeg',['-v','error','-i',sources[key==='profile'?'naraProfile':'plateIII'],
    '-vf','crop='+[w,h,x,y].join(':')+':exact=1','-frames:v','1','-y','evidence/wall-m/'+key+'.png'],{windowsHide:true});
}