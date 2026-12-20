import {ShapeUtils,Vector2} from 'three';
import {shellBreadth} from '../ship/sidelights.js';
import {height} from './structure.js';
import {tankTopZ} from '../ship/structures.js';
import {firingAlleys} from '../ship/fireWatch.js';
import {LayoutConflict} from '../ship/relativeLayout.js';
import {scotch,firing} from '../ship/steamPlant.js';
import {Batch,along} from './batch.js';

export function registerSteam(m,nav){
  const tank=m.houses.tankTop;
  for(const {ring,id,z} of tank.plant.plates)nav.surface(ring,'tankTop','floor',id,z);
  for(const {face,t} of tank.bunkers)nav.panel(face,'Coal bunker '+t.ref);
  for(const {a,b,y,radius,axis,id,ends} of tank.plant.shells){
    // Resolve the curvature down to the width at head height. Using the
    // overall diameter down to the floor blocks the low working alleys.
    for(let i=0;i<18;i++){
      const z=axis-radius+i*radius/18,h=z+radius/18;
      const w=Math.sqrt(radius*radius-(axis-h)**2);
      nav.solid({a,b,lo:y-w,hi:y+w},z,i===17?axis+radius:h,id);
    }
    for(const s of ends)for(const q of firing.mouths){
      const u=s>0?b:a,v=y+q.y;
      nav.solid({a:Math.min(u,u+s*.307),b:Math.max(u,u+s*.307),lo:v-q.r,hi:v+q.r},axis+q.z-q.r,axis+q.z+q.r,id+' furnace');
    }
  }
  for(const {box,shell} of tank.plant.sleeves)
    for(const face of box.faces)nav.panel(face,shell.id+' smokebox');
  for(const t of tank.plant.banks){
    const r=t.space;
    r.view=[(t.b+.715*(r.b-t.b)-r.a)/r.w,.315,2.251,-.204];
    r.source=t.room<=2?'Shipbuilder 1911 pp. 44–47, Plates V and VI, Figs. 44–46':'Shipbuilder 1911 pp. 44–47, Plate V and Figs. 44–46';
    r.note=t.count+' '+(t.room===1?'single':'double')+'-ended boilers. '+(t.count*t.ends.length*3)+' furnaces. '+
      (t.room<3?'Plate VI supplies the outlines of the uptake branches. ':'The uptake branches are inferred from the openings in each deck. ')+
      'The text supplies the shell dimensions. The firing flaps, flame brightness and lamp positions are inferred. The working plates follow the firemen’s passage, above the tank top. Fittings and local access are interpretations.';
    tank.gear.push(...t.shells);
  }
}

// The separate stages use the same barrel and mouth centres. The
// corrugations are visible before the Downie fronts are attached. In
// service the smokebox closes over the tube sheet.
export function boilerFront(stage='installed'){
  const b=new Batch();
  const disc=(key,x,u,y,z,r,n=16,end=r,shade=1)=>b.rod(key,[x,y,z],[u,y,z],r,n,end,shade,true,true);
  const bore=scotch.bore/2;
  for(const {y,z,r} of firing.mouths){
    const arc=(x,r,n=48)=>Array.from({length:n},(_,i)=>{
      const a=i*2*Math.PI/n;
      return [x,y+r*Math.cos(a),z+r*Math.sin(a)];
    });
    const ring=(key,x,a,u,c,shade)=>b.loft(key,arc(x,a),arc(u,c),shade);
    ring('gunmetal',0,r,.075,r-.017);
    ring('steel',.075,r-.017,.098,bore,.78);
    if(stage==='unfinished'){
      let a=.098,c=bore;
      for(let j=1;j<=48;j++){
        const x=.098-j*.023,d=bore+.026*(1-Math.cos(j*Math.PI/4));
        ring('iron',a,c,x,d,Math.max(.18,.96-j/49));
        a=x;c=d;
      }
      disc('void',a-.02,a,y,z,c);
      continue;
    }
    // Recess the lower mouth under the shelf. The firebars are seen
    // from below. Front depth and spacing are illustrative.
    let last=arc(.104,bore);
    for(const [x,d,shade] of [[.064,bore-.009,.82],[-.153,bore-.009,.64],[-.366,bore-.018,.48],[-.844,bore-.057,.22]]){
      const next=arc(x,d);
      b.loft('gunmetal',last,next,shade);last=next;
    }
    disc('void',-.861,-.844,y,z,bore-.047);
    for(let j=-8;j<=8;j++)b.box('iron',-.323,y+j*.059,z-.062,.944,.047,.057,.68);
    for(const x of [-.564,-.123])b.box('iron',x,y,z-.112,.047,1.053,.059,.56);
    b.box('gunmetal',-.234,y,z-.521,.738,.397,.022,.58);
    ring('iron',.092,bore,.148,bore+.025);
    ring('steel',.148,bore+.025,.155,bore-.004,.66);
    ring('gunmetal',.155,bore-.004,.097,bore-.014);
    for(const [i,v] of arc(.086,r-.041,44).entries()){
      if(i%2===0||i>22)disc('iron',.083,.111,v[1],v[2],.017,6,.014);
    }
    // Fig. 45. Solid upper half, small firing door, sill, recessed
    // lower half. The former square grille covered the whole mouth.
    const hood=(x,w)=>arc(x,w).slice(0,25);
    const A=hood(.105,.586),B=hood(.181,.576);
    b.loft('iron',A,B);
    const upper=(x,w,mat)=>{
      // Subtract the fire door from both semicircular castings.
      const face=hood(x,w).map(([_,y,z])=>new Vector2(y,z));
      face.push(...[[-.226,0],[-.226,.305],[.226,.305],[.226,0]].map(([a,c])=>new Vector2(y+a,z+c)));
      b.face(mat,face.map(p=>[x,p.x,p.y]),.9,null,ShapeUtils.triangulateShape(face,[]).flat());
    };
    upper(.181,.576,'gunmetal');
    const edge=hood(.218,.472);
    b.loft('iron',hood(.18,.515),edge);
    upper(.218,.472,'steel');
    b.box('iron',.184,y,z-.047,.122,1.123,.067);
    b.box('gunmetal',.254,y,z-.034,.105,.81,.026);
    b.box('iron',.152,y,z+.302,.191,.538,.044);
    b.box('iron',.18,y,z+.013,.132,.551,.033);
    for(const v of [y-.237,y+.237])b.box('iron',.149,v,z+.015,.187,.045,.313);
    b.box('iron',-.361,y,z+.106,.044,1.078,.49,.33);
    for(const s of [-1,1]){
      const v=y+s*.267;
      b.rod('gunmetal',[.26,v,z+.028],[.26,v,z+.326],.024);
      for(const q of [.058,.281])disc('steel',.236,.286,v,z+q,.035,6);
      b.box('gunmetal',.19,y+s*.561,z-.033,.114,.176,.055);
      disc('steel',.226,.267,y+s*.536,z-.008,.029,6);
      disc('iron',.185,.218,y+s*.319,z+.333,.024,6);
    }
    b.box('gunmetal',.208,y,z+.442,.063,.079,.144);
    disc('steel',.215,.262,y,z+.519,.034,6);
    b.rod('iron',[.235,y,z+.517],[.235,y+.227,z+.467],.022);
    b.box('iron',.159,y,z-.124,.016,.693,.024);
  }
  if(stage!=='installed'){
    for(const {y,z} of firing.tubes){
      disc('iron',0,.023,y,z,.042,10);
      disc('void',.022,.024,y,z,.032,10);
    }
  }
  for(const {y,z} of firing.stays){
    disc('iron',0,.025,y,z,.1,20);
    disc('steel',.025,.113,y,z,.074,4,.074,.66);
    disc('gunmetal',.112,.122,y,z,.042,10);
  }
  for(const s of [-1,1]){
    const y=s*.829,z=-1.83;
    b.box('iron',.026,y,z-.109,.056,.162,.215);
    b.box('steel',.061,y,z-.038,.049,.255,.077);
    disc('gunmetal',.084,.148,y,z,.051,6);
  }
  // Double line of rivets on the barrel itself, staggered across
  // the circumferential seam (Fig. 45).
  for(let j=0;j<2;j++)for(let i=0;i<106;i++){
    const a=(i+j*.5)*Math.PI/53,u=Math.sin(a),v=Math.cos(a),x=-.048-j*.073;
    const point=r=>[x,r*u,r*v];
    b.rod('iron',point(scotch.radius+.017),point(scotch.radius+.05),.025,7,.016,1,true);
  }
  return b;
}

function tubePlate(b,t){
  const {y,axis:z,radius:r}=t;
  const circle=(a,c,r,n)=>Array.from({length:n},(_,i)=>{
    const q=i*Math.PI*2/n;
    return new Vector2(a+r*Math.cos(q),c+r*Math.sin(q));
  });
  const contour=circle(0,0,r,56),holes=firing.mouths.map(q=>circle(q.y,q.z,scotch.bore/2,48));
  const idx=ShapeUtils.triangulateShape(contour,holes).flat();
  for(const side of t.ends)b.face('gunmetal',[contour,...holes].flat().map(p=>[side>0?t.b:t.a,y+side*p.x,z+p.y]),.925,null,idx);
  // Keep a dark return behind each firing end even when the smaller
  // instanced fittings have dropped out of the distant walk view.
  for(const side of t.ends){
    const back=(side>0?t.b:t.a)-side*1.05;
    b.face('void',contour.map(p=>[back,y+side*p.x,z+p.y]),1,null,idxFan(contour.length));
  }
  if(t.short)b.face('iron',contour.map(p=>[t.a,y+p.x,z+p.y]),.76,null,idxFan(contour.length));
}
const idxFan=n=>Array.from({length:n-2},(_,i)=>[0,i+2,i+1]).flat();

export function drawSmokeBox(b,{box}){
  const {pt,faces,front,h}=box;
  for(const f of faces)b.face('gunmetal',f,.77);
  for(let i=1;i<front.length;i++)b.beam('iron',front[i-1],front[i],.033,.027);
  for(const v of [h-.057,h-.146])b.beam('iron',pt(-2.185,v),pt(2.185,v),.031,.032);
  const point=(y,z,d=.021)=>{
    const p=pt(y,z);
    p[0]+=Math.sign(p[0]-pt(y,z,0)[0])*d;
    return p;
  };
  for(const j of [-1,0,1]){
    const y=j*1.31,w=j?.491:.46,z=j?-.152:-.71,top=h-.224;
    const corners=(d,l=0)=>[[y-w+l,z+l],[y+w-l,z+l],[y+w-l,top-l],[y-w+l,top-l]].map(([v,a])=>point(v,a,d));
    b.face('iron',corners(.014));
    b.loft('iron',corners(.014),corners(.038,.037));
    b.face('steel',corners(.038,.037),.47);
    for(const s of [-1,1]){
      const v=y+s*(w-.115);
      for(const k of [z+.108,top-.108])b.rod('iron',point(v,k),point(v,k,.071),.032,6,.032,1,true);
      const a=(top+z)*.5;
      b.beam('gunmetal',point(v,a-.093,.07),point(v,a+.093,.07),.025);
      for(const k of [a-.094,a+.094])b.beam('iron',point(v,k),point(v,k,.083),.032);
    }
  }
}

export function vessel(b,t){
  const {a,b:u,axis:z,radius:r,y}=t;
  const point=x=>[x,y,z];
  b.rod('gunmetal',point(a),point(u),r,56,r,.925,false,true);
  tubePlate(b,t);
  const n=t.short?1:3;
  for(let j=0;j<=n;j++){
    const x=a+.082+(u-a-.164)*j/n;
    b.rod('iron',point(x-.077),point(x+.077),r+.021,56,r+.021,1,false,true);
    b.rod('steel',point(x-.052),point(x+.052),r+.023,56,r+.023,.68,false,true);
    // Return each hoop to the shell instead of leaving a floating skin.
    for(const s of [-1,1]){
      const rim=(u,d)=>Array.from({length:56},(_,i)=>{
        const a=Math.PI*i/28;
        return [x+s*u,y-d*Math.sin(a),z+d*Math.cos(a)];
      });
      b.loft('iron',rim(.077,r+.021),rim(.077,r));
      b.loft('steel',rim(.052,r+.023),rim(.052,r+.021));
    }
  }
  for(const v of [0,Math.PI]){
    const y0=y+r*Math.cos(v);
    b.box('gunmetal',t.x,y0,z-.156,t.len-.24,.045,.312,.84);
  }
  for(const f of t.feet){
    const base=f.z;
    b.box('iron',f.x,y,base,.322,2.27,.155);
    b.box('gunmetal',f.x,y,base+.155,.176,2.115,z-r-base+.128);
    for(const s of [-1,1]){
      b.beam('iron',[f.x,y+s*.49,base+.13],[f.x,y+s*1.417,z-r+.546],.177,.106);
    }
  }
  b.rod('gunmetal',[t.x,y,z+r-.06],[t.x,y,z+r+.311],.195,18,.195,1,true);
  b.rod('iron',[t.x,y,z+r+.249],[t.x,y,z+r+.296],.268,16,.268,1,true);
}
function hold(b,t,floor){
  const {face,x,sign:s,l,r,h}=t;
  // At the turn of the bilge a straight chord between decks can
  // leave a daylight slot. End each course on the actual shell.
  const edge=(j,z)=>{
    const y=j?r:l;
    const w=Math.abs(face[3-j][1]-face[j][1])>.001?shellBreadth(x,z):Math.abs(y);
    return [x,Math.sign(y)*w,z];
  };
  const sheet=(a,c,lo,hi)=>{
    const n=Math.ceil((hi-lo)/.16);
    for(let i=0;i<n;i++){
      const z=lo+(hi-lo)*i/n,k=lo+(hi-lo)*(i+1)/n;
      const pt=(j,y,v)=>y==null?edge(j,v):[x,y,v];
      const tint=v=>.35+.463*(v-t.z)/(h-t.z);
      b.face('steel',[pt(0,a,z),pt(1,c,z),pt(1,c,k),pt(0,a,k)],[tint(z),tint(z),tint(k),tint(k)]);
    }
  };
  if(!t.port)sheet(null,null,t.z,h);
  else{
    const {y,width,sill,height}=t.port,u=y-width*.5,v=y+width*.5,z=sill+height;
    sheet(null,null,t.z,sill);sheet(null,null,z,h);
    sheet(null,u,sill,z);sheet(v,null,sill,z);
    b.box('iron',x-s*.29,y,sill,.04,width,height,.12);
    for(const a of [u,v])b.box('gunmetal',x-s*.115,a,sill,.35,.05,height);
    for(const a of [sill,z])b.box('gunmetal',x-s*.115,y,a,.35,width+.05,.04);
  }
  // The wide lintel over the firemen’s passage is not a coal bay.
  if(r-l<3||t.z>=floor)return;
  const n=Math.floor((r-l-.19)/1.45);
  const at=x+s*.04;
  for(let i=0;i<n;i++){
    const y=l+(i+.5)*(r-l)/n;
    if(!tankTopZ(x,y))continue;
    const bottom=floor;
    b.box('gunmetal',at,y,bottom,.072,.102,h-bottom);
    if(i+1===n)continue;
    const v=y+(r-l)/n/2;
    if(t.port&&Math.abs(t.port.y-v)<.0001){
      b.box('iron',at,v,bottom+1.22,.083,1.052,.275);
      b.box('iron',at,v,bottom+.265,.083,1.052,.084);
      continue;
    }
    // The inferred row uses the width at the bunker roof. Omit a
    // repeat where its lower corners would emerge through the bilge.
    // The working chute above stays at its hydraulic aperture.
    const edge=Math.min(...[-.0415,.0415].map(dx=>shellBreadth(at+dx,bottom+.33)));
    if(Math.abs(v)+.526>edge-.038)continue;
    b.box('iron',at,v,bottom+.33,.083,1.052,1.165);
    b.box('gunmetal',at+s*.05,v,bottom+.372,.047,.924,1.029);
    b.box('iron',at+s*.081,v,bottom+1.115,.036,.967,.079);
    b.rod('brass',[at+s*.13,v-.128,bottom+1.21],[at+s*.13,v+.128,bottom+1.21],.027);
  }
}
// Fig. 14. The old centreline offset ignored the depth of a canted
// frame, leaving its outside corners visible through the bilge. Follow
// both sides of the full flange at each height, inside the shell plating.
export function drawWebFrames(b,m){
  for(const {space} of m.houses.tankTop.plant.banks){
    for(let x=space.a+1.26;x<space.b-.36;x+=9*.3048){
      const min=tankTopZ(x),max=height(m,'G',x);
      for(const s of [-1,1]){
        let prev;
        for(let i=0;i<=24;i++){
          const z=min+(max-min)*i/24;
          const row=[[-1,0],[1,0],[1,1],[-1,1]].map(([k,t])=>{
            const u=x+k*.0525;
            return [u,s*(shellBreadth(u,z)-.038-t*.179),z];
          });
          if(prev)b.loft('gunmetal',prev,row);
          if(!i||i===24)b.face('gunmetal',row);
          prev=row;
        }
      }
    }
  }
}
export function drawSteam(b,m){
  const {plant,bunkers}=m.houses.tankTop;
  drawWebFrames(b,m);
  for(const {ring,z,step} of plant.plates){
    const p=ring.map(([x,y])=>[x,y,z]);
    b.face('steel',p,.78);
    // The working plates stop short of the shell. Close the margin
    // with a narrow angle, leaving the support and water grids intact.
    for(const [j,k] of [[0,1],[2,3]]){
      const lip=([x,y])=>[x,Math.sign(y)*shellBreadth(x,z),z];
      if([j,k].every(i=>Math.abs(lip(p[i])[1]-p[i][1])<.14))
        b.face('iron',[p[j],p[k],lip(p[k]),lip(p[j])]);
    }
    if(step){
      b.beam('steel',p[0],p[3],.058,.034);
      for(const k of [.076,.136,.196]){
        const stripe=([x,y])=>[x+k,y,z+.003];
        b.beam('gunmetal',stripe(p[0]),stripe(p[3]),.012,.006);
      }
      const base=k=>[...ring[k],tankTopZ(...ring[k])];
      b.face('iron',[base(0),base(3),p[3],p[0]]);
      const floor=m.houses.tankTop.fire.floor;
      b.face('iron',[p[1],p[2],[...ring[2],floor],[...ring[1],floor]]);
      for(const j of [1,2]){
        const x=m.houses.tankTop.div.K;
        const v=ring[j][1],a=[x,v,tankTopZ(x,v)];
        b.face('iron',[a,base(j),[...ring[j],floor],[x,v,floor]]);
      }
    }else{
      const [a,u]=p;
      // Flush joints between removable sections of the working floor.
      b.beam('gunmetal',a,p[3],.009,.007);
      if(u[0]-a[0]<1.3)for(let y=Math.ceil(a[1]/1.6)*1.6;y<Math.min(p[2][1],p[3][1]);y+=1.6){
        if(y>u[1])b.beam('gunmetal',[a[0],y,z],[u[0],y,z],.008,.006);
      }
    }
  }
  for(const t of bunkers)hold(b,t,m.houses.tankTop.fire.floor);
  for(const q of plant.shells)vessel(b,q);
  for(const d of plant.ducts){
    for(const f of d.faces)b.face('gunmetal',f,.93);
    for(const f of d.pipe.faces)b.face('iron',f);
    for(const branch of d.branches)for(const run of branch.runs){
      const a=run.rings;
      const rim=(k,j)=>along(a[k][j],a[k][(j+1)%4],.018);
      for(let k=1;k<a.length;k++){
        for(let j=0;j<4;j++){
          b.beam('iron',rim(k-1,j),rim(k,j),.032,.032);
          if(k%3===0||k===1)b.beam('steel',a[k][j],a[k][(j+1)%4],.028,.028,.68);
        }
      }
    }
  }
  for(const q of plant.sleeves)drawSmokeBox(b,q);
  for(const {lamps,room} of firingAlleys(plant)){
    const {x,z}=lamps[0],h=z+.54,w=Math.max(...lamps.map(t=>Math.abs(t.y)))+1.066;
    for(const j of [-1,1]){
      const u=x+.227*j;
      b.rod(j>0?'copper':'gunmetal',[u,-w,h],[u,w,h],j>0?.048:.095,12);
    }
    for(const {y} of lamps){
      b.beam('steel',[x-.41,y,h],[x+.41,y,h],.086);
      pendant(b,x,y,z,h,room===5?'sectionFiveLamp':'light');
    }
  }
  for(const {x,y,z,mount} of servicePendants(m))pendant(b,x,y,z,mount);
}

function pendant(b,x,y,z,mount,key='light'){
  b.rod('iron',[x,y,z+.18],[x,y,mount],.019);
  b.rod('gunmetal',[x,y,z+.203],[x,y,z+.057],.072,16,.215);
  b.rod(key,[x,y,z-.076],[x,y,z+.077],.086,16,.122,1,true);
  b.rod('brass',[x,y,z-.088],[x,y,z-.071],.094,16);
  for(let i=0;i<6;i++){
    const a=i*Math.PI/3,u=Math.cos(a),v=Math.sin(a);
    b.rod('iron',[x+.09*u,y+.09*v,z-.077],[x+.125*u,y+.125*v,z+.065],.006,5);
  }
}

// Trial work lights under the orlop and beside the turbine casing.
export function servicePendants(model){
  const tank=model.houses.tankTop,lamps=[];
  for(const id of ['electrical-engine-room','turbine-engine-room']){
    const r=tank.ids.get(id),generator=id==='electrical-engine-room';
    const n=Math.ceil(r.w/5.3);
    for(let i=0;i<n;i++)for(const s of [-1,1]){
      const x=r.a+r.w*(i+.5)/n,y=s*(generator?1.28:3.63);
      const mount=height(model,generator?'orlop':'G',x,y)-.085;
      const z=Math.min(mount-.49,height(model,'tankTop',x,y)+3.68);
      if(y<r.lo+.22||y>r.hi-.22)throw new LayoutConflict(id+'/pendant','Y','Outside engine room');
      if(z<height(model,'tankTop',x,y)+2.3)throw new LayoutConflict(id+'/pendant','Z','No headroom');
      lamps.push({x,y,z,mount,d:'tankTop',r,watts:generator?6.4:9.7});
    }
  }
  return lamps;
}
