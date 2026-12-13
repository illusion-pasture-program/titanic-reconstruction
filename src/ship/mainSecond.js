import {box,centre} from './accommodation.js';
import {shellBox,toShell} from './shellRooms.js';

export function mainSecond(p,s,aft){
  const {O,N,c,e,f,short,type,j,W,lab}=aft;
  const {t,wet,space,bunk}=s;
  const second=type(2,-1),third=type(3,1);
  const k=i=>'e-2s'+i,cap=n=>short('',n);
  const cabin=(i,n,a,b,u,v,face,at)=>second.cabin(k(i),n,lab(i),a,b,u,v,face,at,cap(n));
  const lid=(key,name,g,face,at)=>space(key,g,face,at,[],'stores entrance',{name,symbol:true});
  const h=4.599;
  const after=j(e.b+.137,1),entrance=W('3p12',1),shower=t('3p12').b;
  const fwd=t('3p13').a,end=t('3p13').b;
  const offset=7.453;
  third.cabin('e-3p11',4,lab(11),N,after,h,offset,'starboard',N+1.03,cap(4));
  third.cabin('e-3p12',6,lab(12),entrance,shower,h,offset,'fore',5.789,cap(6));
  third.cabin('e-3p13',6,lab(13),fwd,end,h,offset,'aft',5.789,cap(6));
  lid('entry','After stores entrance',shellBox(p,1,N,after,e.hi+.058),'fore',10.55);
  const edge=j(t('3gents').b,1);
  for(const [i,key,a,b,n] of [[0,'3ladies',entrance,j(shower,1),5],[1,'3gents',j(fwd,1),edge,7]]){
    const title=i?'Men':'Women';
    const w=j(i?b-1.635:a+1.635,1);
    const r=shellBox(p,1,i?a:w,i?w:b,offset);
    space(key,r,i?'aft':'fore',offset+.892,['wash','wash','wash'],'third-class lavatory',
      {name:title+' · third class',finish:'tile'});
    const l=i?w:a,u=i?b:w;
    const top=Math.min(...r.shape.slice(2).map(v=>v[1]))-.037;
    for(let z=0;z<n;z++){
      const start=offset+(top-offset)*z/n,stop=offset+(top-offset)*(z+1)/n;
      const g=z===n-1?shellBox(p,1,l,u,start):box(l,u,start,stop);
      wet(key+'-'+z,g,i?'aft':'fore',centre(start,stop),'wc',{name:title+' · WC '+(z+1)});
    }
  }
  const music=W('2s-pursers',-1),next=j(t('2s-pursers').b,-1);
  bunk('2s-music',5,shellBox(p,-1,O,music,6.93),'port',music-.576,{name:'Musicians · aft',symbol:true});
  space('2s-linen',box(O,O+1.346,4.285,6.93,-1),'port',O+.683,['shelves'],'linen room',{name:'Linen · aft'});
  // The inner tier has a one-frame extension reaching its own light.
  const nested=(num,a,b,base,split,face,n=4)=>{
    const aftDoor=face==='aft',neck=j(aftDoor?b-.912:a+.912,-1);
    const u=aftDoor?a:neck,v=aftDoor?neck:b;
    const edge=aftDoor?neck-.411:neck+.411;
    const jog=[neck,split+1.181],root=[edge,split];
    const g=toShell(p,-1,aftDoor?[jog,root,[a,split],[a,base],[b,base]]:
      [[a,base],[b,base],[b,split],root,jog],aftDoor?neck:a,aftDoor?b:neck);
    const l=toShell(p,-1,aftDoor?[[a,split],root,jog]:[jog,root,[b,split]],u,v);
    const inner=second.room(k(num),n,lab(num),g.shape,{...g.opt,layout:box(a,b,base,split,-1),...cap(n)});
    const clear=Math.min(...l.shape.slice(3).map(t=>Math.abs(t[1])));
    const outer=second.room(k(num+1),4,lab(num+1),l.shape,{...l.opt,...cap(4),
      layout:box(aftDoor?a:edge,aftDoor?edge:b,split,clear,-1)});
    p.door(inner,face,-base-.855,.711,true);
    p.door(outer,face,-split-1.221,.711,true);
  };
  bunk('2s-pursers',3,box(music,next,4.326,6.996,-1),'aft',-5.37,
    {name:'Purser’s clerks',symbol:true,purpose:'crew quarters'});
  nested(1,music,next,6.996,8.614,'fore',2);
  const l=W('2s3',-1),r=j(t('2s4').b,-1),q=W('2s7',-1);
  const base=4.505;
  const pair=(n,a,b,end,level=base)=>{
    const m=centre(a,b);
    cabin(n,2,a,m,level,end,'aft',-level-.485);
    cabin(n+1,2,m,b,level,end,'fore',-level-.485);
  };
  pair(3,l,r,6.862);
  nested(5,l,r,6.862,9.486,'fore');
  cabin(7,4,q,N,base,6.862,'aft',-5.676);
  nested(8,q,N,6.862,9.486,'aft');
  const exit=j(f.b+.152,-1),p2=j(t('2s11').b,-1),p3=W('2s14',-1);
  const p4=j(t('2s15').b,-1),p5=W('2s18',-1),p6=j(t('2s18').b,-1);
  lid('store-door','Stores entrance · inboard',box(N,exit,base,-f.hi,-1),'port',N+1.58);
  lid('store-door-side','Stores entrance · side',shellBox(p,-1,N,exit,-f.lo+.041),'fore',-10.59);
  for(const [i,a,b,face] of [[10,exit,p2,'fore'],[14,p3,p4,'aft']]){
    pair(i,a,b,7.726,h);
    nested(i+2,a,b,7.726,10.064,face);
  }
  nested(18,p5,p6,7.693,10.293,'fore');
  compartmentGroup(p,s,N,c);
  return {music,entrance};
}

function compartmentGroup(p,s,N,c){
  const {t,wet,space}=s;
  const step=c.hi;
  const aft=t('purser').a;
  for(const [key,name,l,h] of [['purser','Assistant purser',0,step],['purser2','Junior assistant purser',-step,0]])
    space(key,box(aft,N,l,h),'aft',centre(l,h),['berth','desk','wash'],'purser’s office and cabin',{name});
  for(const [k,title,a,b,face] of [['2ladies','Ladies',N,t('2ladies').b,'aft'],['2gents','Gentlemen',t('2gents').a,t('2gents').b,'fore']]){
    const wall=face==='aft'?b-1.721:a+1.721;
    const l=face==='aft'?a:wall,h=face==='aft'?wall:b;
    space(k,box(l,h,-1.349,step),'port',centre(l,h),['wash','wash'],'second-class lavatory',
      {name:title+' · second class',finish:'tile'});
    for(let j=0;j<5;j++){
      const u=-1.349+(step+1.349)*j/5,v=-1.349+(step+1.349)*(j+1)/5;
      wet(k+'-wc-'+j,box(face==='aft'?wall:a,face==='aft'?b:wall,u,v),face,centre(u,v),'wc',
        {name:title+' · WC '+(j+1)});
    }
    wet(k+'-bath',box(a,b,-step,-1.349),face==='aft'?'fore':'aft',-2.19,'bath',{name:title+' · bath'});
  }
  const a=t('2bath').a,b=t('2bath').b;
  p.reserve('e-2bath','Group subdivided into four bathrooms.');
  for(let i=0;i<4;i++){
    const u=-step+step*i/2;
    wet('aft-bath-'+i,box(a,b,u,u+step/2),'fore',u+.399,'bath',
      {name:'Second class · bath '+(i+1),contents:[{kind:'bath',side:'port'}]});
  }
}
