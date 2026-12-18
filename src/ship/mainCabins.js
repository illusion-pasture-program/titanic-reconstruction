import {taperBedroom} from './suiteBedrooms.js';
import {box,centre} from './accommodation.js';
import {state} from './hotel.js';
import {shellBox,toShell} from './shellRooms.js';

const source='White Star Line · E deck, sheets 2 and 4';
function room(p,n,g,count,layout=null,extra={}){
  const aft=n>=45&&n<100;
  const beds=count===3?['bunk',aft?'sofaBerth':'bed']:count===2&&(n===1||n>=45&&n<100)?['bunk']:
    count===2?['bed',n===2?'bed':'berth']:count===4?['bunk','bunk']:['bed'];
  const small=[10,6,4,2].includes(n);
  const contents=[...beds.map((kind,i)=>({
    kind:small&&kind==='bed'?'berth':kind,side:i?'starboard':'port',fractions:[.5,0,1,.25,.75],
    inset:i?n===2?.32:.09:n===6?.25:n===4?.205:.09})),
    n===88?{kind:'wash',fixed:{turn:3,u:.21,v:.5}}:'wash','wardrobe',count===1?'settee':'cabinet'];
  return state(p,n,g.shape??g,count,{source,layout,contents,...g.opt,
    purpose:aft?'convertible stateroom':'first-class stateroom',
    note:aft?'Class assignment varies between plans. '+(count===3?'Third place shown as a sofa berth.':'Upper berth above the fixed lower.'):
    count===3?'Two beds and a Pullman upper.':'Berth symbols on the passenger plan.',...extra});
}

export function mainCabins(p,x){
  const a=x(-93),b=x(61);
  const aisle=k=>k<-47?8.34:k<13?6.99:7.143;
  const split=k=>k<-47?11.02:k<-13?9.86:k<13?10.04:k<44?10.16:9.755;
  // Adjacent inner cabins meet at the pair of narrow return lights.
  // Their sloping walls are also the two outer rooms' inner jambs.
  const aftDoors=[[-88,85],[-83,83],[-70,73],[-61,69],[-47,66],[-31,53],[-22,49],
    [-13,43],[-4,34],[5,30],[22,22],[31,18],[40,9],[49,5]];
  const foreDoors=[[-79,77],[-66,71],[-43,64],[-27,51],[-18,45],[-9,36],
    [0,32],[9,28],[17,24],[26,20],[35,16],[44,7],[53,3]];
  const entries=(i,j,edge,sign)=>{
    const face=sign>0?'aft':'fore';
    p.door(i,face,i.hi-.856,.711,true);
    p.door(j,face,-edge-1.39,.711,true);
  };
  for(const [sign,list] of [[1,aftDoors],[-1,foreDoors]])for(const [k,n] of list){
    const l=x(k),h=x(k+4),u=aisle(k),v=split(k);
    const left=sign>0,P=left?h:l,Q=left?l:h;
    const cut=x(left?k+3:k+1),elbow=x(left?k+2.56:k+1.44);
    const jog=[cut,v+(k<-47?1.31:1.98)],root=[elbow,v];
    const body=[[Q,u],[P,u]],shape=left?[jog,root,[Q,v],...body]:[...body.reverse(),[Q,v],root,jog];
    const end=toShell(p,-1,shape,Math.min(cut,P),Math.max(cut,P));
    const outside=toShell(p,-1,left?[[Q,v],root,jog]:[jog,root,[Q,v]],Math.min(cut,Q),Math.max(cut,Q));
    const i=room(p,n,end,3,box(l,h,u,v,-1));
    const j=room(p,n+1,outside,3);
    if(n===3||n===5)taperBedroom(j,sign>0?'aft':'fore');
    if(n===5)i.contents[0].fixed={side:'port',inset:.09,fraction:1};
    entries(i,j,v,sign);
  }
  // M falls on the aft end of E87's return. The stair occupies the
  // inboard part of that same frame. Preserve the approved landing.
  const stair=p.hole('service-s'),v=split(-93),end=x(-89),start=Math.max(x(-92),stair.b+.05);
  const bend=[x(-91.71),12.26],root=[x(-91.19),v];
  const aft=room(p,87,toShell(p,-1,[[a,-stair.lo+.05],[start,-stair.lo+.05],[start,aisle(-93)],
    [end,aisle(-93)],[end,v],root,bend],a,x(-92)),3,box(start,end,aisle(-93),v,-1));
  const endRoom=room(p,88,toShell(p,-1,[bend,root,[end,v]],x(-92),end),3);
  entries(aft,endRoom,v,-1);
  for(const [k,n] of [[-74,75],[-35,55],[58,1]]){
    const l=x(k),h=x(k+3),v=split(k);
    const i=room(p,n,box(l,h,aisle(k),v,-1),n===1?2:3);
    if(n===1)i.contents[0].fixed={side:'port',inset:.09,fraction:1};
    const j=room(p,n+1,shellBox(p,-1,l,h,v),n===1?2:3);
    entries(i,j,v,k>0?1:-1);
  }
  const single=room(p,68,shellBox(p,-1,x(-51),x(-48),9.64),3);
  p.door(single,'fore',-10.6,.711,true);
  function row(list,l,h,u,v,count){
    let a=l;
    for(const [j,n] of list.entries()){
      const b=l+(h-l)*(j+1)/list.length;
      const r=room(p,n,box(a,b,u,v,-1),count);
      p.door(r,'starboard',n===79||n<=15?a+.444:b-.444,.705,true);
      a=b;
    }
  }
  const t=p.enclosure('Turbine'),c=p.hole('Uptake 3'),q=p.hole('Uptake 2'),f=p.hole('Uptake 1');
  const lift=p.m.ship.spans.find(t=>t.from===p.d&&t.name==='bow elevator');
  const forward=Math.max(...lift.walls.flat().map(v=>v[0]));
  row([82,81,80,79],x(-86),x(-74),Math.max(3.22,-t.lo),6.989,2);
  row([63],x(-51),x(-48),-c.lo,5.71,2);
  row([62,61,60,59,58,57],c.a,c.b,-c.lo,5.71,2);
  row([48,47],x(-24),x(-18),3.17,5.71,2);
  row([42,41,40,39,38],q.a,x(5.52),3.19,5.76,1);
  row([27,26],x(12.57),forward,3.24,5.875,1);
  row([15,14,12,11],x(31.67),x(46.08),3.26,5.875,1);
  // Separate 200 series above the squash court stairs. No tie on
  // first-class numbering across the lobby at the door recess.
  const left=x(53.15),gap=x(57.43),end203=x(58.22);
  for(const [n,l,h,u,v,face] of [[202,left,gap,.4,3.04,'fore'],[203,left,gap,-2.46,.4,'fore'],
    [200,gap,b,0,3.04,'aft'],[201,end203,b,-3.09,0,'aft']]){
    const shape=n===200?[[gap,3.04],[gap,1.195],[end203,1.195],[end203,0],[b,0],[b,3.04]]:box(l,h,u,v);
    const r=room(p,n,shape,n%2?4:3,null,{purpose:'passenger stateroom · class uncertain',
      note:'Separate 200 series. The 1911 account limits first class to three occupants, while the later plan shows four places in E201 and E203. Assignment, threshold and exact recess depth remain uncertain.'});
    if(n===202)p.door(r,'fore',.807,.684,true);
    else if(n===200)p.opening(r,'X',1.195,centre(gap,end203),.666);
    else p.door(r,face,n===203?-1.941:-2.556,.724,true);
  }
  return {a,b,aisle,split,forward};
}
