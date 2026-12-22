import {fittingBase} from './fittingPose.js';
import {between} from './outings.js';

const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
const bearing=(a,b)=>wrap(Math.atan2(b.y-a.y,b.x-a.x)-a.yaw);
const exclude=new Set(['fluted','pier','ironPost','buffet','hearth','books','sofa','writing']);

// Associate a chair with the table in front of it, even along the
// long refectory tables where the centre can be several places away.
function tableAt({seat,place:p},tables){
  const x=p.x+.67*Math.cos(p.yaw),y=p.y+.67*Math.sin(p.yaw);
  let best=.24,chosen;
  for(const t of tables){
    const c=Math.cos(t.angle),s=Math.sin(t.angle);
    const dx=Math.abs((x-t.x)*c+(y-t.y)*s)-t.length/2;
    const dy=Math.abs((y-t.y)*c-(x-t.x)*s)-t.breadth/2;
    const distance=Math.max(dx,dy);
    if(t.kind!==seat.kind&&distance<best){best=distance;chosen=t;}
  }
  return chosen;
}

export function tableParties(model,seats){
  const rooms=new Map(),groups=new Map();
  for(const slot of seats){
    const {place,seat,activity}=slot;
    let table=seat;
    if(activity!=='bench'){
      if(!rooms.has(seat.parent))rooms.set(seat.parent,model.houses[place.d].outfit.items.filter(
        t=>t.parent===seat.parent&&!exclude.has(t.kind)&&t.length>.44&&t.breadth>.44));
      table=tableAt(slot,rooms.get(seat.parent));
    }
    if(!table)continue;
    if(!groups.has(table))groups.set(table,[]);
    groups.get(table).push(slot);
  }
  for(const [table,group] of groups){
    const start=(table.x*3.17+table.y*5.51+113)%29;
    if(table.kind==='cards'&&table.parent==='c-library'&&group.length===4&&
      group.every(s=>!s.person.traits.child)){
      group.sort((a,b)=>a.place.yaw-b.place.yaw);
      // Match the four cards laid out on the baize in saloon.tables().
      for(const [i,slot] of group.entries()){
        const {x,y,z,yaw}=slot.place;
        const px=table.x+.139*Math.sign(x-table.x)-x;
        const py=table.y+.133*Math.sign(y-table.y)-y;
        slot.prop='cards';slot.activity='cards';
        slot.game={start,i,players:group.map(p=>bearing(slot.place,p.place)),
          x:(px*Math.cos(yaw)+py*Math.sin(yaw))/slot.scale,
          y:(py*Math.cos(yaw)-px*Math.sin(yaw))/slot.scale,
          z:(fittingBase(table)+.777-z)/slot.scale};
      }
      continue;
    }
    for(const a of group){
      if(a.partner||a.prop==='book')continue;
      let best=Infinity,b;
      for(const other of group){
        if(other===a||other.partner||other.prop==='book')continue;
        const p=a.place,q=other.place;
        const dist=Math.hypot(p.x-q.x,p.y-q.y);
        const turn=Math.max(Math.abs(bearing(p,q)),Math.abs(bearing(q,p)));
        if(dist>2.18||turn>1.78)continue;
        const same=a.person.ticket&&a.person.ticket===other.person.ticket;
        const cost=dist+turn*.76-(same?1.1:0);
        if(cost<best){best=cost;b=other;}
      }
      if(!b)continue;
      const phase=start+a.person.id*.73;
      for(const [who,other] of [[a,b],[b,a]]){
        who.partner={id:other.person.id,phase,first:who===a,
          yaw:bearing(who.place,other.place),height:(who.scale-other.scale)*.63};
      }
    }
  }
}

// Use one conversation clock per pair. Glances anticipate the start of
// a reply, and the listener nods after a phrase rather than in unison.
export function conversation({partner},t){
  if(!partner)return;
  const {first,phase,yaw,height}=partner;
  const time=(t+phase)%25.7;
  const turn=between(time,first?1.1:1.75,first?11.8:12.6,1.25)+between(time,16,20.4);
  const a=between(time,2,5.9,.49)+between(time,9.9,11.1,.39);
  const b=between(time,6.2,9.45,.46)+between(time,16.5,19.33,.54);
  const nod=between(time,first?8.2:4.9,first?9.54:6.04,.39);
  return {turn,yaw:Math.max(-1.06,Math.min(1.06,yaw))*turn,
    pitch:height*turn+.113*nod*Math.sin(8.6*time),talk:first?a:b,nod};
}
