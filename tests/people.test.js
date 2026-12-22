import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {boatSize} from '../src/ship/lifeboats.js';
import {launchMinutes,handling} from '../src/ship/evacuation.js';
import {LayoutConflict} from '../src/ship/relativeLayout.js';
import {seating,musterAt,behaviour,approachLength,stroke} from '../src/walk/muster.js';
import {boatPoint,thwart,thwarts,gunwaleDepth,thwartDepth,boardHeight,spareOars,sideSeat,loadedDraft,thwartEdge} from '../src/walk/boats.js';
import {boardPath} from '../src/walk/boarding.js';
import {alongside} from '../src/walk/launches.js';
import {boatCompany} from '../src/walk/people.js';

function hull(id='7'){
  const kind=Number(id)<3?'cutter':Number(id)?'lifeboat':'collapsible';
  const side=Number(id)%2||id==='C'?-1:1;
  return {id,path:'Boats/'+id,kind,x:160,y:side*12,z:28,side,...boatSize(kind,side)};
}
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-6);

test('the underside of every bench stays inside the planking at both edges',()=>{
  for(const id of Object.keys(launchMinutes)){
    const p=hull(id);
    for(const t of thwarts)for(const s of [-1,1])for(const end of [-1,1]){
      const [x,y,z]=thwartEdge(p,t,end,s),u=2*(x-p.x)/p.length;
      const base=boatPoint(p,s,u,0)[2],top=boatPoint(p,s,u,1)[2];
      const h=(z-thwartDepth-base)/(top-base);
      assert.ok((boatPoint(p,s,u,h)[1]-y)*s>.02,id+' '+t);
    }
  }
});

test('both banks settle deeper with load, retaining freeboard',()=>{
  for(const id of ['1','2','7','8','C','D']){
    const p=hull(id),empty=loadedDraft(p,0),half=loadedDraft(p,p.seats/2),full=loadedDraft(p,p.seats);
    assert.ok(0<empty&&empty<half&&half<full&&full<p.depth,id);
    near(half,loadedDraft({...p,y:-p.y},p.seats/2));
  }
});

test('both banks seat people on real thwarts, including after a change of parent',()=>{
  for(const id of Object.keys(launchMinutes)){
    const p=hull(id),seats=seating(p);
    const moved=seating({...p,x:p.x+4,z:p.z-.44,y:p.y+1});
    assert.ok(seats.length>0&&seats.length<=p.seats);
    for(const [i,s] of seats.entries()){
      const [a,b]=thwart(p,thwarts[s.row]);
      near(a[0],s.x);
      near(a[2]+.0225,s.z);
      assert.ok(s.y>a[1]+.23&&s.y<b[1]-.23);
      near(moved[i].x,s.x+4);near(moved[i].y,s.y+1);near(moved[i].z,s.z-.44);
      for(const peer of seats.slice(i+1))assert.ok(Math.hypot(peer.x-s.x,peer.y-s.y)>.5);
    }
  }
  assert.throws(()=>seating({...hull(),beam:.4}),e=>e instanceof LayoutConflict&&e.path.includes('thwart')&&e.axis==='Y');
});

test('stowed and roof boats stay empty, every launch is seated before lowering',()=>{
  for(const id of ['A','B'])assert.deepEqual(seating(hull(id)),[]);
  for(const [id,minute] of Object.entries(launchMinutes)){
    const p=hull(id),t=minute*60;
    assert.equal(musterAt(p,handling(p,0),0),undefined);
    const a=musterAt(p,handling(p,t-96),t-96);
    for(const seat of seating(p))assert.equal(behaviour(seat,t-96,a.loading,0).visible,1);
    assert.equal(musterAt(p,handling(p,t-40),t-40).lowering,true);
    assert.equal(musterAt(p,handling(p,t+100),t+100).work,0);
  }
});

test('deck hands stop at the first obstruction even if the passage opens again',()=>{
  const nav={at(x,y){return {x,y};},reason({y}){return Math.abs(y)>1.09&&Math.abs(y)<1.4;}};
  near(approachLength(nav,[3,0],1),.6);
  near(approachLength(nav,[3,0],-1),.6);
  assert.equal(approachLength({...nav,at:()=>null},[3,0],1),-1);
});

test('oar bundles stay on their supports, inside both sides and clear of seated legs',()=>{
  for(const id of ['1','2','7','8','C','D']){
    const p=hull(id),pack=spareOars(p);
    const moved=spareOars({...p,x:p.x-1,y:p.y+.3,z:p.z+.5});
    near(moved.z,pack.z+.5);near(moved.offset,pack.offset);
    for(const s of [-1,1]){
      near(thwart(p,s*.24)[0][2]+thwartDepth/2,pack.z);
      const t=s*pack.end*2/p.length;
      const h=(pack.z-boatPoint(p,s,t,0)[2])/(p.depth*(1-.26*t**6));
      assert.ok(pack.outside+.03<Math.abs(boatPoint(p,s,t,h)[1]-p.y));
      for(const seat of seating(p)){
        if(Math.abs(seat.x-p.x)<pack.end+.54)assert.ok(Math.abs(seat.y-p.y)+.21<pack.inside);
      }
    }
    assert.throws(()=>spareOars({...p,length:3}),e=>e instanceof LayoutConflict&&e.axis==='X');
    assert.throws(()=>sideSeat({...p,beam:.3},1,2),e=>e instanceof LayoutConflict&&e.axis==='Y');
  }
});

test('the oars clear the hull before rowing, pivot at the rail and keep a constant length',()=>{
  for(const id of ['2','7','8','D']){
    const locks=seating(hull(id)).filter(s=>s.lock).map(s=>s.lock);
    assert.equal(locks.length,2);
    near(locks[0].y,-locks[1].y);
    for(const q of locks){
      assert.equal(stroke(q,0,1).ready,0);
      const tips=[];
      for(let i=0;i<50;i++){
        const {sweep,span,vertical,ready}=stroke(q,25+.1*i,1);
        near(ready,1);near(Math.hypot(sweep,span,vertical),1);
        assert.equal(Math.sign(q.y),Math.sign(span));
        tips.push(q.z+vertical*3.17-q.water);
      }
      assert.ok(Math.min(...tips)<-.1&&Math.max(...tips)>.25);
      near(stroke(q,200,1).sweep,0);
    }
  }
});

test('passengers follow the exact boat transform, turn and rewind without drift',()=>{
  const p=hull(),group=new T.Group(),camera=new T.PerspectiveCamera();
  const open=new T.Group(),rig={p,open,ends:[]};
  const people=boatCompany({}, {group,rigs:[rig]});
  camera.position.set(p.x-4,p.y-3,p.z+2);
  const at=(time,collision=true,mode='outside')=>{
    rig.state=handling(p,time);
    people.update({collision,pose:{time}},camera,group,mode,2,'boat');
    return people.group.visible;
  };
  const first=key=>{
    const m=people.group.children.find(m=>m.visible&&m.name.endsWith(key+'0'));
    const out=new T.Matrix4();m.getMatrixAt(0,out);return out;
  };
  assert.equal(at(0),false);
  assert.ok(at(3792));
  const saved=first('head'),lap=first('lap');
  at(3794);assert.ok(!first('head').equals(saved));
  open.matrix.makeRotationZ(.04).setPosition(1,0,-4);
  at(3910);
  const shifted=lap.premultiply(open.matrix);
  // Instance transforms are stored in Float32 at ship-scale coordinates.
  first('lap').elements.forEach((v,i)=>assert.ok(Math.abs(v-shifted.elements[i])<.00002));
  open.matrix.identity();at(3792);assert.ok(first('head').equals(saved));
  assert.equal(at(3792,false),false);
  assert.equal(at(3792,true,'slice'),false);
  people.enabled=false;assert.equal(at(3792),false);
});

test('boarding uses the side seat on wooden boats and transverse seat on collapsibles, then the boards',()=>{
  const model={ship:{floors:[{d:'boat',strips:[{a:0,b:260,z:()=>28}]}]}};
  for(const id of ['1','2','7','8','C','D'])for(const scale of [1,.51]){
    const p={...hull(id),edge:14.32};
    const loading=alongside(p,28);
    const rigid=p.kind!=='collapsible';
    near(loading.z+p.depth,rigid?28.02:28.36);
    const seat=seating(p).find(s=>s.row===4);
    seat.person={id:22,scale,arrive:120,board:300,travel:[15],
      endPoint:{d:'boat',x:p.x,y:p.side*9.5,z:28}};
    const walk=boardPath(model,{p,loading},seat);
    const pose=t=>walk.pose(300+t);
    const start=walk.pose(walk.enter),end=walk.pose(walk.end);
    near(start.x,p.x);near(start.y,p.side*9.5);
    near(end.x,seat.x);near(end.y,seat.y+loading.y-p.y);near(end.z,seat.z+loading.z-p.z);
    near(Math.cos(end.yaw-seat.facing),1);near(end.sit,1);
    const foot=(q,side)=>{
      const [x,y,z]=side>0?q.stride.left:q.stride.right;
      return [q.x+scale*(x*Math.cos(q.yaw)-y*Math.sin(q.yaw)),
        q.y+scale*(x*Math.sin(q.yaw)+y*Math.cos(q.yaw)),q.z+scale*z];
    };
    function planted(side,t0,t1){
      const anchor=foot(pose(t0),side);
      for(let i=1;i<=24;i++)
        foot(pose(t0+(t1-t0)*i/24),side).forEach((coord,j)=>near(coord,anchor[j]));
      return anchor;
    }
    const lead=p.side;
    const [a,b]=thwart(p,thwarts[4]);
    const tz=a[2]+loading.z-p.z+thwartDepth/2;
    if(rigid){
      const ledge=sideSeat(p,-p.side,3);
      for(const [x,y,z] of [planted(lead,.37,1.71),planted(-lead,1.24,1.54)]){
        assert.ok(x>ledge.a[0]&&x<ledge.b[0]);
        const [,centre,top]=ledge.at(x);
        near(z,top+loading.z-p.z);
        assert.ok(Math.abs(y-loading.y+p.y-centre)+.073*scale<ledge.width/2);
        assert.ok(Math.abs(y-loading.y)-.073*scale>spareOars(p).outside);
        assert.ok(z<28);
      }
    }else{
      const [rx,ry,rz]=planted(lead,0,.99);
      const rail=boatPoint(p,-p.side,2*(rx-p.x)/p.length,1);
      near(ry,rail[1]+loading.y-p.y);near(rz,rail[2]+loading.z-p.z+gunwaleDepth/2);
      const [tx,ty,height]=planted(-lead,.92,1.69);
      near(tx,a[0]);near(height,tz);
      assert.ok(ty>=a[1]+loading.y-p.y&&ty<=b[1]+loading.y-p.y);
      near(planted(lead,1.53,2.18)[2],tz);
      assert.ok(rz>tz);
    }
    for(const side of [-1,1]){
      const [x,y,z]=planted(side,3.22,3.5);
      const floor=boatPoint(p,1,2*(x-p.x)/p.length,boardHeight);
      near(z,floor[2]+loading.z-p.z);
      assert.ok(Math.abs(y-loading.y)<floor[1]-p.y);
      assert.ok(Math.abs(y-loading.y)+.072*scale<spareOars(p).offset-.04);
    }
    assert.ok(tz>foot(pose(3.35),lead)[2]);
    near(pose(3.5).sit,0);
    const before=pose(.46);
    let prev=start,held=0;
    for(let t=walk.enter;t<walk.end;t+=1/120){
      const q=walk.pose(t),r=q.reach;
      assert.ok(Math.hypot(q.x-prev.x,q.y-prev.y,q.z-prev.z)<.023);
      const hip=a=>a.z+a.stride.hip*scale;
      assert.ok(Math.abs(hip(q)-hip(prev))<.021);
      if(r.weight>.98&&scale===1){
        const x=q.x+r.x*Math.cos(q.yaw)-r.y*Math.sin(q.yaw);
        const y=q.y+r.x*Math.sin(q.yaw)+r.y*Math.cos(q.yaw);
        const rim=boatPoint(p,-p.side,2*(x-p.x)/p.length,1);
        if(rigid){
          const ledge=sideSeat(p,-p.side,3);
          near(x,ledge.a[0]-.034);
          near(q.z+r.z,tz+.018);
        }else{
          near(y,rim[1]+loading.y-p.y);
          near(q.z+r.z,rim[2]+loading.z-p.z+gunwaleDepth/2+.018);
        }
        held++;
      }
      for(const side of [-1,1]){
        const [x,y,z]=side>0?q.stride.left:q.stride.right;
        const length=Math.hypot(x,y-q.stride.shift-.095*side,z+.075-q.stride.hip);
        assert.ok(length<=.865&&length>.14,'leg reach '+length+' in '+id+' at '+(t-300));
      }
      prev=q;
    }
    if(scale===1)assert.ok(held>0,'grip on '+id);
    assert.deepEqual(before,pose(.46));
  }
});
