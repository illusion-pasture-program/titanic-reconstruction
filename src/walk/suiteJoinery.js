import {oakSuite} from '../ship/suiteBedrooms.js';
import {silkDoor} from './silkJoinery.js';
import {oval,turned} from './cabinetry.js';
import {roundRail} from './curves.js';

// H1724 and st0228. The long fields and short upper panels are bevelled
// into the face. Each course meets its neighbour at a common mitre.
export function oakField(b,p,x,u,z,h,base=.023,key='oak'){
  const ring=(i,d)=>[[x+i,z+i],[u-i,z+i],[u-i,h-i],[x+i,h-i]].map(([a,t])=>p(a,t,d));
  const size=Math.min(1,(u-x)/.225,(h-z)/.195);
  let prev=ring(0,base);
  for(const [i,d,tone] of [[.011,.009,.68],[.018,.008,.88],[.023,.002,.52],[.054,.021,1.04]]){
    const next=ring(i*size,base+d);
    for(let j=0;j<4;j++){
      const k=(j+1)%4;
      b.face(key,[prev[j],prev[k],next[k],next[j]],tone,null,null,j%2?[0,0,1]:null);
    }
    prev=next;
  }
  b.face(key,prev,.93,null,null,[0,0,1]);
}

// Installed on a single face of the working leaf. An adjacent cabin
// keeps its own scheme on the reverse even at a shared connecting door.
export function suiteLeaf(b,s,span,h,style){
  if(style==='canopy')return silkDoor(b,s,span,h);
  const p=(x,z,d)=>[x/span,s*d,z/h];
  const inset=Math.min(.084,.142*span);
  if(style==='suite'){
    for(const [a,c] of [[.082,.411],[.452,.516],[.558,.938]])
      oakField(b,p,inset,span-inset,a*h,c*h,.023,'walnut');
    return;
  }
  if(style==='figured'){
    // H1728, the dark face seen through the connecting doorway. A
    // single swept field above the lock rail with a flattened crown.
    const x=.146*span,w=span/2-x;
    for(const [lo,hi] of [[.073,.395],[.42,.51]])
      oakField(b,p,x,span-x,h*lo,h*hi,.023,'walnut');
    const ring=(i,d)=>{
      const path=[[x+i,h*.536+i],[span-x-i,h*.536+i]];
      for(let n=0;n<=32;n++){
        const t=Math.PI*n/32;
        path.push([span/2+(w-i)*Math.cos(t),h*.871+(.094*h-i)*Math.sin(t)]);
      }
      return path.map(([a,z])=>p(a,z,d));
    };
    let prev=ring(0,.023);
    for(const [i,d,t] of [[.009,.036,1.19],[.018,.029,.49],[.025,.037,1.25],[.032,.024,.42],[.059,.034,.98]]){
      const next=ring(i,d);
      for(let j=0;j<prev.length;j++){
        const k=(j+1)%prev.length;
        b.face('walnut',[prev[j],prev[k],next[k],next[j]],t,null,null,prev[k].map((v,i)=>v-prev[j][i]));
      }
      prev=next;
    }
    // Vertical convex field. A plan projection would collapse the arch.
    const fan=Array.from({length:prev.length-2},(_,i)=>[0,i+1,i+2]).flat();
    b.face('dark',prev,1.42,null,fan,[0,0,1]);
    return;
  }
  if(style==='dutch'){
    // H1725. Mitred lower field, lock rail and interlocking upper fields.
    oakField(b,p,inset,span-inset,.078*h,.387*h,.023);
    oakField(b,p,inset,span-inset,.419*h,.485*h,.023);
    const rect=(x,u,z,v)=>{
      const pts=[[x,z],[u,z],[u,v],[x,v],[x,z]];
      for(let j=1;j<pts.length;j++)for(const [d,t,key] of [[.026,.024,'oak'],[.038,.008,'walnut']]){
        const a=pts[j-1],c=pts[j],vert=a[0]===c[0];
        b.box(key,(a[0]+c[0])/2,s*d,Math.min(a[1],c[1])-(vert?0:t/(2*h)),
          vert?t/span:Math.abs(a[0]-c[0])+t/span,.012,vert?Math.abs(a[1]-c[1]):t/h);
      }
    };
    rect(.127,.873,.528,.94);
    rect(.376,.624,.601,.861);
    for(const u of [.127,.624])rect(u,u+.249,.697,.756);
    for(const z of [.529,.861])rect(.468,.532,z,z+.073);
    return;
  }
  if(style==='garlands'||style==='paleEntry'){
    const entry=style==='paleEntry';
    for(const [a,c] of [[.092,.415],[.446,.502],[.534,.927]]){
      const x=.059,u=span-x;
      oakField(b,p,x,u,h*a,h*c,.023,'white');
      const size=c-a<.1?.012:.031;
      const rim=[[x+size,h*a+size],[u-size,h*a+size],[u-size,h*c-size],[x+size,h*c-size]];
      for(const [j,[m,n]] of rim.entries()){
        const [y,z]=rim[(j+1)%4];
        b.face('suiteRule',[p(m,n,.045),p(y,z,.045),p(y+.004,z+.004,.045),p(m+.004,n+.004,.045)]);
      }
      if(entry&&a===.092){
        const count=Math.round((u-x-.08)/.036);
        for(let j=0;j<count;j++){
          const m=x+.04+(u-x-.08)*(j+.5)/count;
          b.box('white',m/span,s*.047,a+.022,.021/span,.012,c-a-.044,.81);
        }
      }
    }
    return;
  }
  for(const [a,c] of [[.074,.209],[.257,.77],[.819,.947]])
    oakField(b,p,inset,span-inset,a*h,c*h,.0225);
}
export function oakLining(b,p,l,o){
  const rail=oakSuite.dado;
  const pt=(x,z,d)=>p(x/l,z,d);
  const band=(k,x,u,z,h,d,tone=1)=>b.face(k,[pt(x,z,d),pt(u,z,d),pt(u,h,d),pt(x,h,d)],tone,null,null,[0,0,1]);
  const line=(z,d,w,t,key='oak')=>b.beam(key,pt(0,z,d),pt(l,z,d),w,t);
  const braid=z=>b.face('knotwork',[pt(0,z,.047),pt(l,z,.047),pt(l,z+.042,.047),pt(0,z+.042,.047)],
    1,[[0,0],[l,0],[l,1],[0,1]]);
  if(o){
    const head=o.sill+o.height;
    band('oakVelvet',0,l,head,-.14,.022);
    line(head+.035,.062,.055,.052);
    if(o.type!=='door'){
      band('oak',0,l,.007,o.sill,.023);
      line(o.sill,.054,.096,.042);
    }
    for(const x of [0,l]){
      const u=x?x-.009:.009;
      for(const [offset,depth,t] of [[0,.078,.047],[.032,.072,.013],[-.029,.083,.014]]){
        b.beam('oak',pt(u+offset,o.sill,depth),pt(u+offset,head+.056,depth),t,t);
      }
      for(let j=0;j<4;j++){
        const z=head-.057*j;
        b.rod('brass',pt(u,z,.097),pt(u,z,.106),.021,10,.014,.87,true);
      }
    }
  }else{
    band('oak',0,l,.006,rail,.022);
    band('oakVelvet',0,l,rail,-.145,.022);
    const n=Math.max(1,Math.round(l/.31));
    if(l/n>.141)for(let j=0;j<n;j++){
      const x=l*j/n+.031,u=l*(j+1)/n-.031;
      oakField(b,pt,x,u,.155,1.104);
      oakField(b,pt,x,u,1.161,rail-.156);
    }
    for(const [z,d,w,h] of [[.082,.045,.053,.132],[1.132,.03,.03,.041],
      [rail-.098,.04,.039,.068],[rail-.046,.043,.054,.044],[rail-.012,.057,.042,.023]])line(z,d,w,h);
    if(l>.1){
      for(const x of [.021,l-.063]){
        const a=pt(x,rail,.047),c=pt(x,-.223,.047);
        b.face('knotwork',[a,c,pt(x+.042,-.223,.047),pt(x+.042,rail,.047)],1,[[0,0],[c[2]-a[2],0],[c[2]-a[2],1],[0,1]]);
      }
      braid(rail+.002);
    }
  }
  line(-.25,.045,.013,.044,'dark');
  for(const [z,d,w,h] of [[-.038,.072,.126,.067],[-.083,.062,.097,.035],[-.135,.042,.074,.076],[-.175,.053,.095,.021],[-.197,.04,.066,.026]])line(z,d,w,h,'cream');
}

// A double bracket over the headboard, with the open mouths facing
// down. The two shades hang from the same arm and have scalloped rims.
export function readingPair(b,bed){
  const c=Math.cos(bed.angle),s=Math.sin(bed.angle);
  const p=(x,y,h)=>[bed.x+c*(x-bed.length/2-.042)-s*y,bed.y+s*(x-bed.length/2-.042)+c*y,bed.z+h];
  b.rod('brass',p(-.011,0,2.013),p(.057,0,2.013),.078,24,.059,1,true);
  b.rod('brass',p(.057,0,2.013),p(.182,0,2.013),.022,12,.035);
  b.rod('brass',p(.182,-.129,2.013),p(.182,.129,2.013),.024,16);
  for(const sign of [-1,1]){
    const [x,y,z]=p(.182,sign*.129,2.013);
    turned(b,'brass',x,y,z,[[-.142,.093],[-.108,.079],[-.097,.051],[-.079,.053],[-.055,.036],
      [-.04,.019],[.039,.029],[.053,.011],[.072,.007]],20);
    oval(b,'brass',x,y,z+.075,.012,.012,.015);
    oval(b,'opal',x,y,z-.151,.051,.051,.042);
    const at=(a,r,h)=>[x+r*Math.cos(a),y+r*Math.sin(a),z+h];
    const edge=[];
    for(let j=0;j<=64;j++){
      const a=j*Math.PI/32;
      edge.push(at(a,.114,-.193+.007*Math.cos(a*16)));
      if(j)b.face('opal',[edge[j-1],edge[j],at(a,.088,-.138),at(a-Math.PI/32,.088,-.138)],.8+.15*(j%2));
    }
    roundRail(b,'brass',edge,.004,5);
  }
}

// H1728. The wide bay behind the bed has a rectangular centre light
// between narrower round-headed panels, with medallions on the silk.
export function periodLining(b,p,l,o,dutch,roomWall=true,headWall=false,bedWall=false,benchWall=false){
  const k=dutch?'oak':'white',v=(x,h,d)=>p(x/l,h,d);
  const band=(key,x,u,z,h,d,uv)=>b.face(key,[v(x,z,d),v(u,z,d),v(u,h,d),v(x,h,d)],1,uv);
  const rail=(x,u,z,d,w,t,wood=k)=>b.beam(wood,v(x,z,d),v(u,z,d),w,t);
  const upright=(x,z,h,d,w,key=k)=>b.beam(key,v(x,z,d),v(x,h,d),w,w);
  const art=(key,x,u,z,h,d)=>band(key,x,u,z,h,d,[[0,0],[1,0],[1,1],[0,1]]);
  if(dutch||!roomWall)for(const [z,d,w,t] of [[-.029,.056,.102,.052],[-.066,.075,.089,.026],[-.103,.064,.079,.055],
    [-.143,.05,.065,.031],[-.168,.046,.057,.018],[-.195,.051,.078,.038]])rail(0,l,z,d,w,t);
  if(!dutch){
    if(!roomWall)for(const z of [-.139,-.207])rail(0,l,z,.087,.005,.005,'suiteRule');
    if(!o)return enamelPanels(b,v,l,headWall,bedWall,benchWall);
    if(o.type==='door')return enamelPortal(b,v,l,o);
  }
  if(o){
    const z=o.sill,h=z+o.height;
    band(k,0,l,h,-.004,.034);
    if(z>0){band(k,0,l,.004,z,.026);rail(0,l,z,.081,.116,.046)}
    for(const x of [.012,l-.012]){
      upright(x,z,h,.071,.058);
      for(const a of [-.021,0,.021])upright(x+a,z,h,.102,.009,dutch?'walnut':'cream');
    }
    rail(0,l,h,.083,.084,.041);
    if(o.type!=='door')return;
    // Cover the standard ship-side header on the decorated face.
    const head=Math.min(h+.164,p(.5,-.211)[2]-p(.5,0)[2]);
    if(head<h+.074)return;
    band(k,0,l,h-.014,head,.098);
    rail(0,l,head,.102,.096,.039);
    for(const a of [.032,l-.032])upright(a,0,h,.086,.062);
    rail(0,l,h,.107,.048,.032);
    for(const x of [.012,l-.012]){
      for(const [f,d,t] of [[0,.113,.064],[.27,.142,.081],[.59,.159,.093],[.89,.14,.082]]){
        const at=(a,z)=>v(x+a,h+f*(head-h)+z,d);
        b.beam(k,at(-t/2,0),at(t/2,0),.057,(head-h)*.31);
      }
      art('suiteRose',x-.038,x+.038,h+.029,h+.105,.197);
    }
    for(let j=.077;j<l-.058;j+=.032)rail(j,j+.018,head-.039,.106,.027,.032);
    return;
  }
  const dado=1.284;
  band(k,0,l,.002,dado,.022);
  rail(0,l,.074,.044,.061,.129);
  rail(0,l,dado,.051,.09,.056);
  rail(0,l,dado-.054,.041,.062,.02);
  if(dutch){
    band('dutchSilk',0,l,dado,-.141,.022);
    const n=Math.max(1,Math.round(l/.408));
    if(l/n>.15)for(let j=0;j<n;j++){
      const x=j*l/n+.029,u=(j+1)*l/n-.029;
      oakField(b,v,x,u,.169,.904);
      oakField(b,v,x,u,.943,1.201);
    }
    return;
  }
}

// H1728. The enamel frame is a separate layer from the hardware
// carried by the working door. All distances below are in metres.
function enamelTools(b,v){
  const patch=(key,a,u,z,h,d)=>b.face(key,[v(a,z,d),v(u,z,d),v(u,h,d),v(a,h,d)],1,[[0,0],[1,0],[1,1],[0,1]]);
  const bar=(x,u,z,d,t,w=t,k='white')=>b.beam(k,v(x,z,d),v(u,z,d),w,t);
  const stem=(x,z,h,d,t,k='white')=>b.beam(k,v(x,z,d),v(x,h,d),t,t);
  const border=(a,c,z,h,d,t,k)=>{
    for(const x of [a,c])stem(x,z,h,d,t,k);
    for(const y of [z,h])bar(a,c,y,d,t,t,k);
  };
  return {patch,bar,stem,border};
}

function enamelPortal(b,v,l,o){
  const {patch,bar,stem,border}=enamelTools(b,v);
  const h=o.height+o.sill;
  const top=v(l/2,-.217,.08)[2]-v(l/2,0,.08)[2];
  const entry=o.shared.length===1;
  patch('white',0,l,h,-.005,.045);
  for(const x of [.013,l-.013]){
    stem(x,.009,h,.073,.065);
    for(const u of [-.027,.027])stem(x+u,.006,h,.107,.005,'cream');
  }
  bar(0,l,h,.096,.047,.049);
  if(top-h<.125)return;
  // A separate ventilation grille over the passage door. The door
  // on the side of the access leg is a service door.
  if(entry){
    const high=Math.min(top-.034,h+.369),low=Math.max(h+.047,high-.153);
    b.face('white',[v(0,h+.019,.092),v(l,h+.019,.092),v(l,top,.092),v(0,top,.092)],[.89,.89,.29,.29]);
    border(.014,l-.014,low-.028,high+.028,.098,.016,'white');
    patch('dark',.095,l-.095,low,high,.096);
    border(.092,l-.092,low,high,.105,.013,'white');
    const n=Math.round((l-.19)/.023);
    for(let i=1;i<n;i++)stem(.095+i*(l-.19)/n,low,high,.11,.012);
    for(const x of [.052,l-.052])patch('husks',x-.023,x+.023,low,high,.104);
    return;
  }
  if(o.height<2.1)return;
  patch('white',0,l,h+.012,top,.092);
  bar(0,l,top,.104,.018,.058);
  border(.061,l-.061,h+.041,top-.021,.096,.004,'suiteRule');
  patch('festoon',.065,l-.065,h+.042,top-.022,.099);
  bar(0,l,h+.02,.125,.024,.009,'paint');
  for(let j=.019;j<l-.017;j+=.016)bar(j,j+.009,h+.023,.133,.019,.012);
  // Projecting scroll consoles sit astride the outer arrises of
  // the pilasters. Pair a beaded centre rib with two spiral cheeks.
  for(const x of [-.036,l+.036]){
    stem(x,.01,h+.028,.066,.077);
    for(const u of [-.034,.034])stem(x+u,.01,h+.028,.108,.004,'paint');
    const y=h+.023;
    const path=[[.079,y-.014],[.122,y-.014],[.116,y+.033],[.156,top-.053],[.153,top],[.078,top]];
    const cheek=s=>path.map(([d,z])=>v(x+s*.04,z,d));
    b.loft('white',cheek(-1),cheek(1));
    for(const s of [-1,1]){
      b.face('white',cheek(s));
      const coil=Array.from({length:27},(_,j)=>{
        const a=j*.308,r=.008+.024*j/26;
        return v(x+s*.041,top-.034+r*Math.sin(a),.131+r*Math.cos(a));
      });
      roundRail(b,'cream',coil,.005,6);
    }
    const cord=Array.from({length:21},(_,j)=>{
      const f=j/20;
      return v(x-.044+.088*f,top-.044-.044*Math.sin(Math.PI*f),.163-.019*Math.sin(Math.PI*f));
    });
    roundRail(b,'nickel',cord,.004,7);
    for(let j=0;j<11;j++){
      const f=j/10;
      b.rod('nickel',v(x,y+f*(top-y),.116+.039*f),v(x,y+f*(top-y),.122+.039*f),.004,6,.003,1,true);
    }
    bar(x-.046,x+.046,y,.104,.012,.056);
    patch('husks',x-.025,x+.025,h-.338,h+.01,.114);
  }
}

function enamelPanels(b,v,l,headWall,bedWall,benchWall){
  const {patch,bar,stem,border}=enamelTools(b,v);
  patch('white',0,l,.004,-.154,.025);
  if(headWall){
    // H1728, square return before the broad flat panel behind the bed.
    patch('white',.002,.164,.11,-.291,.036);
    b.face('white',[v(.164,-.316,.034),v(l,-.316,.034),v(l,-.363,.034),v(.164,-.363,.034)],.54);
    stem(.16,.1,-.293,.041,.009,'paint');
    bar(.164,l,-.306,.04,.024,.025,'paint');
    bar(.164,l,-.311,.056,.003,.006,'white');
  }
  if(bedWall){
    // Narrow vertical panel returns between the top rail and the silk.
    b.face('white',[v(.035,-.286,.03),v(l,-.286,.03),v(l,-.498,.03),v(.035,-.498,.03)],[1.57,1.57,1,1]);
  }
  bar(0,l,.071,.043,.128,.059);
  bar(0,l,.648,.052,.035,.074);
  bar(0,l,.61,.043,.015,.054);
  if(l<.29)return;

  const n=Math.max(1,Math.round(l/.734));
  const widths=headWall?[1]:bedWall?[.19,.544,.266]:benchWall?[.214,.262,.262,.262]:Array(n).fill(1/n);
  let start=0;
  for(const [i,f] of widths.entries()){
    const end=start+f*l;
    const a=start+(headWall?.252:bedWall&&!i?.061:benchWall?(i===0?.13:.074):i===0?.103:.038);
    const c=end-(i===widths.length-1?.103:bedWall&&!i?.083:benchWall?.074:.038);
    const mid=(a+c)/2;
    const arch=!headWall&&(bedWall?i!==1:i%2===0);
    const r=(c-a)/2,sag=arch?Math.min(.206,r*1.2):0;
    const spring=arch?-.378-sag:headWall?-.368:-.359,z=.706;
    const edge=(t,d,offset=0)=>v(mid+(r+offset)*Math.sin(t),spring+(sag+offset)*Math.cos(t),d);
    const count=arch?48:1;
    // Inlay is let into the face of the raised fillet. Run the repeat
    // along the actual arch and its two stiles.
    const origin=v(mid,bedWall&&!arch?-.465:-.484,.032)[2];
    const mouldings=[[.039,.002,.016,'white'],[.05,.012,.005,'suiteRule'],[.047,.022,.012,'white'],[.05,.031,.004,'suiteRule']];
    const ribbon=(p,q,t,u,length)=>{
      const n=Math.round(length/.045);
      b.face('enamelBeads',[p,q,t,u],.71,[[0,0],[n,0],[n,1],[0,1]]);
    };
    for(let j=0;j<count;j++){
      const u=Math.PI*(j/count-.5),w=Math.PI*((j+1)/count-.5);
      const x=mid+r*Math.sin(u),y=mid+r*Math.sin(w);
      const pts=[v(x,z,.032),v(y,z,.032),edge(w,.032),edge(u,.032)];
      const uv=pts.map((p,k)=>[(k===0||k===3?x:y)-mid+(bedWall&&!arch?.022:headWall?.123:0),p[2]-origin]);
      b.face('garlandSilk',pts,headWall?.51:bedWall?1.57:[.81,.81,1.56,1.56],uv);
      if(arch){
        for(const [d,o,t,key] of mouldings)b.beam(key,edge(u,d,o),edge(w,d,o),t,t);
        const repeats=Math.round(Math.PI*(sag+r)/.09);
        const t=j*repeats/count,q=(j+1)*repeats/count;
        b.face('enamelBeads',[edge(u,.05),edge(w,.05),edge(w,.05,.006),edge(u,.05,.006)],.8,
          [[t,0],[q,0],[q,1],[t,1]]);
      }
    }
    if(!arch){
      ribbon(v(a,spring,.05),v(c,spring,.05),v(c,spring+.006,.05),v(a,spring+.006,.05),c-a);
      for(const [d,o,t,key] of mouldings)bar(a-o,c+o,spring+o,d,t,t,key);
    }
    for(const [x,s] of [[a,-1],[c,1]]){
      ribbon(v(x,spring,.05),v(x,z,.05),v(x+s*.006,z,.05),v(x+s*.006,spring,.05),v(x,spring,.05)[2]-v(x,z,.05)[2]);
      for(const [d,o,t,key] of mouldings)
        stem(x+s*o,z,spring+(arch?0:o),d,t,key);
      if(arch&&r>.105){
        const outer=x+.023*s;
        bar(outer,outer-s*r*.55,-.34,.049,.004,.004,'suiteRule');
        stem(outer,-.34,-.34-sag*.58,.049,.004,'suiteRule');
        const path=Array.from({length:13},(_,j)=>{
          const t=j/12;
          return v(outer-s*r*.55*(1-Math.sin(t*Math.PI/2)),-.34-sag*.58*(1-Math.cos(t*Math.PI/2)),.049);
        });
        roundRail(b,'suiteRule',path,.002,5);
      }
    }
    if(arch){
      // Bow on the arch, tied into its bead. Loops flanking a raised knot.
      for(const s of [-1,1]){
        for(const f of [0,.008,.016]){
          const bow=Array.from({length:21},(_,j)=>{
            const a=j*Math.PI/20;
            return v(mid+s*(.036+f)*Math.sin(a),-.326+(.025-f*.3)*Math.sin(2*a)-f*.37,.058+.013*Math.sin(a)+f*.38);
          });
          roundRail(b,'nickel',bow,.004,6);
        }
        for(let j=0;j<12;j++){
          const a=j/11;
          const x=mid+s*(.025+.079*a);
          const z=-.348-.041*a*a;
          const pleat=(u,h,d)=>v(x+s*(u+.008*h),z-.96*a*u+.016*h,d);
          b.face(j%2?'suiteRule':'white',[pleat(0,0,.058),pleat(.007,0,.059),pleat(.007,1,.067),pleat(0,1,.067)],1.42);
        }
      }
      b.rod('nickel',v(mid,-.322,.049),v(mid,-.322,.069),.011,10,.008,1,true);
      if(!bedWall&&c-a>.43){
        const hook=Array.from({length:13},(_,j)=>v(mid,1.78+.074*(j/12)**3,.04+.074*j/12));
        roundRail(b,'nickel',hook,.006,7);
        b.rod('nickel',v(mid,1.78,.028),v(mid,1.78,.052),.022,12,.017,1,true);
      }
    }
    if(i&&!bedWall){
      border(start-.022,start+.022,-.64,-.327,.04,.003,'suiteRule');
      patch('husks',start-.019,start+.019,-.625,-.332,.044);
    }
    bar(a,c,z,.043,.018,.023);
    bar(a-.012,c+.012,z-.011,.05,.004,.004,'suiteRule');
    oakField(b,v,a,c,.164,.55,.026,'white');
    start=end;
  }
}
