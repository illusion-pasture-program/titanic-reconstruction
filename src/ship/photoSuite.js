// H&W H1728. Metric interpretation of the visible silhouettes, estimated
// with tools/fit-h1728.py. Origins are seat centres, positive Y forward
// on a chair. The side chairs share one section and differ only in pose.
export const chairs={
  side:{front:.194,back:.166,d:.218,h:.899,seat:.424,rake:.095,heel:.023,pad:.091,rail:.555},
  arm:{front:.169,back:.196,d:.176,h:.901,seat:.333,rake:.008,heel:-.022,pad:.094,rail:.516,arm:.675},
  far:{front:.2,back:.182,d:.19,h:.961,seat:.38,rake:.059,heel:.021,pad:.094,rail:.505}
};
export const ovalTop={a:.219,d:.282,z:.674,legs:[.093,.196],shelf:[.109,.209],base:.922,top:1.086};
export const bedRails={head:1.153,foot:1.047};

// H1729. The polished upper tray and lower shelf have different outlines.
export const silkTop={a:.257,d:.337,z:.683,shelf:.183};
// The bevel on the usual rectangular stand leaves a smaller flat
// playing surface. Both the solid and the reflection use this section.
export const standTop={a:.252,d:.3165,z:.7,thickness:.039};
export const lampTop=style=>style==='canopy'?silkTop:style==='garlands'?ovalTop:standTop;
export const testerHeight=2.118;
export const silkCentre=r=>[r.a+r.w*.408,(r.photoFit.inner+r.photoFit.outer)/2];
function ellipse(a,b){
  // Circumscribed, so the inspection envelope also covers the rim.
  const n=32,k=1/Math.cos(Math.PI/n);
  return Array.from({length:n},(_,i)=>[k*a*Math.cos(2*i*Math.PI/n),k*b*Math.sin(2*i*Math.PI/n)]);
}
export function tableEnvelope(){
  const {a,d,z,legs:[u,v]}=ovalTop;
  const x=u+.023,y=v+.023;
  const ring=ellipse(a,d);
  return {ring,layers:[{low:0,high:z-.052,ring:[[-x,-y],[x,-y],[x,y],[-x,y]]},{low:z-.052,high:1.09,ring}]};
}
export function chairEnvelope(key){
  const {front:f,back:b,d,h,seat,pad,rake}=chairs[key];
  const rear=[[-b-.026,-d-rake-.018],[0,-d-rake-.058],[b+.026,-d-rake-.018]];
  const back=[...rear,[b+.026,-d+.026],[-b-.026,-d+.026]];
  const front=[[f+.022,d+.022],[-f-.022,d+.022]];
  const ring=[...rear,...front];
  const split=seat+pad+.01;
  return {ring,layers:key==='arm'?[{low:0,high:h+.044,ring}]:
    [{low:0,high:split,ring},{low:split,high:h+.044,ring:back}]};
}

// Prototype bounds are centred on the seat, including the rearward
// projection of the bowed crest. Fitters use the tighter convex layers.
export function chairSize(key){
  const {ring,layers}=chairEnvelope(key);
  const span=i=>2*Math.max(...ring.map(p=>Math.abs(p[i])));
  return [span(0),span(1),Math.max(...layers.map(q=>q.high))];
}
