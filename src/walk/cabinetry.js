import {polygon,raise,timber} from './batch.js';
import {Vector3} from 'three';

const twopi=2*Math.PI,signs=[-1,1];
export const local=([x,y,z],u,v,h)=>[x+u,y+v,z+h];

// Polished edges, rolled fabric and turned parts, in fitting coordinates.
// Keep one continuous wrap around a turned wooden part. Projecting each
// facet in isolation restarts the very same grain on every side.
export function woodRings(b,k,p,q,r,shade=1,width=1){
  const n=p.length;
  let w=0;
  for(let i=0;i<n;i++){
    const j=(i+1)%n,v=w;
    const mid=(i+.5)*twopi/n;
    w+=twopi*r/n*(width===1?1:Math.hypot(Math.sin(mid),width*Math.cos(mid)));
    b.face(k,[p[i],p[j],q[j],q[i]],shade,[[p[i][2],v],[p[j][2],w],[q[j][2],w],[q[i][2],v]]);
  }
}
export function turned(b,k,x,y,z,profile,n=16,width=1){
  let p=null;
  const wrap=timber(k)?Math.max(...profile.map(row=>row[1])):0;
  for(const [h,r,c=1] of profile){
    const q=polygon(x,y,z+h,r,r*width,n);
    // Flat shoulders and table tops use a continuous planar cut.
    // Unwrapping them along the shaft would collapse U to a point.
    if(p&&wrap&&Math.abs(p[0][2]-q[0][2])<1e-7)b.loft(k,p,q,c);
    else if(p&&wrap)woodRings(b,k,p,q,wrap,c,width);
    else if(p)b.loft(k,p,q,c,[0,0,1]);
    p=q;
  }
}
export function oval(b,k,x,y,z,a,d,h,n=14){
  turned(b,k,x,y,z,Array.from({length:9},(_,i)=>{
    const t=i*twopi/16;
    return [-h*Math.cos(t),a*Math.sin(t),.8+.2*i/8];
  }),n,d/a);
}
export function cushion(b,k,x,y,z,w,d,h,r=.045){
  const edge=Math.min(.48*h,r,.48*w,.48*d);
  const loop=(inset,lift)=>Array.from({length:16},(_,i)=>{
    const j=Math.floor(i/4),a=(j+(i%4)/3)*Math.PI/2;
    return [x+(j===1||j===2?-1:1)*(w/2-edge)+(edge-inset)*Math.cos(a),
      y+(j>1?-1:1)*(d/2-edge)+(edge-inset)*Math.sin(a),z+lift];
  });
  const lower=loop(.8*edge,0),a=loop(0,edge),c=loop(0,h-edge),top=loop(.8*edge,h);
  b.loft(k,lower,a,.77);b.loft(k,a,c,.91);b.loft(k,c,top);
  b.face(k,top);b.face(k,lower,.6);
}

// Cut both sides of the pad around the actual uprights. Each ring and
// both triangulated caps follow the recesses, including the rolled edge.
// All limits are measured from the chair centre, in fitting coordinates.
export function fittedSeat(b,k,{half,rear,front,z,h,corner,arm}){
  const limit=arm?.radius?arm.y+arm.radius:arm?.high??corner?.forward??rear;
  const round=Math.min(.014,h*.27,(front-limit)*.25);
  const ring=(inset,lift)=>{
    const x=half-inset,y=front-inset,side=[];
    if(corner){
      const u=corner.inner-inset,v=corner.forward+inset;
      side.push([u-.006,rear+inset],[u,rear+inset+.006],[u,v],[x-.004,v],[x,v+.004]);
    }else side.push([x-.012,rear+inset],[x,rear+inset+.012]);
    if(arm?.radius){
      // Round supports leave a semicircular recess instead of an
      // empty square at either side of a turned spindle.
      const r=arm.radius+inset;
      side.push([x,arm.y-r-.004]);
      for(let i=0;i<=8;i++){
        const a=i*Math.PI/8;
        side.push([arm.x-r*Math.sin(a),arm.y-r*Math.cos(a)]);
      }
      side.push([x,arm.y+r+.004]);
    }else if(arm){
      const u=arm.inner-inset,a=arm.low-inset,c=arm.high+inset;
      side.push([x,a-.004],[x-.004,a],[u,a],[u,c],[x-.004,c],[x,c+.004]);
    }
    side.push([x,y-round],[x-.29*round,y-.29*round],[x-round,y]);
    return [...side,...side.slice().reverse().map(([u,v])=>[-u,v])].map(([u,v])=>[u,v,z+lift]);
  };
  const bottom=ring(.004,0),lower=ring(0,.008),upper=ring(0,h-round),top=ring(round*.62,h);
  b.loft(k,bottom,lower,.77);
  b.loft(k,lower,upper,.91);
  b.loft(k,upper,top);
  b.face(k,top);
  b.face(k,bottom,.6);
}

// A rolled enamel rim and a flat well. Keep the drain end steeper
// than the backrest, with the feet seated under the load-bearing flat.
export function rollTop(b,w,d){
  const n=64,half=w/2,side=d/2;
  const ring=(z,a,c,shift=0)=>Array.from({length:n},(_,i)=>{
    const t=i*twopi/n,u=Math.cos(t),v=Math.sin(t);
    const scale=Math.pow(u**4+v**4,-.25);
    return [shift+a*u*scale,c*v*scale,z];
  });
  const base=ring(.129,half-.217,side-.111,.059);
  b.face('china',base.slice().reverse(),.75);
  const sections=[base];
  for(const [z,a,c,x=0] of [
    [.143,.181,.092,.055],[.184,.148,.071,.047],[.264,.114,.055,.039],
    [.521,.049,.032,.005],[.544,.036,.026],[.551,.013,.011],
    [.559,.005,.004],[.573,.004,.003],[.584,.011,.009],
    [.589,.022,.018],[.587,.031,.027],[.578,.041,.036],
    [.552,.047,.042],[.49,.065,.049,.009],[.27,.145,.079,.043],
    [.214,.18,.102,.055],[.183,.218,.127,.063],[.176,.247,.142,.063]
  ]){
    sections.push(ring(z,half-a,side-c,x));
  }
  // Keep highlights continuous around the rolled edge and the backrest.
  const normals=sections.map((loop,i)=>loop.map((p,j)=>{
    const diff=(a,b)=>new Vector3(...a).sub(new Vector3(...b)).normalize();
    const arc=diff(loop[(j+1)%n],loop[(j+n-1)%n]);
    const up=i?diff(p,sections[i-1][j]):new Vector3(0,0,1);
    if(i+1<sections.length)up.add(diff(sections[i+1][j],p));
    return arc.cross(up).normalize().toArray();
  }));
  for(let i=1;i<sections.length;i++)for(let j=0;j<n;j++){
    const k=(j+1)%n;
    const quad=rows=>[rows[i-1][j],rows[i-1][k],rows[i][k],rows[i][j]];
    b.face('china',quad(sections),1,null,null,null,quad(normals));
  }
  b.face('china',sections.at(-1));
  for(const i of signs)for(const j of signs){
    const x=.059+i*(half-.217)*.76,y=j*(side-.111)*.68;
    const foot=(z,s)=>[x+i*s*.035,y+j*s*.042,z];
    b.rod('brass',foot(0,1),foot(.021,1),.036,14,.039,1,true,true);
    b.rod('brass',foot(.02,1),foot(.087,.4),.029,14,.019,1,false,true);
    b.rod('brass',foot(.087,.4),foot(.144,0),.019,14,.057,1,true,true);
  }
  const x=half-.034;
  for(const s of signs){
    const p=(z,u=0)=>[x-u,s*.119,z];
    b.rod('brass',p(.534),p(.666),.016,12,.016,1,true,true);
    b.rod('brass',p(.581),p(.596),.029,16,.023,1,true,true);
    b.rod('brass',p(.637),p(.637,.121),.013,14,.013,1,true,true);
    b.rod('brass',p(.637,.116),p(.609,.116),.014,14,.017,1,true,true);
    b.rod('china',p(.664,.037),p(.664,-.027),.009,12,.009,1,true,true);
  }
  for(const [r,z,k] of [[.036,.18,'brass'],[.026,.182,'iron']])
    b.rod(k,[half-.263,0,.175],[half-.263,0,z],r,20,r,1,true,true);
}

function legs(b,k,x,y,z,w,d,h,r=.035){
  for(const i of signs)for(const j of signs){
    const X=x+i*(w/2-r),Y=y+j*(d/2-r);
    turned(b,k,X,Y,z,[[0,.64*r],[.04,r],[.067,.76*r],[h*.6,.81*r],[h*.69,1.07*r],
      [h*.74,r],[h*.79,.7*r],[h-.01,1.07*r]],8);
    b.box(k,X,Y,z+h-.025,2.06*r,2.06*r,.035);
  }
}

function drawers(b,x,y,z,w,d,h,n,wood='walnut'){
  b.box('dark',x,y,z,w,d,h,.78);
  for(let i=0;i<n;i++){
    const a=z+i*h/n+.006,t=h/n-.012;
    b.box(wood,x,y+d/2+.006,a,w-.023,.018,t);
    b.box(wood,x,y+d/2+.014,a+.018,w-.084,.018,t-.036,1.16);
    for(const sign of signs){
      const p=[x+sign*w*.259,y+d/2+.025,a+t*.51];
      b.rod('brass',p,local(p,0,.014,0),.024,10,.02,1,true);
      b.rod('brass',local(p,0,.01,0),local(p,0,.042,0),.008,8,.013,1,true);
    }
  }
}
// Plain tubular two-high berths for crew and steerage. Galvanized
// frames, thin springs and wool blankets are a design interpretation.
function steerage(b,w,d,single=false){
  const l=w/2-.036,t=d/2-.032;
  for(const i of signs)for(const j of signs){
    const at=z=>[i*l,j*t,z];
    b.rod('steel',at(.014),at(single?.844:1.881),.021,7);
    b.rod('gunmetal',at(0),at(.037),.031,8,.031,1,true);
    for(const h of single?[.312,.818]:[.312,1.292,1.857])b.rod('paint',at(h),at(h+.034),.025,7,.024,1,true);
  }
  for(const z of single?[.355]:[.355,1.335]){
    for(const j of signs){
      b.rod('steel',[-l,t*j,z],[l,t*j,z],.024,7);
      b.rod('steel',[l*j,-t,z+.262],[l*j,t,z+.262],.019,7);
    }
    b.box('gunmetal',0,0,z-.034,w-.075,d-.062,.034);
    cushion(b,'canvas',0,0,z,w-.09,d-.07,.092,.035);
    cushion(b,'linen',-.652,0,z+.095,.375,d-.124,.086,.038);
    cushion(b,'wool',.171,0,z+.076,1.42,d-.085,.052,.026);
    b.box('linen',-.477,0,z+.127,.129,d-.106,.011);
    for(const i of [0,1])b.box('canvas',.681+i*.048,0,z+.13,.023,d-.112,.007);
    for(const x of [-.625,.827])b.rod('steel',[x,t,z],[x,t,z+.282],.012,6);
    b.rod('paint',[-.649,t,z+.281],[.849,t,z+.281],.017,7);
  }
  if(single)return;
  for(const x of [-l,-.625])b.rod('steel',[x,t,.321],[x,t,1.34],.014,6);
  for(let i=1;i<=3;i++){
    const z=.343+i*.241;
    b.rod('gunmetal',[-l,t,z],[-.625,t,z],.014,6);
  }
}
function sleeping(b,k,w,d){
  const double=k==='bunk'||k==='cot',m=double?'white':'walnut',full=k==='bed'||k==='bedstead';
  for(const side of signs){
    const x=side*(w/2-.048);
    for(const a of signs){
      const y=a*(d/2-.036),h=double?1.89:(side<0?.98:.81);
      b.rod(m,[x,y,0],[x,y,h],.032,10);
      for(const l of [.055,h-.07,h])b.rod('brass',[x,y,l-.022],[x,y,l],.034,10,.034,1,true);
      oval(b,'brass',x,y,h+.036,.035,.035,.042,10);
    }
    if(!double){
      b.box(m,x,0,.33,.056,d-.08,side<0?.59:.43);
      b.box('dark',x+side*.031,0,.45,.015,d-.19,side<0?.37:.23);
      b.box(m,x+side*.04,0,.48,.012,d-.25,side<0?.31:.17,1.16);
    }
  }
  if(full)drawers(b,0,-.06,.07,w-.18,d-.19,.31,2);
  for(const z of double?[.39,1.37]:[.43]){
    b.box(m,0,0,z-.093,w-.06,d-.07,.095);
    b.box('brass',0,(d-.08)/2,z-.056,w-.08,.019,.023);
    cushion(b,'linen',0,0,z,w-.075,d-.09,.139,.06);
    cushion(b,'linen',-w/2+.296,.012,z+.137,.39,d-.17,.128,.068);
    cushion(b,full?'damask':'wool',.233,0,z+.082,w-.562,d-.06,.101);
    cushion(b,'linen',-w/2+.52,0,z+.113,.21,d-.044,.077,.018);
    for(const i of [0,1])b.box('gold',w/2-.26-i*.041,0,z+.18,.014,d-.106,.005);
    if(double){
      for(const x of [-.52,.79])b.rod('brass',[x,d/2-.048,z],[x,d/2-.048,z+.318],.016,8);
      b.rod('brass',[-.54,d/2-.048,z+.315],[.81,d/2-.048,z+.315],.017,8,.017,1,true);
    }
  }
  if(double){
    const y=d/2-.033;
    for(const x of [-.885,-.675]){
      b.rod('brass',[x,y,.371],[x,y,1.536],.015,7);
      for(const z of [.382,1.342])b.rod('gold',[x,y-.065,z],[x,y+.017,z],.018,8);
    }
    for(let j=0;j<4;j++)b.box('gold',-.78,y,.5+j*.245,.23,.055,.025);
  }
}
function enameled(b,x,y,z,d){
  // Hollow enamel bowl with a turned-out rim and brass drain.
  turned(b,'china',x,y,z,[[-.127,.045],[-.06,d*.8],[0,d],[.016,d],[.018,d-.012],
    [.003,d-.015],[-.055,d*.71],[-.107,.043],[-.107,0]],24,.79);
  b.rod('brass',[x,y,z-.11],[x,y,z-.102],.021,12,.018,1,true);
}
export const mirrorPlate=(w,d)=>({y:-d*.39+.048,z:1.054,width:w-.167,depth:.006,height:.51});
function washstand(b,w,d){
  const y=-d*.39;
  drawers(b,0,-.023,.095,w-.081,d-.105,.657,2);
  b.box('walnut',0,-.02,.018,w-.046,d-.12,.086);
  b.box('china',0,y,.74,w,.036,.34);
  b.box('walnut',0,y,1.002,w-.073,.058,.613);
  b.box('brass',0,y+.03,1.039,w-.134,.032,.546);
  const q=mirrorPlate(w,d);
  b.box('mirror',0,q.y,q.z,q.width,q.depth,q.height);
  b.box('walnut',0,y,1.604,w,.104,.044);
  b.box('china',0,-.003,.73,w-.029,d-.04,.051);
  enameled(b,0,.031,.846,.207);
  for(const x of [-.19,.19]){
    const p=[x,-.143,.78];
    b.rod('brass',p,raise(p,.148),.017);
    b.rod('brass',raise(p,.106),local(p,0,.093,.106),.014);
    b.rod('brass',local(p,0,.092,.106),local(p,0,.092,.07),.014);
    oval(b,'china',x,-.143,.943,.029,.029,.017,12);
  }
}
function chair(b,x,y,s=1,tint='velvet',h=.89){
  const span=.414,depth=.398,r=.026;
  legs(b,'walnut',x,y,0,span,depth,.415,r);
  b.box('walnut',x,y,.392,.421,.43,.05);
  // Keep the front overhang on both orientations. All five back
  // uprights stand behind the cushion on the rear frame.
  const back=depth/2-r,v=y-back*s,limit=back-.02;
  cushion(b,tint,x,y+(.21-limit)*s/2,.442,.437,.21+limit,.058,.027);
  for(const sign of signs)b.box('walnut',x+sign*(span/2-r),v,.442,.034,.038,h-.446);
  for(let j=-1;j<2;j++)b.box('walnut',x+j*.085,v,.43,.035,.02,h-.481);
  b.box('walnut',x,v,h-.094,.416,.049,.095);
  b.box('oak',x,v+.023*s,h-.071,.331,.008,.038);
}

function couch(b,w,d,material='leather'){
  legs(b,'walnut',0,0,0,w-.113,d-.095,.18,.044);
  b.box('walnut',0,0,.143,w-.055,d-.062,.164);
  b.box('brass',0,d/2-.024,.273,w-.083,.008,.014);
  cushion(b,'velvet',0,.035,.29,w-.166,d-.129,.157,.061);
  cushion(b,material,0,Math.max(-d*.373,.081-d/2),.237,w-.064,.161,.714,.072);
  for(const s of signs){
    const x=s*(w/2-.072);
    b.box('walnut',x,0,.216,.082,d-.042,.418);
    cushion(b,material,x,0,.546,.141,d-.016,.122,.05);
    b.rod('brass',[x,d*.469,.308],[x,d*.469,.559],.014,8);
  }
  for(let i=0;i<3;i++)for(let j=.159;j<w-.13;j+=.146)
    oval(b,'brass',j-w/2-(i%2)*.047,-d*.373+.079,.539+.132*i,.009,.009,.009,6);
  b.box('walnut',0,-d*.373,.929,w-.04,.075,.043);
}

export function papers(b,x,y,z){
  for(let j=0;j<3;j++)b.box('linen',x+j*.025,y,z+j*.003,.285,.21,.003,.93+j*.035,.08*j);
  b.box('ink',x,y,z+.012,.159,.009,.009,1,.61);
}
export function lamp(b,x,y,z){
  turned(b,'brass',x,y,z,[[0,.094],[.014,.094],[.04,.043],[.065,.024],[.245,.014],[.26,.037],[.321,.018]],14);
  turned(b,'frosted',x,y,z,[[.22,.113],[.236,.113],[.353,.057],[.363,.059]],16);
  turned(b,'brass',x,y,z,[[.218,.115],[.229,.115],[.232,.113]],16);
}

function writing(b,k,w,d){
  const study=k==='desk',y=study?-.17:0;
  const span=study?.61:d-.037;
  if(study){
    drawers(b,-w/2+.239,y-.024,.085,.386,.54,.646,4);
    b.box('dark',-w/2+.239,y-.018,0,.403,.553,.09);
    chair(b,.137,.263,-1);
    for(const v of [-.227,.227])b.box('walnut',w/2-.095,y+v,0,.073,.073,.738);
  }else{
    legs(b,'oak',0,y,0,w-.17,d-.155,.718,.043);
    b.box('walnut',0,0,.223,w-.159,.082,.058);
  }
  b.box('walnut',0,y,.678,w-.112,span-.05,.071);
  b.box('oak',0,y,.741,w,span,.048);
  if(study){
    b.box('green',.12,y,.79,.627,.43,.005);
    papers(b,.09,y,.796);lamp(b,-.458,y-.101,.791);
  }else{
    b.box('linen',0,0,.791,w-.309,d-.213,.007);
    for(let j=0;j<11;j++)b.box('steel',-.46+.09*j,0,.798,.0012,.581,.001);
    for(let j=0;j<6;j++)b.box('steel',0,-.24+.078*j,.798,1.175,.001,.001);
    for(const s of signs)b.rod('canvas',[w*.39*s,-.344,.823],[w*.39*s,.331,.823],.036,12,.036,1,true);
    lamp(b,.558,-.281,.79);
  }
}

export function crockery(b,x,y,z,s=1){
  turned(b,'china',x,y,z,[[.006,0],[.006,.075],[.024,.116],[.031,.117],[.028,.083],[.012,.069],[.012,0]],20);
  b.rod('brass',[x,y,z+.031],[x,y,z+.032],.114,20,.114);
  turned(b,'china',x-.16*s,y-.086*s,z,[[0,.032],[.086,.047],[.089,.043],[.008,.029]],12);
  b.box('silver',x+.14*s,y,z+.008,.012,.176,.006);
}
function table(b,k,w,d){
  if(k==='table'){
    turned(b,'mahogany',0,0,0,[[0,.229],[.04,.229],[.073,.071],[.112,.093],[.256,.058],
      [.304,.074],[.359,.048],[.626,.047],[.693,.154],[.714,.216]],16);
    b.rod('walnut',[0,0,.694],[0,0,.748],d*.49,24,d*.49,1,true);
    crockery(b,0,.04,.748);
    return;
  }
  const n=3;
  legs(b,'oak',0,0,0,w-.215,.712,.69,.046);
  b.box('walnut',0,0,.642,w-.132,.737,.112);
  b.box(k==='mess'?'oak':'linen',0,0,.726,w-.032,.89,.059);
  for(let i=0;i<n;i++)for(const s of signs){
    const x=(i-(n-1)/2)*(w-.39)/n;
    chair(b,x,s*(d/2-.222),-s,'leather');
    crockery(b,x,s*.253,.785,s);
  }
}

function storage(b,k,w,d,h){
  const y=-.031;
  if(k==='cabinet'){
    drawers(b,0,y,.105,w-.06,d-.118,h-.163,5);
    b.box('walnut',0,y,.013,w-.051,d-.085,.094);
    b.box('oak',0,0,h-.06,w,d,.06);
  }else if(k==='wardrobe'){
    b.box('walnut',0,y,.049,w-.038,d-.095,h-.115);
    b.box('dark',0,y,.009,w-.01,d-.078,.081);
    b.box('dark',0,y,h-.07,w,d-.07,.068);
    for(const s of signs){
      const x=s*w*.219,v=d/2-.085;
      b.box('mahogany',x,v,.155,w*.416,.047,h-.33);
      b.box('walnut',x,v+.025,.248,w*.321,.025,h-.501,1.16);
      b.box('brass',s*.058,v+.03,.824,.031,.044,.143);
      oval(b,'brass',s*.058,v+.061,.901,.023,.023,.023,10);
    }
  }else{
    b.box('walnut',0,-d*.46,.02,w,.026,h-.04);
    for(const s of signs)b.box('walnut',s*(w-.042)/2,0,0,.042,d,h);
    for(let j=0;j<5;j++){
      const z=.055+(h-.103)*j/4;
      b.box('oak',0,0,z,w,d,.039);
      if(j===4)continue;
      for(let i=0;i<4;i++){
        const x=-w*.36+i*w*.24;
        if(k==='pantry'||k==='dresser'){
          for(let a=0;a<3+j;a++)b.rod('china',[x,0,z+.04+.022*a],[x,0,z+.061+.022*a],.09,12,.118,1,true);
        }else b.box(i%2?'canvas':'dark',x,0,z+.04,.231,d-.082,.181+i*.026);
      }
    }
  }
}

export function cabinetry(b,k,w,d,h){
  switch(k){
    case 'singleRack':case 'steerage':steerage(b,w,d,k==='singleRack');break;
    case 'bedstead':case 'bed':case 'berth':case 'bunk':case 'cot':sleeping(b,k,w,d);break;
    case 'silk':couch(b,w,d,'velvet');break;
    case 'sofaBerth':case 'sofa':case 'armchair':case 'settee':couch(b,w,d);break;
    case 'staffTable':
      legs(b,'oak',0,0,0,w-.24,d-.17,.73,.047);
      b.box('walnut',0,0,.628,w-.166,d-.106,.103);
      b.box('oak',0,0,.729,w,d,.066);
      break;
    case 'mess':case 'dining':case 'table':table(b,k,w,d);break;
    case 'desk':case 'chart':writing(b,k,w,d);break;
    case 'cabinet':case 'wardrobe':case 'pantry':case 'shelves':case 'dresser':storage(b,k,w,d,h);break;
    case 'wash':washstand(b,w,d);break;
    case 'wc':
      turned(b,'china',0,.037,0,[[0,.141],[.045,.138],[.162,.091],[.329,.207],[.412,.214],
        [.417,.187],[.339,.162],[.226,0]],22,1.27);
      turned(b,'walnut',0,.037,0,[[.417,.213],[.445,.215],[.452,.157],[.42,.156]],22,1.27);
      b.box('walnut',0,-.27,.506,.415,.178,.333);b.box('oak',0,-.27,.826,.44,.19,.031);
      b.rod('brass',[0,-.258,.15],[0,-.258,.523],.032);
      break;
    case 'bath':rollTop(b,w,d);break;
    case 'plant':
      turned(b,'brass',0,0,0,[[0,.134],[.31,.186],[.38,.207],[.416,.209],[.422,0]],20);
      for(let i=0;i<18;i++){
        const a=i*2.4,h=.65+.034*i;
        const pt=(u,v)=>[u*Math.cos(a)+v*Math.sin(a),u*Math.sin(a)-v*Math.cos(a),.39+h*Math.sin(u*6.4)];
        for(let j=0;j<9;j++){
          const leaf=(i,s)=>pt(i*.034,s*.054*Math.sin(i*Math.PI/9));
          b.face(i%2?'green':'leaf',[leaf(j,-1),leaf(j+1,-1),leaf(j+1,1),leaf(j,1)]);
        }
      }
      break;
    default:return false;
  }
  return true;
}
