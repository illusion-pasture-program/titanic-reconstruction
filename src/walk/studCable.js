import {Vector3} from 'three';

// 1911, scan p0330. The 3 3/8 in refers to the iron, not the
// outside breadth. Stud, bends and pitch are inferred from st0405.
export const iron=3.375*.0254;
const step=4*iron;
export function studCable(batch,a,b,phase=0){
  const start=new Vector3(...a),axis=new Vector3(...b).sub(start);
  const length=axis.length(),n=Math.max(1,Math.round(length/step));
  axis.normalize();
  const vertical=Math.abs(axis.z)>.95;
  const across=new Vector3(...(vertical?[0,1,0]:[0,0,1])).cross(axis).normalize();
  const normal=axis.clone().cross(across);
  const pitch=length/n,radius=1.28*iron,straight=(pitch+iron)/2-radius;
  // At either end two links touch at one bar diameter. Include
  // the stud and close each return on a continuous swept section.
  const angle=i=>Math.PI*i/7;
  for(let i=0;i<n;i++){
    const side=(i+phase)%2?normal:across;
    const up=axis.clone().cross(side);
    const point=(x,y,z=0)=>start.clone().addScaledVector(axis,(i+.5)*pitch+x)
      .addScaledVector(side,y).addScaledVector(up,z).toArray();
    const sections=[];
    for(const s of [1,-1])for(let j=0;j<=7;j++){
      const c=Math.cos(angle(j))*s,h=Math.sin(angle(j))*s;
      sections.push(Array.from({length:8},(_,k)=>{
        const t=k*Math.PI/4,r=radius+iron*.5*Math.cos(t);
        return point(s*straight+h*r,c*r,iron*.5*Math.sin(t));
      }));
    }
    sections.forEach((v,j)=>batch.loft('iron',v,sections[(j+1)%sections.length]));
    batch.rod('gunmetal',point(0,-radius),point(0,radius),iron*.397,8);
  }
  return n;
}
