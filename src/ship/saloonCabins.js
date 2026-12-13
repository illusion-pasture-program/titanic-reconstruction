import {box,centre,median,side,testRun} from './accommodation.js';
import {sides,label,paired,compartment,cap,state} from './hotel.js';
import {shellBox,toShell} from './shellRooms.js';
import {LayoutConflict} from './relativeLayout.js';

const pitch=3*.3048;
const source='White Star Line 1912 · D deck, sheet 6';
const id='d-fore-';

// Repeated four-frame cabins in three nine-frame groups plus a closing
// three-frame row. The short return gives BOTH interlocking rooms a light.
// Leave the one-frame cross-passages open up to the side of the ship.
export function saloonCabins(p){
  const a=p.frame.station('F')+7*pitch,b=p.frame.station('D')+5*pitch;
  testRun('D','outer staterooms',a,b,30.2);
  // Independent of the older projection into Plate IV. Scale the
  // interior rows from the two actual outer transverse walls in photo 6.
  const left=label(p,34).photoPoints[0][0],right=label(p,8).photoPoints[2][0];
  const fromPhoto=(q,end=false)=>{
    const X=(end?Math.max:Math.min)(...q.photoPoints.map(t=>t[0]));
    return a+(b-a)*(X-left)/(right-left);
  };
  const x=i=>a+(b-a)*i/35;
  const aisle=median([34,30,26,22,18,14,10].map(n=>paired(p,n,n+(n===10?-1:1)).lo));
  const edge=median([36,32,28,24,20,16,12].map(n=>paired(p,n,n+(n===12?-1:1)).lo));
  const gate=x(31),pass=x(32);
  const block=p.trace('d-block');
  const shellError=Math.max(Math.abs(block.a-a),Math.abs(block.b-b));
  if(shellError>1.2)throw new LayoutConflict('D/first class row','X','Check frame count against Plate IV');
  p.reserve(block.id,'Whole run used as an independent check on bay limits.');
  for(const s of sides){
    const inner=side(-s),outer=side(s);
    const station=(n,g,berths=3,opt={})=>state(p,n,g.shape,berths,{...g.opt,...opt,
      contents:[{kind:berths>2?'bunk':'bed',side:inner,fractions:[.5,0,1]},
        {kind:'bed',side:outer,inset:g.opt.shellSpan[1]-g.opt.shellSpan[0]>2.4?.285:.09,fractions:[.5,0,1]},'wash','wardrobe','cabinet']});
    for(const [i,num] of [34,30,26,22,18,14,10].entries()){
      const near=num+(s===1?0:num===10?-1:1);
      const aft=i%2===0,k=Math.floor(i/2)*9+(aft?0:5);
      const lo=x(k),hi=x(k+4),breakAt=x(k+(aft?1:3));
      const A=aft?lo:breakAt,B=aft?breakAt:hi;
      const shape=toShell(p,s,aft?[[lo,aisle],[hi,aisle],[hi,edge],[B,edge]]:
        [[A,edge],[lo,edge],[lo,aisle],[hi,aisle]],A,B);
      const r=station(near,shape,3,{layout:box(lo,hi,aisle,edge,s)});
      const q=station(near+2,shellBox(p,s,aft?breakAt:lo,aft?hi:breakAt,edge));
      for(const t of [r,q])p.door(t,aft?'fore':'aft',s*(t===r?centre(aisle,edge):edge+1.32),.716,true);
    }
    for(const [i,n] of (s===1?[2,4,6,8]:[1,3,5,7]).entries()){
      const u=[0,3.09,6.18,edge][i],v=[3.09,6.18,edge][i];
      const r=i===3?station(n,shellBox(p,s,pass,b,u)):
        state(p,n,box(pass,b,u,v,s),2,{contents:[{kind:'bed',side:outer},{kind:'bed',side:inner},'wash','wardrobe']});
      p.door(r,'aft',s*(i===3?edge+1.32:centre(u,v)),.71,true);
    }
  }
  const fire=p.enclosure('Uptake 1'),h=fire.hi,core=Math.min(aisle-1.08,5.5);
  const step=p.hole('service-fwd');
  const gents=step.a-.86,door=step.a,fore=step.b;
  const ladies=fire.a;
  const bathroom=(key,name,shape,face,other)=>compartment(p,id+'bath-'+key,name,
    'bathroom',shape,face,{short:'Bath',contents:[{kind:'bath',side:other,fractions:[.5,0,1]}],finish:'tile'});
  for(const s of sides){
    const v=s===1?0:1;
    const inner=side(-s);
    const after=fromPhoto(p.trace(id+'bath-'+side(s)+'-aft'),true),start=after+.77;
    const end=fromPhoto(p.trace(id+'bath-'+side(s)+'-forward'),true);
    bathroom(side(s)+'-aft',cap(s)+' bath aft',box(a,after,h,core,s),'fore',side(s));
    bathroom(side(s)+'-forward',cap(s)+' bath forward',box(start,end,h,core,s),'aft',side(s));
    const large=s===1?5:4;
    const first=fromPhoto(label(p,50-v));
    const last=s===1?gents:fromPhoto(label(p,43),true);
    if(s===-1){
      compartment(p,id+'stewardess','Stewardess','stewardess’s cabin',box(end,first,h,core,s),
        'starboard',{contents:['berth','wash','wardrobe']});
      compartment(p,'d-fore-pantry','Forward pantry','first-class pantry',box(last,gents,h,core,s),
        'starboard',{contents:['pantry','cabinet'],source:'Shipbuilder 1911 · Plate IV',note:'Enclosure shown on the brochure. Use from the earlier plate.'});
    }
    const firstCabin=fromPhoto(label(p,50-v)),lastCabin=fromPhoto(label(p,50-v-2*(large-1)),true);
    const local=(q,e)=>first+(last-first)*(fromPhoto(q,e)-firstCabin)/(lastCabin-firstCabin);
    let lo=first;
    for(let i=0;i<large;i++){
      const n=50-2*i-v,hi=local(label(p,n),true);
      const r=state(p,n,box(lo,hi,h,core,s),1,{contents:[{kind:'bed',side:side(s),fractions:[1]},
        {kind:'wash',side:inner},'wardrobe','sofa'],note:'The settee is not counted as a fixed berth.'});
      p.door(r,side(s),lo+.456,.702,true);
      lo=hi;
    }
    const u=state(p,s===1?38:39,box(fore,gate,0,h,s),2,{
      contents:[{kind:'bed',side:side(s)},{kind:'bed',side:inner},'wash','cabinet']});
    p.door(u,'fore',s*h/2,.71,true);
    const q=state(p,s===1?40:41,s===1?box(fore,gate,h,core,s):
      [[fore,-h],[gate,-h],[gate,-core],[fore+.85,-core],[fore+.85,step.hi],[fore,step.hi]],1,
      {contents:[{kind:'bed',side:side(s),fractions:[1]},'wash','wardrobe','settee']});
    p.door(q,'fore',s*(h+.51),.7,true);
  }
  const levels=[core,h,.93,-1.12,-h];
  for(let i=0;i<4;i++)bathroom('fore-'+(i+1),'Forward bath '+(i+1),box(door,fore,levels[i+1],levels[i]),'aft','fore');
  compartment(p,'d-fore-locker','Service locker','linen locker',box(door,fore,step.hi,-h),'aft',
    {contents:['shelves'],source});
  // Five ladies' and seven gentlemen's cubicles on the 1912 drawing.
  for(const [title,key,u,v,n,lo,hi,sign] of [
    ['Ladies','ladies',a,ladies,5,-2.29,1.9,-1],
    ['Gentlemen','gents',fire.b,gents,7,-h,h,1]
  ]){
    const along=t=>lo+(hi-lo)*t/n;
    const wall=sign===1?u:v,cut=wall+sign*1.46;
    const r=p.space(id+key+'-lavatory',title+(sign===1?'’s':'’')+' lavatory','lavatory',
      sign===1?box(cut,v,-h,h):[[u,-h],[v,-h],[v,lo],[cut,lo],[cut,hi],[v,hi],[v,h],[u,h]],
      {contents:['wash','wash'],finish:'tile',note:'Washstands representative.'});
    if(sign===1)p.door(r,'fore',.63,.73,true);
    else for(const s of sides)p.door(r,side(s),fromPhoto(p.trace(id+'bath-'+side(s)+'-aft'),true)+.385,.72,true);
    for(let i=0;i<n;i++){
      const face=sign===1?'fore':'aft';
      compartment(p,id+key+'-'+i,title+' · WC '+(i+1),'water closet',
        box(Math.min(wall,cut),Math.max(wall,cut),along(i),along(i+1)),face,
        {short:'WC',finish:'tile',source,contents:[{kind:'wc',side:sign===1?'aft':'fore',fractions:[.5]}]});
    }
  }
  return {a,b,aisle,edge,core,shellError};
}
