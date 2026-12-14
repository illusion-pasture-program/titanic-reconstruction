import * as T from 'three';
import {Batch} from './batch.js';
import {hingeThrow} from './doorStudy.js';
import {inSightRange} from './sightline.js';

const classic=t=>/first-class|convertible|parlour|captain|officer/.test(t.room.purpose)||!!t.label;
const style=t=>classic(t)?'walnut':/third-class|crew|store|firemen/.test(t.room.purpose)?'paint':'oak';

// One nominal leaf per family. The transform fits only the span and
// height of each opening. Thickness and projection of the knob stay fixed.
export function leafGeometry(wood,sign=1){
  const b=new Batch(),plain=wood==='paint',panel=plain?'white':wood;
  const inset=plain?'cream':wood==='oak'?'walnut':'dark';
  // Width and height are normalized before the leaf is instanced. Use
  // the stile direction even when the unit mesh is wider than tall.
  const vertical=[0,0,1];
  b.box(wood,.5,0,0,1,.042,1,.95,0,vertical);
  for(const s of [-1,1]){
    const face=(key,x,z,w,h,y,d,c=1,grain=null)=>b.box(key,x,y*s,z,w,d,h,c,0,grain);
    for(const [a,h] of [[.067,.353],[.532,.413]]){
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
    face(plain?'iron':'brass',.879,.433,.071,.09,.026,.013);
    face('void',.879,.447,.013,.012,.034,.006);
    const spindle=y=>[.879,s*y,.492];
    b.rod('brass',spindle(.035),spindle(.064),.012,10);
    for(const [a,c,r,v] of [[.058,.069,.014,.027],[.069,.082,.027,.032],[.082,.091,.032,.024],[.091,.098,.024,.009]]){
      const points=(y,z)=>Array.from({length:12},(_,j)=>{
        const t=j*Math.PI/6;
        return [.879+1.46*z*Math.cos(t),s*y,.492+.515*z*Math.sin(t)];
      });
      b.loft('brass',points(a,r),points(c,v));
    }
    if(!plain)face('brass',.48,.001,.998,.029,.024,.008,.85);
  }
  // The hinge pin lies just beyond the opening face. Rotate the entire
  // leaf about that edge, including the handle and the moving hinge leaf.
  for(const group of b.groups.values()){
    for(let j=1;j<group.pos.length;j+=3)group.pos[j]-=sign*hingeThrow;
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

export function doorDisplay(model,palette,root){
  const plates=signs(model,root);
  const group=new T.Group();group.name='Hinged doors';root.add(group);
  const byKind=['walnut','oak','paint'].flatMap(name=>[-1,1].map(sign=>{
    const data=model.doors.leaves.filter(t=>style(t)===name&&t.sign===sign).map(t=>({t,f:0}));
    const source=leafGeometry(name,sign).finish(palette);
    const parts=source.children.map(p=>{
      const inst=new T.InstancedMesh(p.geometry,p.material,data.length);
      inst.name=name+' doors · '+p.name;
      inst.instanceMatrix.setUsage(T.DynamicDrawUsage);
      inst.frustumCulled=false;inst.castShadow=false;inst.receiveShadow=true;
      group.add(inst);
      return inst;
    });
    return {data,parts};
  }));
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
      for(const {data,parts} of byKind){
        let n=0;
        for(const state of data){
          const t=state.t;
          if(mode!=='export'&&(Math.abs(eye.y-t.z-1.25)>4||!inSightRange(eye,t.cx,t.cy,28,room)))continue;
          const near=eye.y-t.z;
          const want=near>.46&&near<2.32?pose(t,x,y,heading):0;
          // Close on a delay to avoid snapping shut behind a moving camera.
          state.f=held?.get(t)??Math.max(want,state.f-dt*1.26);
          const a=t.bearing+t.sign*t.travel*state.f;
          if(state.f>.01){
            const u=Math.cos(a),v=Math.sin(a),d=Math.min(t.span,Math.max(0,(x-t.x)*u+(y-t.y)*v));
            if(Math.hypot(x-t.x-d*u-t.sign*hingeThrow*v,y-t.y-d*v+t.sign*hingeThrow*u)<.157)continue;
          }
          M.makeRotationZ(a).scale(S.set(t.span,1,t.h)).setPosition(t.x,t.y,t.low);
          for(const inst of parts)inst.setMatrixAt(n,M);
          n++;
        }
        for(const part of parts){
          part.count=n;part.visible=n>0;part.instanceMatrix.needsUpdate=true;
        }
      }
    }
  };
}
