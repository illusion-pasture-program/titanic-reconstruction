import {upperTriple} from './suiteBedrooms.js';
import {centre,side,median,box,hotelDoor,testRun} from './accommodation.js';
import {sides,cap,compartment,paired,join,label,state,row,mean} from './hotel.js';
import {shellBox,toShell} from './shellRooms.js';
import {PROFILE} from './hull.js';

// The aft three pairs of baths interlock. NARA shows the diagonal and
// separate WC boxes. The White Star Line 1912 plan shows which adjoining
// room enters which bathroom. The two sides number the same cells in
// opposite order. Keep those observation identities in the result.
function pairedBaths(p,s,a,b,aisle,index){
  const key='c-aft-'+side(s)+'-outside-block-'+(s>0?'c98-through-c86':'c91-through-c79')+'-vicinity-observed-';
  const nth=2*index+(s>0?1:2),other=2*index+(s>0?2:1);
  const aft=index!==1;
  const q=p.trace(key+'wc-'+nth),t=p.trace(key+'wc-'+other);
  const y0=Math.max(Math.abs(t.lo),Math.abs(t.hi)),y1=Math.min(Math.abs(q.lo),Math.abs(q.hi));
  const u=a+mean(t.w,q.w),v=b-mean(t.w,q.w);
  const outer=side(s),inner=side(-s);
  const title=cap(s)+' private ';
  const wc={short:'WC',finish:'tile',contents:[{kind:'wc',side:outer,fractions:[.5]}]};
  const o=shellBox(p,s,aft?a:v,aft?u:b,y1);
  compartment(p,q.id,title+'WC '+nth,'water closet',o.shape,inner,{...o.opt,...wc,upperLights:1});
  compartment(p,t.id,title+'WC '+other,'water closet',box(aft?v:a,aft?b:u,aisle,y0,s),outer,
    {...wc,contents:[{kind:'wc',side:inner,fractions:[.5]}]});
  const wash=toShell(p,s,aft?[[u,y1],[v,y0],[b,y0]]:[[a,y0],[u,y0],[v,y1]]);
  const bath=(n,shape,opt,out)=>{
    const r=p.space(key+'bath-'+n,title+'bath '+n,'private bathroom',shape,{
      finish:'tile',contents:[{kind:'bath',side:out?outer:inner,fractions:[.5,0,1],inset:.16}],...opt});
    p.door(r,(aft===out)?'fore':'aft',s*(out?y0+.78:y1-.76),.704,true);
  };
  bath(nth,wash.shape,{...wash.opt,upperLights:1},true);
  bath(other,aft?row(s,[a,aisle],[v,aisle],[v,y0],[u,y1],[a,y1]):
    row(s,[u,aisle],[b,aisle],[b,y1],[v,y1],[u,y0]),{},false);
}

function suiteBaths(p,s,a,b,aisle,i){
  const key='c-'+side(s)+'-outside-',name=cap(s)+' suite ';
  const wr=key+'modules-observed-wr-rm-';
  const kit=key+'wardrobe-bath-modules-observed-';
  const bath=p.trace(kit+'bath-'+i),wc=p.trace(kit+'wc-'+i);
  const half=centre(a,b),left=bath.x<wc.x;
  const edge=Math.max(...[1,2].map(j=>{const r=p.trace(wr+(2*i-2+j));return Math.max(Math.abs(r.lo),Math.abs(r.hi));}));
  const wash=Math.max(edge+.91,Math.min(Math.abs(bath.lo),Math.abs(bath.hi)));
  const seat=Math.min(Math.abs(wc.lo),Math.abs(wc.hi));
  const cut=left?Math.max(a+1.824,b-wc.w):Math.min(b-1.824,a+wc.w);
  for(const [j,[x,y]] of [[a,half],[half,b]].entries()){
    const id=2*i-1+j;
    compartment(p,wr+id,name+'wardrobe '+id,'wardrobe room',box(x,y,aisle,edge,s),
      j?'fore':'aft',{short:'Wardrobe',contents:[{kind:'wardrobe',side:side(-s)}]});
  }
  const shape=shellBox(p,s,left?a:cut,left?cut:b,wash);
  const r=p.space(bath.id,name+'bath '+i,'private bathroom',shape.shape,{...shape.opt,upperLights:1,
    short:'Bath',finish:'tile',contents:[{kind:'bath',side:side(s),fractions:[.5]}]});
  p.door(r,side(-s),r.x,.72,true);
  const loo=shellBox(p,s,left?cut:a,left?b:cut,seat);
  compartment(p,wc.id,name+'WC '+i,'water closet',loo.shape,side(-s),{...loo.opt,upperLights:1,
    short:'WC',finish:'tile',contents:[{kind:'wc',side:side(s),fractions:[.5]}]});
  p.space('c-'+side(s)+'-suite-way-'+i,name+'lobby '+i,'connecting passage',box(a,b,edge,wash,s),
    {noWalls:true,finish:'carpet'});
  return s*centre(edge,wash);
}

function aftSuites(p){
  const surgery='c-aft-surgery-beside-c93';
  const rear=label(p,102),aft=p.trace(surgery);
  const cabin=n=>n===102?{a:centre(rear.a,aft.a),b:centre(rear.b,aft.b)}:paired(p,n,n-7);
  const groups=[[102,100,98],[96,94,92],[90,88],[86,84,82],[80,78,76],[74,72,70],[68,66],[64,62]];
  const limits=groups.map(set=>join(set.map(cabin)));
  const aisle=median(groups.flat().map(n=>n===102?rear.lo:paired(p,n,n-7).lo));
  for(const s of sides){
    const links=new Map();
    const out=side(s),inner=side(-s);
    for(const [i,set] of groups.entries()){
      const coords=limits[i];
      if(i){
        const a=limits[i-1].at(-1).b,b=coords[0].a;
        testRun('C','sanitary suite '+i,a,b,2.36);
        if(i<=3)pairedBaths(p,s,a,b,aisle,i-1);
        else{
          const y=suiteBaths(p,s,a,b,aisle,i-3);
          const prev=groups[i-1].at(-1)-(s<0?7:0);
          p.door(p.ids.get('cabin-c-'+prev),'fore',y,.694,true);
          links.set(i,y);
        }
      }
      for(const [j,num] of set.entries()){
        const n=num-(s<0?7:0),{a,b}=coords[j];
        if(n===95){
          const q=shellBox(p,s,a,b,-aft.hi);
          const r=p.space(surgery,'Surgery','medical surgery',q.shape,{...q.opt,upperLights:2,finish:'lino',
            contents:['desk','wash','cabinet','shelves','armchair']});
          p.door(r,inner,a+.84,.81,true);
          continue;
        }
        const q=shellBox(p,s,a,b,aisle);
        let r;
        const entry=([102,98,92,88,84,82,78,76,70,66].includes(num)?-.61:.61);
        if(num===62){
          r=state(p,n,q.shape,0,{...q.opt,upperLights:2,skin:'walnut',purpose:'private sitting room',
            name:'C-'+n+' · Sitting room',contents:[],view:[.33,s===1?.105:.895,s*1.326,-.22],
            note:'White Star Line 1912 shows a round table with four chairs and a settee. Layout approximate.'});
          p.door(r,'aft',s*(aisle+2.38),.86,true);
        }else{
          // Outer singles are marked 1 and 3 in the brochure. The count
          // two on NARA takes priority over treating those as three berths.
          const contents=[{kind:'bedstead',fixed:{side:inner,fraction:entry<0?0:1}},
            {kind:'bed',fixed:{side:out,fraction:.5,inset:.226}},'wash','wardrobe','desk','settee'];
          r=state(p,n,q.shape,2,{...q.opt,upperLights:2,contents,
            note:'White Star Line 1912 specifies a four-foot bedstead. Second berth against the hull. Placement inferred.'});
        }
        if(num===62)p.door(r,inner,r.a+1.126,.78,true);
        else hotelDoor(p,r,inner,entry);
        if(links.has(i)&&j===0)p.door(r,'aft',links.get(i),.694,true);
      }
    }
  }
  return {a:limits[0][0].a,b:limits.at(-1).at(-1).b,aisle};
}

// Port has paired rooms around a narrow return opposite the Enquiry
// Office and the Purser. The missing wall between rooms in the earlier
// trace is resolved by the furnished plan.
function entrance(p,{b:start,aisle}){
  const enquiry=p.trace('c-enquiry-office'),purser=p.trace('c-purser-s-office');
  const k=centre(enquiry.b,purser.a),edge=mean(-enquiry.hi,-purser.hi);
  for(const [i,t] of [enquiry,purser].entries()){
    const q=shellBox(p,-1,i?k:start,i?purser.b:k,edge);
    const r=p.space(t.id,i?'Purser’s office':'Enquiry office',i?'purser and passenger accounts':'passenger enquiries',q.shape,
      {...q.opt,upperLights:2,skin:'oak',contents:['desk','cabinet','shelves','armchair',...(i?[]:['desk'])]});
    p.door(r,'port',r.b-.693,.799);
    p.glass(r,'port',r.a+.84,.975,{glass:'glass',sill:1.064,height:.91});
  }
  for(const n of [46,42]){
    const next=label(p,n),inb=label(p,n-2),a=n===46?start:inb.a,b=centre(next.b,inb.b);
    const q=shellBox(p,1,next.a,b,next.lo);
    const outer=state(p,n,q.shape,1,{...q.opt,upperLights:1});
    p.door(outer,'fore',next.lo+.72,.688,true);
    const arm=toShell(p,1,[[a,aisle],[b,aisle],[b,next.lo],[next.a,next.lo]],a,next.a);
    const inner=state(p,n-2,arm.shape,1,{...arm.opt,upperLights:1,layout:box(a,b,aisle,next.lo)});
    p.door(inner,'fore',aisle+.81,.73,true);
  }
}

function forward(p){
  const limits=[[38,39],[32,33],[26,27],[20,21],[14,15]].map(([n,k])=>{
    const outer=paired(p,n,k),other=paired(p,n-2,k===15?11:k-2),third=paired(p,n-4,n===14?9:k-4);
    testRun('C','return C-'+(n-4),third.a,other.a,.46);
    return {n,k,a:outer.a,b:centre(outer.b,third.a),c:other.a,e:centre(third.b,other.b),
      tier:mean(outer.lo,other.lo),aisle:third.lo};
  });
  const end=paired(p,8),half=paired(p,6),low=paired(p,4),head=mean(low.b,half.b,end.b);
  // These jambs are just abaft the bridge deck nosing. Using its
  // extreme forward edge makes the last two steps hit the wall below.
  testRun('C','bridge ladder nosing',head,PROFILE.bridgeEnd,.066);
  const tier=median(limits.map(q=>q.tier)),aisle=median(limits.map(q=>q.aisle));
  for(const s of sides){
    for(const [i,{n,k,a,b,c,e}] of limits.entries()){
      const u=s===1?n:k;
      const short=shellBox(p,s,a,b,tier),second=shellBox(p,s,c,e,tier);
      const first=state(p,u,short.shape,3,{...short.opt,upperLights:1,crossPassage:true});
      const wing=state(p,u===15?11:u-2,second.shape,3,{...second.opt,upperLights:1});
      const num=u===15?9:u-4;
      const arm=toShell(p,s,[[b,aisle],[e,aisle],[e,tier],[c,tier]],b,c);
      const inner=state(p,num,arm.shape,3,{...arm.opt,upperLights:1,layout:box(b,e,aisle,tier,s)});
      upperTriple(first,s,'aft',tier);
      upperTriple(wing,s,'fore',tier);
      upperTriple(inner,s,'return',tier);
      p.door(first,'aft',s*(tier+.69),.742,true);
      p.door(wing,'fore',s*(tier+.83),.756,true);
      p.door(inner,'fore',s*(aisle+.73),.731,true);
      const bath='c-forward-'+side(s)+'-outside-accommodation-observed-bath-wc-'+(i+1);
      const r=p.space(bath,cap(s)+' bath and WC '+(i+1),'private bathroom',box(a,b,aisle,tier,s),
        {finish:'tile',short:'Bath',contents:['bath','wc','wash']});
      p.door(r,'fore',s*(aisle+1.38),.68,true);
      // The second door swings into the bath from the cross passage,
      // distinct from the one into the bedroom immediately outboard.
      p.door(r,'aft',s*(aisle+.526),.68,true);
    }
    const u=mean(end.a,half.a,low.a),ys=[0,low.lo,half.lo,end.lo];
    for(const [j,n] of [2,4,6,8].entries()){
      const ext=j===3?shellBox(p,s,u,head,ys[j]):{shape:box(u,head,ys[j],ys[j+1],s)};
      const r=state(p,n-(s<0?1:0),ext.shape,j===3?3:2,{...ext.opt,upperLights:j===3?1:0,crossPassage:j===3});
      p.door(r,'aft',s*(ys[j]+1.04),.759,true);
    }
  }
  return head;
}

export function upperCabins(p){
  const suites=aftSuites(p);
  entrance(p,suites);
  return {...suites,b:forward(p)};
}
