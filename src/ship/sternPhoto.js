import {rudder} from './rudder.js';
// Native pixels in Harland & Wolff's launch photo (Davies-Garner, p. 41).
// Deliberately a silhouette test. No camera solution and no effect on the grids.
import {current,trial,ruler} from './sternStudy.js';
import {readings} from './sternReadings.js';
import {interpolate} from '../../alignment/profile-datum.mjs';

export const launch={
  post:[[1142,400],[1130,950]], widest:[1259,755],
  root:385,heel:963,
  // Exclude the two dark launch braces and stop above the obstructed tip.
  edge:[[1252,840],[1248,860],[1244,880],[1235,900],[1224,920],[1205,940]]
};

function post(v){
  const [[a,b],[c,d]]=launch.post;
  return a+(c-a)*(v-b)/(d-b);
}
function trace(d){
  return readings[d].blade.map(p=>ruler(d).read(p));
}
const curves={live:rudder.outline.slice(1,-1),before:current.slice(1,-1),approved:trial.slice(1,-1),
  plate:trace('profileIII'),manual:trace('book')};

// Match a single maximum width and the exposed height. No local correction
// and no fitting to the disputed edge. Keep each drawing's measured extent.
export function projectPhoto(key,{root=launch.root,heel=launch.heel,axis=0,reach=0,hinge=0}={}){
  const [u,v]=launch.widest;
  const points=key==='manual'&&hinge?curves.manual.map(([x,z])=>[x+hinge,z]):curves[key];
  const width=(u+reach-post(v)-axis)/Math.max(...points.map(([x])=>-x));
  const top=trial[0][1],bottom=trial.at(-1)[1];
  return points.map(([x,z])=>{
    const y=root+(top-z)*(heel-root)/(top-bottom);
    return [post(y)+axis-x*width,y];
  });
}

export function photoGaps(key,options){
  const knots=projectPhoto(key,options).map(([u,v])=>[v,u]);
  return launch.edge.flatMap(([u,v])=>v<knots[0][0]||v>knots.at(-1)[0]?[]:
    [{u,v,gap:interpolate(knots,v)-u}]);
}

export function meanGap(key,options){
  const points=photoGaps(key,options);
  return points.reduce((s,p)=>s+Math.abs(p.gap),0)/points.length;
}

export function sensitivity(){
  let total=0,manualCloser=0;
  for(const heel of [955,963,971])for(const root of [375,385,395])
    for(const axis of [0,8])for(const reach of [-2,0,2])for(const hinge of [0,.32]){
      const settings={root,heel,axis,reach,hinge};
      if(meanGap('manual',settings)<meanGap('approved',settings))manualCloser++;
      total++;
    }
  return {total,manualCloser};
}

// Alternative vertical placement. Use just the first and last light ribs,
// leaving the other three to check it. Dark launch braces are temporary.
export function ribCheck(){
  const manual=ruler('book');
  const zs=[545,683,823,960,1129].map(v=>manual.read([555,v])[1]);
  const photo=[555,630,707,781,872];
  const at=z=>photo[0]+(zs[0]-z)*(photo.at(-1)-photo[0])/(zs[0]-zs.at(-1));
  const options={root:at(trial[0][1]),heel:at(trial.at(-1)[1])};
  return {options,errors:zs.map((z,i)=>at(z)-photo[i]).slice(1,-1),
    live:meanGap('live',options),manual:meanGap('manual',options),approved:meanGap('approved',options)};
}
