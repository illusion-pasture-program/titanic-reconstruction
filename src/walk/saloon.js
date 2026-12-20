import {cushion,fittedSeat,turned,crockery,oval,papers} from './cabinetry.js';
import {raise,reviewPart} from './batch.js';
import {LayoutConflict} from '../ship/relativeLayout.js';

const signs=[-1,1];
// Olympic, Shipbuilder Plate II. Read the feet and arm profile on the
// isolated side chair, the return and tack spacing on the nearer pair.
// The wood sections, leather colour and concealed cross rail are inferred.
function scrollArm(b,x,back,tip){
  const span=tip-back;
  // Sweep the hand rest through the scroll in the side elevation.
  const path=[[0,.609,.034],[.1,.607,.029],[.24,.598,.021],[.45,.589,.017],
    [.65,.588,.016],[.81,.593,.016],[.94,.602,.015]]
    .map(([f,z,r])=>[back+span*f,z,r]);
  for(let j=0;j<=15;j++){
    const a=j*Math.PI/6,r=.026-.0015*j;
    path.push([tip+r*Math.sin(a),.58+r*Math.cos(a),.010-.00045*j]);
  }
  // A recessed core closes the eye, leaving the winding proud on both faces.
  b.rod('walnut',[x-.016,tip,.58],[x+.016,tip,.58],.019,12,.019,.57,true);
  let last;
  for(let i=0;i<path.length;i++){
    const [y,z,r]=path[i],a=path[Math.max(0,i-1)],c=path[Math.min(path.length-1,i+1)];
    const dy=c[0]-a[0],dz=c[1]-a[1],len=Math.hypot(dy,dz);
    const row=[[-.016,1],[.016,1],[.021,.62],[.021,-.64],[.015,-1],[-.015,-1],[-.021,-.64],[-.021,.62]]
      .map(([u,t])=>[x+u,y-t*r*dz/len,z+t*r*dy/len]);
    if(last)b.loft('walnut',last,row,i>12?.78:1.08,[0,dy/len,dz/len]);
    if(!i||i===path.length-1)b.face('walnut',row,.77,null,[0,1,2,0,2,3,0,3,4,0,4,5,0,5,6,0,6,7]);
    last=row;
  }
}

function diningBack(b,half,back,h,base){
  // A continuous edge around the padded panel. Nail centres follow
  // the same profile and the slight rake of the back.
  const crest=t=>h-.018*(1-Math.cos(Math.PI*1.5*t))-.014*t**12;
  const rear=(t,z)=>back+.009*t*t-.036-.014*(z-base)/(h-base);
  const tack=(x,y,z,slope=0)=>{
    const p=[x,y-.003,z];
    const edge=i=>[x+.005*Math.cos(i*Math.PI/3),y+slope*.005*Math.cos(i*Math.PI/3),z+.005*Math.sin(i*Math.PI/3)];
    for(let j=0;j<6;j++)b.face('brass',[p,edge(j),edge(j+1)],.57);
  };
  let last;
  for(let j=-10;j<=10;j++){
    const t=j/10,x=half*t,top=crest(t),end=Math.abs(j)===10?.008:0;
    const row=[[.009,base],[.054,base],[.066-end,base+.015],
      [.072-end,base+.093],[.067-end,top-.029],[.057-end,top-.007],[.043,top],
      [.014,top],[end,top-.014],[end,base+.013]].map(([v,z])=>[x,rear(t,z)+v,z]);
    if(last)b.loft('morocco',last,row,.96);
    if(Math.abs(j)===10)b.face('morocco',row,.85,null,
      [0,1,2,0,2,9,9,2,3,9,3,8,8,3,4,8,4,5,8,5,6,8,6,7]);
    last=row;
  }
  for(let j=-8;j<=8;j++){
    const t=j/8*(1-.021/half);
    for(const z of [base+.016,crest(t)-.02])tack(half*t,rear(t,z)+.0006,z,.018*t/half);
    if(Math.abs(j)===8)for(let n=1;n<11;n++){
      const z=base+.016+(crest(t)-base-.036)*n/11;
      tack(half*t,rear(t,z)+.0006,z,.018*t/half);
    }
  }
  for(let j=-7;j<=7;j++)tack((half-.048)*j/7,back-.02,.359);
}

export function diningChair(b,w,d,h){
  b=reviewPart(b,'chair frame');
  if(!(w>.16&&d>.32&&h>.79))throw new LayoutConflict('D/dining/host',!(w>.16)?'X':!(d>.32)?'Y':'Z','No room for arm scroll and back');
  const x=w/2-.024,back=.053-d/2,front=d/2-.036;
  const tip=front-.085,support=tip-.049,rail=.082;
  const k='walnut',post=.02,clear=post+.0008,inner=x-clear;
  const frame=.342,deck=.395,shoulder=.467,base=.538;
  // Carry the leg axes through the apron and pad. The turned sections
  // above the square blocks finish against the back and hand rests.
  b.box(k,0,(front+back+post)/2,frame,2*(x-post),front-back+post,deck-frame);
  b.box('morocco',0,back-post/2,frame,2*(x-post),post,deck-frame,.84);
  fittedSeat(reviewPart(b,'chair seat'),'morocco',{half:x+post,rear:back-post,front:d/2-.008,z:deck,h:shoulder-deck,
    corner:{inner,forward:back+clear},arm:{inner,low:support-clear,high:support+clear}});
  const leg=[[0,.014],[.013,.018],[.028,.013],[.039,.016],[.054,.012],
    [.066,.017],[.099,.017],[.111,.013],[.133,.021],[.161,.0225],[.194,.018],
    [.236,.014],[.291,.012],[.304,.018],[.317,.015],[.328,.021],[frame,.019]];
  for(const s of signs){
    const u=x*s;
    b.box(k,u,(front+back)/2+post,frame,2*post,front-back,deck-frame);
    b.box(k,u,back,frame,2*post,2*post,shoulder-frame);
    b.box(k,u,support,deck,2*post,2*post,shoulder-deck);
    for(const y of [back,front])turned(b,k,u,y,0,leg,8);
    b.beam(k,[u,back,rail],[u,front,rail],.023,.029);
    turned(b,k,u,back,shoulder,[[0,.018],[.009,.014],[.019,.019],
      [.031,.013],[.05,.013],[.06,.017],[base-shoulder,.014]],8);
    turned(b,k,u,support,shoulder,[[0,.018],[.008,.022],[.019,.016],
      [.033,.021],[.05,.023],[.073,.02],[.088,.015],[.106,.02],[.12,.018]],8);
    scrollArm(reviewPart(b,'chair arms'),u,back+.014,tip);
  }
  b.beam(k,[-x,0,rail],[x,0,rail],.019,.024);
  diningBack(reviewPart(b,'chair back'),x+.017,back,h,base);
}
function chair(b,w,d,material){
  const cane=material==='canvas',k=cane?'oak':'walnut',depth=d/2;
  const arm=w/2-.04,back=.054-depth,seat=.408;
  const support={x:w*.42,y:.176,radius:.028};
  for(const s of signs){
    const x=s*support.x;
    const p=[x,depth-.062,0];
    b.rod(k,p,raise(p,.39),.018,6,.033);
    b.rod('brass',p,raise(p,.047),.021,6);
    b.beam(k,[x,.065-depth,.001],[x,.039-depth,.83],.034,.036);
    if(!cane){
      b.rod(k,[x,support.y,seat],[x,support.y,.541],support.radius,8,.023);
      cushion(b,material,s*arm,-.018,.559,.076,d-.045,.088,.027);
      b.box(k,s*arm,-.018,.541,.064,d-.051,.027);
    }
  }
  b.box(k,0,.012,.34,w-.043,d-.047,.068);
  fittedSeat(b,material,{half:(w-.025)/2,rear:back+(cane?.019:.053),front:depth-.012,
    z:seat,h:cane?.033:.078,arm:cane?null:support});
  if(cane){
    for(let j=-4;j<=4;j++)b.box(k,.041*j,back,.415,.013,.019,.404);
    for(let j=0;j<9;j++)b.box(k,0,back+.008,.453+j*.044,w-.052,.008,.009);
    b.box(k,0,back,.825,w-.024,.054,.069);
    b.box('cream',0,back+.028,.832,w-.064,.004,.038);
    b.rod('oak',[-arm,back,.903],[arm,back,.903],.03,9,.03,1,true);
  }else{
    cushion(b,material,0,back,.362,w-.034,.105,.486);
    b.box(k,0,back,.827,w-.041,.052,.042);
    for(let j=-2;j<=2;j++)for(const h of [.619,.732])b.rod('brass',[j*.087,back+.05,h],[j*.087,back+.061,h],.011,6,.009,1,true);
  }
}
function tables(b,k,w,d){
  if(k==='tea'){
    turned(b,'oak',0,0,0,[[0,.186],[.043,.192],[.073,.078],[.198,.037],[.253,.062],
      [.369,.034],[.605,.042],[.676,.152],[.703,.195]],10);
    b.rod('walnut',[0,0,.682],[0,0,.741],.292,20,.292,1,true);
    crockery(b,0,.04,.741);
    return;
  }
  const tall=k!=='low',z=tall?.721:.587;
  if(k==='oval'){
    turned(b,'oak',0,0,0,[[0,.223],[.05,.237],[.118,.102],[.18,.084],[.274,.104],[.639,.069],[.701,.196],[.72,.332]],12);
    turned(b,'walnut',0,0,0,[[.681,0],[.681,.574],[.699,.637],[.742,.637],[.762,.604],[.762,0]],30,.64);
    papers(b,.127,.044,.762);
    return;
  }
  for(const s of signs)for(const t of signs){
    const x=s*(w/2-.069),y=t*(d/2-.069);
    b.rod('walnut',[x,y,0],[x,y,z],.019,8,.037);
    b.rod('brass',[x,y,0],[x,y,.055],.024,8);
  }
  b.box('walnut',0,0,z-.072,w-.078,d-.078,.085);
  b.box('oak',0,0,z,w,d,.044);
  b.box(tall?'green':'mahogany',0,0,z+.043,w-.1,d-.1,.006);
  if(tall){
    for(const i of signs)for(const j of signs){
      b.box('linen',.139*i,.133*j,z+.051,.054,.088,.002,1,.42*i);
      b.box(j>0?'ink':'red',.139*i,.133*j,z+.053,.017,.017,.002,1,.79);
    }
  }else crockery(b,0,.015,z+.032);
}

function books(b,w,d,h){
  b.box('walnut',0,-.181,.022,w,.045,h-.023);
  b.box('mahogany',0,0,.011,w,d-.006,.552);
  for(let j=-1;j<=1;j++){
    const x=j*.481;
    b.box('dark',x,.198,.093,.431,.012,.376);
    b.box('walnut',x,.203,.127,.391,.007,.308);
    b.box('brass',x,.205,.389,.04,.003,.032);
  }
  for(const s of signs)b.box('oak',s*.718,0,.31,.066,d,h-.323);
  const colors=['leather','ink','wool','dark','green','red','mahogany','teak'];
  for(let j=0;j<=5;j++){
    const z=.543+.33*j;
    b.box('oak',0,0,z,w,d,.05);
    if(j===5)break;
    for(let i=0;i<24;i++){
      const x=(i-11.5)*.056;
      const height=.204+((i*3+j*2)%5)*.015;
      const y=.126+Math.sin(i+j*28)*.022;
      b.box(colors[(i*i+2*j*i+5*j)%colors.length],x,y-.147,z+.05,.053,.294,height);
      for(const t of [.072,.017+height])b.box('gold',x,y,z+t,.043,.005,.006);
    }
  }
}

function fireplace(b,w,d){
  const back=-.288;
  b.box('dark',0,back,0,w-.052,.032,2.411);
  b.box('ink',0,-.22,.019,1.36,.122,1.092);
  b.box('cream',0,.018,0,w-.147,d-.056,.054);
  b.box('ink',0,.048,.054,1.27,.4,.034);
  for(const s of signs){
    b.box('walnut',s*.881,-.032,.049,.506,.446,1.19);
    b.box('cream',s*.685,.176,.052,.131,.063,.984);
    turned(b,'oak',s*.95,.186,.054,[[0,.111],[.11,.111],[.148,.089],[.197,.096],
      [.269,.068],[.853,.069],[.912,.089],[.978,.108],[1.011,.108]],12);
    b.box('mahogany',s*.925,-.21,1.18,.368,.146,1.277);
  }
  for(let i=-6;i<=6;i++){
    const x=.09*i;
    b.rod('iron',[x,.163,.092],[x,.177,.352],.012,6);
    b.rod(i%2?'dark':'ink',[x-.08,-.06,.172],[x+.08,.096,.211],.044,8,.047,1,true);
  }
  for(const z of [.131,.335])b.rod('brass',[-.614,.178,z],[.614,.178,z],.017,10);
  b.box('cream',0,.169,1,1.501,.08,.137);
  b.box('walnut',0,.001,1.093,w-.148,d-.056,.17);
  b.box('oak',0,0,1.23,w,d,.093);
  b.box('brass',0,-.169,1.395,1.594,.104,.956);
  b.box('dark',0,-.122,1.428,1.532,.061,.888);
  const a=[.733,-.086,1.464],c=[-.733,-.086,1.464];
  b.face('seascape',[a,c,raise(c,.817),raise(a,.817)],1,[[0,0],[1,0],[1,1],[0,1]]);
  b.box('oak',0,-.194,2.393,w-.118,.223,.103);
}
export function saloon(b,k,w,d,h){
  switch(k){
    case 'carmine':chair(b,w,d,'velvet');break;
    case 'morocco':chair(b,w,d,'morocco');break;
    case 'host':diningChair(b,w,d,h);break;
    case 'rose':chair(b,w,d,'floral');break;
    case 'saloon':chair(b,w,d,'damask');break;
    case 'cane':chair(b,w,d,'canvas');break;
    case 'tea':case 'cards':case 'oval':case 'low':tables(b,k,w,d);break;
    case 'hearth':fireplace(b,w,d);break;
    case 'books':books(b,w,d,h);break;
    case 'writing':
      for(const s of signs){
        b.box('walnut',s*.593,0,0,.294,.568,.782);
        for(let i=0;i<3;i++)b.box('oak',s*.593,.286,.057+i*.232,.259,.034,.194);
      }
      b.box('walnut',0,0,.728,w,d,.073);b.box('green',0,.036,.797,.839,.506,.012);
      b.box('oak',0,-.268,.799,w-.048,.121,.195);
      papers(b,-.056,.063,.811);
      b.box('ink',-.293,-.078,.804,.084,.084,.097);break;
    default:return false;
  }
  return true;
}
