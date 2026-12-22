import {thwarts,thwart,thwartDepth,boatPoint,spareOars} from './boats.js';
import {launchMinutes} from '../ship/evacuation.js';
import {LayoutConflict} from '../ship/relativeLayout.js';
import {ramp} from '../ship/services.js';

// A representative group visible on the cross benches. The boats' rated
// capacity includes other positions. No identity or exact manifest is implied.
export function seating(p){
  if(launchMinutes[p.id]==null)return [];
  const seats=[],sparse=p.id==='1',sign=p.side;
  const pack=spareOars(p);
  const code=p.id.charCodeAt(0)+17*p.id.length;
  for(const [row,t] of thwarts.entries()){
    const [a,b]=thwart(p,t);
    const width=Math.min(b[1]-a[1],Math.abs(a[0]-p.x)<pack.end+.54?2*pack.inside:Infinity);
    if(width<.49)throw new LayoutConflict(p.path+'/thwart '+row,'Y','No shoulder clearance');
    const end=row===0||row===thwarts.length-1;
    const rowing=t===0;
    const count=end?1:sparse||rowing?2:Math.min(4,Math.floor((width-.06)/.53));
    if(!count)throw new LayoutConflict(p.path+'/thwart '+row,'Y','No seat');
    const spacing=Math.min(.59,(width-.04)/count);
    for(let j=0;j<count;j++){
      const lateral=((count-1)/2-j)*sign*(rowing?Math.min(p.beam-1.34,width-.62):spacing);
      const seed=(code*131+row*23+j*71)%103;
      // Feet point into a clear space between thwarts. The two end
      // positions look back along the boat. Fill outboard seats first.
      const facing=row===0?0:Math.PI;
      const z=a[2]+thwartDepth/2;
      const seat={x:a[0],y:p.y+lateral,z,seed,row,j,
        facing,scale:rowing?1:end?.94:.90+.095*(seed%13)/12,
        kind:end||rowing?0:1+seed%6,delay:j*17+((row*3+code)%7)*2.2};
      if(rowing){
        const [x,y,h]=boatPoint(p,Math.sign(lateral),-.84/p.length,1);
        // Seated facing aft, so forward and port are both reversed.
        seat.lock={x:seat.x-x,y:seat.y-y,z:h+.06-z,water:p.z+.35*p.depth-z};
      }
      seats.push(seat);
    }
  }
  return seats;
}

// Seconds on the existing replay clock. Keep transient events stateless so
// stepping backwards or jumping from another part of the ship is repeatable.
export function musterAt(p,state,t){
  const release=launchMinutes[p.id]*60;
  if(!Number.isFinite(release)||!state.open)return;
  const remaining=release-t;
  if(remaining>450)return;
  const ready=p.kind==='cutter'||state.swing>=.999;
  // Leave time for the last occupant to settle before lowering begins.
  // C/D use the cutter stations only after the cutters have gone.
  const loading=ready?177-remaining:-1;
  const work=ramp((450-remaining)/6)*ramp((remaining+85)/6);
  const approach=ramp((remaining-440)/3.6)+ramp((-remaining-42)/3.6);
  return {remaining,loading,work,approach,lowering:state.lower>0&&!state.away};
}

export function behaviour(seat,t,loading,away,lower=0){
  const {seed,delay}=seat;
  const age=loading-delay;
  const attention=ramp((age-5)/4)*(1-ramp((age-20)/8));
  // Brief glances, pauses, lowering tension, and a look back toward the ship after release.
  const turn=Math.sin(seed*12.7+t*.31)*ramp((Math.sin(t*.43+seed)+.12)*2);
  const ship=ramp((loading-74)/12)*(1-ramp((loading-169)/15));
  const watch=ship*(seed%3!==1?1:0);
  const glance=seat.j%2===0?1:-1;
  const lowering=away>0?0:ramp(lower/.12);
  const jerk=lowering*Math.sin(t*2.7+seed*.7)*(1-lower*.25);
  const lookUp=(seed%2===0)?1:-.68; // half look up at the falls/deck, half peer down at the sea
  const back=ramp(away/4)*(1-.45*ramp((away-45)/60));
  const afloat=ramp(away/5);
  const swellRock=afloat*Math.sin(t*1.35+seed*.4)*.055+afloat*Math.sin(away*1.68)*.04*(1-ramp((away-90)/95));
  const settle=1-ramp(age/4);
  const lean=.044+.014*Math.sin(t*1.88+seed)+.24*settle+.047*(seed%4)
    +lowering*(.065+.035*jerk)+swellRock;
  const strain=Math.min(1,.35+.45*lowering+.3*afloat);
  return {visible:ramp(age/1.6),lean,strain,
    shoulders:.17*Math.sin(seed*1.37)+.14*watch+.06*turn+.18*back+.09*lowering*glance,
    yaw:.52*Math.sin(seed*16.4)+.47*turn+.42*glance*attention+.46*back+.42*watch+.32*lowering*glance,
    pitch:-.65*lean+.18*Math.sin(seed*1.73)+.07*Math.sin(seed+t*.71)-.24*back-.28*watch+.19*settle-.30*lowering*lookUp};
}


// At the end of a davit the short run from the passage may meet a stay,
// a light guard or the deck edge. Keep only the contiguous clear portion.
export function approachLength(nav,winch,side){
  if(!nav)return 0;
  let clear=-1;
  for(let i=0;i<=24;i++){
    const foot=nav.at(winch[0],winch[1]-side*(.49+.04*i),'boat');
    if(!foot||nav.reason(foot))break;
    clear=i*.04;
  }
  return clear;
}

// Blade entry and recovery around the gunwale. The existing sea track
// remains the motion authority. Ease off the stroke as drift takes over.
export function stroke(lock,away,phase){
  const ready=ramp((away-12)/3),pull=ready*(1-ramp((away-90)/95));
  const a=phase+away*1.68+.13*Math.sin(away*.91+phase);
  const sweep=.26*Math.sin(a)*pull;
  const tip=lock.water+.125-.263*pull*Math.cos(a);
  const vertical=(tip-lock.z)/3.17;
  return {ready,sweep,vertical,lean:.14-.185*Math.sin(a)*pull,
    span:Math.sign(lock.y)*Math.sqrt(1-sweep*sweep-vertical*vertical)};
}

// In a crowded boat some passengers sit low between the transverse
// benches. Keep the two rowing positions clear, even in a sparse boat.
export function embarkation(p,people){
  if(!people.length)return [];
  const pack=spareOars(p);
  const clear=(x,y)=>Math.min(y-p.y,Math.abs(x-p.x)<pack.end+.54?pack.inside:Infinity);
  const seats=seating(p).sort((a,b)=>Number(!!b.lock)-Number(!!a.lock)||a.delay-b.delay);
  // Fill the cross benches before using lower positions. In a packed
  // boat a narrower pitch leaves room for an extra passenger abreast.
  if(people.length>seats.length){
    const locks=seats.filter(q=>q.lock);
    const rows=seats.filter(q=>!q.lock&&q.j===0);
    seats.length=0;
    seats.push(...locks);
    if(p.kind!=='cutter')seats.push({...locks[0],lock:null,y:p.y,j:2,delay:49});
    for(const seat of rows){
      const half=clear(seat.x,thwart(p,thwarts[seat.row])[1][1]);
      const count=Math.max(1,Math.floor(2*(half-.04)/.45));
      const pitch=Math.min(.54,2*(half-.05)/count);
      for(let j=0;j<count;j++)seats.push({...seat,j,y:p.y+p.side*((count-1)/2-j)*pitch,delay:seat.delay+16*j});
    }
    seats.sort((a,b)=>Number(!!b.lock)-Number(!!a.lock)||a.delay-b.delay);
  }
  for(const row of [1,4,0,5,2,3]){
    if(seats.length>=people.length)break;
    const t=(thwarts[row]+thwarts[row+1])/2;
    const [x,y,z]=boatPoint(p,1,t,.56);
    const count=Math.floor(2*(clear(x,y)-.074)/.48);
    for(let j=0;j<count;j++){
      const lateral=p.side*((count-1)/2-j)*.48;
      seats.push({row:row+.5,x,y:p.y+lateral,z,j,facing:t<0?0:Math.PI,delay:15+8*j+row});
    }
  }
  // Keep the side decks clear even in a full boat. Lay out
  // alternating heights from the actual sections, retaining both locks.
  if(people.length>seats.length&&p.kind==='lifeboat'){
    seats.length=2;
    seats.push({...seats[0],lock:null,y:p.y,j:2,delay:49});
    const pitch=.462;
    for(let k=1;k<=9;k++)for(const side of [-1,1]){
      const t=side*k*.413*2/p.length;
      const [x,y,z]=boatPoint(p,1,t,.78);
      const count=Math.floor(clear(x,y)*2/pitch);
      for(let j=0;j<count;j++){
        const lateral=p.side*((count-1)/2-j)*pitch;
        seats.push({x,y:p.y+lateral,z:z-(k%2?.285:0),row:k*side/2,j,
          facing:side>0?Math.PI:0,delay:3+((k*17+j*7+side)%67)});
      }
    }
  }
  if(people.length>Math.min(p.seats,seats.length))
    throw new LayoutConflict(p.path+'/occupants','Y','Insufficient clear positions');
  return people.slice().sort((a,b)=>Number(!!b.oar)-Number(!!a.oar)).map((person,i)=>{
    const seat=seats[i];
    return {...seat,person,seed:person.id,kind:person.style,scale:person.scale,
      board:launchMinutes[p.id]*60-177+seat.delay};
  });
}
