import {marconigram} from '../ship/marconigram.js';
import {height} from './structure.js';
import {group,printStock} from './periodCraft.js';
import {wirelessRoom} from './marconi.js';
import {cDeckRoom} from './cDeckRooms.js';

export function periodInteriors(model,palette,root){
  const rooms=[],wire=marconigram();
  for(const plan of Object.values(model.houses))for(const r of plan.rooms)if(r.period){
    const z=height(model,r.d,r.x,r.y)+.009;
    rooms.push({r,z,anim:[]});
  }
  function refresh(mode,cut,eye){
    let changed=false;
    for(const entry of rooms){
      const {r,z,anim}=entry;
      const visible=mode==='export'||(mode==='slice'?r.d===cut:
        Math.abs(eye.y-z)<6&&Math.hypot(eye.x-r.x,-eye.z-r.y)<24);
      if(!visible&&!entry.parent)continue;
      if(!entry.parent){
        printStock(palette);
        const g=entry.parent=group(root,r.displayName??r.name,r.a,r.y,z);
        if(r.d==='boat')wirelessRoom(g,palette,r,anim);
        else cDeckRoom(g,palette,r,anim,model);
        changed=true;
      }
      if(entry.parent.visible!==visible)changed=true;
      entry.parent.visible=visible;
      if(visible)for(const fn of anim)fn(wire);
    }
    return changed;
  }
  return {wire,refresh};
}
