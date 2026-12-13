import {box,centre,side} from './accommodation.js';
import {shellBox} from './shellRooms.js';

export function serviceRooms(p,w,prefix='f-aft-'){
  const add=(key,g,face,at,contents,options={})=>{
    const id=prefix+key,t=p.trace(id);
    const {name=t.name.replace(/^F (aft )?/,''),purpose=t.purpose.replaceAll('_',' '),span=.644,...opt}=options;
    const r=p.space(id,name,purpose,g.shape??g,{finish:'lino',contents,...g.opt,...opt});
    if(face)w.door(r,face,at,span);
    return r;
  };
  const bath=(k,g,f,u)=>add(k,g,f,u,['bath','wash'],{short:'Bath'});
  const lav=(k,g,f,u)=>add(k,g,f,u,['wash','wash','cabinet'],{short:'Lavatory',span:.712});
  const wc=(k,g,f,u)=>add(k,g,f,u,['wc'],{short:'WC',span:.593});
  return {add,bath,lav,wc};
}

export function middleService(p,w,aft){
  const {add,bath,lav,wc}=serviceRooms(p,w);
  const {O,N,L,splice,ahead,fore2,stop,t5,a5}=aft;
  const hatch=p.hole('No. 5 hatch');
  // WC doors open into the outer lavatory. Set the two baths back
  // enough for the cross-passage at O and for the standing hatch.
  const x=O+1.123,end=hatch.a-.797;
  const q=[[O,-1.975],[end,-1.975],[end,-1.024],[x,-1.024],[x,1.024],[end,1.024],[end,1.975],[O,1.975]];
  lav('no5-ladies-lavatory',q,'fore',1.492);
  for(const [s,suffix] of [[1,'upper'],[-1,'lower']]){
    bath('no5-bath-'+suffix,box(O,stop,1.975,3.054,s),'fore');
    wc('no5-wc-'+suffix,box(x,end,0,1.024,s),'aft');
  }
  add('assistant-steward-quarters',box(splice,ahead,-8.815,-6.624),'fore',-7.709,
    ['berth','wash','cabinet'],{berths:1,short:'Steward',note:'Assistant steward reading. Occupancy unconfirmed.'});
  const last=N-1.919;
  lav('gents-lavatory',[[fore2,-3.117],[N,-3.117],[N,.389],[last,.389],[last,3.201],[fore2,3.201]],
    'aft',-2.473);
  for(let i=0;i<3;i++){
    wc('gents-wc-0'+(3-i),box(last,N,.389+i*.9373,.389+(i+1)*.9373),'aft',.389+(i+.5)*.9373);
  }
  bath('gents-bath',box(fore2,N,-5.183,-3.117),'aft');
  bath('port-bath-recess',box(fore2+.883,N,4.648,6.973),'starboard');
  const c=N+1.824,e=N+3.415;
  lav('ladies-lavatory',box(N,c,-3.179,.352),'port',N+.488);
  for(let i=0;i<3;i++){
    wc('ladies-wc-0'+(i+1),box(c,e,-1.189-i*.995,-.194-i*.995),'aft');
  }
  bath('bath-core-bath-1',box(N,c,1.167,3.183),'port');
  bath('bath-core-bath-2',box(c,e,1.167,3.183),'port');
  const u=N+4.124,v=N+5.704,b=N+8.01;
  lav('middle-lavatory',box(v,b,-.803,3.177),'fore',1.416);
  for(let i=0;i<4;i++)wc('middle-wc-0'+(4-i),box(u,v,-.803+i*.995,.192+i*.995),'fore');
  add('middle-slop-cupboard',box(u,v+.611,-3.169,-.803),'starboard',v+.15,['sink','shelves']);
  add('middle-s-cell',box(v+.611,b,-3.169,-.803),'fore',-2.758,['shelves'],
    {purpose:'unidentified compartment',name:'S · by slop cupboard',note:'Only the S can be read. Shelving provisional.'});
  for(let i=0;i<3;i++)bath('bath-stack-0'+(3-i),box(b+.943,b+3.037,-3.16+i*2.106,-1.054+i*2.106),'aft');

  const turbine=p.enclosure('Turbine');
  for(const s of [1,-1]){
    const a=w.j(Math.max(w.t('f-aft-turbine-'+side(s)+'-linen').a,(s>0?t5:a5)+.8),s);
    const name='turbine-'+side(s)+'-',bathEnd=s>0?9.615:9.953,basin=s>0?10.534:10.926;
    const cut=w.j(centre(a,L),s);
    add(name+'linen',box(a,L,turbine.hi+.065,7.875,s),'aft',s*7.218,['shelves','shelves']);
    // Reserve the innermost strip for access to the baths. L is solid.
    const returnAt=L-.803;
    bath(name+'bath-1',box(a,centre(a,returnAt),7.875,bathEnd,s),side(s));
    bath(name+'bath-2',box(centre(a,returnAt),returnAt,7.875,bathEnd,s),side(s));
    lav(name+(s>0?'gents':'ladies')+'-lavatory',shellBox(p,s,a,cut,basin),side(-s),a+.626);
    const start=s>0?11.848:basin;
    if(s>0)add(name+'s-cell',box(cut,L,basin,start,s),side(-s),null,['shelves'],
      {purpose:'unidentified compartment',name:'S · turbine casing',note:'S label only. Fitting inferred.'});
    const n=s>0?2:3;
    for(let i=0;i<n;i++){
      const lo=start+i*1.025;
      wc(name+'wc-0'+(s>0?n-i:i+1),i===n-1?shellBox(p,s,cut,L,lo):box(cut,L,lo,lo+1.025,s),'aft',s*(lo+.492));
    }
  }
}
