// H1729. Local B-64 trim. Each run is measured along its partition.
// Negative elevations in the wall callback are drops below the deck above.
import {oval,turned} from './cabinetry.js';
import {roundRail} from './curves.js';
import {oakSuite} from '../ship/suiteBedrooms.js';
import {pleats} from './textiles.js';
import {silkCentre,testerHeight} from '../ship/photoSuite.js';
import {fittingBase} from './fittingPose.js';

const signs=[-1,1],pi=Math.PI;
const path=(n,fn)=>Array.from({length:n+1},(_,i)=>fn(i/n));
const square=[[0,0],[1,0],[1,1],[0,1]];
function panel(b,p,a,c,z,h,depth){
  for(const [i,d,w,key] of [[0,0,.012,'white'],[.009,.003,.004,'suiteRule'],[.018,.002,.009,'cream']]){
    for(const u of [a+i,c-i])b.beam(key,p(u,z+i,depth+d),p(u,h-i,depth+d),w,.008);
    for(const v of [z+i,h-i])b.beam(key,p(a+i,v,depth+d),p(c-i,v,depth+d),.009,w);
  }
}
export function silkLining(b,r,w,point,l){
  const p=(x,z,d)=>point(x/l,z,d),o=w.opening;
  function face(key,a,c,z,h,d,t=1,uv=square){
    b.face(key,[p(a,z,d),p(c,z,d),p(c,h,d),p(a,h,d)],t,uv);
  }
  const bar=(z,d,w,h,key='white',tone=1)=>b.beam(key,p(0,z,d),p(l,z,d),w,h,tone);
  const dots=(z,d,sz)=>face('enamelBeads',0,l,z,z+sz,d,1,[[0,0],[l/.052,0],[l/.052,1],[0,1]]);
  const head=w.axis==='Y'&&Math.abs(w.p[0]-r.a)<.001;
  const bed=w.axis==='X'&&Math.abs(w.p[1]-r.photoFit.inner)<.001;
  const broad=head&&l>2;
  const high=o?.height===oakSuite.opening;
  if(o){
    const z=o.sill+o.height;
    face('white',0,l,z,-.004,.041);
    if(o.type==='window')face('white',0,l,.006,o.sill,.036);
    if(high){
      // Painted architrave on this side of the opening only.
      for(const u of [0,l])b.beam('white',p(u,.034,.079),p(u,z,.079),.115,.017);
      bar(z-.015,.085,.018,.056);
      for(const u of [.032,l-.032])b.beam('cream',p(u,.034,.092),p(u,z,.092),.015,.013);
      bar(z+.009,.084,.022,.064);
      dots(z+.011,.098,.009);
      face('wingedFrieze',.032,l-.032,z+.044,z+.176,.099);
      for(const u of [0,l]){
        const a=u-.044,c=u+.044;
        face('white',a,c,.03,z+.18,.089);
        face('silkFan',a,c,z+.047,z+.178,.099);
        if(head&&u===0){
          // Four fittings on a stepped plate on the left architrave.
          face('nickel',u-.029,u+.029,1.323,1.528,.101);
          face('cream',u-.021,u+.021,1.337,1.514,.104);
          for(const h of [1.311,1.54])oval(b,'nickel',...p(u,h,.103),.007,.016,.017);
          for(const h of [1.359,1.403,1.447,1.491]){
            b.rod('nickel',p(u,h,.103),p(u,h,.112),.012,14,.01,1,true);
            oval(b,h===1.491?'cream':'silver',...p(u,h,.113),.009,.008,.008);
          }
        }
        face('husks',a+.027,c-.027,z-.348,z-.023,.098);
        for(const j of [a,c])b.beam('cream',p(j,.032,.089),p(j,z+.039,.089),.012,.014);
      }
    }
  }else{
    face('white',0,l,.006,-.004,.026);
    bar(.076,.048,.047,.135);
    for(const [z,d,t] of [[.665,.054,.02],[.691,.062,.022],[.735,.052,.049],[.768,.042,.012]])bar(z,d,.034,t);
    dots(.682,.081,.011);
    // A narrow strip at the jamb and one continuous broad field
    // behind the sconce. Do not subdivide that field into even bays.
    const cuts=broad?[.05,.627,l-.048]:bed&&l>2?[.05,.626,l-.048]:
      Array.from({length:Math.max(1,Math.round(l/1.21))+1},(_,i)=>l*i/Math.max(1,Math.round(l/1.21)));
    for(let i=1;i<cuts.length;i++){
      const a=cuts[i-1]+.044,c=cuts[i]-.044;
      if(c-a<.127)continue;
      panel(b,p,a,c,.157,.614,.042);
      const z=.813,h=2.184;
      // Fade in lateral daylight toward the outboard windows.
      const tone=u=>head?.55+.69*Math.min(1,(w.p[1]+u-r.photoFit.inner)/3):bed?.85:.98;
      face(broad?'silkPaperLight':'silkPaper',a,c,z,h,.034,[tone(a),tone(c),tone(c),tone(a)],[[a,z],[c,z],[c,h],[a,h]]);
      panel(b,p,a-.007,c+.007,z-.007,h+.007,.043);
    }
  }
  if(!high){
    const n=Math.max(1,Math.round(l/.339));
    for(let j=0;j<n&&l>.18;j++){
      const x=l*(j+.5)/n;
      face('silkRoundel',x-.051,x+.051,2.306,2.408,.061);
      const count=Math.floor((l/n-.115)/.073);
      for(let k=0;k<count;k++)for(const s of signs){
        const u=x+s*(.073+.036*k);
        b.beam('white',p(u,2.301,.048),p(u,2.41,.048),.019,.019,1.07);
      }
    }
  }
  for(const [z,d,a,h] of [[2.262,.045,.023,.042],[2.286,.055,.025,.009],[2.43,.057,.037,.014],
    [2.45,.068,.055,.023],[2.486,.082,.057,.052],[2.525,.107,.049,.026],[2.553,.124,.052,.013],[2.587,.142,.067,.058],[2.625,.18,.091,.037]])bar(z,d,a,h);
  dots(2.434,.079,.009);dots(2.55,.153,.01);
  if(broad){
    const x=.357;
    b.rod('nickel',p(x,1.896,.034),p(x,1.896,.108),.009);
    b.rod('nickel',p(x,1.896,.108),p(x,1.973,.126),.009);
  }
}

// Width and height are normalized on a moving leaf. Do not place
// additional trim on the stationary wall across the opening.
export function silkDoor(b,s,span,h){
  const rect=(a,c,z,t,d,key,tone=1)=>b.box(key,(a+c)/2,s*d,z,c-a,.006,t-z,tone);
  for(const [z,t] of [[.1,.421],[.45,.493],[.524,.949]]){
    rect(.102,.898,z,t,.026,'white',.86);
    for(const [k,d,key] of [[0,.029,'cream'],[.011,.032,'suiteRule'],[.018,.034,'white']]){
      const w=key==='suiteRule'?.0034:.0075;
      const x=.101+k/span,l=z+k/h,u=t-k/h;
      for(const a of [x,1-x])rect(a-w/span,a+w/span,l,u,d,key);
      for(const y of [l,u])rect(x,1-x,y-w/h,y+w/h,d,key);
    }
  }
  // Narrow laid beads belong on the panel, never on the hinge line.
  for(const [z,t] of [[.102,.419],[.527,.946]]){
    for(const u of [.117,.883]){
      const n=Math.round((t-z)*h/.023);
      b.face('enamelBeads',[[u-.01,s*.037,z],[u-.01,s*.037,t],[u+.01,s*.037,t],[u+.01,s*.037,z]],1,[[0,0],[n,0],[n,1],[0,1]]);
    }
    for(const a of [z,t]){
      const n=Math.round(.766*span/.023);
      b.face('enamelBeads',[[.117,s*.037,a-.003],[.883,s*.037,a-.003],[.883,s*.037,a+.003],[.117,s*.037,a+.003]],1,[[0,0],[n,0],[n,1],[0,1]]);
    }
  }
  // Trace on the upper panel, with its central medallion in the round.
  const at=(u,v,d=.035)=>[.5+u/span,s*d,.821+v/h];
  b.face('lyreWreath',[at(-.181,-.294),at(.181,-.294),at(.181,.214),at(-.181,.214)],1,square);
  for(const r of [.044,.05])roundRail(b,'cream',path(48,t=>at(r*Math.cos(t*pi*2),r*Math.sin(t*pi*2),.037)),.002,6);
  // Secondary fittings above and below the lock plate.
  for(const v of [.26,.719]){
    rect(.919,.949,v-.014,v+.014,.031,'nickel');
    b.rod('nickel',[.934,s*.032,v],[.934,s*.057,v],.01,10);
    oval(b,'silver',.934,s*.062,v,.023,.016,.009,10);
  }
  rect(.818,.947,.439,.49,.034,'nickel');
  rect(.919,.976,.423,.506,.035,'nickel');
  rect(.94,.95,.453,.47,.04,'void');
}

export function silkRoom(b,up,r,at,sofa,bed){
  const x=r.a+.066,y=sofa.y+.408,z=sofa.z+1.783;
  oval(b,'brass',x,y,z,.024,.063,.118);
  oval(b,'silver',x+.012,y,z,.019,.054,.101);
  for(const s of signs){
    const a=x+.148,c=y+s*.112;
    roundRail(b,'brass',path(32,t=>[x+.013+.135*t,y+s*.112*t,z+.054*Math.sin(t*2*pi)-.033*Math.sin(t*pi)]),.008);
    turned(b,'brass',a,c,z-.012,[[0,.009],[.025,.017],[.051,.013],[.055,.038],[.062,.04],[.067,.019],[.107,.027]],12);
    b.rod('linen',[a,c,z+.101],[a,c,z+.219],.016,12);
    pleats(b,a,c,z+.205,.073,.044,.091,32);
    oval(b,'opal',a,c,z+.235,.022,.022,.034,8);
    oval(b,'brass',x,y,z+s*.127,.01,.026,.041);
  }
  const left=r.photoFit.inner,right=r.photoFit.outer;
  for(const [offset,depth,width,key] of [[.191,.023,.022,'cream'],[.25,.027,.048,'white'],
    [.294,.017,.008,'suiteRule'],[.362,.027,.015,'white'],[.495,.027,.019,'cream'],[.525,.021,.012,'suiteRule']]){
    const a=r.a+offset,c=r.b-offset,l=left+offset,h=right-offset;
    const pts=[[a,l],[a,h],[c,h],[c,l]];
    for(let i=0;i<4;i++)up.beam(key,at(...pts[i],depth),at(...pts[(i+1)%4],depth),width,.027);
  }
  const [u,v]=silkCentre(r);
  // A short suspension rod meets the foot corner in the photograph.
  // The three hidden attachments repeat that construction.
  for(const i of signs)for(const j of signs){
    const a=bed.x+i*(bed.length/2-.044),c=bed.y+j*(bed.breadth/2-.044);
    const h=fittingBase(bed)+testerHeight;
    const end=at(a,c,0);
    up.rod('nickel',[a,c,h-.004],end,.005,9);
    up.rod('brass',end,at(a,c,.021),.028,16,.014,1,true);
  }
  // Two raised courses run back into the mitres along the ceiling.
  for(const offset of [.225,.449]){
    for(const x of [r.a+offset,r.b-offset]){
      const l=left+offset,h=right-offset,n=Math.round((h-l)/.043);
      up.face('enamelBeads',[at(x-.007,l,.036),at(x-.007,h,.036),at(x+.007,h,.036),at(x+.007,l,.036)],1,[[0,0],[n,0],[n,1],[0,1]]);
    }
    for(const y of [left+offset,right-offset]){
      const a=r.a+offset,c=r.b-offset,n=Math.round((c-a)/.043);
      up.face('enamelBeads',[at(a,y-.007,.036),at(c,y-.007,.036),at(c,y+.007,.036),at(a,y+.007,.036)],1,[[0,0],[n,0],[n,1],[0,1]]);
    }
  }
  for(const s of signs)for(const j of signs){
    const p=at(u+s*.733,v,.021),q=at(u,v+j*.932,.021);
    up.beam('cream',p,q,.039,.026);
    up.beam('suiteRule',p,q,.009,.032);
  }
}
