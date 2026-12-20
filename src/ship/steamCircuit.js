import {exhaustHood} from './parsonsPlant.js';
// The Shipbuilder (1911) pp. 49–65, figs. 51–67 and plates VI–VIII.
// Physical sockets and routings are separate. The same ordered paths are
// used for the pipes, inspection overlay and direction of the tracers.
const inch=.0254;
export const medium={
  main:['Boiler steam','#f6ae51', 'lagging'],
  first:['First receiver','#e77c50','lagging'],
  second:['Second receiver','#e6c44d','lagging'],
  exhaust:['LP exhaust','#55c9e8','gunmetal'],
  turbine:['Turbine supply','#70e8ac','gunmetal'],
  bypass:['Direct to condenser','#f4c165','gunmetal'],
  condensate:['Condensate','#5ec5e0','copper'],
  filtered:['Filtered water','#6fc9a8','copper'],
  feed:['Boiler feed','#8dd998','gunmetal'],
  auxiliary:['Auxiliary steam','#d08262','lagging'],
  cooling:['Seawater','#8298f2','casting'],
  liquid:['Liquid CO₂','#ffb260','copper'],
  vapour:['CO₂ suction','#da9195','blackened'],
  brine:['Chilled brine','#89ccf5','machined'],
  returnBrine:['Brine return','#76e2c7','machined'],
  drains:['Drains','#ba8d62','copper'],
  oil:['Lubrication','#ffcd75','copper']
};
export function steamCircuit(d,plant){
  const {room:{banks,K,L},pumps,feedTanks,condensers,turbine:t}=d;
  const paths=[],sides=[];
  const [bank]=banks,z=bank.stations[0].bottom+.311;
  const heater=[K-1.01,0,z-1.594],surface=[K-.725,-6.495,z-3.46];
  for(const [side,e] of banks.entries()){
    const {s,stations:[aft,ip,hp,fwd]}=e,tag=s>0?'Port':'Starboard';
    function route(key,label,r,...points){
      paths.push({key,label:tag+' · '+label,r,points,s});
    }
    const ch=pumps.filter(q=>q.key==='changeover')[side],cond=condensers[side],ft=feedTanks[side];
    const by=key=>pumps.filter(q=>q.s===s&&q.key===key);
    const feeds=by('feed'),hot=by('hotwell'),filters=by('filter'),[well]=by('control');
    const comp=s*2.527,r=21.5*inch/2,ex=61*inch/2;
    const stop=[K-.823,comp,z],safety=[K+.55,comp,z-.12],split=[K-1.599,comp,z];
    const chest=[hp.valve[0],hp.valve[1],hp.bottom+1.27];
    const throttle=[hp.valve[0],s*3.322,z+.15];
    const joint=[ip.valve[0],s*6.93,z+1.018];
    const entry=[fwd.valve[0],comp,z+1.091],junction=[aft.valve[0],comp,entry[2]];
    const change=[ch.x,ch.y,t.z+5.981];
    const strainer=[ch.x,ch.y,t.z+3.259];
    const connection=[t.body.b+.107,s*1.37,t.z+.681];
    const condenser=[cond.x,cond.y,cond.base+7.342];
    const airPumps=d.reaction.airPumps.filter(q=>q.s===s).map(q=>q.point);
    const tank=[ft.x,ft.y,ft.base+1.423];
    const control=[well.x,well.y,well.base+.932];
    const stopRoot=[K+.07,comp,z];
    route('main','Emergency stop to main stop',r,safety,stopRoot,stop,split);
    route('main','Separator to HP throttle',r,split,[throttle[0],comp,z],throttle,[chest[0],chest[1],throttle[2]],chest);
    route('first','HP exhaust to IP piston valves',.344,[hp.x,hp.y,z+1.018],[hp.x,s*6.93,z+1.018],joint,[ip.valve[0],ip.y,z+1.018]);
    route('second','IP exhaust',.357,[ip.x,ip.y,z-.023],[ip.x,s*7.034,z-.023]);
    for(const q of [aft,fwd]){
      const direction=q===aft?'Aft':'Forward';
      const y=s*7.034,h=z-.023;
      route('second',direction+' LP receiver',.357,[ip.x,y,h],[q.valve[0],y,h],[q.valve[0],q.y,h]);
    }
    route('exhaust','Forward LP discharge',ex*.766,[fwd.valve[0],fwd.y,entry[2]],entry,junction);
    route('exhaust','Aft LP discharge',ex*.765,[aft.valve[0],aft.y,entry[2]],junction);
    route('exhaust','To changeover valve',ex,junction,[aft.x,comp,entry[2]],[L+.56,comp,change[2]+.311],[L,comp,change[2]+.252]);
    route('exhaust','Changeover inlet',ex,[L,comp,change[2]+.252],change);
    route('turbine','Strainer to admission',.561,change,strainer,[strainer[0]-.479,s*1.951,t.z+1.16],connection);
    // Already represented in metal by the expanding rectangular
    // ducts on the turbine. Only their centreline is needed for tracing.
    const duct=exhaustHood(t,cond).map(row=>row[0]);
    route('turbine','Expansion through blading',.34,connection,[t.body.b-.883,s*1.22,t.z+1.717],duct[0]);
    paths.at(-1).duct=true;
    route('turbine','Eduction to condenser',.516,...duct);
    paths.at(-1).duct=true;
    route('bypass','Manoeuvring bypass',ex,change,[ch.x-1.493,s*3.7,change[2]],
      [cond.b+.848,cond.y,change[2]],[cond.b,cond.y,condenser[2]-.438]);
    const returnTop=[tank[0],s*3.671,tank[2]+2.77];
    for(const [j,air] of airPumps.entries()){
      route('condensate','Dual air pump suction '+(j+1),.132,
        [air[0],cond.y,cond.base+2.37],[air[0],cond.y,cond.base+.629],[air[0],air[1],cond.base+.629],air);
      route('condensate','Air pump discharge '+(j+1),.095,air,[air[0],s*3.671,air[2]],
        [air[0],s*3.671,returnTop[2]],j?returnTop:[airPumps[1][0],s*3.671,returnTop[2]]);
    }
    route('condensate','Feed tank inlet',.118,returnTop,[tank[0],tank[1],returnTop[2]],tank);
    route('condensate','Gravity return to control tank',.093,[ft.x,ft.y,ft.base+.42],[ft.x,s*8.269,ft.base+.42],
      [ft.x,s*8.269,e.base+.141],[well.x,s*8.269,e.base+.141],[well.x,well.y,e.base+.141],control);
    const filterHead=[filters[0].x-1.516,s*9.616,well.base+1.433];
    const feedHead=[feeds[0].x,s*10.449,e.base+3.74];
    for(const [j,q] of hot.entries()){
      const end=[q.x,q.y,q.base+.56];
      route('condensate','Hotwell suction '+(j+1),.081,control,[q.x,well.y,q.base+.56],end);
      route('condensate','Hotwell delivery '+(j+1),.074,[q.x,q.y,q.base+.973],[q.x,s*(10.36+j*.226),q.base+.973],
        [q.x,s*(10.36+j*.226),feedHead[2]+.56],[filterHead[0]+j*.244,s*(10.36+j*.226),feedHead[2]+.56],
        [filterHead[0]+j*.244,filters[j].y,filterHead[2]],[filters[j].x,filters[j].y,filters[j].base+.875]);
      const f=filters[j];
      route('filtered','Filter outlet '+(j+1),.077,[f.x,f.y,f.base+.997],[f.x,f.y,surface[2]-.21],
        [surface[0],f.y,surface[2]-.21],surface);
    }
    // The suction taps land on a straight header. Preserve the last
    // tee when rounding the turn below the contact heater.
    const end=[K-.223,feedHead[1],feedHead[2]];
    route('feed','Contact heater downcomer',.108,heater,[end[0],end[1],heater[2]],end);
    route('feed','Feed suction header',.108,end,feedHead);
    const feedLine=[K-.195,s*10.821,e.base+2.91];
    for(const [j,q] of feeds.entries()){
      const end=[q.x,q.y,q.base+.567],hi=[q.x,q.y,q.base+1.11];
      const line=[q.x,feedHead[1],feedHead[2]];
      route('feed','Feed pump suction '+(j+1),.081,line,[q.x,feedHead[1],end[2]],end);
      const joint=[q.x,feedLine[1],feedLine[2]];
      route('feed','Feed pump delivery '+(j+1),.078,hi,[q.x,joint[1],hi[2]],joint);
      for(const branch of paths.slice(-2))branch.pair=q.pair;
    }
    route('feed','Pressure main',.115,[feeds[0].x,feedLine[1],feedLine[2]],feedLine);
    const seawater=d.circulating.filter(q=>s*q.y>0);
    for(const [j,q] of seawater.entries()){
      const end=[q.x-.73,q.y,q.base+.865],intake=[end[0],s*11.042,q.base+.15];
      const outlet=[cond.x+(j?1:-1)*(cond.w*.5+.142),cond.y+s*.477,cond.base+3.712];
      route('cooling','Sea inlet '+(j+1),29*inch/2,intake,end);
      const x=outlet[0]+(j?1:-1)*.576;
      route('cooling','Circulating pump '+(j+1),29*inch/2,end,[end[0],q.y,outlet[2]],[x,q.y,outlet[2]],[x,outlet[1],outlet[2]],outlet);
      // Symbolic route within the tube bundle, then back to the sea.
      const out=[cond.x+(j?1:-1)*cond.w*.293,cond.y+s*1.824,cond.base+5.821];
      route('cooling','Tube passages '+(j+1),.191,outlet,[cond.x,cond.y+s*.477,outlet[2]],
        [cond.x,cond.y+s*.477,out[2]],[out[0],cond.y+s*.477,out[2]],out);
      paths.at(-1).duct=true;
      route('cooling','Discharge at shell '+(j+1),.325,out,[out[0],s*12.6,out[2]]);
    }
    // Drains, lubricator distribution and cooling water on the standards.
    const drain=[e.a+.151,s*7.325,e.base+.296];
    route('drains','Drain collector',.066,[e.b-.174,drain[1],drain[2]],drain,[drain[0],drain[1],e.base]);
    const oilEnd=[e.a+.64,s*6.994,e.base+4.122];
    route('oil','Oil gallery',.028,[e.b-.382,oilEnd[1],oilEnd[2]],oilEnd);
    for(const q of e.stations){
      const h=[q.x,q.y+s*(q.r+.123),q.bottom+.224];
      route('drains',q.path+' drain',.039,h,[q.x,drain[1],h[2]],[q.x,drain[1],drain[2]]);
      for(const k of [-1,1]){
        const x=q.x+k*1.113;
        route('oil',q.path+' lubricator',.017,[x,oilEnd[1],oilEnd[2]],[x,q.y+s*.991,oilEnd[2]],
          [x,q.y+s*.991,q.z+.767],[x,q.y,q.z+.767],[x,q.y,q.z+.633]);
      }
    }
    sides.push({s,tag,stop,safety,split,throttle,entry,junction,change,strainer,connection,condenser,
      airPumps,tank,control,feedHead,feedLine,oilEnd,bank:e,hot,feeds,filters,well});
  }
  const [p,q]=sides;
  const main=(key,label,r,...points)=>paths.push({key,label,r,points,s:0});
  main('main','Cross connection',.213,p.stop,q.stop);
  main('filtered','Surface to contact heater',.158,surface,[heater[0],surface[1],heater[2]-.511],heater);
  const gen=d.sets.find(q=>q.y<0);
  const auxMain=[K-.587,-7.52,z-2.57];
  main('auxiliary','Dynamo exhaust to surface heater',.159,[gen.x,gen.y,gen.top+2.61],
    [gen.x,-7.52,gen.top+2.61],[L,-7.52,auxMain[2]],auxMain,surface);
  main('auxiliary','Auxiliary exhaust to contact heater',.113,[L+.279,-8.011,z-2.789],[heater[0],-8.011,z-2.789],heater);
  const device=key=>pumps.find(q=>q.key===key);
  const auxShell=device('auxCondenser'),cir=device('auxCooling'),air=device('auxAir');
  const ac=[auxShell.x,auxShell.y,auxShell.base+.993];
  const sea=[cir.x-.182,cir.y,cir.base+.403],drain=[air.x,air.y,air.base+.391];
  main('cooling','Auxiliary circulating pump',.133,[cir.x-.357,ac[1],cir.base+.042],sea,
    [sea[0],sea[1],ac[2]],[auxShell.a-.18,ac[1],ac[2]],[auxShell.a,ac[1],ac[2]]);
  main('cooling','Auxiliary water discharge',.139,[auxShell.b,ac[1],ac[2]],[auxShell.b+.203,ac[1],ac[2]],
    [auxShell.b+.203,ac[1],ac[2]+1.011],[auxShell.b+.203,ac[1]-.791,ac[2]+1.011]);
  main('condensate','Auxiliary air pump',.068,[ac[0]+.861,ac[1],ac[2]-.48],[air.x,ac[1],drain[2]],drain);
  main('condensate','Auxiliary hotwell discharge',.062,drain,[air.x,q.control[1],drain[2]],q.control);
  for(const k of [-1,1]){
    const x=ac[0]+k*auxShell.w*.31;
    main('auxiliary','Auxiliary condenser inlet '+k,.127,[x,-8.011,z-2.789],[x,ac[1],z-2.789],[x,ac[1],ac[2]+.857]);
  }
  // Manifolds follow the boiler bank centres. No. 1 normally supplies
  // auxiliaries. Divide each centre boiler across the two lines via a tee.
  for(const a of sides){
    const {s,safety,feedLine}=a;
    const boiler=plant.banks[0];
    const aux=[boiler.x,s*3.127,boiler.axis+3.276];
    const supply=[K-.751,s*11.285,boiler.axis+1.459];
    const start=[K+.68,s*6.541,boiler.axis+3.346];
    main('auxiliary',a.tag+' auxiliary main',.104,aux,start,[start[0],supply[1],supply[2]],supply,
      [a.hot[0].x,supply[1],supply[2]]);
    for(const r of [...a.hot,...a.feeds]){
      main('auxiliary',r.id+' steam branch',.043,[r.x,supply[1],supply[2]],[r.x,r.y,supply[2]],[r.x,r.y,r.base+2.614]);
      if(r.key==='feed')paths.at(-1).pair=r.pair;
    }
    const services=pumps.filter(r=>r.key==='auxiliary'&&r.y*s>0);
    const startX=a.hot[0].x;
    const branchY=s*8.124;
    main('auxiliary',a.tag+' auxiliary branch',.067,[startX,supply[1],supply[2]],[startX,branchY,supply[2]],
      [Math.min(...services.map(r=>r.x)),branchY,supply[2]]);
    for(const q of services){
      const h=supply[2],end=[q.x,q.y,q.base+1.809],u=Math.min(q.x,startX);
      main('auxiliary',q.id+' service',.043,[u,branchY,h],[q.x+.1,branchY,h-.147],
        [q.x,q.y,h-.147],end);
    }
    const circulators=d.circulating.filter(t=>t.y*s>0);
    const governed=circulators.map(q=>[q.x+.544,q.y,q.base+3.21]);
    const dual=a.airPumps.map(p=>[p[0]-.542,p[1],p[2]+1.689]);
    const lineZ=aux[2]-.92,y=s*9.4;
    main('auxiliary',a.tag+' pump main',.085,[startX,supply[1],supply[2]],[startX,y,lineZ],[L,y,lineZ]);
    main('auxiliary',a.tag+' turbine room steam main',.085,[L,y,lineZ],[Math.min(...dual.map(p=>p[0]))-.416,y,lineZ]);
    for(const [j,p] of [...governed,...dual].entries()){
      main('auxiliary',a.tag+(j<2?' circulating engine ':' air pump engine ')+(j%2+1),.057,
        [p[0],y,lineZ],[p[0],p[1],lineZ],p);
      const dx=j<2?.856:1.084;
      main('auxiliary',a.tag+' companion cylinder '+j,.055,p,[p[0]+dx,p[1],p[2]]);
    }
    if(s>0&&d.cold){
      const {units,pumps,returns,lo,z,b}=d.cold;
      const y=supply[1],h=supply[2],stop=[a.hot[0].x,y,h];
      // Steam, CO₂ and brine remain three distinct circuits. Header
      // ends at the bulkhead are the boundary to the provision rooms.
      main('auxiliary','Hall steam supply',.069,stop,[stop[0],y,z-.435],[units[0].cylinder[0],y,z-.435]);
      for(const {index:i,evaporator:v,compressor:c,cylinder:u} of units){
        const j=i+1,riser=c[0]+.106*i;
        if(i%2===0)main('auxiliary','Steam chest '+j,.046,[u[0],y,z-.435],[u[0],u[1],z-.435],[u[0],u[1],u[2]+.311]);
        main('liquid','Condenser coil '+j,.028,[c[0],c[1],c[2]-.435],[c[0],y+.57+i*.143,c[2]-.435],
          [riser,y+.57+i*.143,z-.716],[v[0]-.292,y+.57+i*.143,z-.716],[v[0]-.292,v[1],v[2]]);
        main('vapour','Compressor return '+j,.044,[v[0]+.32,v[1],v[2]+.273],
          [v[0]+.32,v[1],z-.927],[c[0],v[1],z-.927],[c[0],c[1],z-.927],c);
        main('returnBrine','Evaporator inlet '+j,.052,[v[0],lo+1.235,z+1.326],[v[0],v[1],v[2]+.452]);
        main('brine','Cooled brine '+j,.061,[v[0],v[1],v[2]-.185],[v[0],lo+1.681,z+.403]);
      }
      const [first,last]=[units[0].evaporator,units.at(-1).evaporator];
      main('returnBrine','Open return tank',.094,returns,[returns[0],lo+1.235,z+1.326]);
      for(const p of [first,last])main('returnBrine','Return manifold '+p[0],.082,
        [returns[0],lo+1.235,z+1.326],[p[0],lo+1.235,z+1.326]);
      main('brine','Suction header',.082,[first[0],lo+1.681,z+.403],[pumps[0][0]-.557,lo+1.681,z+.403]);
      const sy=lo+1.681;
      for(const k of [-1,1]){
        const yy=pumps.map(p=>p[1]).filter(v=>k*(v-sy)>0);
        if(yy.length)main('brine','Suction riser '+k,.082,[pumps[0][0]-.557,sy,z+.403],
          [pumps[0][0]-.557,k>0?Math.max(...yy):Math.min(...yy),z+.403]);
      }
      for(const [i,[x,v]] of pumps.entries()){
        main('brine','Interchangeable pump '+(i+1),.065,[x-.557,v,z+.403],
          [x,v,z+.403],[x,v,z+.872],[x+.474,v,z+.872],[x+.474,v,z+1.815],[L,v,z+1.815]);
      }
    }
    // Lead the ranges outside the uptake branches, above and outboard
    // of the feed line. Turn inboard again in the forward bunker as the
    // shell narrows to the four-boiler bank. The routes are inferred.
    const feedY=2*boiler.pitch+1.26,mainY=feedY+.39;
    const headerZ=boiler.axis+3.111;
    let hp=[boiler.x,s*mainY,headerZ],feed=feedLine;
    main('main',a.tag+' engine room return',.294,hp,
      [boiler.a+.34,hp[1],hp[2]],[boiler.a+.34,safety[1],hp[2]],safety);
    for(const bank of plant.banks){
      const x=bank.x,h=bank.axis+3.111;
      const y=s*(bank.count===4?bank.pitch*1.5+1.84:mainY);
      const conn=[x,y,h],fw=[x,s*feedY,bank.axis+2.54];
      main('feed',a.tag+' boiler supply '+bank.room,.106,feed,[feed[0],fw[1],fw[2]],fw);feed=fw;
      if(bank.room>1){
        const turn=hp[1]===y?[]:[[bank.space.a-1.83,y,h],[bank.space.a-1.83,hp[1],h]];
        main('main',a.tag+' steam range '+bank.room,.294-.027*(bank.room-2),conn,...turn,hp);
        hp=conn;
      }
      const row=bank.shells.filter(t=>s*t.y>=0).sort((a,b)=>Math.abs(b.y)-Math.abs(a.y));
      const innermost=row.at(-1);
      if(s>0||innermost.y!==0)main('feed',a.tag+' feed header '+bank.room,.073,fw,
        [x+.342,fw[1],fw[2]+.195],[x+.342,innermost.y,fw[2]+.195]);
      else main('feed',a.tag+' feed header '+bank.room,.073,fw,[x+.342,fw[1],fw[2]+.195],[x+.342,0,fw[2]+.195]);
      for(const t of row){
        const steam=[x,t.y,t.axis+t.radius+.263];
        const inlet=[x+.342,t.y,t.axis+t.radius-.017];
        if(t.y!==0||s>0)main('feed',t.id+' delivery',.059,
          [inlet[0],inlet[1],fw[2]+.195],inlet);
        const p=bank.room===1?aux:conn;
        // Tee each successive stop into the run toward the main.
        // The auxiliary pair remains inboard of the wing boilers.
        const next=row[row.indexOf(t)+(s*t.y>s*p[1]?1:-1)];
        const dest=next&&(t.y-p[1])*(next.y-p[1])>0?[x,next.y,p[2]]:p;
        const tap=[x,t.y,p[2]];
        const key=bank.room===1?'auxiliary':'main';
        if(t.y!==0||s>0)main(key,t.id+' stop',.111,steam,tap);
        main(key,t.id+' takeoff',.111,tap,dest);
      }
    }
  }
  return {paths,sides,heater,surface};
}

// Flow markers are qualitative. Turning gear, stopping, coasting and
// reversing through neutral are all distinct from admitting steam.
export function flowing(path,clock){
  const {key,s}=path;
  if(path.pair!=null)return clock.feed[path.pair].running;
  if(key==='feed'&&!clock.feed.some(p=>p.running))return false;
  if(!['main','first','second','exhaust','bypass','turbine'].includes(key))return true;
  if(key==='bypass'&&clock.change>=.99||key==='turbine'&&clock.change<=.01)return false;
  if(path.label==='Cross connection')return false;
  return clock.wings.some(w=>(!s||s===w.s)&&!w.tripped&&w.rpm*w.order>0&&!w.mesh&&!w.barring);
}
