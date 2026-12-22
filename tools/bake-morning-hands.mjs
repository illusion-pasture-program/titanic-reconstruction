// Run with node tools/bake-morning-hands.mjs [path to Handcraft checkout].
// Handcraft by Kevin Ngo. See docs/motion-notices/handcraft*.txt.
import {writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
process.chdir(resolve(process.argv[2]??'../TitanicMotionLab/refs/handcraft'));
const {player}=await import(pathToFileURL(resolve('tools/runtime.mjs')));
const right=player.actors.r;
const bank={};
for(const [id,frame] of Object.entries({Card:75,Pinch:76,Rest:62,Line:75})){
  player.apply(id,frame,'r');
  const root=right.hand.getWorldPosition(right.hand.position.clone());
  const inverse=right.hand.getWorldQuaternion(right.hand.quaternion.clone()).invert();
  bank[id]=right.tips.map(tip=>{
    const bones=[tip.parent.parent,tip.parent,tip];
    const points=bones.map(b=>b.getWorldPosition(root.clone()));
    points.push(tip.localToWorld(root.clone().set(tip.userData.lengthM,0,0)));
    return points.flatMap(p=>p.sub(root).applyQuaternion(inverse).toArray().map(x=>Math.round(x*10000)));
  });
}
writeFileSync(new URL('../src/walk/handcraftGrips.json',import.meta.url),JSON.stringify(bank,null,0)+'\n');
