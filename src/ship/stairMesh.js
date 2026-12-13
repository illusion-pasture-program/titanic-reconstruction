import * as T from 'three';

// All meshes are authored in ship metres, Z up. The viewer remaps the
// same geometry into its render coordinates. No second set of stair sizes.
const v=p=>new T.Vector3(...p);
export function plate(points,z,base){
  const s=new T.Shape(points.map(([x,y])=>new T.Vector2(x,y)));
  return new T.ExtrudeGeometry(s,{depth:z-base,bevelEnabled:false}).translate(0,0,base);
}
export function pieces(r){
  return [{polygon:r.landing,z:r.z,base:r.z-.16},...r.flights.flatMap(f=>f.treads.map(t=>({...t,base:t.base-.09,flight:f})))];
}
export function rod(a,b,radius){
  const A=v(a),B=v(b),dir=B.clone().sub(A);
  const g=new T.CylinderGeometry(radius,radius,dir.length(),8);
  g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),dir.normalize()));
  return g.translate(...A.lerp(B,.5).toArray());
}
// Handrails are schematic. Follow the stair edges at the nosings and
// stop at the common landing so they never run across a walking route.
export function rails(r,draw){
  for(const f of r.flights){
    for(const side of (f.name==='Centre'&&r.v.width?[0,-1,8]:[0,-1])){
      let prev;
      f.treads.forEach((t,i)=>{
        const p=t.front.at(side)??[(t.front[0][0]+t.front.at(-1)[0])/2,0],q=[...p,t.z+.81];
        if(prev)draw(rod(prev,q,.032),f,false);
        if(i%2===0||i===f.count-1)draw(rod([...p,t.z-.04],q,.018),f,true);
        prev=q;
      });
    }
  }
}
export function uphill(f){
  const a=v([...f.start,f.lo]),b=v([...f.finish,f.hi]);
  const dir=b.clone().sub(a).normalize();
  const from=a.lerp(b,.12),to=v([...f.start,f.lo]).lerp(b,.87);
  from.z+=.39;to.z+=.39;
  const head=new T.ConeGeometry(.13,.36,14);
  head.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),dir));
  return [rod(from.toArray(),to.clone().addScaledVector(dir,-.17).toArray(),.033),head.translate(...to.toArray())];
}
