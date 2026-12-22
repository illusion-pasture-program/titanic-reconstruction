// Seconds from first contact. Forward x from AP, starboard z in the
// level sea frame. See docs/ice-watch.md for evidence and assumptions.
export const speed=11.3,warning=-41,helmOrder=-37,extinction=860;
export const orders=[
  [-300,75,'Full ahead'],[-34,0,'Stop'],[-31,-75,'Full astern'],
  [128,0,'Stop'],[157,34,'Slow ahead'],[277,0,'Stop']
];
export const bellTimes=[warning,warning+.43,warning+.86];
export const voiceCues=[
  [warning+2.4,'Bridge','Telephone','What do you see?'],
  [warning+3.2,'Fleet','Telephone','Iceberg right ahead!'],
  [warning+4.6,'Bridge','Telephone','Thank you.'],
  [helmOrder,'Murdoch','Wheelhouse','Hard-a-starboard!'],
  [-22,'Sixth Officer','Bridge','The helm is hard astarboard, sir.'],
  [0,'Murdoch','Wheelhouse','Hard-a-port!']
];
const clamp=u=>Math.max(0,Math.min(1,u));
const ramp=u=>clamp(u)**2*(3-2*clamp(u));
export function telegraphAngle(t){
  let angle=0;
  for(let i=1;i<orders.length;i++){
    const [time,order]=orders[i];
    angle+=(orders[i-1][1]-order)*Math.PI/300*ramp((t-time)/.75);
  }
  return angle;
}
// Piecewise-linear rpm and exact signed angular integral. A bridge order
// precedes a response. Only the wing engines reverse and restart.
function shaft(keys){
  return t=>{
    let rpm=keys[0][1],turns=0;
    for(let i=1;i<keys.length;i++){
      const [a,v]=keys[i-1],[b,w]=keys[i];
      const dt=Math.min(t,b)-a;
      rpm=v+(w-v)*dt/(b-a);
      turns+=dt*(v+rpm)/120;
      if(t<=b)break;
    }
    return {rpm,turns};
  };
}
export const wings=shaft([[-300,75],[-8,75],[5.4,0],[12,0],[31,-36],[128,-36],[139,0],[160,0],[177,34],[277,34],[288,0]]);
export const turbine=shaft([[-300,165],[-8,165],[18.6,0]]);
// Positive blade trailing-edge angle to port. Wheel and steam steering
// engine take time to travel, and the ship continues turning after the order.
export function rudder(t){
  return 35*(ramp((t-helmOrder)/15)-2*ramp(t/24)+ramp((t-29)/15));
}
export function heading(t){
  if(t>=47)return 243.5;
  // Smooth build of yaw rate, then counterhelm. Integral of smoothstep
  // over 30 s plus 7 s at full rate gives 22.5 degrees at contact.
  const u=clamp((t-helmOrder)/30),v=clamp(t/15);
  const swing=30*u**3*(1-u/2)+Math.max(0,Math.min(t,0)+7)+15*v*(1-v/2);
  return 266-22.5*swing/22+22.5*7.5/22*ramp((t-15)/32);
}
const rad=Math.PI/180;
const dt=.125;
// Advance and drag through the water, independent of propeller revolutions.
// A low-order manoeuvring estimate, not a measured speed log.
const samples=[];
let way=speed,run=0;
for(let i=0;i<=1200/dt;i++){
  samples.push({way,run});
  const rpm=wings((i+.5)*dt).rpm;
  const drag=way*(.0027+.00092*Math.abs(way));
  const next=Math.max(0,way+dt*(.148*rpm*Math.abs(rpm)/5625-drag));
  run+=dt*.5*(way+next);way=next;
}
export function sailing(t){
  if(t<=0)return {way:speed,run:t*speed};
  const k=Math.floor(t/dt),a=samples[k],b=samples[k+1];
  if(!b){
    const last=samples.at(-1),s=Math.exp(-.0027*(t-1200));
    return {way:last.way*s,run:last.run+last.way*(1-s)/.0027};
  }
  const u=t/dt-k;
  return {way:a.way+(b.way-a.way)*u,run:a.run+(b.run-a.run)*u};
}
export const travel=t=>sailing(t).run;

// Integrate the track around a forward turning centre. The berg holds
// its inertial orientation. Only relative drift matters after the pass.
const pivot=222;
const states=new Map([[0,{x:254,z:33.5}]]);
for(const sign of [-1,1]){
  for(let i=0;i<60/dt;i++){
    const t=sign*i*dt,s=t+sign*dt;
    const angle=(heading(t)-heading(s))*rad,c=Math.cos(angle),sine=Math.sin(angle);
    const p=states.get(t),dx=travel(s)-travel(t);
    const m=(s+t)/2;
    // Initial starboard transfer while the hull is still making headway,
    // followed by outward set as the bow sheers off the contact.
    const lateral=sign*dt*(-.87*ramp((m+35)/14)*(1-ramp((m+14)/12))
      +1.72*ramp((m+2)/4)*(1-ramp((m-7)/10))
      +.55*ramp((m-.4)/1.1)*(1-ramp((m-5)/2)));
    const x=p.x-pivot-dx/2,z=p.z+lateral/2;
    states.set(s,{x:pivot+c*x-sine*z-dx/2,z:sine*x+c*z+lateral/2});
  }
}
export function bergAt(t){
  const k=Math.max(-60,Math.min(60,Math.floor(t/dt)*dt));
  const a=states.get(k),b=states.get(k+dt)??a,u=clamp((t-k)/dt);
  const free=t-Math.max(-60,Math.min(60,t));
  return {x:a.x+(b.x-a.x)*u-(free?travel(t)-travel(k):0)-.021*Math.max(0,free),
    z:a.z+(b.z-a.z)*u+.093*Math.max(0,free),yaw:(heading(t)-heading(0))*rad};
}
