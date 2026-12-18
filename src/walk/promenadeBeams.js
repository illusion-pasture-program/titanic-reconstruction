import {carried,continuous,ceilingGrid} from './boxedBeams.js';

// H1731 (st0230) and st0281. The dark athwartship timbers are
// continuous here. The centre bead stops against each one. Lamps
// alternate between the left and right halves of successive members.
const cross=[[-.007,.093],[.013,.093],[.02,.086],[.028,.079,.8],
  [.034,.074],[.038,.071],[.113,.071],[.12,.064,.9]];
const centre=[[-.007,.079],[.009,.079],[.018,.067],[.025,.061,.78],
  [.033,.066],[.041,.067],[.046,.059],[.086,.059],[.094,.054]];
export function promenadeStations(r){
  const n=Math.round(r.w/1.175);
  return Array.from({length:n},(_,i)=>r.w*(i+.5)/n);
}

export function promenadeCeiling(up,r,at){
  const stations=promenadeStations(r);
  ceilingGrid(up,(u,v,z)=>at(r.a+v,r.lo+u,z),{
    length:r.h,width:r.w,longitudinals:stations,transverses:[.5*r.h],
    major:cross,minor:centre,key:'dark'
  });
  for(const j of [-1,1]){
    const v=r.y+j*(r.h/2-.056);
    const point=(x,d,z)=>at(r.a+x,v-j*d,z);
    continuous(up,'dark',point,r.w,stations,cross);
    // The small corner brace can be seen above the windows.
    for(const x of stations){
      const a=point(x,0,.263),c=point(x,.158,.118);
      up.beam('dark',a,c,.074,.034);
    }
  }
}

// H1733 and st0216. The centre girder carries a recessed field with
// regularly spaced stiles. Leave the rosettes and existing lattice
// on the window side. The inboard lining follows a curved salon bay.
const deep=[[-.006,.122],[.016,.122],[.024,.115,.8],[.032,.107],[.042,.096],
  [.061,.096],[.068,.101],[.074,.08,.83],[.178,.08],[.186,.098],[.196,.103],
  [.204,.098],[.214,.116,.77],[.223,.12],[.233,.111],[.245,.102],[.248,.098]];
const shallow=[[-.006,.084],[.021,.084],[.029,.071,.9],[.036,.066],
  [.044,.055],[.111,.055],[.117,.059],[.126,.067,.78],[.136,.066],[.148,.056]];

// H1733. Lamps alternate with unlit rosettes. Use a single pitch
// for the ribs, the trellis, the bosses and both socket rows.
export function parisBays(r){
  const count=Math.max(1,Math.round(r.w/1.39)),step=r.w/count;
  return Array.from({length:count},(_,i)=>{
    const x=r.a+i*step+.089,u=Math.min(r.b,x+step);
    return {x,u,centre:(x+u)/2,lit:count===1||i%2===1};
  });
}

export function parisGirder(up,r,at,stations){
  const y=r.parisien.beam;
  continuous(up,'white',(u,v,z)=>at(r.a+u,y+v,z),r.w,stations.map(x=>x-r.a),deep);
  const n=Math.round(r.w/.22);
  for(let i=0;i<n;i++){
    const x=r.a+r.w*(i+.5)/n;
    up.beam('white',at(x,y,.068),at(x,y,.184),.046,.187);
  }
}
export function parisRib(up,r,at,x,a,c){
  const y=r.parisien.beam;
  const draw=(l,h)=>carried(up,'white',(u,v,z)=>at(x-v,l+u,z),h-l,shallow,
    l===y?deep:[],h===y?deep:[]);
  if(a<y&&y<c){draw(a,y);draw(y,c);}
  else draw(a,c);
}
