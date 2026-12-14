import {shellBreadth} from '../ship/sidelights.js';
import {height} from './structure.js';
import {tankTopZ} from '../ship/structures.js';
import {scotch} from '../ship/steamPlant.js';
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
    for(const s of ends)for(const offset of [-1.346,0,1.346]){
      const u=s>0?b:a,v=y+offset;
      nav.solid({a:Math.min(u,u+s*.298),b:Math.max(u,u+s*.298),lo:v-.627,hi:v+.627},axis-1.854,axis-.31,id+' furnace');
    }
  }
  for(const t of tank.plant.banks){
    const r=t.space;
    r.view=[(t.b+.348*(r.b-t.b)-r.a)/r.w,.315,1.993,.246];
    r.source=t.room<=2?'Shipbuilder 1911 pp. 44–47, Plates V and VI, Figs. 44–46':'Shipbuilder 1911 pp. 44–47, Plate V and Figs. 44–46';
    r.note=t.count+' '+(t.room===1?'single':'double')+'-ended boilers. '+(t.count*t.ends.length*3)+' furnaces. '+
      (t.room<3?'Plate VI supplies the outlines of the uptake branches. ':'The uptake branches are inferred from the openings in each deck. ')+
      'The text supplies the shell dimensions. The working plates follow the firemen’s passage, above the tank top. Fittings and local access are interpretations.';
    tank.gear.push(...t.shells);
  }
}

export function boilerFront(){
  const b=new Batch();
  const disc=(key,x,u,y,z,r,n=16,end=r,shade=1)=>b.rod(key,[x,y,z],[u,y,z],r,n,end,shade,true);
  const bore=scotch.bore/2;
  for(const j of [-1,0,1]){
    const y=j*1.346,z=j===0?-1.402:-1.002;
    disc('iron',0,.075,y,z,bore+.101,40);
    disc('gunmetal',.075,.107,y,z,bore+.073,40);
    disc('void',.107,.123,y,z,bore,40);
    disc('steel',.123,.135,y,z,bore-.038,36,bore-.051,.65);
    b.box('iron',.148,y,z-.027,.047,1.205,.079);
    b.box('iron',.153,y,z+.086,.08,.713,.44);
    b.box('gunmetal',.204,y,z+.103,.042,.602,.337);
    b.box('void',.228,y,z+.103,.023,.371,.182);
    for(let k=-3;k<=3;k++)b.box('steel',.245,y+.052*k,z+.021,.012,.016,.168);
    for(let k=0;k<24;k++){
      const t=k*Math.PI/12;
      disc('iron',.106,.134,y+(bore+.036)*Math.sin(t),z+(bore+.036)*Math.cos(t),.021,6);
    }
    for(const s of [-1,1]){
      const v=y+s*.33;
      b.rod('steel',[.21,v,z-.061],[.21,v,z+.354],.035);
      b.rod('brass',[.232,v,z-.031],[.232,v,z+.038],.054);
    }
    b.rod('iron',[.24,y+.18,z+.143],[.298,y+.486,z+.038],.022);
    for(let k=-3;k<=3;k++)b.box('iron',.145,y+.085*k,z-.377,.028,.04,.221);
    for(let k=-2;k<=2;k++)disc('gunmetal',.002,.141,y+.167*k,z+.793,.046,8);
  }
  // Fig. 45 shows packed tube ends and two lines of projecting stays.
  // The detail is an instanced visual approximation of their pattern.
  for(let j=-12;j<=12;j++)for(let k=0;k<6;k++){
    const y=j*.138,z=.014+.133*k;
    if(Math.hypot(y,z)>2)continue;
    disc('iron',0,.056,y,z,.051,7);
    disc('void',.055,.059,y,z,.037,7);
  }
  for(let k=-6;k<=6;k++)for(let j=0;j<2;j++){
    const y=k*.24,z=1+.302*j;
    disc('iron',0,.087,y,z,.076,10);
    disc('silver',.087,.143,y,z,.051,6);
  }
  for(let i=0;i<104;i++){
    const a=i*Math.PI/52;
    disc('iron',0,.043,2.309*Math.sin(a),2.309*Math.cos(a),.029,7,.021);
  }
  return b;
}

export function vessel(b,t){
  const {a,b:u,axis:z,radius:r,y}=t;
  const point=x=>[x,y,z];
  b.rod('gunmetal',point(a),point(u),r,56,r,.925,true);
  const n=t.short?1:3;
  for(let j=0;j<=n;j++){
    const x=a+.082+(u-a-.164)*j/n;
    b.rod('iron',point(x-.077),point(x+.077),r+.021,56);
    b.rod('steel',point(x-.052),point(x+.052),r+.023,56,r+.023,.68);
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
  b.face('steel',face,[.35,.35,.813,.813]);
  if(r-l<3)return;
  const n=Math.floor((r-l-.19)/1.45);
  const at=x+s*.04;
  for(let i=0;i<n;i++){
    const y=l+(i+.5)*(r-l)/n;
    if(!tankTopZ(x,y))continue;
    const bottom=floor;
    b.box('gunmetal',at,y,bottom,.072,.102,h-bottom);
    if(i+1===n)continue;
    const v=y+(r-l)/n/2;
    b.box('iron',at,v,bottom+.33,.083,1.052,1.165);
    b.box('gunmetal',at+s*.05,v,bottom+.372,.047,.924,1.029);
    b.box('iron',at+s*.081,v,bottom+1.115,.036,.967,.079);
    b.rod('brass',[at+s*.13,v-.128,bottom+1.21],[at+s*.13,v+.128,bottom+1.21],.027);
  }
}
export function drawSteam(b,m){
  const {plant,bunkers}=m.houses.tankTop;
  // 9 ft spacing shown in Fig. 14. Phase and section are inferred.
  for(const bank of plant.banks){
    const {space}=bank;
    for(let x=space.a+1.26;x<space.b-.36;x+=9*.3048){
      for(const s of [-1,1]){
        const min=tankTopZ(x),max=height(m,'G',x);
        const at=j=>{
          const z=min+(max-min)*j/16;
          return [x,s*(shellBreadth(x,z)-.091),z];
        };
        for(let j=0;j<16;j++){
          b.beam('gunmetal',at(j),at(j+1),.105,.179);
        }
      }
    }
  }
  for(const {ring,z,step} of plant.plates){
    const p=ring.map(([x,y])=>[x,y,z]);
    b.face('steel',p,.78);
    if(step){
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
  for(const {shell,s,base,x} of plant.sleeves){
    const z=base[0][2],u=s>0?base[1][0]:base[0][0];
    b.box('gunmetal',(x+u)/2,shell.y,z-.614,Math.abs(u-x),3.967,.615);
    for(const h of [z-.557,z-.125])b.box('iron',u+s*.022,shell.y,h,.046,4.034,.062);
    for(let i=-1;i<=1;i++)b.box('steel',u+s*.031,shell.y+i*1.313,z-.477,.072,.931,.351,.61);
  }
  for(const t of plant.banks){
    for(const s of t.ends){
      const x=s>0?t.b+1.42:t.a-1.42,h=t.axis-.165,w=t.shells[0].y+1.066;
      for(const j of [-1,1]){
        const u=x+.227*j;
        b.rod(j>0?'copper':'gunmetal',[u,-w,h],[u,w,h],j>0?.048:.095,12);
      }
      for(const {y} of t.shells){
        b.beam('steel',[x-.41,y,h],[x+.41,y,h],.086);
        b.rod('iron',[x,y,h-.36],[x,y,h],.024);
        b.rod('gunmetal',[x,y,h-.337],[x,y,h-.483],.072,16,.215);
        b.rod('light',[x,y,h-.616],[x,y,h-.463],.086,16,.122,1,true);
      }
    }
  }
}
