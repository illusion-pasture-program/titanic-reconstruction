// Optional offline import from the motion study. The player only needs the baked clip.
import {readFileSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';

const directory=process.argv[2];
assert(directory,'Usage: node tools/bake-dispatch.mjs path/to/motion-lab');
const file=name=>pathToFileURL(resolve(directory,name));
const {dispatch}=JSON.parse(readFileSync(file('assets/body.json')));
const {smooth,eyeMotion}=await import(file('eyes.js'));
const {take}=await import(file('hands.js'));
assert.equal(dispatch.length,210);
const tick=eyeMotion(1917),body=[],hand=[];
for(let i=0;i<420;i++){
  const t=i/60,check=t>1.22&&t<2.21||t>4.06&&t<5.41;
  const {blink,x,y,squeeze}=tick(1/60,check?{x:-.57,y:-.55}:{x:.1,y:0});
  if(i%2)continue;
  const f=i/2;
  // Chest axes and upper/lower arm vectors at 30Hz. Head aim is live.
  body.push([...dispatch[f].slice(0,18),...[blink,x,y,squeeze].map(a=>Math.round(a*1000))]);
  if(f%3)continue;
  // Twenty hand joints in tenths of a millimetre, interpolated at playback.
  const row=take('Rest',t%3.6);
  function blend(name,frame,a,b,c,d){
    const w=smooth(a,b,f)*(1-smooth(c,d,f));
    if(!w)return;
    const pose=take(name,Math.max(0,frame)/60);
    for(let j=0;j<60;j++)row[j]+=w*(pose[j]-row[j]);
  }
  blend('Halt',28+(f-27)*1.65,12,26,66,80);
  blend('Beckon',58+(f-99)*42/22,77,88,121,134);
  blend('Point',37+(f-146)*1.83,128,145,178,200);
  assert.equal(row.length,60);
  hand.push(row.map(a=>Math.round(a*10000)));
}
writeFileSync(new URL('../src/walk/dispatch.json',import.meta.url),JSON.stringify({body,hand})+'\n');
