import centres from '../../data/evidence/mast-centres.json' with {type:'json'};
import {currentFrame} from '../../alignment/published-electric.mjs';
import {macroReceipt} from '../../alignment/profile-datum.mjs';
import {SHIP} from './shipDef.js';
import {LayoutConflict} from './relativeLayout.js';
import {region} from './paperRegions.js';
import {median} from './accommodation.js';

const ft=.3048;
const profile=macroReceipt.calibrated.profile;
const plate=macroReceipt.calibrated.profileIII;
// Native pixels. NARA, Plate III. The aft lower line through the
// entrance is B. Plate III uses its dashed floor line below the bulwark.
const heights={
  main:{nara:{tip:1000,B:2990,hounds:1927},plate:{tip:102,B:1986,hounds:986}},
  fore:{nara:{tip:1057,B:2975,hounds:1982,cage:2503},plate:{tip:102,B:1920,hounds:981,cage:1472}}
};
const ends=[-1,1];
export function mastAxes(m,frame=currentFrame){
  const marks=centres.marks.map(t=>region(m,t,frame));
  const poles={};
  for(const id of ['main','fore']){
    const legacy=SHIP.structures.masts;
    const {rake}=legacy;
    const checks=marks.filter(q=>q.id.startsWith(id+'-'));
    const base=median(checks.map(t=>t.x+rake*(frame.level(t.d,t.x)-frame.level('C',t.x))));
    const z0=frame.level('C',base);
    const station=z=>base-rake*(z-z0);
    let B=base;
    for(let i=0;i<5;i++)B=station(frame.level('B',B));
    const z=frame.level('B',B);
    const n=heights[id].nara,p=heights[id].plate;
    const rise=k=>[(n.B-n[k])/profile.scale,(p.B-p[k])/plate.scale];
    const top=z+median(rise('tip')),hounds=z+median(rise('hounds'));
    const r=.383,teak=15*ft,upper=top-teak;
    const radius=z=>z<upper?r-(r-.114)*(z-z0)/(upper-z0):.113-(z-upper)*.012;
    if(!(top>hounds&&hounds>z+15&&z-z0>2))throw new LayoutConflict(id+'mast','Z','Reversed mast levels');
    const readings=checks.map(t=>{
      const x=station(frame.level(t.d,t.x)),v=t.readings[0];
      return {id:t.id,x,axis:x-t.x,local:x-v.local[0],raw:x-v.raw[0],transverse:t.y};
    });
    const pole={id,base,B,z0,z,top,hounds,rake,station,radius,r,upper,readings,heights:rise('tip'),
      oldBase:legacy.at.find(t=>t.id===id+'mast').x,oldTop:legacy.topZ};
    if(id==='fore'){
      const floor=z+median(rise('cage')),x=station(floor)+.963;
      pole.cage={x,y:0,r:.736,floor,high:floor+1.352,levels:rise('cage'),
        inquiry:SHIP.draft+95*ft};
    }
    poles[id]=pole;
  }
  return poles;
}

export function standingRig(m){
  const {main,fore}=m.poles,sets=[],stays=[];
  const B=m.ship.floors.find(t=>t.d==='B').strips,C=m.ship.floors.find(t=>t.d==='C').strips[0];
  const corner=(d,x,y)=>{
    const strip=d==='C'?C:B.find(q=>q.a<=x&&q.b>=x);
    if(!strip||Math.abs(y)>strip.width(x))throw new LayoutConflict(d+'/mast stay',strip?'Y':'X','Stay ends outside hull');
    return [x,y,strip.z(x,y)];
  };
  const stay=(mast,tag,d,x,y,z)=>{
    const s=Math.sign(y);
    const foot=corner(d,x,y),head=[mast.station(z),s*mast.radius(z),z];
    const t={id:mast.id+'mast/'+tag+'/'+(s<0?'starboard':s>0?'port':'centre'),d,foot,head};
    stays.push(t);
    return t;
  };
  // Follow the crossbars, not the adjacent bare stays. Both the NARA
  // elevation and Plate III put the after ratlines abreast of the No. 5
  // crane. Holding them abaft the bridge step puts them across the crane
  // head in st0372. The fore set is at the break of the forecastle (311).
  const after=m.cargo.gear.find(q=>q.kind==='crane'&&q.n===5).x,fc=B.at(-1).a;
  for(const s of ends){
    for(const mast of [fore,main]){
      const at=mast===fore?fc-.81:after;
      const threads=ends.map((i,j)=>{
        const x=at+i*.581;
        const t=stay(mast,'shroud '+(j+1),'C',x,s*(C.width(x)-.414),mast.hounds);
        t.head[0]+=i*.135;
        return t;
      });
      sets.push({id:mast.id,s,threads,count:Math.round((mast.hounds-threads[0].foot[2]-1.134)/.327)});
      stay(mast,'topmast backstay','C',at-.863,s*(C.width(at-.863)-.5),mast.upper-.113);
    }
    for(const [j,x] of [B[2].b+.648,B[2].b+1.057].entries())
      stay(fore,'after stay '+(j+1),'C',x,s*(C.width(x)-.43),j?fore.top-13.56:fore.upper);
  }
  // A heavier diagonal rises from the B corner inside the ratlines
  // (st0297). It crosses the other stays in both st0257 and st0402.
  // On both profiles the short vertical line meets the mast below
  // the hounds. Read that distance down from the hounds, not from C.
  const landing=B.find(q=>q.name==='Bridge deck');
  const lower=main.hounds-median([(2370-1927)/profile.scale,(1376-986)/plate.scale]);
  if(lower<=main.z+12)throw new LayoutConflict('mainmast/lower stay','Z','No clear lower lead');
  for(const s of ends){
    const x=landing.a+.528;
    const q=stay(main,'lower stay','B',x,s*(landing.width(x)-.193),lower);
    q.lower=true;
  }
  const bow=B.at(-1).b;
  stay(fore,'headstay','B',bow-.421,0,fore.upper);
  stay(fore,'outer stay','B',bow-.627,0,fore.top-13.56);
  stay(fore,'inner stay','B',m.moorings.anchor.pivot-5.775,0,fore.hounds);
  stay(main,'aft stay','B',m.moorings.bridge.b+.973,0,main.upper);
  const bar=(pole,dir)=>[pole.station(pole.upper)+dir*7.814,0,pole.upper-.779];
  const endsOfAerial=[bar(main,1),bar(fore,-1)];
  const radio=m.houses.boat.ids.get('boat-marconi');
  const trunk=[radio.x,radio.y,m.ship.floors.find(t=>t.d==='boat').strips.find(q=>q.a<radio.x&&q.b>radio.x).z(radio.x,radio.y)+radio.rise];
  const base=[fore.B-.439,0,fore.z+1.837];
  const reach=14.78;
  const derrick={base,tip:[base[0]-reach,0,base[2]+11.491],head:[fore.station(fore.hounds-2.11),0,fore.hounds-2.11]};
  return {stays,sets,endsOfAerial,trunk,derrick};
}
