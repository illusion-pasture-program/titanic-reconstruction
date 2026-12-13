import {Group} from 'three';
import {Batch} from './batch.js';
import {fitSurfaces} from './surfaceFit.js';
import {height} from './structure.js';
import {LayoutConflict} from '../ship/relativeLayout.js';

// Waygood cages, Shipbuilder p0300, lobby drawing p0262. NARA shows
// forward-facing gates ahead of the Grand Stair and the single gate aft.
// The 1912 inquiry establishes end stops. Intermediate second class calls
// are a trial (the 1911 text counts six stops on a seven-level shaft).
const carWidth=1.6256,depth=1.8288,carHeight=2.1336;
export function liftBanks(model,nav){
  return [
    ['first','First class','bow elevator',1,3,['E','D','C','B','A']],
    ['second','Second class','stern elevator',-1,1,['F','E','D','C','B','A','boat']]
  ].map(([id,label,name,sign,n,levels])=>{
    const path='Passenger lifts/'+id,spans=model.ship.spans.filter(t=>t.name===name);
    const bounds=s=>{
      const pts=s.walls.flat();
      const xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1]);
      return [Math.min(...xs),Math.max(...xs),Math.min(...ys),Math.max(...ys)];
    };
    const [a,b,l,h]=bounds(spans[0]);
    const w=(h-l)/n,front=sign===1?b:a;
    if(w<carWidth+.08||b-a<depth+.14)throw new LayoutConflict(path,w<carWidth+.08?'Y':'X','Cage exceeds shaft');
    for(let i=0;i<levels.length-1;i++){
      const span=spans.find(s=>s.from===levels[i]&&s.to===levels[i+1]);
      if(!span||bounds(span).some((v,j)=>Math.abs(v-[a,b,l,h][j])>.003))
        throw new LayoutConflict(path+'/'+levels[i],'XY','Missing or misaligned shaft');
    }
    const cars=Array.from({length:n},(_,i)=>{
      const y=l+w*(i+.5);
      const landings=levels.map((d,j)=>{
        const z=height(model,d,front,y),x=front+1.04*sign;
        const p=nav.nearest(d,x,y,.45);
        if(!p||Math.abs(p.z-z)>.15)throw new LayoutConflict(path+'/'+d,'XY','No clear threshold');
        return {d,z,p,trial:n===1&&j>0&&j<levels.length-1};
      });
      for(let i=1;i<landings.length;i++)if(landings[i].z-landings[i-1].z<carHeight+.17)
        throw new LayoutConflict(path+'/'+levels[i],'Z','Headroom below car height');
      return {id:id+'-'+i,y,landings};
    });
    return {id,label,name,sign,front,w,n,cars,levels,a,b,l,h};
  });
}
export function nearbyLift(banks,p){
  let distance=2.7,result=null;
  for(const bank of banks){
    const dx=(p.x-bank.front)*bank.sign;
    if(dx<0)continue;
    for(const car of bank.cars){
      const at=car.landings.find(q=>q.d===p.d);
      if(!at||Math.abs(p.z-at.z)>.17||Math.abs(p.y-car.y)>bank.w/2)continue;
      const r=Math.hypot(dx,p.y-car.y);
      if(r<distance){distance=r;result={bank,car,at};}
    }
  }
  return result;
}

// Local origin at the centre of the landing threshold. +X faces the lobby.
function landing(b,w,first,H){
  const wood=first?'mahogany':'oak';
  for(const s of [-1,1]){
    const post=s*(w/2-.095);
    const v=(w/2-.543);
    b.box(wood,-.055,s*(.543+v/2),0,.116,v,H);
    b.box('walnut',.019,post,0,.061,.157,H-.112);
    b.box('brass',.05,post,.19,.015,.106,H-.51);
    for(let j=-2;j<=2;j++)b.rod(wood,[.064,post+j*.021,.22],[.064,post+j*.021,H-.314],.012,7);
    for(const [z,r] of [[.005,.169],[.17,.041],[H-.35,.069],[H-.286,.095]]){
      b.box(wood,.046,post,z,.166,.185,r);
      b.box('brass',.045,post,z+r-.012,.174,.193,.014);
    }
    b.box('brass',.014,s*.549,0,.114,.028,2.04);
    b.box('dark',.009,s*.683,.877,.046,.126,.342);
    b.rod('brass',[.03,s*.683,1.12],[.057,s*.683,1.12],.039,16,.039,1,true);
    b.rod('cream',[.057,s*.683,1.12],[.076,s*.683,1.12],.023,12,.023,1,true);
  }
  b.box('dark',-.061,0,2.035,.116,1.09,H-2.035);
  b.box('brass',0,0,2.012,.092,1.111,.029);
  b.box('brass',-.028,0,.016,.29,1.095,.019);
  for(let i=0;i<20;i++){
    const point=t=>[.027,.553*Math.cos(t*pi/20),2.028+.292*Math.sin(t*pi/20)];
    b.beam(wood,point(i),point(i+1),.07,.056);
    if(i%2===1)b.rod('brass',[.024,0,2.032],point(i),.009,6);
  }
  b.rod('brass',[.022,0,2.115],[.061,0,2.115],.073,16,.073,1,true);
  b.box(wood,0,0,H-.164,.185,w-.006,.118);
  b.box('brass',.007,0,H-.049,.199,w-.004,.024);
}
const pi=Math.PI;
function cage(b,first){
  const s=carWidth/2,wood=first?'mahogany':'oak',back=-depth-.131;
  b.box('lino',back+depth/2,0,-.068,depth,carWidth,.09);
  b.box(wood,back,0,0,.047,carWidth,carHeight);
  for(const sign of [-1,1]){
    const y=sign*s;
    b.box(wood,back+depth/2,y,0,depth,.04,carHeight);
    b.box(wood,-.135,sign*(s+.532)/2,0,.04,s-.532,carHeight);
    b.rod('brass',[back+.055,y*.867,.912],[-.218,y*.867,.912],.021,10);
    for(const x of [back+.12,-.299])b.rod('brass',[x,y,.912],[x,y*.867,.912],.016,8);
    for(let j=0;j<3;j++){
      const x=back+.34+.569*j;
      b.box('walnut',x,y*.963,.31,.513,.02,1.57);
      b.box(wood,x,y*.944,.358,.458,.017,1.477);
    }
    b.box('brass',back+.023,sign*.69,.22,.02,.024,1.713);
    b.box('walnut',back+.022,sign*.332,.22,.035,.626,1.716);
    b.box(wood,back+.042,sign*.332,.291,.02,.568,1.582);
  }
  b.box('velvet',back+.249,0,.424,.406,1.08,.118);
  b.box('velvet',back+.087,0,.525,.061,1.09,.414);
  for(const y of [-.417,.417])for(const x of [back+.115,back+.384])b.rod(wood,[x,y,.025],[x,y,.43],.029,8);
}
function roof(b,first){
  const wood=first?'mahogany':'oak',back=-depth-.131;
  // Set the glass inside the side frames and over the front rail.
  b.box('frosted',back+depth/2+.006,0,carHeight-.026,depth,carWidth-.012,.025);
  for(let i=-2;i<=2;i++)b.box(wood,back+depth/2+.006,i*.369,carHeight-.056,depth-.005,.035,.048);
  b.rod('light',[-1,0,1.962],[-1,0,2.079],.097,16,.137,1,true);
  b.rod('brass',[-1,0,2.07],[-1,0,2.116],.148,16);
}
function grille(b,sign){
  for(let j=0;j<=9;j++){
    const y=j*.057*sign;
    b.box('iron',0,y,.038,.026,.014,1.967);
    if(j===9)b.box('brass',.014,y,.04,.024,.026,1.958);
    if(j%3)continue;
    for(let k=0;k<5&&j<9;k++){
      const v=y+sign*.171,z=.048+.389*k;
      b.beam('gunmetal',[.016,y,z],[.016,v,z+.389],.012);
      b.beam('gunmetal',[.016,v,z],[.016,y,z+.389],.012);
      b.rod('brass',[.017,(y+v)/2,z+.194],[.031,(y+v)/2,z+.194],.021,7,.021,1,true);
    }
  }
}
export function liftDisplay(model,palette,root){
  const group=new Group();group.name='Passenger lifts';root.add(group);
  const views=[];
  function part(parent,name,build){
    const b=new Batch();build(b);
    const obj=b.finish(palette,name);
    // Each part moves as a unit, so fit it in its own coordinate system.
    fitSurfaces(obj,true);
    parent.add(obj);return obj;
  }
  for(const bank of model.lifts){
    for(const car of bank.cars){
      const host=new Group();group.add(host);
      host.position.set(bank.front,car.y,0);host.rotation.z=bank.sign>0?0:pi;
      const first=bank.n>1,stops=car.landings;
      const low=stops[0].z,high=stops.at(-1).z+2.56;
      const box=part(host,'Cage',b=>cage(b,first));
      const lid=part(box,'Glass roof',b=>roof(b,first));
      const idle=stops[first?[1,2,3][bank.cars.indexOf(car)]:3];
      box.position.z=idle.z;
      function guideRun(b,low,high){
        const deep=bank.b-bank.a;
        for(const s of [-1,1]){
          b.rod('steel',[-1.14,s*.86,low],[-1.14,s*.86,high],.022,8);
          b.box('dark',-deep/2,s*(bank.w/2-.017),low-.007,deep-.044,.018,high-low+.012);
        }
        b.box('walnut',-deep+.036,0,low-.007,.029,bank.w-.012,high-low+.012);
      }
      const shaft=part(host,'Guides',b=>{
        const deep=bank.b-bank.a;
        guideRun(b,low,high);
        b.box('dark',-deep/2,0,high+.001,deep-.024,bank.w-.01,.034);
        b.box('dark',-deep/2,0,low-.21,deep-.024,bank.w-.01,.032);
      });
      const panels=stops.map((q,i)=>{
        const H=(stops[i+1]?.z??high)-q.z;
        const frame=part(host,'Lobby '+q.d,b=>landing(b,bank.w-.004,first,H-.004));
        frame.position.z=q.z;
        const gates=[-1,1].map(s=>{
          const g=part(frame,'Collapsible gate',b=>grille(b,-s));
          g.position.set(-.031,.531*s,0);return g;
        });
        const section=part(frame,'Shaft section',b=>guideRun(b,0,H-.055));
        section.visible=false;
        return {frame,gates,q,section};
      });
      views.push({bank,car,box,shaft,panels,lid});
    }
  }
  function mode(slice,d){
    for(const {panels,box,shaft,lid} of views){
      for(const {q,frame,section} of panels){
        frame.visible=!slice||q.d===d;
        section.visible=slice&&q.d===d;
      }
      lid.visible=shaft.visible=!slice;
      box.visible=!slice||panels.some(({q})=>q.d===d&&Math.abs(q.z-box.position.z)<.001);
    }
  }
  function move(car,z,gate=null,amount=0){
    const v=views.find(q=>q.car===car);
    v.box.position.z=z;
    for(const row of v.panels)for(const g of row.gates)g.scale.y=row.q===gate?1-.915*amount:1;
  }
  return {views,mode,move};
}
