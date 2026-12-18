import {SHIP} from '../ship/shipDef.js';
import {shellBreadth} from '../ship/sidelights.js';

// Shared section heights above the sole (negative values below the deckhead).
export const trimBands=[[.082,.145,.054],[.774,.041,.054],[-.091,.071,.065]];

export function liningBreadth(x,z){
  const w=shellBreadth(x,z);
  return w-Math.min(.097,w*.79);
}

export function counterRise(x,bottom,top){
  const z=SHIP.stern.postTop;
  return x<SHIP.form.runFrom&&bottom<z&&z<top?z:null;
}

// Return common vertical cuts to structural screens and decorative
// facings. Use the outer edge's height even on a cambered floor.
export function returnCuts(x,bottom,top,n){
  const cuts=Array.from({length:n+1},(_,j)=>j/n);
  const kink=counterRise(x,bottom,top);
  if(kink!=null)cuts.push((kink-bottom)/(top-bottom));
  return cuts.sort((a,b)=>a-b);
}

// A miter is a plane through the corner, one depth along each wall.
// The caller evaluates the joint independently at every profile vertex,
// including on a flaring shell where the top and foot differ in breadth.
export function trimRun(b,key,at,depth,tall,shade=1,crease=null){
  const h=tall/2;
  const section=i=>[[.002,-h],[depth,-h],[depth,h],[.002,h]].map(([u,z])=>at(i,u,z));
  const a=section(0),c=section(1);
  const axis=c[0].map((x,i)=>x-a[0][i]);
  if(crease!=null&&Math.min(a[0][2],c[0][2])<crease&&Math.max(a[3][2],c[3][2])>crease){
    // Split both faces of the skirting at the same change of section
    // as the backing. Each end carries its own local floor height.
    const half=(i,ring)=>{
      const edge=[.002,depth].map((d,j)=>at(i,d,Math.max(-h,Math.min(h,crease-ring[j][2]-h))));
      return [[ring[0],ring[1],edge[1],edge[0]],[...edge,ring[2],ring[3]]];
    };
    const start=half(0,a),end=half(1,c);
    for(const i of [0,1]){
      const u=start[i],v=end[i];
      for(const j of (i?[1,2,3]:[0,1,3])){
        const k=(j+1)%4;
        b.face(key,[u[j],u[k],v[k],v[j]],shade,null,null,axis);
      }
      b.face(key,u.slice().reverse(),shade);
      b.face(key,v,shade);
    }
  }else{
    b.loft(key,a,c,shade,axis);
    b.face(key,a.slice().reverse(),shade);
    b.face(key,c,shade);
  }
}

// Mitred panel moulding measured along its wall. Both bottom vertices
// take their own deck height and the top can follow the ceiling (h<0).
// The rails and stiles meet at each change of section, without box ends.
export function panelField(b,at,k,a,c,l,h,off,border=.034,accent=k){
  if(c-a<.126||h>=0&&h-l<.09)return;
  const inside=(m,d)=>[at(a+m,l+m,d),at(c-m,l+m,d),at(c-m,h-m,d),at(a+m,h-m,d)];
  const bands=[[0,.001],[.11,.008],[.28,.011],[.39,.007],[.54,.01],[1,.003]];
  let last;
  for(const [i,[m,z]] of bands.entries()){
    const edge=inside(border*m,off+z);
    if(last)for(let side=0;side<4;side++){
      const j=(side+1)%4;
      const grain=last[j].map((x,t)=>x-last[side][t]);
      b.face(i===5?accent:k,[last[side],last[j],edge[j],edge[side]],
        [0,1.04,.93,.59,.92,.74][i],null,null,grain);
    }
    last=edge;
  }
  b.face(k,last,.928,null,null,[0,0,1]);
}
