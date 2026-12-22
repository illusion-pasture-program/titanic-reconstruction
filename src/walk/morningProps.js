import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

// Small illustrative props, in metres. Build each piece of business once,
// with vertex colours so even a full room shares one draw per kind.
const ivory=0xf9eed9,gilt=0xc59b50,blue=0x284d68,silver=0xadb2b6;
const point=(x,y,z)=>new T.Vector3(x,y,z);
const transform=(x,y,z,rx=0,ry=0,rz=0)=>new T.Matrix4()
  .makeRotationFromEuler(new T.Euler(rx,ry,rz,'ZYX')).setPosition(x,y,z);

function geometry(kind,distant){
  const parts=[];
  let local;
  function put(g,colour,x,y,z,a=0,b=0,c=0){
    if(g.index)g=g.toNonIndexed();
    g.deleteAttribute('uv');
    g.applyMatrix4(transform(x,y,z,a,b,c));
    if(local)g.applyMatrix4(local);
    const tint=new T.Color(colour),n=g.attributes.position.count;
    const colours=new Float32Array(n*3);
    for(let i=0;i<n;i++)tint.toArray(colours,3*i);
    g.setAttribute('color',new T.BufferAttribute(colours,3));
    parts.push(g);
  }
  const box=(c,x,y,z,w,d,h)=>put(new T.BoxGeometry(w,d,h),c,x,y,z);
  const turn=(c,x,y,z,profile,n=16)=>put(new T.LatheGeometry(
    profile.map(([r,h])=>new T.Vector2(r,h)),distant?Math.ceil(n*.43):n),c,x,y,z,Math.PI/2);
  const ring=(c,x,y,z,r,t)=>!distant&&put(new T.TorusGeometry(r,t,5,20),c,x,y,z);
  const handle=(c,x,y,z,r,t,stretch=1)=>put(new T.TorusGeometry(r,t,distant?3:5,distant?7:14)
    .scale(1,stretch,1),c,x,y,z,Math.PI/2,0,Math.PI/2);
  function teacup(x,y,z,saucer){
    if(saucer){
      turn(ivory,x,y,z,[[0,0],[.046,0],[.064,.009],[.064,.012],[.044,.005],[0,.005]]);
      ring(gilt,x,y,z+.011,.06,.0015);
      z+=.005;
    }
    turn(ivory,x,y,z,[[0,0],[.022,0],[.023,.008],[.032,.016],[.04,.032],[.042,.061],
      [.039,.061],[.036,.038],[0,.038]]);
    ring(blue,x,y,z+.051,.041,.0022);
    ring(gilt,x,y,z+.061,.041,.0016);
    turn(0x793b1a,x,y,z,[[.039,.048],[0,.048]]);
    handle(ivory,x,y-.044,z+.034,.016,.004,1.18);
  }
  function print(s){
    // Fine bands of type, short last lines and a running head.
    for(let i=0;i<20;i++){
      const width=i%7===6?.069:.1;
      put(new T.PlaneGeometry(.002,width),0x92806b,.078-i*.008,s*(.061+(.1-width)*s*.5),.0006);
    }
    box(0x5a493d,.092,s*.058,.0004,.002,.043,.0005);
  }
  if(kind==='fan'||kind==='card'){
    const fan=kind==='fan';
    for(let j=fan?-2:0;j<=(fan?2:0);j++){
      local=transform(0,j*.024,j*.0017,0,0,j*.19);
      box(ivory,0,0,0,.089,.058,.0015);
      box(blue,0,0,-.0009,.083,.051,.0004);
      if(distant)continue;
      box(0xc7a76a,0,0,-.0012,.065,.034,.0003);
      box(blue,0,0,-.0014,.06,.029,.0003);
      const suit=j%2?0x182135:0x982132;
      for(const s of [-1,1]){
        box(suit,.034*s,.021*s,.001,.006,.005,.0006);
        put(new T.BoxGeometry(.008,.008,.0006),suit,.014*s,0,.001,0,0,Math.PI/4);
      }
    }
  }else if(kind==='book'){
    for(const s of [-1,1]){
      local=transform(0,0,0,s*.21);
      box(0x652e27,0,s*.066,-.023,.224,.137,.006);
      box(0xdbc7a0,0,s*.064,-.011,.214,.128,.019);
      if(distant){
        box(ivory,0,s*.064,-.001,.214,.128,.002);
        continue;
      }
      for(const z of [-.017,-.011,-.006])box(0xb09877,0,s*.128,z,.21,.0005,.0007);
      box(ivory,0,s*.064,-.001,.214,.128,.002);
      print(s);
      // Gilt tooling on the outside of the boards.
      for(const j of [-1,1]){
        box(gilt,j*.099,s*.066,-.026,.0017,.112,.001);
        box(gilt,0,s*(.066+j*.056),-.026,.198,.0017,.001);
      }
      box(gilt,.037,s*.066,-.026,.006,.072,.001);
      box(gilt,.024,s*.066,-.026,.003,.048,.001);
    }
    local=null;
    box(0x4e2c26,0,0,-.019,.223,.017,.016);
    box(0xb68b3b,-.09,.008,-.005,.108,.009,.001);
  }else if(kind==='leaf'){
    const strip=new T.PlaneGeometry(.211,.126,2,8).translate(0,-.063,0);
    const a=strip.attributes.position;
    for(let i=0;i<a.count;i++)a.setZ(i,.009*Math.sin(-a.getY(i)*Math.PI/.126));
    strip.computeVertexNormals();
    put(strip,ivory,0,0,.001);
  }else if(kind==='cup'){
    teacup(0,0,0,false);
  }else if(kind==='tray'){
    turn(silver,0,0,0,[[0,0],[.174,0],[.188,.018],[.188,.022],[.181,.02],[.171,.008],[0,.008]],32);
    ring(0xe1dad1,0,0,.021,.186,.003);
    turn(0xece3d6,0,0,0,[[.158,.009],[0,.009]],24);
    for(const s of [-1,1]){
      local=transform(-.069,s*.076,.01,0,0,s>0?Math.PI:0);
      teacup(0,0,0,true);
    }
    local=null;
    turn(silver,.072,0,.01,[[0,0],[.045,0],[.04,.012],[.064,.05],[.065,.081],
      [.044,.115],[.045,.13],[.036,.136],[.016,.146],[.009,.148],[0,.148]],20);
    ring(0xf6d598,.072,0,.14,.043,.003);
    put(new T.SphereGeometry(.012,10,6),0x3f3028,.072,0,.164);
    handle(0x493e38,.072,-.069,.083,.032,.007,1.3);
    const path=new T.CatmullRomCurve3([point(.072,.048,.06),point(.072,.08,.075),
      point(.072,.099,.119),point(.072,.122,.14)]);
    put(new T.TubeGeometry(path,8,.011,7,false),silver,0,0,0);
  }
  const out=mergeGeometries(parts);
  for(const part of parts)part.dispose();
  return out;
}

export function morningProps(group){
  const batches=new Map();
  const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.58,side:T.DoubleSide});
  const matrix=new T.Matrix4();
  function put(kind,base,local,distance=0){
    const distant=distance>=10;
    const key=distant?kind+' · distant':kind;
    let mesh=batches.get(key);
    if(!mesh){
      mesh=new T.InstancedMesh(geometry(kind,distant),mat,kind==='cup'?224:64);
      mesh.name='Morning · '+key;
      mesh.frustumCulled=false;
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
      mesh.count=0;
      batches.set(key,mesh);
      group.add(mesh);
    }
    if(mesh.count<mesh.instanceMatrix.count)mesh.setMatrixAt(mesh.count++,matrix.multiplyMatrices(base,local));
  }
  return {
    put,
    start(){for(const mesh of batches.values())mesh.count=0;},
    finish(){
      for(const mesh of batches.values()){
        mesh.visible=mesh.count>0;
        if(!mesh.visible)continue;
        mesh.instanceMatrix.clearUpdateRanges();
        mesh.instanceMatrix.addUpdateRange(0,mesh.count*16);
        mesh.instanceMatrix.needsUpdate=true;
      }
    }
  };
}
