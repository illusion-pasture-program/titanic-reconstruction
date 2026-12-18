import {height} from './structure.js';
import {Matrix4} from 'three';

// A deck-mounted apparatus follows the local slope as a rigid assembly.
// Use the same frame for instancing and for any room-side connections.
export const fittingBase=q=>q.z+(q.s?0:.007);
export function fittingPose(model,q){
  const m=new Matrix4().makeRotationZ(q.angle);
  if(q.parent==='gymnasium'&&q.kind!=='gymColumn'&&q.kind!=='gymPulley'){
    const grade=(height(model,q.d,q.b,q.y)-height(model,q.d,q.a,q.y))/(q.b-q.a);
    m.premultiply(new Matrix4().makeRotationY(-Math.atan(grade)));
  }
  return m.setPosition(q.x,q.y,fittingBase(q));
}
