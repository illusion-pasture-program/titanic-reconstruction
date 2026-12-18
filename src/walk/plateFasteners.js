// Button heads start on the exposed face of the plate. Use a shallow
// shoulder and a separate crown so grazing light picks out the edge.
export function snapHead(b,p,axis,r=.016,shade=1){
  const at=d=>p.map((v,i)=>v+d*r*axis[i]);
  b.rod('paint',at(-.04),at(.23),r,8,r*.94,.43*shade);
  b.rod('white',at(.23),at(.82),r*.94,8,r*.44,.82*shade,true,true);
}
