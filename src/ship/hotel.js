import {box,centre,hotelDoor,median,side,signed,stateroom} from './accommodation.js';
import {LayoutConflict} from './relativeLayout.js';

export const cabinId=(d,n)=>'cabin-'+d.toLowerCase()+'-'+n;
export const sides=[1,-1];
export const cap=s=>s===1?'Port':'Starboard';
export const mean=(...v)=>v.reduce((n,k)=>n+k,0)/v.length;
export const row=(s,...points)=>signed(points,s);
export const label=(p,n)=>p.trace(cabinId(p.d,n));
export const paired=(p,n,m=n-1)=>{
  const port=label(p,n),star=label(p,m);
  return {a:centre(port.a,star.a),b:centre(port.b,star.b),lo:centre(port.lo,-star.hi),hi:centre(port.hi,-star.lo)};
};
export function join(rows,omit=[]){
  for(let i=1;i<rows.length;i++)if(!omit.includes(i))
    rows[i-1].b=rows[i].a=centre(rows[i-1].b,rows[i].a);
  return rows;
}
export const fittings=n=>[...n===3?['bunk','bed']:n===2?['bed','bed']:['bed'],'wash','wardrobe','desk','settee'];
export const state=(p,n,shape,berths=1,opt={})=>stateroom(p,cabinId(p.d,n),shape,berths,{contents:fittings(berths),...opt});
export function outsideWindows(p,r,s,a=r.a,b=r.b,count=2,opt={}){
  const room=b-a;
  const width=Math.min(.72,(room-.33)/count-.18);
  if(width<.28)throw new LayoutConflict(r.id,'X','No space for windows');
  for(let i=0;i<count;i++)p.glass(r,side(s),a+room*(i+.5)/count,width,
    {glass:'glass',height:1.12,sill:.978,skin:'paint',outer:true,plain:true,...opt});
}
export function compartment(p,id,title,purpose,shape,face,opt={}){
  const r=p.space(id,title,purpose,shape,opt);
  if(face){
    const length=['aft','fore'].includes(face)?r.h:r.w;
    const width=Math.min(.71,length-.144);
    if(width<.5)throw new LayoutConflict(p.d+'/'+r.id,face==='aft'||face==='fore'?'Y':'X','Door too narrow');
    hotelDoor(p,r,face,null,width,false);
  }
  return r;
}

// A toilet bank shares a wall with the actual lavatory circulation.
// The lobby and cubicles have mutually exclusive footprints.
export function conveniences(p,{id,title,outer,cut,wc,num,face='fore',enter,at,symbol=false}){
  const {a,b,lo,hi}=outer;
  const seats=Array.from({length:num},(_,i)=>p.trace(wc+(i+1)));
  const bottom=seats.at(-1).lo,top=seats[0].hi,fore=face==='fore';
  const L=Math.abs(bottom-lo)<.18?lo:bottom,H=Math.abs(top-hi)<.18?hi:top;
  const pos=fore?b:a;
  const boundary=fore?a:b;
  const ring=[[pos,lo],[pos,hi]];
  if(H<hi)ring.push([boundary,hi],[boundary,H]);
  ring.push([cut,H],[cut,L]);
  if(L>lo)ring.push([boundary,L],[boundary,lo]);
  const lobby=p.space(id,title,'lavatory',ring,{finish:'tile',contents:['wash','wash']});
  p.door(lobby,enter,at,.752,symbol);
  for(const [i,t] of seats.entries()){
    const u=L+(H-L)*(num-1-i)/num,v=L+(H-L)*(num-i)/num;
    const shape=box(Math.min(boundary,cut),Math.max(boundary,cut),u,v);
    compartment(p,t.id,title+' · WC '+(i+1),'water closet',shape,face,{finish:'tile',short:'WC',contents:[{kind:'wc',side:fore?'aft':'fore',fractions:[.5]}]});
  }
  return lobby;
}
export function bathroomRow(p,prefix,n,a,b,h,face,name){
  const stack=Array.from({length:3},(_,i)=>p.trace(prefix+(n+i)));
  const inner=median(stack.slice(0,2).flatMap((t,i)=>i?[Math.abs(t.lo),Math.abs(t.hi)]:[t.lo]));
  for(const [i,t] of stack.entries()){
    const limits=[h,inner,-inner,-h];
    const r=compartment(p,t.id,name+' · bath '+(i+1),'bathroom',box(a,b,limits[i+1],limits[i]),face,
      {finish:'tile',short:'Bath',contents:[{kind:'bath',side:face==='aft'?'fore':'aft',fractions:[.5]}]});
  }
}
export function fixed(kind,side,fraction=.5,inset=.09){
  return {kind,fixed:{side,fraction,inset}};
}
