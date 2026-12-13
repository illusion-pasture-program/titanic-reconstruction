import {cushion,turned,crockery,oval,papers} from './cabinetry.js';
import {raise} from './batch.js';

const signs=[-1,1];
function chair(b,w,d,material){
  const cane=material==='canvas',k=cane?'oak':'walnut',depth=d/2;
  const arm=w/2-.04;
  for(const s of signs){
    const x=s*(w*.42);
    const p=[x,depth-.062,0];
    b.rod(k,p,raise(p,.39),.018,6,.033);
    b.rod('brass',p,raise(p,.047),.021,6);
    b.beam(k,[x,.065-depth,.001],[x,.039-depth,.83],.034,.036);
    if(!cane){
      b.rod(k,[x,.176,.314],[x,.176,.592],.032,6,.021);
      cushion(b,material,s*arm,-.018,.559,.076,d-.045,.088,.027);
      b.box(k,s*arm,-.018,.541,.064,d-.051,.027);
    }
  }
  b.box(k,0,.012,.34,w-.043,d-.047,.068);
  cushion(b,material,0,.012,.396,w-.025,d-.048,cane?.045:.09);
  const back=.054-depth;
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
    case 'host':chair(b,w,d,'morocco');break;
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
