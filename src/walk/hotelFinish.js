import {gathered} from './textiles.js';
import {panelField} from './roomTrim.js';
import {panelCeiling,continuous,ceilingSpans} from './boxedBeams.js';
import {promenadeCeiling,parisRib,parisBays} from './promenadeBeams.js';
import {scheme,bedroomLining,bedroomDetails,berthWall} from './bedroomFinish.js';
import {garden,gardenPanel} from './garden.js';
import {cafeLeaves,parisCeiling,frieze,gardenArch,diamonds,screen} from './hotelOrnaments.js';
import {along,wallUV} from './batch.js';
import {inside,length} from '../ship/partitions.js';
import {height} from './structure.js';
import {ceilingAt} from './joinery.js';
import {turned} from './cabinetry.js';
import {furnishedFirst,cabinLining} from './stateroom.js';

// Line one face of a common wall without filling its openings.
// The offset is measured inward from the actual edge, even at a return.
function lining(m,r,w){
  const {p,q}=w,l=length(p,q),[x,y]=along(p,q,.5);
  const end=[p,q].map(v=>r.ring.some(u=>length(u,v)<.0001));
  let i=(p[1]-q[1])/l,j=(q[0]-p[0])/l;
  if(!inside([x+i*.008,y+j*.008],r.ring)){i=-i;j=-j;}
  return (t,h,delta=.034)=>{
    // Keep end caps and enamel skins inside their own return.
    if(end[t])t+=Math.min(.006/l,.25)*(t===0?1:-1);
    const x=p[0]+(q[0]-p[0])*t,y=p[1]+(q[1]-p[1])*t;
    const a=x+i*delta,c=y+j*delta;
    const z=h>=0?height(m,r.d,x,y):r.palm?ceilingAt(m,r,a,c):ceilingAt(m,r,x,y);
    return [a,c,z+h];
  };
}
function stems(b,v,at,seed,l,top=2.464,recessed=false){
  const offset=recessed?.018:.103;
  const path=h=>.032*Math.sin(h*5+seed)+.017*Math.sin(h*8.6+seed*4);
  const tip=h=>v(at+path(h)/l,h,offset+.004*Math.sin(h*7+seed));
  for(let j=0;j<40;j++){
    const step=(top-.289)/40,h=.289+j*step,a=tip(h);
    b.beam('leaf',a,tip(h+step),.01,.009);
    for(const side of [-1,1]){
      const phase=j*2.4+seed*3+side;
      const size=.047+.009*Math.sin(phase*4.72);
      const point=(u,t,d)=>v(at+(path(h)+size*u*side)/l,h+size*t,offset+d*size*.36);
      const dx=.96+.36*Math.sin(phase),dy=-.78+.53*Math.cos(phase*.77);
      const base=point(dx*.49,dy*.49,.148),mid=point(dx,dy,.74),end=point(dx*1.6,dy-1,.37);
      const shade=.81+.23*Math.cos(phase);
      b.face('leaf',[a,base,mid],shade);
      for(const k of [-1,1]){
        const p=point(dx*.64+k*.52,dy*.31+k*.355,.44);
        const q=point(dx+k*.59,dy-.227+k*.35,.48);
        b.face('leaf',[base,p,mid],shade+k*.132);
        b.face('leaf',[p,q,end,mid],shade-k*.078);
      }
    }
  }
}

// Fig. 116 shows a pair of eight-pane sash windows, a centre mullion,
// gathered curtains and a carved upper rail over the mahogany dado.
function libraryPanels(b,m,r,w){
  const at=lining(m,r,w),l=length(w.p,w.q),o=w.opening;
  const rail=(k,a,c,h,z,d=.051,t=.034)=>b.beam(k,at(a,h,d),at(c,z,d),t,t);
  const strip=(k,h,z,d=.014)=>b.face(k,[at(0,h,d),at(1,h,d),at(1,z,d),at(0,z,d)],1,null,null,[0,0,1]);
  strip('cream',o?o.sill+o.height:0,-.02);
  rail('fawn',0,1,-.164,-.164,.048,.081);
  rail('white',0,1,-.213,-.213,.072,.036);
  if(o?.type==='door')return true;
  strip('mahogany',.012,.887,.023);
  strip('cream',.887,1.026,.018);
  rail('walnut',0,1,.863,.863,.061,.081);
  rail('walnut',0,1,.093,.093,.058,.141);
  const n=Math.ceil(l/1.142);
  if(l/n>.28)for(let i=0;i<n;i++){
    const a=i/n+.066/l,c=(i+1)/n-.066/l;
    for(const x of [a,c])rail('dark',x,x,.18,.785);
    for(const h of [.18,.785])rail('dark',a,c,h,h);
    if(!o)for(const x of [a,c])rail('white',x,x,1.013,-.294);
  }
  if(!o)return true;
  const z=o.sill,h=o.height;
  for(const u of [0,.5,1])rail('cream',u,u,z,z+h,.051,u===.5?.039:.062);
  for(const f of [0,.25,.5,.75,1])rail('white',0,1,z+f*h,z+f*h,.047,.042);
  const nearest=m.houses.C.openings.find(t=>t!==o&&t.type==='window'&&t.owner===r&&
    Math.abs(t.k-o.k)<.001&&Math.abs(t.centre-o.centre)<1.09);
  if(!nearest)return true;
  const left=o.centre<nearest.centre;
  const mid=left?1.081:-.081;
  const pane=(u,v,d)=>at(left?u:1-u,z+h-v,d);
  const rod=(u,v,t,j,w=.051)=>b.beam('fawn',pane(u,v,.075),pane(t,j,.075),w,w);
  rod(-.1,0,-.1,h);rod(1.081,-.005,1.081,h,.086);
  rod(-.19,-.088,1.083,-.088,.117);
  rod(-.18,h+.058,1.083,h+.058,.099);
  for(let j=0;j<20;j++){
    const u=(j+.5)/18;
    b.beam('cream',pane(u,-.069,.125),pane(u,-.096,.134),.021,.024);
  }
  gathered(b,'velvet',(u,v,f,z)=>pane(.015+u*(.365-.217*Math.sin(v*2.83)),z,.132+f),
    {width:l*.365,drop:h,depth:.024,trim:'gold',tie:.57,folds:5});
  for(let j=0;j<10;j++){
    const valance=i=>pane(i*.112,.113+.07*Math.sin(i*.311),.174);
    b.face('floral',[pane(j*.112,0,.164),pane((j+1)*.112,0,.164),valance(j+1),valance(j)],.96);
  }
  b.rod('gold',at(mid,z+h+.077,.139),at(mid,z+h+.077,.167),.057,12,.061,1,true);
  return true;
}

const courtVines=(b,v,at,seed,l,top)=>stems(b,v,at,seed,l,top,true);
export function hotelLining(b,m,r,w){
  if(r.palm){gardenPanel(b,r,w,lining(m,r,w),length(w.p,w.q),courtVines);return true;}
  if(scheme(r)){bedroomLining(b,r,w,lining(m,r,w));return true;}
  if(furnishedFirst(r)){cabinLining(b,w,lining(m,r,w));return true;}
  if(r.id==='c-library')return libraryPanels(b,m,r,w);
  const cafe=r.id==='b-cafe',privateWalk=r.purpose==='private enclosed promenade';
  const dining=r.id==='b-restaurant',reception=r.id==='b-reception';
  if(!cafe&&!privateWalk&&!dining&&!reception)return false;
  const point=lining(m,r,w),l=length(w.p,w.q),o=w.opening;
  const metric=(u,z,d)=>point(u/l,z,d);
  const skin=cafe?'lattice':privateWalk?'cream':r.skin;
  const bar=privateWalk?'dark':cafe?'cream':dining?'oak':'white';
  const rail=(z,thick=.054,h=.069)=>{
    const depth=privateWalk?Math.max(.034,thick/2+.002):.034;
    b.beam(bar,point(0,z,depth),point(1,z,depth),thick,h);
  };
  const horizontal=(k,a,c,x,y,t=.024)=>b.beam(k,point(a,x,.047),point(c,y,.047),t,t);
  function face(z,top){
    const pts=[point(0,z,.016),point(1,z,.016),point(1,top,.016),point(0,top,.016)];
    const uv=pts.map(wallUV(w.p,w.q));
    b.face(skin,pts,1,dining?null:uv,null,[0,0,1]);
  }
  const head=o?o.height+o.sill:0;
  face(head,-.006);
  rail(-.113,.095,.116);rail(-.196,.086,.036);
  if(cafe)frieze(b,point,l);
  if(cafe&&o?.type==='door')cafeLeaves(b,point,l);
  if(privateWalk&&o?.promenadePair)diamonds(b,point,l);
  if(o?.type==='door')return true;
  if(o){
    face(0,o.sill);
    if(privateWalk){
      // H1731 shows screened fields under both ranks of windows.
      screen(b,point,0,1,l,!!o.outer);
      for(const t of [0,1])horizontal('dark',t,t,.081,-.083,.074);
      horizontal('dark',0,1,head,head,.09);
    }
    if(dining&&!o.sash){
      for(const t of [.33,.67])horizontal('brass',t,t,o.sill,head,.013);
      for(const t of [.25,.5,.75])horizontal('brass',0,1,o.sill+t*o.height,o.sill+t*o.height,.014);
      const fall=(s,t)=>point(s,head+.116-t*(o.height+.239),.113);
      for(const side of [0,1]){
        const sign=side===1?-1:1;
        for(let j=0;j<9;j++){
          const at=(j,t)=>{
            const q=fall(side+sign*(j/8)*(.201+.117*Math.cos(t*4)),t);
            q[1]+=(j%2)*.023;
            return q;
          };
          for(let k=0;k<5;k++){
            const a=k/5,c=(k+1)/5;
            b.face('canvas',[at(j,a),at(j+1,a),at(j+1,c),at(j,c)],j%2?.778:.962);
          }
        }
      }
      horizontal('floral',-.05,1.05,head-.016,head-.016,.112);
    }
  }
  rail(.078,.072,.124);rail(.838,.078,.068);
  const n=Math.max(1,Math.round(l/(cafe?1.023:privateWalk?.956:1.447)));
  for(let j=0;j<n;j++){
    const left=j/n,right=(j+1)/n;
    if(l/n<.181)continue;
    const pad=.062/l;
    if(privateWalk){
      // Square posts and diagonal braces have real width. Seat the
      // whole section inside the walk at a return, including the
      // junction with the adjoining cabin's enamelled lining.
      const end=t=>(t===0||t===1)&&r.ring.some(p=>length(p,t?w.q:w.p)<.0001);
      const inset=Math.min(.048/l,(right-left)/4);
      const start=left+(end(left)?inset:0),stop=right-(end(right)?inset:0);
      horizontal('dark',start,start,.057,o?.sill??-.076,.085);
      if(!o){
        horizontal('dark',start,start,.826,-.101,.092);
        if(w.axis==='Y')screen(b,point,left,right,l,false);
      }
      const brace=(stop-start)*.235;
      for(const [a,t] of [[start,brace],[stop,-brace]]){
        if(!o){
          horizontal('dark',a,a+t,1.133,.858,.055);
          horizontal('dark',a,a+t,-.48,-.11,.069);
        }
      }
    }else if(cafe){
      if(!o){
        horizontal('white',left,left,.08,-.109,.061);
        if(w.axis==='Y'||w.axis==='X'&&w.p[1]===r.hi){
          if(j%3===1||l<1.487)stems(b,point,(left+right)/2,w.p[0]+j,l);
          else gardenArch(b,point,left+pad,right-pad,l);
        }
      }
    }else{
      const k=dining?'fawn':'white',d=dining?'gold':'cream';
      const a=left+pad,c=right-pad;
      if(!o||o.sill>.78)panelField(b,metric,k,a*l,c*l,.191,.741,.032,.047,d);
      if(!o)panelField(b,metric,k,a*l,c*l,.959,-.295,.032,.047,d);
    }
  }
  return true;
}

// The fixed piece contains the base. The top recompiles to the overhead
// at the post centre, just like the cross beams.
export function hotelCeiling(b,up,m,r){
  if(furnishedFirst(r))berthWall(b,r);
  if(scheme(r))return bedroomDetails(b,up,m,r);
  if(r.palm)return garden(b,up,m,r,courtVines);
  const cafe=r.id==='b-cafe',privateWalk=r.purpose==='private enclosed promenade';
  const dining=r.id==='b-restaurant',reception=r.id==='b-reception',smoke=r.id==='b-second-smoke';
  const library=r.id==='c-library',third=r.id==='c-3general'||r.id==='c-3smoke';
  const second=r.id==='d-second',open=r.id==='d3-promenade';
  if(!cafe&&!privateWalk&&!dining&&!reception&&!smoke&&!library&&!third&&!second&&!open)return;
  const at=(x,y,h=.042)=>[x,y,ceilingAt(m,r,x,y)-h];
  const piers=r.furnishings.filter(t=>t.kind==='pier');
  for(const {x,y,z} of piers){
    const h=ceilingAt(m,r,x,y);
    turned(b,'dark',x,y,0,[[z+2.043,.098],[h-.227,.091],[h-.186,.128],[h-.137,.127],[h-.102,.162],[h-.013,.17]],12);
    b.box('walnut',x,y,h-.068,.388,.388,.055);
    b.rod('gold',at(x,y,.167),at(x,y,.152),.136,12);
  }
  const beam=(k,x,y,u,v,w,h,d)=>up.beam(k,at(x,y,d),at(u,v,d),w,h);
  if(open)return;
  if(privateWalk)return promenadeCeiling(up,r,at);
  if(second){
    // 1911 Fig. 113. Preserve the broad longitudinal casing and
    // leave the trellis in the intervening panels.
    const section=[[-.004,.136],[.027,.136],[.039,.119],[.113,.119],
      [.128,.135],[.145,.135],[.151,.115,.77],[.161,.097],[.192,.097]];
    const holes=m.ship.floors.find(t=>t.d===r.top).holes;
    for(const y of new Set(piers.map(t=>t.y))){
      for(const [l,h] of ceilingSpans(r,holes,'X',y,.136))
        continuous(up,'walnut',(u,v,z)=>at(l+u,y+v,z),h-l,
          piers.filter(q=>q.y===y).map(q=>q.x-l).sort((a,b)=>a-b),section);
    }
    return;
  }
  const body=smoke||r.id==='c-3smoke'?'oak':'cream';
  const bays=cafe?parisBays(r):null;
  const count=bays?.length??Math.max(1,Math.round(r.w/(library||third?.657:smoke?.722:2.91)));
  const step=r.w/count;
  const topAbove=m.ship.floors.find(t=>t.d===r.top);
  if(cafe){
    for(const {x} of bays){
      for(const [a,u] of ceilingSpans(r,topAbove.holes,'Y',x,.084))parisRib(up,r,at,x,a,u);
    }
    return parisCeiling(b,m,up,r,bays,at);
  }
  if(!reception){
    // 1911 Figs. 115, 117 and 119 show different treatments. Keep
    // broad white returns in the library, dark mouldings in the
    // smoking room and the simpler painted section in general use.
    const plain=third||library;
    const major=plain?[[-.004,.122],[.018,.122],[.025,.11],[.141,.11],[.149,.114],[.156,.114],[.166,.104]]:
      [[-.004,.135],[.016,.135],[.027,.12],[.086,.12],[.097,.126],[.107,.12],[.112,.077,.8],[.119,.067],[.132,.064]];
    const minor=third?[[-.004,.058],[.071,.058],[.082,.052],[.093,.039]]:
      [[-.004,.074],[.014,.074],[.02,.06,.82],[.069,.06],[.077,.064],[.085,.055],[.092,.041,.8],[.104,.038]];
    const ribs=Array.from({length:count},(_,j)=>r.a+j*step+.052);
    const runners=piers.map(q=>q.y);
    panelCeiling(up,r,at,{runners,ribs,major,minor,key:body,holes:topAbove.holes});
    if(dining||smoke){
      // Retain the contrasting applied fillet on the drop face.
      for(const y of new Set(runners))for(const [a,c] of ceilingSpans(r,topAbove.holes,'X',y,.135)){
        const cuts=[a,...ribs.filter(x=>x>a&&x<c),c];
        for(let i=1;i<cuts.length;i++){
          beam(dining?'fawn':'walnut',cuts[i-1],y,cuts[i],y,.124,.009,.136);
        }
      }
    }
    return;
  }
  for(let i=0;i<count;i++){
    const x=r.a+step*i+.052;
    for(const [a,u] of ceilingSpans(r,topAbove.holes,'Y',x,.083)){
      beam(body,x,a,x,u,.116,.082,.046);
      beam(body,x,a,x,u,.056,.024,.092);
    }
  }
  if(reception){
    const opening=topAbove.holes.find(h=>h.name==='aftGrand');
    for(const s of [-1,1]){
      for(const f of [0,.47,.96]){
        const y=s*(opening.hi+.24+(r.hi-opening.hi-.365)*f);
        beam('cream',r.b-.09,y,r.ring[3][0],y,.152,.096,.052);
        beam('white',r.b-.09,y,r.ring[3][0],y,.099,.018,.109);
      }
    }
  }
}
