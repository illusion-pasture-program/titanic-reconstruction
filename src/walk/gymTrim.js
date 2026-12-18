import {panelField as field} from './roomTrim.js';
import {gymRadius} from '../ship/gymnasium.js';
import {ceilingGrid} from './boxedBeams.js';
import {fittingBase} from './fittingPose.js';
import {height} from './structure.js';
import {turned,woodRings} from './cabinetry.js';

// H&W H1730. The two deep runners are boxed down farther than the
// transverse members. The little bead returns around the lower edge.
// Drops are measured from the visible ceiling, not the deck on top.
export const gymSections={
  // Three fine upper bands, long flat fascia, a double quirk, roll,
  // recessed flat and narrow projecting bead. Keep the bearing plane
  // tied to the independently fitted heads of the three columns.
  major:[[-.011,.094],[.012,.094],[.018,.086],[.023,.082,.78],[.024,.089],[.03,.089],
    [.033,.082],[.036,.074,.71],[.041,.074],[.045,.08],[.05,.08],[.056,.073,.8],
    [.059,.065],[.064,.063],[.134,.063],[.139,.066],[.142,.071],[.146,.071],
    [.148,.067,.67],[.153,.067],[.156,.073],[.161,.076],[.165,.076],[.168,.069,.65],
    [.173,.069],[.175,.077],[.18,.079],[.185,.079],[.188,.075,.78],[.192,.068],
    [.198,.063],[.208,.06],[.219,.06],[.225,.064],[.229,.07],[.234,.07,.82],
    [.236,.062,.73],[.251,.062],[.253,.071],[.257,.075],[.262,.075],[.266,.07]],
  minor:[[-.011,.079],[.009,.079],[.016,.073],[.019,.066,.77],[.026,.066],
    [.03,.06],[.036,.055],[.045,.053],[.11,.053],[.114,.058],[.12,.06,.82],
    [.124,.056],[.127,.051,.83],[.138,.051],[.142,.048]],
  hollow:.008,
  cornice:[[-.011,.107],[.014,.107],[.019,.099],[.024,.095,.86],
    [.028,.088],[.039,.076],[.052,.068],[.068,.064],[.082,.063],
    [.089,.069,.85],[.094,.069],[.101,.059],[.126,.059],
    [.131,.066,.79],[.138,.066],[.146,.058],[.155,.055],[.167,.046],[.184,.04],[.266,.039]]
};
const signs=[-1,1],tau=2*Math.PI;

// The three fluted jackets have a plain socket to the floor, two narrow
// beads at the start of the shaft and four volutes immediately under the
// square abacus. Contrasting shadows come from the actual concave faces.
function flutes(b,x,y,z,top){
  const n=18,step=tau/n;
  const ring=(base,r,depth)=>Array.from({length:n*5},(_,j)=>{
    const k=j%5,t=(Math.floor(j/5)+k*.212)*step;
    const rad=r-depth*[0,.74,1,.74,0][k];
    return [x+rad*Math.cos(t),y+rad*Math.sin(t),base];
  });
  const rings=[ring(z,.075,0),ring(z+.017,.075,.0053),
    ring(top-.012,.066,.0053),ring(top,.066,0)];
  for(let i=1;i<rings.length;i++)woodRings(b,'gymWood',rings[i-1],rings[i],.074,.97);
}

export function gymShaft(b){
  turned(b,'gymWood',0,0,0,[[0,.104],[.185,.104],[.198,.101],[.204,.097],[.211,.099],[.219,.088],
    [.749,.085],[.754,.09],[.76,.093],[.765,.089],[.771,.101],[.782,.102],
    [.787,.097],[.793,.086],[.807,.082],[.828,.083],[.838,.091],[.846,.091],
    [.852,.082],[.863,.077],[.882,.076],[.889,.082],[.899,.081],[.913,.075]],40);
}

// H1730. Seen from the corner, the two outside scrolls show their
// spirals. The near one shows a short ribbed bolster between them.
// Each pair of eyes consequently faces along the tangent.
function capital(b,q,top){
  const {x,y}=q,foot=fittingBase(q)+.913,z=top-.201;
  flutes(b,x,y,foot,z+.002);
  turned(b,'gymWood',x,y,z,[[0,.066],[.004,.071],[.008,.073],[.011,.069],
    [.015,.069],[.02,.076],[.025,.078],[.03,.076],[.037,.071],[.077,.071],
    [.08,.079],[.085,.079],[.089,.076],[.092,.085],[.098,.085],[.1,.08],
    [.109,.089],[.121,.095],[.146,.096],[.16,.11],[.178,.11]],48);
  // Flared neck with alternating ovolos and narrow darts.
  for(let i=0;i<28;i++){
    const t=tau*i/28,c=Math.cos(t),s=Math.sin(t);
    const p=(d,h)=>[x+d*c,y+d*s,z+h];
    if(i%2===0){
      b.rod('gymWood',p(.081,.098),p(.095,.111),.003,10,.011,.89,true,true);
      b.rod('gymWood',p(.095,.111),p(.097,.134),.011,10,.016,1.07,false,true);
      b.rod('gymWood',p(.097,.134),p(.1,.151),.016,10,.01,1.03,false,true);
    }else b.rod('dark',p(.089,.105),p(.106,.149),.003,6,.007,.94);
  }
  for(let i=0;i<4;i++){
    const a=Math.PI*(i+.5)/2,c=Math.cos(a),s=Math.sin(a);
    const eye=.119;
    const p=(u,d,h)=>[x+c*(u+.111)-s*d,y+s*(u+.111)+c*d,z+h];
    for(const sign of signs){
      const end=(u,d,h)=>p(u,d*sign,h);
      for(const [l,h,r0,r1,k] of [[0,.011,.026,.029,'gymWood'],[.011,.022,.029,.035,'gymWood'],
        [.022,.026,.035,.036,'gymWood'],[.026,.029,.036,.031,'dark']])
        b.rod(k,end(0,l,eye),end(0,h,eye),r0,28,r1,.87,false,true);
      b.rod('dark',end(0,.028,eye),end(0,.03,eye),.032,28,.031,.69,true);
      let last;
      for(let j=0;j<=48;j++){
        const t=Math.PI/2-j*tau/25,r=.032-j*.000568;
        const loop=[[-.004,.029],[-.003,.033],[0,.036],[.003,.034],[.004,.029]]
          .map(([w,d])=>end((r+w)*Math.cos(t),d,eye+(r+w)*Math.sin(t)));
        if(last)b.loft('gymWood',last,loop,1.24);
        last=loop;
      }
      b.rod('gymWood',end(0,.03,eye),end(0,.037,eye),.0067,16,.005,1.34,true);
      // The moulding curls back toward the shaft below the corners.
      b.rod('gymWood',end(0,.032,.151),end(-.028,.06,.158),.006,9);
      b.rod('gymWood',end(-.019,.026,.116),end(-.052,.071,.15),.005,9,.009,.87);
    }
    for(let j=-1;j<=1;j++)b.rod('gymWood',p(0,.006*j-.0019,eye),p(0,.006*j+.0019,eye),.029,24,.029,1.18,false,true);
    b.rod('gymWood',p(-.013,0,.139),p(-.003,0,.171),.023,16,.028,.86,false,true);
  }
  // Slightly concave sides between the flared corners.
  let last;
  for(const [h,d,relief] of [[.155,.096,.01],[.162,.108,.013],[.166,.109,.013],[.17,.102,.009],
    [.176,.104,.009],[.181,.116,.011],[.189,.116,.011],[.192,.11,.009],[.201,.11,.009]]){
    const rim=Array.from({length:32},(_,i)=>{
      const t=Math.floor(i/8)*Math.PI*.5,q=(i%8)/4-1;
      const u=d*q,v=d-relief*(1-q*q);
      return [x+Math.cos(t)*u+Math.sin(t)*v,y+Math.sin(t)*u-Math.cos(t)*v,z+h];
    });
    if(last)b.loft('gymWood',last,rim);
    last=rim;
  }
  b.face('gymWood',last);
}

export function gymCeiling(b,r,below){
  const {frame}=r.gym;
  const at=(u,v,d)=>[r.a+u,r.lo+v,below(r.a+u,r.lo+v)-d];
  ceilingGrid(b,at,{length:r.w,width:r.h,longitudinals:[frame.outer,frame.inner],
    transverses:frame.cross,...gymSections});
  for(const q of r.furnishings.filter(t=>t.kind==='gymColumn'))capital(b,q,below(q.x,q.y)-.265);
}

export function gymRig(b,r,below){
  const {frame}=r.gym;
  // st0231. The iron strap connects the head to the middle column.
  const middle=r.furnishings.find(q=>q.kind==='gymPulley');
  if(middle){
    const {x,y}=middle,h=middle.z+1.91;
    const u=r.lo+frame.inner;
    b.box('iron',x,(u+y+.217)/2,h-.062,.087,y+.217-u,.068);
    turned(b,'iron',x,u,h-.069,[[0,.083],[.011,.087],[.017,.08],[.063,.08],[.071,.085],[.079,.085],[.079,.067]],32);
    for(const s of signs)b.rod('gunmetal',[x+s*.04,u+.088,h-.038],[x+s*.06,u+.088,h-.038],.012,6,.011,1,true);
  }
  // Narrow collars and hooks on the other posts, visible in st0231.
  for(const q of r.furnishings.filter(q=>q.kind==='gymColumn'&&Math.abs(q.x-r.a-frame.centre)>.01)){
    const h=q.z+1.981;
    turned(b,'gunmetal',q.x,q.y,h,[[0,.072],[.008,.075],[.026,.075],[.031,.071]],24);
    for(const j of signs){
      const a=[q.x,q.y+j*.067,h+.013],c=[q.x,q.y+j*.137,h+.017];
      b.rod('brass',a,c,.0055);
      b.rod('brass',c,[q.x,q.y+j*.15,h+.063],.0055,10,.009,1,true);
    }
  }
  const {x,y}=r.gym.bag,z=below(x,y)-.26;
  b.box('iron',x,y,z-.013,.112,.079,.016);
  b.rod('brass',[x,y,z-.01],[x,y,z-.042],.021,12);
  for(const j of signs){
    b.rod('dark',[x+j*.016,y,z-.041],[x+j*.007,y,z-.425],.006,8);
    b.rod('leather',[x+j*.007,y,z-.425],[x+j*.037,y,z-.541],.009,8);
  }
  const form=[[0,.001],[.009,.058],[.036,.109],[.091,.153],[.161,.169],[.214,.161],
    [.302,.124],[.391,.067],[.47,.034],[.481,.022],[.491,.023],[.492,.005]];
  // Follow the curve at the bottom, then blend into the narrow neck.
  // Generate the six leather gores and seams from the same profile.
  const rings=[];
  for(let i=1;i<form.length;i++){
    const a=form[i-1],c=form[i],l=form[i-2]??a,r=form[i+1]??c;
    if(i>=9){rings.push(a);continue;}
    for(const t of [0,.25,.5,.75])rings.push(a.map((v,j)=>v+(c[j]-v)*t*t*(3-2*t)+
      .5*t*(1-t)*((c[j]-l[j])*(1-t)-(r[j]-v)*t)));
  }
  rings.push(form.at(-1));
  const bands=rings.map(([h,d],i)=>{
    const l=rings[i-1]??rings[i],r=rings[i+1]??rings[i];
    const rise=r[0]-l[0],run=r[1]-l[1],length=Math.hypot(rise,run);
    return Array.from({length:48},(_,j)=>{
      const a=tau*j/48,c=Math.cos(a),s=Math.sin(a);
      const radius=d*(1-.019*Math.cos(6*a));
      return [[x+c*radius,y+s*radius,z-.946+h],[c*rise/length,s*rise/length,-run/length]];
    });
  });
  for(let i=1;i<bands.length;i++)for(let j=0;j<48;j++){
    const k=(j+1)%48;
    const face=[bands[i-1][j],bands[i-1][k],bands[i][k],bands[i][j]];
    b.face('leather',face.map(t=>t[0]),1,null,null,null,face.map(t=>t[1]));
  }
  b.face('leather',bands.at(-1).map(t=>t[0]));
  for(let i=0;i<6;i++){
    const a=i*tau/6;
    const line=([h,d])=>[x+Math.cos(a)*d*.981,y+Math.sin(a)*d*.981,z-.946+h];
    for(let j=1;j<rings.length-3;j++)
      b.rod('dark',line(rings[j-1]),line(rings[j]),.0026,4);
  }
}

// At the wall the white pilaster widens to a short fluted console. The
// console springs at the same height as the adjacent arch haunch.
function consoleHead(b,at,u,H){
  // The top stands clear of the cornice, ~0.29 m below the ceiling.
  // Keep the shallow pilaster behind the scroll rather than a deep block.
  const point=(d,z,x)=>at(u+x,H-.29+.61*(z+.083),.037+.61*(d-.037));
  const rows=[[-.671,.075,.061],[-.658,.084,.073],[-.646,.091,.081],[-.635,.107,.082],
    [-.626,.111,.085],[-.609,.106,.077],[-.601,.093,.072],[-.548,.095,.067],
    [-.486,.098,.067],[-.421,.109,.068],[-.361,.133,.068],[-.304,.169,.072],
    [-.292,.176,.079],[-.281,.187,.082],[-.264,.188,.088],[-.251,.182,.09],[-.238,.169,.09],
    [-.218,.16,.084],[-.21,.167,.086],[-.193,.169,.098],[-.178,.179,.102],
    [-.165,.188,.105],[-.15,.188,.102],[-.143,.177,.096],[-.129,.149,.088],[-.083,.089,.075]];
  let prior;
  for(const [j,[z,d,w]] of rows.entries()){
    const rim=[point(.037,z,-w),point(d,z,-w),point(d,z,w),point(.037,z,w)];
    if(prior)b.loft('white',prior,rim,j===6||j===2?.82:.97);
    prior=rim;
  }
  b.face('white',prior);
  for(let i=-2;i<=2;i++)for(let j=6;j<=10;j++){
    const p=([z,d])=>point(d,z,i*.023);
    b.rod('white',p(rows[j]),p(rows[j+1]),.0055,6,.0055,.84);
  }
  for(const s of signs)b.rod('white',point(.148,-.259,s*.075),point(.148,-.259,s*.096),.031,14,.032,.82,true);
}

export function gymRegister(b,at,a,c,rpt,phase=0){
  const section=[[.009,.052],[.009,.127],[.018,.134],[.026,.134],[.032,.126],
    [.128,.126],[.137,.131],[.144,.131],[.177,.098],[.177,.052]];
  for(let j=1;j<section.length;j++){
    const p=(u,i)=>at(u,...section[i]);
    const face=[p(a,j-1),p(c,j-1),p(c,j),p(a,j)];
    if(j===5||j===8)b.face('gymGrille',face,1,[[phase,0],[phase+rpt,0],[phase+rpt,1],[phase,1]]);
    else b.face('gunmetal',face,.87);
  }
  for(const u of [a,c]){
    const centre=at(u,.085,.057);
    for(let j=1;j<section.length;j++)b.face('gunmetal',[centre,at(u,...section[j-1]),at(u,...section[j])],.7);
  }
}

export function gymWall(b,m,r,w){
  const {opening:o,axis,p,q}=w;
  const run=axis==='X',sign=(run?p[1]<r.y:p[0]<r.x)?1:-1;
  const len=Math.hypot(q[0]-p[0],q[1]-p[1]);
  const H=r.rise-.11;
  const at=(u,h,d)=>{
    let x=p[0]+(run?u:sign*d),y=p[1]+(run?sign*d:u);
    if(!axis){
      const a=r.a+gymRadius,c=r.lo+gymRadius;
      x=a+(p[0]+u/len*(q[0]-p[0])-a)*(1-d/gymRadius);
      y=c+(p[1]+u/len*(q[1]-p[1])-c)*(1-d/gymRadius);
    }
    return [x,y,height(m,r.d,x,y)+h];
  };
  const face=(k,l,h,d,a=0,c=len,t=1)=>b.face(k,[at(a,l,d),at(c,l,d),at(c,h,d),at(a,h,d)],t,null,null,[0,0,1]);
  function bar(key,h,d,width,depth,tone=1,a=0,c=len){
    if(c-a>.003)b.beam(key,at(a,h,d),at(c,h,d),depth,width,tone);
  }
  const fore=!run&&axis&&sign<0,back=!run&&axis&&sign>0,inside=run&&sign<0;
  const first=back&&p[1]<r.lo+1;
  const corner=i=>i[0]+i[1]>r.a+r.lo+gymRadius+.001&&r.ring.some(([x,y])=>Math.hypot(x-i[0],y-i[1])<1e-5);
  const lip=(h,d)=>[at(corner(p)?d:0,h,d),at(corner(q)?len-d:len,h,d)];
  let prior;
  for(const [drop,d,t] of gymSections.cornice){
    const now=lip(H-drop,d);
    if(prior)b.face('white',[...prior,now[1],now[0]],t??1);
    prior=now;
  }
  const top=o?o.sill+o.height:0;
  if(o){
    face('white',top,H-.183,.037);
    if(o.type==='door')return;
  }else face('white',.758,H-.183,.037);
  const a=corner(p)?.057:0,c=len-(corner(q)?.057:0);
  face('gymWood',.009,.757,.044,a,c);
  // Tapered register. A second slotted face runs up at 45 degrees
  // under the lip. The dark backing closes both faces to the wall.
  const rpt=axis?Math.max(1,Math.round((c-a)/.165)):4/14;
  const phase=axis?0:r.ring.findIndex(v=>Math.hypot(v[0]-p[0],v[1]-p[1])<1e-5)*rpt;
  gymRegister(b,(u,z,d)=>at(u,z,d),a,c,rpt,phase);
  for(const [h,d,w,t] of [[.184,.065,.013,.044],[.71,.063,.028,.048],[.73,.079,.012,.066],
    [.749,.075,.027,.078],[.769,.088,.014,.089]])
    bar('gymWood',h,d,w,t,.98,a,c);
  if(!axis)return;
  const count=Math.max(1,Math.round((c-a)/.65));
  for(let i=0;i<count;i++){
    const x=a+i*(c-a)/count,y=x+(c-a)/count;
    field(b,at,'gymWood',x+.048,y-.048,.221,.673,.046,.047);
  }
  if(o)return;
  // H1730 places the first pilaster on a finished return well
  // inside the round outer plating. Box the corner on two short
  // flats, preserving the radiused shell and the plan boundary.
  const cheek=.36*gymRadius,turn=.302;
  const taper=u=>.038*Math.max(0,(gymRadius-u)/(gymRadius-turn));
  if(first){
    const corner=(x,y,z)=>[r.a+x,r.lo+y,height(m,r.d,r.a+x,r.lo+y)+z];
    const d=cheek,e=turn,lip=.037+taper(e);
    for(const [z,h,k,t] of [[.009,.757,'gymWood',.009],[.757,H-.205,'white',0],[.712,.775,'gymWood',.029]]){
      const section=(z)=>[[lip+t,e],[d+t,.251],[d+t,d+t],[.251,d+t],[e,lip+t]].map(([x,y])=>corner(x,y,z));
      const lo=section(z),hi=section(h);
      for(let j=1;j<hi.length;j++)
        b.face(k,[lo[j-1],lo[j],hi[j],hi[j-1]],1,null,null,[0,0,1]);
      if(k==='white')b.face(k,hi);
      // Close the two finished flats back to the straight wall runs.
      for(const s of [0,1]){
        const points=(u,z)=>s?corner(u,.037+t+taper(u),z):corner(.037+t+taper(u),u,z);
        b.face(k,[points(e,z),points(gymRadius,z),points(gymRadius,h),points(e,h)],1,null,null,[0,0,1]);
      }
    }
  }
  const uprights=[];
  const panels=(l,h,n,margin=.038,wall=at)=>{
    for(let j=0;j<n;j++){
      const u=l+(h-l)*j/n+margin,v=l+(h-l)*(j+1)/n-margin;
      field(b,wall,'white',u,v,.836,1.114,.04);
      field(b,wall,'white',u,v,1.166,H-.366,.04);
    }
  };
  if(first){
    // The two fields extend farther to starboard than an outer radius
    // used directly as the inside plaster line would permit.
    // H1730 image columns 99, 154, 166, 218 project to transverse
    // offsets .30, .69, .77 and 1.15. Clear the arch-side pilaster.
    panels(.27-gymRadius,c-.148,2,.043,(u,h,d)=>at(u,h,d+taper(u+gymRadius)));
    uprights.push(len-.096);
    const u=.199-gymRadius;
    const edge=(x,z,d)=>at(x,z,d+cheek-.037);
    b.beam('white',edge(u,.765,.055),edge(u,H-.616,.055),.036,.108);
    b.beam('gymWood',edge(u,.02,.072),edge(u,.77,.072),.049,.112);
    consoleHead(b,edge,u,H);
  }else if(back){
    const mid=r.lo+r.gym.frame.inner-p[1]-.046,end=c-.354;
    panels(a+.193,mid-.092,2);
    panels(mid+.088,end-.069,3);
    uprights.push(.099,mid,end);
  }else if(fore){
    // The rider photograph shows plain shallow panels on the forward
    // wall. The dark line above the riders turns up into the deckhead.
    panels(a+.022,c-.022,Math.max(1,Math.round((c-a)/.74)),.048);
  }else if(inside){
    // A single plain field behind the indicator and wardrobe. The
    // smaller brackets above the charts are set back from the corner.
    const stop=r.gym.showcase.b-r.a;
    const start=r.gym.showcase.a-r.a;
    panels(a+.292,1.57,2,.041);
    panels(1.758,3.574,3,.041);
    panels(3.762,start,2,.041);
    panels(stop+.088,c,3,.046);
    uprights.push(.187,1.664,3.668);
  }else{
    panels(a,c,Math.max(1,Math.round((c-a)/.604)),.115);
    if(len>.461)uprights.push(a+.098,c-.098);
  }
  for(const u of uprights){
    const post=(k,z,v,w,d,s)=>b.beam(k,at(u,z,d),at(u,v,d),run?w:s,run?s:w);
    post('gymWood',.012,.747,.112,.079,.052);
    post('white',.769,H-.624,.109,.056,.036);
    bar('gymWood',.113,.091,.181,.084,1,u-.086,u+.086);
    bar('gymWood',.208,.087,.046,.077,1,u-.074,u+.074);
    bar('white',.809,.076,.06,.061,1,u-.072,u+.072);
    consoleHead(b,at,u,H);
  }
}
