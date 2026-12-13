import * as T from 'three';
import {deckZ} from './hull.js';
import {levels} from './envelope.js';
import {acceptedDecks} from '../../alignment/published-envelope.mjs';

const title=d=>({tankTop:'Tank top',lowerOrlop:'Lower orlop',orlop:'Orlop',boat:'Boat deck'})[d]??d+' deck';

// The same strips and cut rims drive the paper, the cross sections and this viewer.
export function deckLayer(scene,P){
  const layer=new T.Group(),selector=document.getElementById('deck-layer');
  scene.add(layer);
  const ring=points=>[...points,points[0]];
  function surface(name,deck,faces,color,alpha,feature){
    if(!faces.length)return;
    const points=faces.flatMap(([a,b,c,d])=>d?[a,b,c,c,d,a]:[a,b,c]);
    const geo=new T.BufferGeometry().setFromPoints(points.map(p=>P(...p)));
    geo.computeVertexNormals();
    const mesh=new T.Mesh(geo,new T.MeshStandardMaterial({color,side:T.DoubleSide,
      transparent:true,opacity:alpha,depthWrite:false,polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:1}));
    mesh.name=name;mesh.userData={deck,alpha,feature};layer.add(mesh);
  }
  function rims(deck,paths,color,alpha){
    if(!paths.length)return;
    const segments=paths.flatMap(path=>path.slice(1).flatMap((p,i)=>[P(...path[i]),P(...p)]));
    const lines=new T.LineSegments(new T.BufferGeometry().setFromPoints(segments),
      new T.LineBasicMaterial({color,transparent:true,opacity:alpha,depthWrite:false}));
    lines.name=title(deck)+' edges';lines.userData={deck,alpha};layer.add(lines);
  }
  function load(active){
    for(const o of layer.children){o.geometry.dispose();o.material.dispose();}
    layer.clear();
    document.getElementById('deck-control').hidden=!active;
    if(!active)return;
    const ship=acceptedDecks();
    const selected=selector.value;
    selector.replaceChildren(new Option('All decks',''),...levels.slice().reverse().map(d=>new Option(title(d),d)),new Option('Hide decks','off'));
    selector.value=selected;
    for(const f of ship.floors){
      const d=f.d;
      surface(title(d),d,f.faces,d==='boat'?0x509c9e:0x5187a3,d==='boat'?.64:.16);
      surface(title(d)+' steps',d,[...f.changes,...f.joints],0xffbc66,.65);
      rims(d,f.edges.map(e=>ring(e.points)),0xa3e2ed,.73);
      const holes=f.holes.map(c=>ring(c.outline).map(([x,y])=>{
        const t=f.strips.find(s=>x>=s.a-1e-6&&x<=s.b+1e-6);
        return [x,y,t.z(x,y)+.01];
      }));
      rims(d,holes,0xffcc80,.65);
    }
    for(const {d,top,ring:path} of ship.walls){
      const low=path.map(([x,y])=>[x,y,deckZ(d,x)]);
      const high=path.map(([x,y])=>[x,y,deckZ(top,x)]);
      surface(title(d)+' outer walls',d,low.map((p,i)=>{
        const j=(i+1)%low.length;
        return [p,low[j],high[j],high[i]];
      }),0xe0e7dc,.7);
      rims(d,[ring(low),ring(high)],0xf6ebd3,.84);
    }
    // The old single prism cannot represent the splits, offsets and shoulders.
    const banks=[1,2,3].map(i=>{
      const group=ship.cuts.filter(c=>c.name==='Uptake '+i);
      return {feature:'uptake '+i,a:Math.min(...group.map(c=>c.a)),b:Math.max(...group.map(c=>c.b))};
    });
    for(const s of ship.spans.filter(s=>['machinery','well','lift'].includes(s.kind))){
      const feature=s.name==='Turbine'?'turbine casing':s.name.toLowerCase();
      for(const [faces,color,alpha] of [[s.walls,s.kind==='lift'?0x94bfff:0x57c9b5,s.kind==='lift'?.19:.36],[s.trunks,0x8cb6fe,.47]]){
        if(s.name!=='Boilers'){surface(s.name,s.from,faces,color,alpha,feature);continue;}
        const groups=new Map();
        for(const f of faces){
          const bank=banks.find(t=>f.every(([x])=>x>=t.a-.001&&x<=t.b+.001));
          if(!bank)throw Error('Check uptake boundaries on '+s.from);
          if(!groups.has(bank.feature))groups.set(bank.feature,[]);
          groups.get(bank.feature).push(f);
        }
        for(const [name,parts] of groups)surface(name,s.from,parts,color,alpha,name);
      }
      if(s.platformRim?.length)surface('Turbine platform',s.from,[s.platformRim.slice(0,4)],0x53bfff,.92,feature);
    }
  }
  function display(feature){
    const d=selector.value;
    layer.visible=layer.children.length>0&&d!=='off'&&(!feature||layer.children.some(o=>o.userData.feature===feature));
    const single=layer.visible&&!feature&&!!d;
    for(const o of layer.children){
      o.visible=feature?o.userData.feature===feature:!single||o.userData.deck===d;
      const opaque=single&&o.isMesh&&o.name===title(d);
      o.material.opacity=opaque?1:single?Math.min(1,o.userData.alpha+.25):o.userData.alpha;
      o.material.transparent=!opaque;o.material.depthWrite=opaque;
    }
    return single;
  }
  return {layer,selector,load,display};
}