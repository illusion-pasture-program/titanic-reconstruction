import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';

// Carry only the listed content-equivalent calibration decisions forward.
// Changes to a source, measurement, parent or calibration invalidate its key.
export function releaseIdentity(root,unit,compiled){
  const file=join(root,'data/evidence/scope-map.json');
  const entry=JSON.parse(readFileSync(file,'utf8'))[unit];
  return entry?.compiled===compiled?entry.accepted:compiled;
}

export function reviewIdentity(root,unit,digest){
  const hash=createHash('sha256').update(digest);
  for(const file of ['data/accepted/macro.json','alignment/profile-datum.mjs',
    'data/accepted/deck-fit.json','alignment/deck-readings.mjs','alignment/deck-fit.mjs']){
    hash.update(readFileSync(join(root,file),'utf8').replace(/\r\n/g,'\n'));
  }
  return releaseIdentity(root,unit,hash.digest('hex'));
}
