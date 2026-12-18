// Dimensions in metres. Keep the seam and tie attached to the same
// moving section of cloth as the folds, even on a reflected return.
const pi=Math.PI;
export function pleats(b,x,y,z,low,high,h,count,fabric='silkPleat',edge='silkPiping'){
  const at=(i,t)=>{
    const a=i*pi/count,r=(low+t*(high-low))*(i%2?.953:1);
    return [x+r*Math.cos(a),y+r*Math.sin(a),z+t*h];
  };
  for(let i=0;i<count*2;i++){
    b.face(fabric,[at(i,0),at(i+1,0),at(i+1,1),at(i,1)],i%2?.67:1.22);
    for(const t of [0,1])b.rod(edge,at(i,t),at(i+1,t),.0015,5);
  }
}

export function looseCushion(b,material,s,{x=.532,y=-.044,z=.667,w=.181,d=.112,h=.17,lean=.115}={}){
  const p=(u,v,k)=>{
    const full=Math.max(0,(1-u**4)*(1-v**4))**.41;
    return [s*(x+w*u+.039*v),y-lean*v+k*full*(d+.008*Math.sin(18*u+4*v)),z+h*v+.013*u];
  };
  for(const k of [-1,1])for(let i=-8;i<8;i++)for(let j=-7;j<7;j++){
    const a=i/8,c=(i+1)/8,t=j/7,r=(j+1)/7;
    b.face(material,[p(a,t,k),p(c,t,k),p(c,r,k),p(a,r,k)]);
  }
}

// u follows the cloth across the rail. v runs down it. The caller
// supplies the mounting surface, local fullness, drop and returns.
export function gathered(b,key,point,{folds=4,rows=12,tie=.59,trim,depth=.019,drop,width}){
  const cols=4*folds,grid=[];
  for(let k=0;k<=rows;k++){
    const v=k/rows;
    const near=Math.exp(-((v-tie)**2)/.032);
    const row=[];
    for(let i=0;i<=cols;i++){
      const u=i/cols;
      const a=2*pi*(u*folds+.086*Math.sin(3.4*v+5*u)+.054*v*Math.sin(11*v+4*u));
      const z=v*drop+v*.008*Math.cos(13*u);
      const d=depth*(1-.46*near)*Math.cos(a);
      row.push({p:point(u,v,d,z),uv:[u*width,drop-z],tone:.95+.29*Math.sin(a)+.09*Math.cos(2*a)});
    }
    grid.push(row);
    if(!k)continue;
    for(let i=0;i<cols;i++){
      const q=[grid[k-1][i],grid[k-1][i+1],row[i+1],row[i]];
      b.face(key,q.map(t=>t.p),q.map(t=>t.tone),q.map(t=>t.uv));
    }
  }
  if(!trim)return;
  const band=(u,h=0)=>point(u,tie+h/drop,depth*.61+.005,drop*tie+h+.018*u);
  for(let i=0;i<cols;i++){
    const a=i/cols,c=(i+1)/cols;
    b.face(trim,[band(a,-.012),band(c,-.012),band(c,.012),band(a,.012)]);
  }
  return band;
}
