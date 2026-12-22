import * as T from 'three';
import {longDress,drape,walkingDress} from './drapery.js';

// Ship axes in metres, facing +X. Joined sections describe cloth, hats
// and faces. All colours live on the vertices of a shared wardrobe.
function tailor(fine){
  const position=[],color=[],indices=[],detail=[];
  let region=0;
  const mark=id=>{region=id;};
  const tint=new T.Color();
  const sides=fine?14:6;
  function loft(dye,rows,n=sides,shape=1){
    const start=position.length/3;
    tint.setHex(dye);
    for(let i=0;i<rows.length;i++){
      const [z,x,y,a,b,shade=1]=rows[i];
      for(let j=0;j<n;j++){
        const angle=(j+.5)*Math.PI*2/n;
        const c=Math.cos(angle),s=Math.sin(angle);
        position.push(x+a*Math.sign(c)*Math.abs(c)**shape,y+b*Math.sign(s)*Math.abs(s)**shape,z);
        const light=shade*(i===0?.68:1)*(.95+.05*c);
        color.push(tint.r*light,tint.g*light,tint.b*light);
        detail.push(region);
        const k=start+i*n+j,l=start+i*n+(j+1)%n;
        if(i)indices.push(k-n,l-n,l,k-n,l,k);
      }
    }
    const top=start+(rows.length-1)*n;
    for(let j=1;j<n-1;j++)indices.push(start,start+j+1,start+j,top,top+j,top+j+1);
  }
  function patch(dye,corners){
    const k=position.length/3;
    tint.setHex(dye);
    for(const p of corners){
      position.push(...p);
      color.push(tint.r,tint.g,tint.b);
      detail.push(region);
    }
    indices.push(k,k+1,k+2,k,k+2,k+3);
  }
  function oval(dye,x,y,z,a,b,h,n=10){
    loft(dye,[-.99,-.68,0,.68,.99].map(t=>{
      const q=Math.sqrt(1-t*t);
      return [z+t*h,x,y,q*a,q*b];
    }),n);
  }
  function finish(){
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(position,3));
    g.setAttribute('color',new T.Float32BufferAttribute(color,3));
    g.setAttribute('detail',new T.Float32BufferAttribute(detail,1));
    g.setIndex(indices);g.computeVertexNormals();g.computeBoundingSphere();
    return g;
  }
  return {loft,oval,finish,position,mark,patch,detail,color,indices};
}

const navy=0x26303b,black=0x221e20,brass=0xcc9b55,cream=0xcfc2a8;
const coats=[navy,0x4a3430,0x2a3539,0x494147,0x393633,0x303635,0x413734,0x97897a];
const scarves=[0x756b59,0x5b2d28,0x897959,0x796668,0x41332b,0x51322c,0x374250,0x494036];
const skins=[0xb87f5b,0xd19b75,0xc18765,0xc99476,0xb37b5c,0xd7a780,0xb78874,0x9f725a];

function head({loft,oval,mark},style){
  const face=skins[style],hair=[0x3f302c,0x402b24,0x62472c,0x806e5c,0x302621,0x59362a,0x674537,0x392c23][style];
  const hat=coats[style],wrap=scarves[style];
  // Origin at the collar. Narrow the jaw below the cheek bones.
  mark(1);
  loft(face,[[.005,.035,0,.05,.039],[.022,.04,0,.059,.046],[.034,.026,0,.073,.056],
    [.057,.013,0,.089,.064],[.083,.006,0,.091,.074],[.101,.003,0,.093,.078],
    [.117,.001,0,.088,.077,.82],[.132,0,0,.096,.078],[.151,0,0,.096,.077],
    [.18,-.005,0,.083,.073],[.198,-.01,0,.054,.045]],22,.86);
  mark(2);
  loft(hair,[[.053,-.049,0,.046,.058],[.132,-.033,0,.075,.084],
    [.158,-.012,0,.106,.086],[.18,-.006,0,.081,.074],[.19,-.013,0,.039,.033]]);
  mark(1);
  loft(face,[[.074,.094,0,.011,.015,.74],[.082,.103,0,.015,.014],[.093,.101,0,.014,.011],[.131,.089,0,.008,.009]],10);
  for(const s of [-1,1]){
    mark(1);
    oval(face,-.018,s*.077,.09,.016,.012,.029);
    oval(0x995c48,-.014,s*.086,.091,.009,.005,.019,8);
    oval(face,.1,s*.011,.08,.009,.008,.006,8);
    oval(0x633c30,.108,s*.009,.077,.003,.004,.002,6);
    // The eye, iris, pupil and catchlight close as one assembly.
    mark(3);
    oval(0xbda18b,.083,s*.033,.113,.006,.014,.0042,10);
    oval(0x564233,.089,s*.032,.113,.003,.0056,.0043,8);
    oval(0x1d1917,.091,s*.032,.113,.002,.0034,.0031,8);
    oval(0xfbe3bc,.093,s*.032+.001,.115,.001,.0008,.0008,6);
    mark(4);
    oval(hair,.088,s*.033,.129,.005,.018,.0026);
    mark(1);
    oval(0xa65d4d,.101,.008*s,.057,.004,.012,.0032);
  }
  mark(5);
  oval(0x4a2822,.102,0,.053,.004,.02,.0024);
  mark(6);
  oval(0xb77160,.101,0,.049,.004,.017,.0037);
  mark(2);
  if([0,4,5,7].includes(style)){
    mark(7);
    for(const s of [-1,1])oval(hair,.104,.016*s,.064,.008,.021,.006);
    mark(8);
    // Short whiskers around the chin, leaving lips and nose clear.
    loft(hair,[[-.012,.038,0,.045,.032],[.011,.034,0,.069,.056],
      [.036,.023,0,.079,.063],[.048,.008,0,.088,.064]],12);
    mark(2);
  }
  if(style===7){
    loft(hair,[[.154,-.012,0,.103,.084],[.197,-.01,0,.096,.077],[.22,-.023,0,.06,.06]],14);
  }else if(style===0){
    mark(0);
    loft(black,[[.149,.065,0,.087,.088],[.156,.064,0,.085,.088]]);
    loft(navy,[[.15,0,0,.11,.093],[.179,0,0,.113,.098],[.189,.012,0,.142,.115],[.217,.01,0,.131,.11],[.228,0,0,.082,.069]],20);
    oval(brass,.114,0,.17,.006,.011,.012);
  }else if(longDress(style)){
    oval(hair,-.092,0,.093,.056,.067,.057);
    mark(9);
    const wide=style===1?.18:style===3?.137:.165;
    loft(hat,[[.151,.004,0,wide,wide*.94],[.159,.004,0,wide,wide*.94],
      [.168,0,0,.128,.113],[.228,-.01,0,.115,.109],[.248,-.013,0,.092,.072]],22);
    loft(wrap,[[.166,0,0,.13,.115],[.192,-.002,0,.128,.114]]);
    for(const j of [-1,1])oval(wrap,-.035+j*.03,-.118,.2+j*.015,.045,.021,.028);
  }else if(style===2){
    mark(9);
    loft(hat,[[.144,.049,0,.097,.086],[.153,.047,0,.095,.086],[.159,0,0,.11,.092],
      [.178,.002,0,.134,.109],[.211,-.021,0,.102,.092],[.23,-.026,0,.046,.055]]);
  }else{
    mark(9);
    loft(black,[[.147,0,0,.142,.13],[.154,0,0,.147,.137],[.16,0,0,.107,.094],
      [.231,0,0,.104,.09],[.257,0,0,.084,.075],[.268,0,0,.052,.045]],20);
    loft(hat,[[.16,0,0,.111,.098],[.193,0,0,.11,.096]]);
  }
}

// Small orientation stamp on the middle pair of pockets. Short strokes
// keep the lettering in the same opaque, instanced draw as the cloth.
function frontStamp(patch,z,depth=.1652,offset=.084){
  const strokes=[
    [[0,0,0,6],[0,6,4,6],[0,3,3,3]],
    [[0,0,0,6],[0,6,3,6],[3,6,4,5],[4,5,4,4],[4,4,3,3],[3,3,0,3],[2,3,4,0]],
    [[0,1,0,5],[0,5,1,6],[1,6,3,6],[3,6,4,5],[4,5,4,1],[4,1,3,0],[3,0,1,0],[1,0,0,1]],
    [[0,0,0,6],[0,6,4,0],[4,0,4,6]],
    [[0,6,4,6],[2,6,2,0]]
  ];
  for(const side of [-1,1])strokes.forEach((glyph,i)=>{
    const point=(u,v)=>[depth,side*offset+(i*6+u-14)*.002,z+(v-3)*.0023];
    for(const [a,b,c,d] of glyph){
      const r=.44/Math.hypot(c-a,d-b),x=r*(b-d),y=r*(c-a);
      patch(0x504968,[point(a-x,b-y),point(c-x,d-y),point(c+x,d+y),point(a+x,b+y)]);
    }
  });
}

// Proportions inferred from the supplied front and side views. The
// pockets end below the arms. Only the unpadded yoke crosses the shoulder.
// Work in hip coordinates for standing figures, seated people and rowers.
function lifebelt({loft,oval,patch},style,seated,detail=2,hip=0){
  const cloth=style%3===0?0xe1daca:0xebe4d5,tape=0xc8b995;
  const near=detail===2;
  const bottom=seated?.122:.032,lower=seated?.233:.202,upper=seated?.338:.318,top=.449;
  const layers=detail?[[bottom,lower],[lower,upper],[upper,top]]:[[bottom,top]];
  for(const k of [-1,1]){
    for(const [z0,z1] of layers){
      // Each half has a pinched hem and a nearly flat outer face. The
      // low pocket hangs clear of the coat, especially across the back.
      const x0=k*(z0===bottom?(k>0?.147:.156):.141);
      const x1=k*(z1===top?.144:.141);
      if(!near){
        loft(cloth,[[hip+z0+.004,x0,0,.024,.167],[hip+z1-.004,x1,0,.024,.167]],4,.15);
        continue;
      }
      for(const s of [-1,1]){
        const y=s*.079;
        loft(cloth,[[z0+.002,x0,y,.014,.074,.83],[z0+.014,x0,y,.024,.079],
          [z1-.014,x1,y,.024,.079],[z1-.002,x1,y,.014,.074,.88]],8,.24);
        loft(0xd5ccb6,[[z0+.008,x0,s*.157,.0025,.0025],
          [z1-.007,x1,s*.157,.0025,.0025]],4);
      }
    }
    if(!detail)continue;
    loft(cloth,[[hip+.427,k*.141,0,.007,.163],[hip+.462,k*.134,0,.005,.146],
      [hip+.472,k*.131,0,.003,.115]],8,.26);
    if(near)for(const side of [-1,1]){
      const edge=[[0,.472,.131],[.051,.48,.13],[.078,.50,.119],[.099,.545,.097],[.118,.547,.095]];
      for(let i=1;i<edge.length;i++){
        const [a,b,c]=edge[i-1],[x,y,h]=edge[i];
        const seam=[[k*.146,side*a,.439],[k*.146,side*x,.439],[k*h,side*x,y],[k*c,side*a,b]];
        patch(cloth,side===k?seam:seam.reverse());
      }
    }
    for(const s of [-1,1]){
      loft(cloth,[[hip+.44,k*.143,s*.118,.004,.044],[hip+.489,k*.121,s*.128,.005,.034],
        [hip+.548,k*.094,s*.133,.004,.031],[hip+.58,k*.058,s*.139,.005,.031],
        [hip+.603,k*.018,s*.139,.015,.03]],6,.35);
    }
  }
  if(!detail)return;
  for(const s of [-1,1])
    loft(cloth,[[hip+.589,0,s*.139,.048,.03],[hip+.604,0,s*.139,.029,.03]],8,.5);
  if(near)frontStamp(patch,upper-.047);
  for(const z of [lower,upper]){
    loft(tape,[[hip+z-.011,0,0,.162,.179],[hip+z+.011,0,0,.162,.179]],near?20:8,.34);
    if(!near)continue;
    oval(0xcabc9c,.174,0,z,.013,.02,.015,8);
    for(const s of [-1,1]){
      // Tied at the front. Each loop returns to the knot and its
      // loose end falls over the panel beneath.
      const loop=[[.176,.005,0],[.183,.052,-.017],[.191,.071,-.014],
        [.202,.059,-.004],[.188,.013,0]];
      for(let i=1;i<loop.length;i++){
        const edge=(j,h)=>[loop[j][0],s*loop[j][1],z+loop[j][2]+h];
        const band=[edge(i-1,-.009),edge(i,-.009),edge(i,.009),edge(i-1,.009)];
        patch(tape,band);patch(tape,band.reverse());
      }
      const end=Math.max(bottom+.012,z-(s>0?.115:.083));
      loft(tape,[[end,.19,s*.035,.0025,.013],[z-.044,.188,s*.025,.003,.012],
        [z-.003,.178,s*.008,.003,.012]],6,.35);
    }
  }
}

// An open, two-sided cloth sheet. Share normals across adjoining spans.
function ribbon(a,grid,dye,hem=dye){
  const cols=grid[0].length;
  const tint=new T.Color();
  for(const row of grid)for(let j=0;j<cols;j++){
    const i=a.position.length/3;
    a.position.push(...row[j]);
    tint.setHex(j===0||j===cols-1?hem:dye);
    a.color.push(tint.r,tint.g,tint.b);
    a.detail.push(0);
    if(row===grid[0]||!j)continue;
    const p=i-cols-1,q=i-cols,r=i-1;
    a.indices.push(p,q,i,p,i,r);
  }
}

// All tiers share the full-size coat pattern. Cork stays padded, while
// the webbing and the shoulder yoke are thin strips of cloth.
function fittedBelt(a,pattern,seated,fine){
  const {patch,oval}=a;
  const {top,width,depth,breadth,shoulders}=pattern;
  const cloth=0xeee8d9,tape=0xc9bc9d;
  const bottom=seated?.108:.008;
  const lower=bottom+.396*(top-bottom),upper=bottom+.694*(top-bottom);
  const height=[bottom,lower,upper,top];
  for(const k of [-1,1]){
    for(let i=0;i<3;i++){
      const z0=height[i],z1=height[i+1];
      // Turn each face into a pinched seam along all four edges.
      // A single triangle fan across a curved pocket leaves flat wedges.
      const ys=fine?[0,.055,.17,.34,.5,.66,.83,.945,1]:[-1,-.55,0,.55,1];
      const zs=fine?[z0+.001,z0+.011,(z0+z1)/2,z1-.011,z1-.001]:[z0+.003,z1-.003];
      for(const side of fine?[-1,1]:[1])for(const face of [1,-1]){
        const panel=zs.map((z,r)=>ys.map((u,j)=>{
          const y=side*width*u;
          const hem=!j||j===ys.length-1||fine&&(!r||r===zs.length-1);
          const pad=hem?0:.021;
          return [k*(depth(k,y,z)+.022+face*pad),y,z];
        }));
        ribbon(a,panel,cloth,0xd8cfba);
      }
    }
  }
  for(const grid of shoulders){
    const path=fine?grid:grid.filter((_,i)=>!(i%4)).map(row=>[row[0],row.at(-1)]);
    ribbon(a,path,cloth,0xdcd4bf);
  }
  if(fine)frontStamp((dye,points)=>patch(dye,points.map(([,y,z])=>
    [depth(1,y,z)+.049,y,z])),upper-.039,0,width*.5);

  for(const z of [lower,upper]){
    for(const side of [-1,1]){
      // Trace from the knot to the outside front edge, pass around
      // the ribs and return along the back. No top or bottom caps.
      const path=[];
      const edge=(k,y,h)=>[k*(depth(k,y,z+h)+.042),y,z+h];
      const band=fn=>path.push((fine?[-.009,-.006,.006,.009]:[-.009,.009]).map(fn));
      const count=fine?10:3;
      for(let j=0;j<=count;j++)band(h=>edge(1,side*width*j/count,h));
      const overhang=fine?10:4;
      for(let j=1;j<overhang;j++){
        const t=j/overhang;
        band(h=>{
          const y=side*width;
          const x0=edge(1,y,h)[0],x1=edge(-1,y,h)[0];
          const x=T.MathUtils.lerp(x0,x1,T.MathUtils.smoothstep(t,0,1));
          const bow=Math.max(.009*Math.sin(Math.PI*t),breadth(side,x,z)-width);
          return [x,y+side*bow,z+h-.006*Math.sin(Math.PI*t)];
        });
      }
      // Pull the tape taut over local folds without cutting a chord
      // through a projecting lapel or the side seam.
      for(let pass=0;pass<4;pass++)for(let j=count+1;j<count+overhang-1;j++){
        const prev=path[j-1],next=path[j+1];
        for(let i=0;i<path[j].length;i++){
          const p=path[j][i];
          const u=(p[0]-prev[i][0])/(next[i][0]-prev[i][0]);
          p[1]=side*Math.max(side*p[1],side*T.MathUtils.lerp(prev[i][1],next[i][1],u));
        }
      }
      for(let j=count;j>=0;j--)band(h=>edge(-1,side*width*j/count,h));
      ribbon(a,path,tape,0xb2a484);
    }
    if(!fine)continue;
    const x=depth(1,0,z)+.045;
    oval(0xd2c6ab,x+.004,0,z,.011,.017,.014,8);
    for(const side of [-1,1]){
      const loop=[[.007,.005,0],[.011,.046,-.012],[.015,.063,-.007],
        [.023,.052,.002],[.016,.013,0]];
      ribbon(a,loop.map(([u,v,w])=>[-.008,.008].map(h=>[x+u,side*v,z+w+h])),tape);
      const length=Math.min(z-bottom-.004,side>0?.117:.086);
      const tail=[];
      for(let i=0;i<=6;i++){
        const t=i/6,y=side*(.007+.028*t),h=z-.003-length*t;
        tail.push([-.011,.011].map(d=>[depth(1,y+d,h)+.056+.006*Math.sin(t*4),y+d,h]));
      }
      ribbon(a,tail,tape);
    }
  }
}

// A turned-back cuff, piping and covered buttons. Same local sleeve
// coordinates for the articulated forearm and the resting, folded pose.
function finishCuff({loft,oval},style,end){
  const wool=coats[style],braid=style===1?0x97694c:style===3?0x807168:0x728085;
  loft(wool,[[end-.072,0,0,.068,.065],[end-.067,0,0,.071,.068],
    [end-.057,0,0,.069,.066],[end-.009,0,0,.062,.06],[end,0,0,.058,.056]],12);
  loft(braid,[[end-.064,0,0,.072,.069],[end-.06,0,0,.071,.068]],12);
  loft(0xc6b8a3,[[end-.006,0,0,.055,.052],[end+.009,0,0,.05,.047]],12);
  for(const s of [-1,1])for(const z of [.022,.043])
    oval(braid,0,s*.063,end-z,.005,.005,.005,6);
}

function coat(a,style,seated,rower=false,belt=false){
  const {loft,oval,position,mark}=a;
  const wool=coats[style],scarf=scarves[style];
  const fitted=longDress(style)&&(seated||belt);
  const waist=fitted?[[.01,0,0,.128,.166],[.081,0,0,.145,.178],[.127,-.007,0,.14,.162]]:
    [[seated?.01:-.187,0,0,.154,.192]];
  loft(wool,[...waist,[.16,-.012,0,.134,.161],[.32,-.008,0,.138,.177],
    [.475,0,0,.142,.211],[.564,-.004,0,.105,.209],[.611,0,0,.097,.101]],16,.8);
  if(seated||belt)for(let i=0;i<position.length;i+=3)position[i]*=.856;
  loft(scarf,[[.553,.005,0,.106,.126],[.596,.018,0,.11,.117],[.634,.01,0,.098,.092]]);
  if(style===7&&!belt&&!seated){
    loft(0x443d34,[[-.176,0,0,.166,.198],[.053,0,0,.154,.192]]);
    for(const s of [-1,1])loft(0x4c4033,[[0,0,s*.104,.138,.026],[.52,0,s*.126,.131,.024],[.572,0,s*.128,.091,.024]],10,.48);
    return;
  }
  if(!seated&&!belt&&style!==0){
    for(const s of [-1,1]){
      loft(scarf,[[.294,.129,s*.014,.015,.008],[.431,.128,s*.065,.023,.043],
        [.497,.116,s*.089,.019,.031],[.552,.091,s*.093,.019,.057]],8,.55);
      loft(wool,[[-.016,.106,s*.106,.017,.066],[.015,.117,s*.106,.014,.066]],8,.51);
    }
    loft(0xe5d5b4,[[.51,.125,0,.021,.047],[.612,.097,0,.012,.065]],8);
    loft(scarf,[[.27,.134,0,.023,.035],[.485,.138,0,.025,.082],[.59,.085,0,.036,.074]],8);
    for(let i=0;i<4;i++)oval(0x988871,.141,0,-.09+i*.093,.007,.011,.011,6);
    return;
  }
  if(!seated&&!belt){
    // Double breast, two rows of buttons, turned back lapels.
    for(const s of [-1,1]){
      loft(0x344054,[[.298,.13,s*.038,.007,.012],[.472,.119,s*.093,.021,.051],[.56,.068,s*.124,.024,.042]],6);
      for(let i=0;i<4;i++)oval(brass,.119+(i===3?.015:0),s*.055,.022+i*.104,.009,.01,.01,6);
    }
    return;
  }
  lifebelt(a,style,seated);
  if(rower)return;
  for(const s of [-1,1]){
    const pose=style===1||style===4||style===6&&s===1;
    loft(wool,[[.223,.053,s*.206,.066,.063],[.304,.018,s*.21,.079,.071],
      [.481,-.006,s*.203,.079,.068],[.546,0,s*.197,.046,.054]],10);
    const h=pose?.356:.165;
    const forearm=position.length;
    loft(wool,[[-.043,0,0,.054,.047],[.012,0,0,.076,.066],[.133,0,0,.073,.062],
      [.225,0,0,.061,.059],[.241,0,0,.055,.051]],10);
    if(longDress(style))finishCuff(a,style,.224);
    const from=new T.Vector3(.062,s*.206,.251),to=new T.Vector3(.244,s*.081,h);
    const axis=to.clone().sub(from).normalize();
    const rot=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,0,1),axis);
    const point=new T.Vector3();
    for(let i=forearm;i<position.length;i+=3)point.fromArray(position,i).applyQuaternion(rot).add(from).toArray(position,i);
    mark(1);
    oval(skins[style],.25,s*.053,h,.042,.063,.031);
    oval(skins[style],.23,s*.047,h+.024,.03,.039,.017);
    mark(0);
  }
}

function boot({loft},x=0,y=0,z=0,coarse=false){
  loft(black,[[z,x+.047,y,.135,.066],[z+.032,x+.047,y,.135,.065],
    [z+.061,x+.041,y,.113,.06],[z+.103,x,y,.066,.058],[z+.15,x,y,.062,.057]],coarse?5:10,.78);
}

function lap(a,style){
  const {loft}=a;
  if(longDress(style)){
    drape(a,style,coats[style],true);
    for(const y of [-.096,.096])boot(a,.34,y,-.449);
    return;
  }
  for(const s of [-1,1]){
    const y=s*.096;
    loft(0x2a303c,[[0,.163,y,.226,.083],[.095,.178,y,.258,.094],[.164,.17,y,.204,.085]],10,.76);
    loft(0x292e38,[[-.391,.338,y,.067,.068],[-.16,.362,y,.079,.075],[.068,.353,y,.076,.079]],9);
    loft(black,[[-.449,.389,y,.137,.066],[-.408,.389,y,.137,.065],[-.365,.343,y,.077,.06]],10);
  }
}

// Same pivots as the close rig. Each section has one rigid bone,
// shared across every instance of this coat in the vertex shader.
function standing(a,style,belt,mid){
  const {loft,mark}=a;
  const n=mid?8:4,wool=coats[style],skirt=longDress(style);
  mark(10);
  if(skirt)loft(wool,[[.082,0,0,.28,.24],[.94,0,0,.16,.19]],n);
  loft(wool,[[.7,0,0,belt?.132:.158,.191],[1.34,0,0,belt?.124:.15,.216],[1.475,0,0,.103,.138]],n,.8);
  if(belt)lifebelt(a,style,false,mid?1:0,.887);
  if(mid)loft(scarves[style],[[1.39,.023,0,.132,.129],[1.512,.021,0,.103,.114]],8);
  for(let i=0;i<2;i++){
    const s=i?-1:1,y=.099*s;
    if(!skirt){
      mark(11+i);
      loft(0x2a303c,[[.416,0,y,.081,.078],[.89,0,y,.092,.088]],n);
      mark(13+i);
      loft(0x292e38,[[.06,0,y,.069,.07],[.48,0,y,.082,.078]],n);
    }
    mark(20+i);
    loft(black,[[0,.05,y,.14,.069],[.099,.03,y,.112,.07]],n,.65);
    mark(15+i);
    loft(wool,[[1.01,0,.219*s,.068,.059],[1.409,0,.202*s,.076,.066]],n);
    mark(17+i);
    loft(wool,[[.785,0,.227*s,.058,.049],[1.09,0,.219*s,.068,.06]],n);
    loft(skins[style],[[.68,0,.227*s,.033,.03],[.793,0,.227*s,.041,.038]],n);
  }
  mark(19);
  loft(skins[style],[[1.483,.044,0,.071,.06],[1.584,.032,0,.093,.083],[1.66,.023,0,.091,.083]],n);
  if(mid)loft(0x412f25,[[1.55,-.034,0,.046,.065],[1.655,-.012,0,.085,.09]],8);
  const wide=skirt?.167:style===7?.098:.135;
  loft(style===7?0x392c23:wool,[[1.634,.031,0,wide,wide],[1.66,.025,0,wide,wide],
    [1.716,.013,0,.105,.097]],n);
}

export const coatColour=style=>coats[style];
export function garment(key,style=0,pattern){
  if(key==='impostor'){
    const g=new T.PlaneGeometry(1,1.76).rotateX(Math.PI/2).rotateZ(Math.PI/2).translate(0,0,.88);
    g.setAttribute('color',new T.Float32BufferAttribute(new Float32Array(12).fill(1),3));
    g.setAttribute('detail',new T.Float32BufferAttribute(new Float32Array(4),1));
    return g;
  }
  const a=tailor(key!=='far'&&!key.startsWith('distant')),{loft}=a;
  if(key==='head')head(a,style);
  if(key==='body')coat(a,style,true);
  if(key==='jacket')coat(a,style,false);
  if(key==='skirt')return walkingDress(tailor,style,coats[style]);
  if(key.startsWith('distant')||key.startsWith('middle'))
    standing(a,style,key.endsWith('Belt'),key.startsWith('middle'));
  if(key==='rower')coat(a,style,true,true);
  if(key==='belt')coat(a,style,false,true,true);
  if(key==='cork'||key==='corkSeated'||key==='corkFar'||key==='corkFarSeated'){
    fittedBelt(a,pattern,key.endsWith('Seated'),!key.startsWith('corkFar'));
  }
  if(key==='bundle'){
    loft(cream,[[-.22,0,0,.092,.08],[-.13,0,0,.137,.119],[.14,0,0,.133,.113],[.231,0,0,.098,.101]]);
    a.oval(0xe1d4b9,0,0,.226,.122,.117,.126);
    a.oval(0xc79476,.044,0,.251,.084,.088,.088);
  }
  if(key==='oar'){
    loft(0x93643a,[[-.88,0,0,.021,.021],[-.56,0,0,.025,.025],[.09,0,0,.035,.035],
      [1.92,0,0,.028,.028],[2.34,0,0,.054,.023],[2.65,0,0,.082,.017],[3.17,0,0,.086,.014]],8);
    loft(0x4b392c,[[-.1,0,0,.037,.037],[.13,0,0,.037,.037]],8);
  }
  if(key==='lap')lap(a,style);
  if(key==='far'){
    if(longDress(style)){
      drape(a,style,coats[style],true,true);
      for(const y of [-.096,.096])boot(a,.34,y,-.449,true);
    }
    loft(coats[style],[[0,.04,0,.128,.18],[.49,.04,0,.125,.259],[.62,.071,0,.102,.114]]);
    const start=a.position.length;
    lifebelt(a,style,true,0,.033);
    for(let i=start;i<a.position.length;i+=3)a.position[i]+=.04;
    loft(skins[style],[[.604,.134,0,.073,.055],[.765,.119,0,.109,.089]]);
    loft(coats[style],[[.741,.113,0,.137,.119],[.776,.115,0,.133,.115],[.86,.11,0,.074,.072]]);
  }
  // Limbs extend along local Z from the proximal joint.
  if(key==='sleeve')loft(coats[style],[[-.031,0,0,.043,.048],[.035,0,0,.083,.071],[.277,0,0,.063,.061],[.331,0,0,.059,.054]],10);
  if(key==='palm'){
    a.mark(1);
    a.oval(skins[0],.039,0,0,.062,.039,.018,12);
    a.oval(skins[0],.072,0,0,.029,.042,.016,12);
    a.oval(skins[0],.034,.021,0,.036,.015,.016,9);
  }
  if(key==='digit'){
    a.mark(1);
    loft(skins[0],[[-.005,0,0,.005,.005],[.002,0,0,.01,.01],
      [.028,0,0,.009,.009],[.035,0,0,.004,.004]],7);
  }
  if(key==='cuff'||key==='wrist'){
    loft(coats[style],[[-.037,0,0,.055,.051],[.085,0,0,.066,.059],[.26,0,0,.054,.051]],10);
    if(!style)loft(0x947a46,[[.208,0,0,.06,.057],[.217,0,0,.06,.057]],10);
    if(longDress(style))finishCuff(a,style,.26);
    else loft(0xd7c7ab,[[.247,0,0,.052,.05],[.269,0,0,.051,.048]],9);
    if(key==='wrist')return a.finish();
    a.mark(1);
    a.oval(skins[style],0,0,.304,.039,.032,.056);
    for(let j=-1;j<=2;j++)a.oval(skins[style],.016*j-.008,0,.339,.011,.019,.029,7);
    a.oval(skins[style],.033,.01,.302,.016,.021,.033,7);
  }
  if(key==='trouser')loft(0x2a303c,[[0,0,0,.086,.078],[.21,0,0,.087,.082],[.479,0,0,.073,.072]],10);
  if(key==='calf')loft(0x292e38,[[-.027,0,0,.076,.069],[.174,0,0,.079,.072],[.428,0,0,.068,.068]],10);
  if(key==='boot')boot(a);
  if(key==='stocking'){
    // Opaque charcoal hose. Shape the ankle, calf and covered knee with
    // small transverse wrinkles just above the button boot.
    loft(0x514a48,[[0,0,0,.038,.038,.67],[.035,0,0,.041,.04,.78],
      [.061,0,0,.045,.042,.90],[.068,0,0,.043,.041,.78],
      [.075,0,0,.046,.043,.94],[.083,0,0,.044,.042,.86],
      [.146,0,0,.051,.049],[.22,0,0,.061,.056],
      [.272,0,0,.062,.057],[.332,0,0,.055,.052,.94],
      [.386,0,0,.058,.055,.84],[.414,0,0,.049,.047,.75]],12);
  }
  if(key==='shoe')loft(black,[[0,.047,0,.135,.073],[.039,.047,0,.133,.071],[.106,0,0,.081,.069]],10,.73);
  if(key==='shin'){
    loft(0x292e38,[[-.027,0,0,.076,.069],[.174,0,0,.079,.072],[.409,0,0,.068,.068]],10);
    loft(black,[[.366,0,0,.084,.071],[.418,.05,0,.138,.072],[.462,.05,0,.142,.076]],10,.73);
  }
  const g=a.finish();
  if(key==='cork'||key==='belt'&&longDress(style)){
    // Same cut and topology. Lift the lower cork pockets clear of the
    // lap as the wearer bends, using the seated garment as the target.
    const seated=garment(key==='cork'?'corkSeated':'rower',style,pattern);
    g.setAttribute('seatPosition',seated.attributes.position);
    g.setAttribute('seatNormal',seated.attributes.normal);
  }
  return g;
}
