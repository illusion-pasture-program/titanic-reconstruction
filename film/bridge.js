// Offline bridge. Assets are extracted from the live compiled model in ship
// coordinates (metres, bow +X, port +Y, height +Z). No scene interchange units.
import * as T from 'three';
export async function exportSet(studio){
  const {model,view,stops}=studio,{root,controls,camera,palette}=view;
  // Collect all instances using the scene's own transforms.
  view.setMode('walk','B',stops.find(s=>s.id==='grand-B').p);
  const inventory=new Map(),geometry=new Map(),objects=[],images=new Map();
  const keyFor=m=>Object.keys(palette).find(k=>palette[k]===m);
  const post=async(name,body)=>{
    const r=await fetch('/__film/'+name,{method:'POST',body});
    if(!r.ok)throw Error(name);
  };
  view.fittings.refresh('export','B',camera.position);
  view.doors.refresh('export',new T.Vector3(0,500,0),1);
  root.updateMatrixWorld(true);
  let id=0,size=0,buffer=[],cursor=0;
  const flush=async()=>{if(cursor){await post('mesh'+id+'.bin',new Blob(buffer));id++;cursor=0;buffer=[];}};
  function add(arr){
    const start=cursor;buffer.push(arr);cursor+=arr.byteLength;size+=arr.byteLength;
    return [id,start,arr.length];
  }
  const meshes=[];
  root.traverseVisible(o=>{if(o.isMesh&&o.material.visible)meshes.push(o);});
  for(const o of meshes){
    const g=o.geometry,m=o.material;
    if(!g?.attributes?.position||!m||o.isInstancedMesh&&!o.count)continue;
    if(!geometry.has(g)){
      const attrs=g.attributes;
      const entry={i:geometry.size,pos:add(attrs.position.array)};
      // The hull is unindexed at UV seams and around cutouts. Rebuilding
      // normals from faces in Blender would turn each triangle into a facet.
      if(o.userData.preserveNormals)entry.normal=add(attrs.normal.array);
      if(g.index)entry.idx=add(new Uint32Array(g.index.array));
      if(attrs.color)entry.rgb=add(attrs.color.array);
      if(attrs.uv)entry.uv=add(attrs.uv.array);
      geometry.set(g,entry);
    }
    if(!inventory.has(m)){
      const tex=m.map,key=keyFor(m)??o.name;
      const rec={i:inventory.size,key,color:m.color?.toArray()??[.14,.43,.53],rough:m.roughness??.47,
        metal:m.metalness??0,light:m.emissive?.toArray(),basic:!!m.isMeshBasicMaterial,opacity:m.opacity};
      if(tex?.image?.toBlob){
        if(!images.has(tex.image)){
          images.set(tex.image,'texture'+images.size+'.png');
          await post(images.get(tex.image),await new Promise(r=>tex.image.toBlob(r)));
        }
        tex.updateMatrix();rec.texture=images.get(tex.image);rec.matrix=tex.matrix.toArray();
      }
      inventory.set(m,rec);
    }
    const mt=root.matrixWorld.clone().invert().multiply(o.matrixWorld);
    const path=[];for(let k=o;k&&k!==root;k=k.parent)path.unshift(k.name);
    const entry={path,geo:geometry.get(g).i,mat:inventory.get(m).i,matrix:mt.toArray()};
    if(o.isInstancedMesh)entry.transforms=add(o.instanceMatrix.array.slice(0,16*o.count));
    objects.push(entry);
    if(cursor>7e6)await flush();
  }
  await flush();
  // Keep the ship coordinates of the actual fixtures. The four pooled
  // browser lights only represent those nearest the current visitor.
  const lamps=view.lamps.map(({x,y,z,d,r,watts,kind,fixture,mount})=>({x,y,z,d,room:r.id,watts,kind,fixture,mount}));
  await post('set.json',JSON.stringify({geometry:[...geometry.values()],materials:[...inventory.values()],objects,lamps,
    levels:view.levels3d.map(l=>[l.d,l.level])}));
  return {bytes:size,objects:objects.length,materials:inventory.size,images:images.size};
}
