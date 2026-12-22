import * as T from 'three';
import {suiteLeaf} from './suiteJoinery.js';
import {oakRoom,oakSuite} from '../ship/suiteBedrooms.js';
import {Batch} from './batch.js';
import {height} from './structure.js';
import {frameOf,candidate,hingeThrow} from './doorStudy.js';
import {inSightRange} from './sightline.js';

const classic=t=>/first-class|convertible|parlour|captain|officer/.test(t.room.purpose)||!!t.label;
const style=t=>t.o.fidley?'flush':t.o.dressingScreen?'dressingScreen':t.o.screen?'screen':t.o.wellDoor?'wellDoor':t.o.flush?'flush':classic(t)?'walnut':/third-class|crew|store|firemen/.test(t.room.purpose)?'paint':'oak';

// The forward B exits have a real light through the moving leaf.
// Fit its circular reveal after accounting for the two instance scales.
function piercedLeaf(b,span,h){
  const half=.303,base=.719,dx=half/span,dz=half/h;
  b.box('paint',.5,0,0,1,.042,base-dz);
  b.box('paint',.5,0,base+dz,1,.042,1-base-dz);
  for(const s of [-1,1])b.box('paint',.5+s*(dx+.5)/2,0,base-dz,.5-dx,.042,2*dz);
  const segments=96;
  for(let i=0;i<segments;i++){
    const point=(k,d,y=0)=>{
      const t=k*2*Math.PI/segments,c=Math.cos(t),s=Math.sin(t);
      const r=d??half/Math.max(Math.abs(c),Math.abs(s));
      return [.5+r*c/span,y,base+r*s/h];
    };
    for(const s of [-1,1]){
      const y=s*.021;
      b.face('paint',[point(i,null,y),point(i+1,null,y),point(i+1,.24,y),point(i,.24,y)]);
      b.face('iron',[point(i,.24,y),point(i+1,.24,y),point(i+1,.212,y*1.36),point(i,.212,y*1.36)]);
      b.face('brass',[point(i,.212,y*1.36),point(i+1,.212,y*1.36),point(i+1,.212),point(i,.212)]);
    }
    b.face('window',[[.5,0,base],point(i,.212),point(i+1,.212)]);
  }
}

// Keep the spindle on the lock rail while the leaf scales to the jamb.
// A single unit-scale instance carries both faces in metres. Scaling the
// knob along with a narrow dressing-box door used to flatten its section.
const lever=wood=>['screen','flush','wellDoor'].includes(wood);
export function doorHardware(edge,other=edge,faces=[]){
  const b=new Batch();
  const special=faces.includes('figured')||faces.includes('canopy');
  const high=lever(edge);
  for(const s of [-1,1]){
    const wood=s>0?other:edge,scheme=faces[s>0?1:0];
    const k=['figured','canopy'].includes(scheme)?'nickel':'brass';
    const at=(y,z=0)=>[0,s*y,z];
    if(lever(wood)){
      b.box('iron',0,s*.027,-.212,.049,.013,.245);
      b.rod('brass',at(.03),at(.085),.017,10);
      b.rod('iron',at(.085),[-.105,s*.085,0],.018,10,.014,1,true,true);
      continue;
    }
    b.box(wood==='paint'?'iron':k,0,s*.028,-.114,.049,.015,.174);
    b.box('void',0,s*.037,-.088,.009,.006,.023);
    b.rod(k,at(.035),at(.064),.012,10);
    for(const [a,c,r,v] of [[.058,.069,.014,.027],[.069,.082,.027,.032],[.082,.091,.032,.024],[.091,.098,.024,.009],[.098,.099,.009,0]])
      b.rod(k,at(a),at(c),r,12,v,1,false,true);
  }
  return {b,u:high?.919:.879,v:high?.497:special?.463:.492};
}

export function hardwareMatrix(out,t,angle,hardware){
  const x=hardware.u*t.span,y=-t.sign*hingeThrow;
  const c=Math.cos(angle),s=Math.sin(angle);
  return out.makeRotationZ(angle).setPosition(t.x+c*x-s*y,t.y+s*x+c*y,t.low+hardware.v*t.h);
}

// One nominal leaf per family. The transform fits only the span and
// height of each opening. Thickness and projection of the knob stay fixed.
export function leafGeometry(edge,sign=1,other=edge,span,h,faces=[]){
  const b=new Batch();
  // Width and height are normalized before the leaf is instanced. Use
  // the stile direction even when the unit mesh is wider than tall.
  const vertical=[0,0,1];
  if(edge==='dressingScreen'){
    // Plain dark fields behind white framing, clear below for ventilation.
    b.box('dark',.5,0,.077,1,.036,.923,.61,0,vertical);
    for(const s of [-1,1]){
      b.box('walnut',.5,s*.019,.113,.884,.006,.85,.4,0,vertical);
      // Keep the hinge stile behind the pivot plane at full swing.
      for(const u of [.06,.94])b.box('dark',u,s*.021,.078,.104,.010,.922,.69,0,vertical);
    }
  }else if(edge==='wellDoor')piercedLeaf(b,span,h);
  else b.box(edge==='flush'||edge==='screen'?'paint':edge,.5,0,0,1,.042,1,.95,0,vertical);
  for(const s of [-1,1]){
    if(edge==='dressingScreen')continue;
    const wood=s===1?other:edge,plain=wood==='paint',panel=plain?'white':wood;
    const inset=plain||wood==='white'?'cream':wood==='oak'?'walnut':'dark';
    if(wood!==edge)b.box(wood,.5,.0215,0,1,.0016,1,.95,0,vertical);
    const face=(key,x,z,w,h,y,d,c=1,grain=null)=>b.box(key,x,y*s,z,w,d,h,c,0,grain);
    if(wood==='screen'){
      face('iron',.5,.796,.616,.106,.024,.008);
      for(let i=-3;i<=3;i++)face('white',.5+i*.088,.792,.017,.114,.031,.012);
      for(const j of [.785,.903])face('paint',.5,j,.708,.016,.043,.05);
    }
    if(lever(wood))continue;
    const scheme=faces[s>0?1:0];
    if(scheme)suiteLeaf(b,s,span,h,scheme);
    else for(const [a,h] of [[.067,.353],[.532,.413]]){
      for(const x of plain?[.48]:[.284,.676]){
        const w=plain?.742:.32;
        face(inset,x,a,w,h,.023,.009,.69,vertical);
        face(panel,x,a+.013,w-.058,h-.026,.028,.009,.93,vertical);
        for(const i of [-1,1]){
          face(wood,x+i*(w/2-.011),a,.027,h,.031,.015);
          face(wood,x,a+(i>0?h-.008:0),w,.008,.032,.015);
          if(!plain)face(inset,x+i*(w/2+.019),a-.008,.009,h+.016,.024,.005,.76);
        }
      }
    }
    // The panel pair is offset toward the hinge, the kick plate is not.
    if(!plain&&wood!=='white')face('brass',.5,.001,.984,.029,.024,.008,.85);
  }
  // The hinge pin lies just beyond the opening face. Rotate the entire
  // leaf about that edge, including the handle and the moving hinge leaf.
  for(const group of b.groups.values()){
    const pos=group.pos;
    for(let j=1;j<pos.length;j+=3)pos[j]-=sign*hingeThrow;
  }
  for(const z of [.104,.485,.882]){
    b.box('brass',.02,-sign*.005,z,.04,.003,.057);
    b.rod('brass',[0,0,z],[0,0,z+.057],.011,12,.011,1,true,true);
  }
  return b;
}

// One atlas for all identified stateroom numbers. Numbers belong to the
// stationary lintels so that a passing visitor can read an open doorway.
function signs(model,root){
  const entries=model.doors.signs;
  const canvas=document.createElement('canvas');
  const cols=16,rows=Math.ceil(entries.length/cols),w=160,h=64;
  canvas.width=cols*w;canvas.height=rows*h;
  const g=canvas.getContext('2d');
  g.textAlign='center';g.textBaseline='middle';
  g.font='bold 42px Georgia,serif';
  const b=new Batch();
  for(const [i,t] of entries.entries()){
    const col=i%cols,row=Math.floor(i/cols),x=w*col,y=h*row;
    g.fillStyle='#201611';g.fillRect(x,y,w,h);
    g.strokeStyle='#e8c878';g.lineWidth=2;g.strokeRect(x+5,y+5,w-10,h-10);
    g.fillStyle='#ffe3a2';g.fillText(t.label,x+w/2,y+h/2+3,w-24);
    const uv=[[0,1],[1,1],[1,0],[0,0]];
    const p=uv.map(([j,k])=>{
      const u=(j-.5)*.283*t.hand,v=.094*t.hand;
      return [t.cx+t.dx*u+t.dy*v,t.cy+t.dy*u-t.dx*v,t.z+t.o.height+.035+(.5-k)*.113];
    });
    b.face('sign',p,1,uv.map(([j,k])=>[(col+.008+j*.984)/cols,1-(row+.013+k*.974)/rows]));
  }
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
  const group=b.finish({sign:new T.MeshStandardMaterial({map,roughness:.46,metalness:.11})},'Cabin numbers');
  group.children.forEach(m=>m.castShadow=false);root.add(group);
  return group;
}

export function pose(t,x,y,heading){
  const a=x-t.cx,b=y-t.cy;
  const across=Math.abs(a*t.dx+b*t.dy),away=Math.abs(a*t.nx+b*t.ny);
  const aim=-(a*Math.cos(heading)+b*Math.sin(heading));
  // Open ahead of the visitor. A near threshold always clears,
  // including when backing through or following a preset route.
  const pad=across-t.width/2;
  const r=Math.hypot(Math.max(0,pad)*1.8,away);
  const start=aim>.73*r&&pad<.36?1.95:1.13;
  const f=Math.max(0,Math.min(1,(start-r)/(start-.42)));
  return f*f*(3-2*f);
}

export function doorStyle(model,t){
  const woods=[style(t),style(t)],faces=['',''];
  for(const id of t.o.shared){
    const fit=model.houses[t.d].ids.get(id)?.photoFit;
    if(fit&&!fit.finish){
      // The cabin side shares the panel construction, with the
      // actual door height and the ordinary wood on its reverse.
      const face=t.hand*t.hinge*(id===t.room.id?1:-1)>0?1:0;
      if(t.o.shared.length>1){faces[face]='suite';woods[face]='walnut';}
      continue;
    }
    const k=fit?.finish;
    if(!k)continue;
    const s=t.hand*t.hinge*(id===t.room.id?1:-1);
    if(oakRoom(k)||k==='dutch'||k==='garlands'||k==='figured'||k==='canopy'&&t.o.height===oakSuite.opening)
      faces[s>0?1:0]=k==='garlands'&&t.o.shared.length===1?'paleEntry':k;
    woods[s>0?1:0]=k==='garlands'||k==='canopy'?'white':k==='figured'?'walnut':'oak';
  }
  const key=woods.join('/')+'/'+t.sign+(t.o.wellDoor||faces.some(Boolean)?'/'+t.span+'/'+t.h+'/'+faces.join('/'):'');
  return {woods,faces,key};
}

// Ladder exits have raised sills and lead to assisted climbs. Keep
// these weather leaves separate from the cabin swing and route survey.
export function exitLeaves(model){
  return model.houses.boat.openings.filter(o=>o.fidley).map(o=>{
    const level=(x,y)=>height(model,'boat',x,y,o.owner.x)+(o.owner.floorRise??0)+o.sill;
    const frame=frameOf(o,level);
    const t=candidate({...frame,o:{...o,flush:true,hingeSetback:.051}},1,true);
    return {...t,low:frame.z+.035+frame.dz/2,h:o.height-.061-frame.dz};
  });
}

export function doorDisplay(model,palette,root){
  const plates=signs(model,root);
  const group=new T.Group();group.name='Hinged doors';root.add(group);
  // A connecting leaf can be oak on one side and painted on the other.
  const styles=new Map();
  for(const t of [...model.doors.leaves,...exitLeaves(model)]){
    const {woods,faces,key}=doorStyle(model,t);
    if(!styles.has(key))styles.set(key,{name:woods[0],other:woods[1],sign:t.sign,faces,key,data:[]});
    styles.get(key).data.push({t,f:0});
  }
  const byKind=Array.from(styles.values(),({name,other,sign,faces,key,data})=>{
    const {span,h}=data[0].t;
    const hardware=doorHardware(name,other,faces);
    const instances=(batch,tag)=>batch.finish(palette).children.map(p=>{
      const inst=new T.InstancedMesh(p.geometry,p.material,data.length);
      // fitSurfaces combines materials by prototype name in local space.
      // Opposite hinges and two-faced leaves are distinct prototypes.
      inst.name=key+tag+' · '+p.name;
      inst.instanceMatrix.setUsage(T.DynamicDrawUsage);
      inst.frustumCulled=false;inst.castShadow=false;inst.receiveShadow=true;
      group.add(inst);
      return inst;
    });
    const parts=instances(leafGeometry(name,sign,other,span,h,faces),' doors');
    const handles=instances(hardware.b,' hardware');
    return {data,parts,handles,hardware,all:parts.concat(handles)};
  });
  const M=new T.Matrix4(),S=new T.Vector3();
  let last=0,heading=0,frames=false;
  let held=null;
  return {
    hold(positions){held=positions;},
    toggle(){frames=!frames;return !frames;},
    aim(angle){heading=angle;},
    refresh(mode,eye,time,room=null){
      plates.visible=mode==='walk'||mode==='export';
      group.visible=plates.visible&&(!frames||!!held);
      if(!group.visible)return;
      const dt=Math.min(.16,Math.max(0,time-last));last=time;
      const x=eye.x,y=-eye.z;
      for(const {data,parts,handles,hardware,all} of byKind){
        let n=0;
        for(const state of data){
          const t=state.t;
          if(mode!=='export'&&!t.o.flush&&(Math.abs(eye.y-t.z-1.25)>4||!inSightRange(eye,t.cx,t.cy,28,room)))continue;
          const near=eye.y-t.z;
          // On the assisted ladders the visitor approaches from below
          // with a different heading and eye height. Clear the sill then too.
          let want=0;
          if(t.o.fidley){
            if(Math.abs(near-1)<1.94)want=1-T.MathUtils.smoothstep(Math.hypot(x-t.cx,y-t.cy),.4,.86);
          }else if(near>.46&&near<2.32)want=pose(t,x,y,heading);
          // Close on a delay to avoid snapping shut behind a moving camera.
          state.f=held?.get(t)??Math.max(want,state.f-dt*1.26);
          const a=t.bearing+t.sign*t.travel*state.f;
          if(state.f>.01){
            const u=Math.cos(a),v=Math.sin(a),d=Math.min(t.span,Math.max(0,(x-t.x)*u+(y-t.y)*v));
            if(Math.hypot(x-t.x-d*u-t.sign*hingeThrow*v,y-t.y-d*v+t.sign*hingeThrow*u)<.157)continue;
          }
          M.makeRotationZ(a).scale(S.set(t.span,1,t.h)).setPosition(t.x,t.y,t.low);
          for(const inst of parts)inst.setMatrixAt(n,M);
          hardwareMatrix(M,t,a,hardware);
          for(const inst of handles)inst.setMatrixAt(n,M);
          n++;
        }
        for(const part of all){
          part.count=n;part.visible=n>0;
          if(n>0){part.instanceMatrix.clearUpdateRanges();part.instanceMatrix.addUpdateRange(0,16*n);part.instanceMatrix.needsUpdate=true;}
        }
      }
    }
  };
}
