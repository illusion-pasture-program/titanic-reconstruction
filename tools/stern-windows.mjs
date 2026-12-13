// Copy the measured native scan windows at 1:1, without rectification.
import {execFileSync} from 'node:child_process';
import {readFileSync,mkdirSync} from 'node:fs';
import {windows} from '../src/ship/sternReadings.js';
const {sources}=JSON.parse(readFileSync('data/evidence/plan-registration.json'));
mkdirSync('evidence/stern',{recursive:true});
for(const [id,{source,origin:[x,y],size:[w,h]}] of Object.entries(windows)){
  execFileSync('ffmpeg',['-v','error','-i',sources[source],'-vf',`crop=${w}:${h}:${x}:${y}`,
    '-frames:v','1','-y','evidence/stern/'+id+'.png'],{windowsHide:true});
}
