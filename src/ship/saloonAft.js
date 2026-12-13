import {side,sides,centre,box,testRun} from './accommodation.js';
import {passenger} from './passenger.js';
import {clearJamb} from './shellRooms.js';

const source='Shipbuilder 1911 · Plate IV, Table VI and stateroom description';
const ft=.3048;

export function saloonAft(p,saloon){
  const six=p.enclosure('No. 6 hatch'),five=p.enclosure('No. 5 hatch');
  const stair=p.hole('aftSecond');
  const root=p.frame.station('O');
  const aft=six.a-2.43,a=six.a-.944,b=a+2.711;
  const c=b+.914,d=clearJamb(p,root+15.9*ft,'Aft tandem forward');
  const e=d+.954,f=clearJamb(p,stair.b+1.58,'Forward tandem forward');
  const g=f+.949;
  const u=six.b+.046,v=five.a-.046,t=centre(u,v);
  testRun('D','No. 5–6 transverse passage',u,v,5.315);
  testRun('D','Second saloon lobby',g,saloon.a,.827);
  for(const s of sides){
    const port=s===1,outer=side(s),inner=side(-s),key='d2-'+outer[0]+'-';
    const name='Second class · '+outer+' · ';
    const {outside,cabin,tandem}=passenger(p,s,2,source);
    const aux=(suffix,label,purpose,a,b,lo,hi,face,contents,mid)=>{
      const room=p.space(key+suffix,name+label,purpose,box(a,b,lo,hi,s),
        {source,finish:'tile',contents});
      p.door(room,face,mid??room.y,.712,true);
    };
    const second=port?6.684:6.951,first=port?4.114:4.375;
    const common=6.96,last=4.39;
    if(port)aux('inner1','Bath 1','bathroom',a,b,first,6.108,'aft',['bath','wash']);
    else cabin(key+'inner1',2,'inside 1',a,b,first,6.108,'fore');
    aux('bath','Bath 2','bathroom',a,b,6.108,8.004,'aft',['bath','wash']);
    outside(key+'wing1',4,'outside 1',a,b,8.004,'fore',s*9.369);
    for(const [group,[x,y,low,h,z]] of [[c,d,first,second,9.18],[e,f,last,common,9.437]].entries()){
      const w=(y-x)/3;
      for(let i=0;i<3;i++){
        const n=2+i+group*3;
        const face=i===0?'aft':i===1?inner:'fore';
        cabin(key+'inner'+n,2,'inside '+n,x+w*i,x+w*(i+1),low,h,face,
          i===1?x+w*1.28:s*(low+.62));
      }
      const middle=centre(x,y);
      const j1=clearJamb(p,x+w,'Tandem neck aft',s);
      const j2=clearJamb(p,y-w,'Tandem neck forward',s);
      const bay=i=>{
        const n=i+group*4;
        return {id:key+'wing'+n,n:n===2?2:4,label:'outside '+n};
      };
      tandem(x,j1,middle,h,z,'aft',bay(2),bay(3));
      tandem(middle,j2,y,h,z,'fore',bay(5),bay(4));
    }
    const h=saloon.low;
    outside(key+'wing11',4,'outside 11',g,saloon.x,saloon.high,'aft',s*(saloon.high+.778));
    cabin(key+'wing10',2,'outside 10',g,saloon.x,h,saloon.high,'aft',s*(h+.703));
    aux('linen','Linen','linen locker',g,saloon.a,last,h,'aft',['shelves']);
    const split=-.516;
    for(const [i,[a,b]] of [[u,t-.434],[t+.434,v]].entries()){
      const lo=port?split:-split;
      cabin(key+'centre'+(i+1),port?4:2,'between hatches '+(i+1),a,b,lo,Math.min(six.hi,five.hi),i?'aft':'fore',
        s*(lo+(port?2.315:1.29)));
    }
  }
  const link=(id,name,purpose,s,contents)=>{
    const r=p.space('d3-'+id,name,purpose,box(aft,six.a-.049,0,six.hi,s),
      {source,contents,finish:'lino'});
    p.door(r,'aft',s*.641,.716,true);
  };
  link('watch','Third-class watch room','watch room',1,['desk','cabinet']);
  link('surgeon','Third-class surgery','medical treatment room',-1,['berth','wash','cabinet']);
  return {a,b,c,d,e,f,g,aft};
}
