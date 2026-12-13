import {box,centre} from './accommodation.js';
import {shellBox,toShell} from './shellRooms.js';
import {serviceRooms} from './middleService.js';

export function middleEngineers(p,w){
  const {bath,lav,wc}=serviceRooms(p,w,'f-');
  const {stair,t,j,door}=w;
  const {a:L,b:K,hi}=p.enclosure('engine casing'),rise=stair('office');
  const alley=hi+1.113;
  const add=(key,g,f,u,n,options={})=>{
    const id='f-'+key,r=t(id);
    const berths=n??r.roles??r.places;
    const cot={kind:'cot',inset:.069},single={kind:'berth',inset:.065};
    const contents=berths===1?[single,'wash','desk','wardrobe']:berths===2?[cot,'wash','desk','wardrobe']:[cot,single,'wash','cabinet'];
    const q=p.space(id,r.literal??r.name.replace(/^F /,''),'engineering staff accommodation',g.shape??g,
      {skin:'cream',finish:'lino',berths,contents,note:r.literal?'Partial reading on plan. Role and capacity provisional.':
        'Berthing arrangement inferred from the printed roles. Rank numbers are not room numbers.',...g.opt,...options});
    if(f)door(q,f,u,.714);
    return q;
  };
  for(const s of [1,-1]){
    const port=s===1,key='engineers-'+(port?'port':'starboard')+'-';
    const line=port?11.008:11.096;
    const stop=j(L+(port?2.556:1.526),s);
    const front=j(L+3.297,s);
    const a=port?j(L+.938,s):L;
    for(let i=0;i<3;i++){
      const y=line+.966*i;
      wc(key+'wc-'+(port?3-i:i+1),i===2?shellBox(p,s,a,stop,y):box(a,stop,y,y+.966,s),port?'aft':'fore',s*(y+.498));
    }
    if(port){
      lav(key+'lavatory',toShell(p,1,[[L,alley],[stop,alley],[stop,line],[a,line]]),'starboard',stop-.449);
      const end=j(rise.b-.154,1),e=j(t('f-engineers-port-third-dk-labelled-room').b,1);
      const y=rise.hi+.286,walk=rise.b+.727;
      bath(key+'aft-bathroom',box(walk,e,alley,y),'starboard');
      add('junior-second-engineer-quarters',shellBox(p,s,stop,end,y),'fore',y+.55);
      const dk=add('engineers-port-third-dk-labelled-room',toShell(p,s,[[end,y+1.101],[walk,y+1.101],[walk,y],[e,y]]),null,null,1);
      // This door is on the recessed return of the room.
      p.opening(dk,
        'X',y+1.101,centre(walk,end),.657,{status:'inferred',side:'starboard'});
    }else{
      const mid=L+1.857;
      bath(key+'bathroom',box(L,mid,alley,line,s),'port');
      lav(key+'lavatory',toShell(p,s,[[stop,line],[mid,line],[mid,alley],[front,alley]]),'port',mid+.623);
    }
  }
  // A tandem pair has two doors off a single lobby. Its inner
  // compartment borrows a short length of the shell between neighbours.
  const pair=(s,from,to,low,cut,face,i,k,ni,nk)=>{
    const aft=face==='aft',joint=j(aft?to-.83:from+.83,s);
    const inner=toShell(p,s,aft?[[joint,cut],[from,cut],[from,low],[to,low]]:
      [[from,low],[to,low],[to,cut],[joint,cut]]);
    add(i,inner,face,s*centre(low,cut),ni,{layout:box(from,to,low,cut,s)});
    add(k,shellBox(p,s,aft?from:joint,aft?joint:to,cut),face,s*(cut+1.343),nk);
  };
  const a=j(L+3.297,-1),b=j(t('f-junior-first-engineer-quarters').b,-1);
  const c=j(t('f-third-engineer-quarters').a,-1),d=j(t('f-three-junior-engineers-quarters').b,-1);
  const e=j(t('f-senior-second-engineer-quarters').b,-1);
  const f=j(Math.max(e+.719,t('f-two-assistant-third-engineers-quarters').a),-1);
  const line=11.164;
  pair(-1,a,b,alley,line,'fore','junior-first-engineer-quarters','second-engineer-quarters');
  pair(-1,c,d,alley,line,'aft','three-junior-engineers-quarters','third-engineer-quarters');
  pair(-1,d,e,alley,line,'fore','two-assistant-second-engineers-quarters','senior-second-engineer-quarters');
  const rear=f+.983,x=t('f-chief-engineer-lavatory').a;
  add('two-assistant-third-engineers-quarters',[[f,-alley],[x,-alley],[x,-line],[rear,-line],[rear,-13.203],[f,-13.203]],
    'aft',-10.182,2,{layout:box(f,x,-line,-alley)});
  const chief=add('chief-engineer-quarters',toShell(p,-1,[[f,13.203],[rear,13.203],[rear,line],[K,line]]),
    'aft',-13.603,1,{finish:'carpet',contents:['bed','desk','wardrobe','settee','wash','cabinet'],
      layout:box(rear,K,-13.886,-line),note:'Chief engineer’s cabin on the starboard side. The 1911 account also records a cabin telephone.'});
  lav('chief-engineer-lavatory',box(x,K,-line,-alley),'port',x+.465);
  const port=11.178;
  const g=j(t('f-engineers-port-third-dk-labelled-room').b,1),h=j(t('f-fourth-engineers-quarters').b,1);
  const i=j(t('f-engineers-port-two-assistant-upper-room').a,1),k=j(t('f-sixth-engineers-quarters').a,1),l=j(t('f-sixth-engineers-quarters').b,1);
  pair(1,g,h,alley,port,'fore','three-assistant-refrigerating-engineers-quarters','fourth-engineers-quarters',3);
  pair(1,i,k,alley,port,'aft','engineers-port-three-assistant-lower-room','engineers-port-two-assistant-upper-room',3,2);
  pair(1,k,l,alley,port,'fore','sixth-engineers-quarters','fifth-engineers-quarters');
  pair(1,j(l+.829,1),K,alley,10.492,'aft','engineers-port-two-assistant-el-labelled-room','engineers-port-two-dk-labelled-room',2,2);
  return {L,K,alley,chief};
}
