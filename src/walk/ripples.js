import {hasWater,minWater} from './waterEdge.js';
import {DataTexture,LinearFilter,Vector4,FloatType,RGBAFormat} from 'three';

// A moving, deck-aligned window in metres. The hydraulic mesh owns all
// mean heights. This layer stores only a transient ripple and foam.
const n=224,cell=.06,dt=1/48,size=n*n;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const plane=()=>new Float32Array(size);
const neighbours=[-1,1,-n,n];

export function ripplePatch(){
  const depth=plane(),level=plane(),current=plane(),foam=plane(),vel=plane(),h=plane(),scratch=plane();
  const vx=plane(),vy=plane(),u=plane(),v=plane(),pressure=plane(),divergence=plane(),c2=plane();
  // Track contact in the same moving coordinates as the waves. The wet
  // side of a wall samples its own pool, even with a dry room behind it.
  const mean=plane(),wick=plane(),high=plane(),stain=plane();
  const marks=new Float32Array(size*4),film=new DataTexture(marks,n,n,RGBAFormat,FloatType);
  let marked=false,filmTime,filmStamp;
  const active=new Uint16Array(size),damping=new Float64Array(size);
  let wetCount=0;
  for(let k=0;k<size;k++){
    const edge=Math.min(k%n,n-1-k%n,k/n,n-1-k/n);
    damping[k]=.972-.25*Math.max(0,1-edge/9);
  }
  const solid=new Uint8Array(size),bank=new Uint8Array(size);
  const pixels=new Uint8Array(size*4),texture=new DataTexture(pixels,n,n);
  texture.minFilter=texture.magFilter=LinearFilter;
  const area=new Vector4(0,0,1/(cell*n),1/n);
  let wet=false,previousDoor,sampled,sampledFeet,x0=0,y0=0,lastTime,moved=false;
  let deck,prior,previousJump,age=0,acc=0,step=0,foot=1,stamp;
  const index=(x,y)=>Math.round((x-x0)/cell)+n*Math.round((y-y0)/cell);
  function move(x,y,reset){
    const dx=Math.round((x-x0)/cell)-n/2,dy=Math.round((y-y0)/cell)-n/2;
    if(!reset&&Math.max(Math.abs(dx),Math.abs(dy))<12)return;
    x0+=dx*cell;y0+=dy*cell;
    area.x=x0-.5*cell;area.y=y0-.5*cell;
    for(const a of [h,vel,foam,mean,wick,high,stain]){
      if(reset||Math.abs(dx)>=n||Math.abs(dy)>=n){a.fill(0);continue;}
      scratch.fill(0);
      for(let j=Math.max(0,-dy);j<n-Math.max(0,dy);j++){
        const from=(j+dy)*n;
        scratch.set(a.subarray(from+Math.max(0,dx),from+n+Math.min(0,dx)),j*n+Math.max(0,-dx));
      }
      a.set(scratch);
    }
    moved=true;
  }

  // Rasterise the same wet triangles as the visual surface. A deck below
  // the walker or a falling jet must not bridge two disconnected patches.
  function raster(g,feet){
    const {position,flow,drift}=g.attributes,xyz=position.array,f=flow.array,v=drift.array;
    const ids=g.index.array,count=Math.min(g.userData?.poolIndices??g.drawRange.count,ids.length);
    wet=false;depth.fill(0);current.fill(0);solid.fill(0);level.fill(-100);
    for(let k=0;k<count;k+=3){
      const a=ids[k],b=ids[k+1],c=ids[k+2];
      const z=xyz[a*3+2];
      if(z<feet-.36||z>feet+2.28||Math.max(f[2*a],f[2*b],f[2*c])<minWater)continue;
      const ax=(xyz[a*3]-x0)/cell,bx=(xyz[b*3]-x0)/cell,cx=(xyz[c*3]-x0)/cell;
      const left=Math.max(1,Math.ceil(Math.min(ax,bx,cx))),right=Math.min(n-2,Math.floor(Math.max(ax,bx,cx)));
      if(left>right)continue;
      const ay=(xyz[a*3+1]-y0)/cell,by=(xyz[b*3+1]-y0)/cell,cy=(xyz[c*3+1]-y0)/cell;
      const bottom=Math.max(1,Math.ceil(Math.min(ay,by,cy))),top=Math.min(n-2,Math.floor(Math.max(ay,by,cy)));
      if(bottom>top)continue;
      const det=(bx-ax)*(cy-ay)-(by-ay)*(cx-ax);
      if(Math.abs(det)<.00001||Math.max(Math.abs(xyz[b*3+2]-z),Math.abs(xyz[c*3+2]-z))>.42)continue;
      for(let j=bottom;j<=top;j++)for(let i=left;i<=right;i++){
        const u=((i-ax)*(cy-ay)-(j-ay)*(cx-ax))/det;
        const w=((j-ay)*(bx-ax)-(i-ax)*(by-ay))/det,r=1-u-w;
        if(Math.min(r,u,w)<-.00001)continue;
        const id=j*n+i,water=r*z+u*xyz[b*3+2]+w*xyz[c*3+2];
        const d=r*f[a*2]+u*f[b*2]+w*f[c*2];
        const energy=r*f[a*2+1]+u*f[b*2+1]+w*f[c*2+1];
        if(water<level[id]||!hasWater(d,energy))continue;
        wet=true;level[id]=water;depth[id]=d;
        // Drift is stored in renderer X/Z. The patch axes are ship X/Y.
        vx[id]=r*v[a*2]+u*v[b*2]+w*v[c*2];
        vy[id]=-(r*v[a*2+1]+u*v[b*2+1]+w*v[c*2+1]);
        current[id]=Math.min(1.5,Math.sqrt(vx[id]**2+vy[id]**2)+.4*energy);
      }
    }
  }
  function barrier(x,y,u,v){
    const steps=Math.max(1,Math.ceil(Math.max(Math.abs(x-u),Math.abs(y-v))/(cell*.45)));
    for(let i=0;i<=steps;i++){
      const a=Math.round((x+(u-x)*i/steps-x0)/cell),b=Math.round((y+(v-y)*i/steps-y0)/cell);
      if(a>0&&a<n-1&&b>0&&b<n-1)solid[b*n+a]=1;
    }
  }

  // Section actual visible prototype triangles at local water height.
  // This leaves space between legs and under the seats and bedsteads.
  function furniture(parts){
    for(const part of parts){
      if(!part.isInstancedMesh||!part.visible||part.material.transparent)continue;
      const m=part.instanceMatrix.array,p=part.geometry.attributes.position.array;
      for(let j=0;j<part.count*16;j+=16){
        const x=m[j+12],y=m[j+13],z=m[j+14];
        if(x<x0-2||y<y0-2||x>x0+n*cell+2||y>y0+n*cell+2)continue;
        let water=-100;
        for(const k of [0,-.35,.35])for(const l of [0,-.35,.35]){
          if(x+k<x0||y+l<y0||x+k>=x0+(n-1)*cell||y+l>=y0+(n-1)*cell)continue;
          water=Math.max(water,level[index(x+k,y+l)]);
        }
        if(water<z-.08||water>z+3)continue;
        const cut=water-z;
        // Most fittings are upright, even on a listing ship. Cull by
        // prototype height before sectioning the actual wet triangles.
        const xx=m[j+2],yy=m[j+6],zz=m[j+10];
        const upright=xx===0&&yy===0&&zz===1;
        if(upright){
          if(!part.geometry.boundingBox)part.geometry.computeBoundingBox();
          const {min,max}=part.geometry.boundingBox;
          if(min.z>cut||max.z<=cut)continue;
        }
        for(let i=0;i<p.length;i+=9){
          const a=upright?p[i+2]:p[i]*xx+p[i+1]*yy+p[i+2]*zz;
          const b=upright?p[i+5]:p[i+3]*xx+p[i+4]*yy+p[i+5]*zz;
          const c=upright?p[i+8]:p[i+6]*xx+p[i+7]*yy+p[i+8]*zz;
          if(Math.min(a,b,c)>cut||Math.max(a,b,c)<=cut)continue;
          let first=true,px,py;
          for(let k=0;k<3;k++){
            const u=i+3*k,v=i+3*((k+1)%3);
            const zu=k===0?a:k===1?b:c,zv=k===0?b:k===1?c:a;
            if((zu>cut)===(zv>cut))continue;
            const t=(cut-zu)/(zv-zu);
            const dx=p[u]+t*(p[v]-p[u]),dy=p[u+1]+t*(p[v+1]-p[u+1]);
            const dz=p[u+2]+t*(p[v+2]-p[u+2]);
            const sx=x+dx*m[j]+dy*m[j+4]+dz*m[j+8],sy=y+dx*m[j+1]+dy*m[j+5]+dz*m[j+9];
            if(first){px=sx;py=sy;first=false;}
            else barrier(px,py,sx,sy);
          }
        }
      }
    }
  }
  function mask(g,feet,walls,parts,closedDoor,posts){
    raster(g,feet);
    if(!wet){h.fill(0);vel.fill(0);foam.fill(0);bank.fill(0);return;}
    for(const {p,q,opening} of walls){
      if(opening?.type==='door'||Math.min(p[0],q[0])>x0+n*cell||Math.max(p[0],q[0])<x0||
        Math.min(p[1],q[1])>y0+n*cell||Math.max(p[1],q[1])<y0)continue;
      barrier(...p,...q);
    }
    for(const {cx,cy,dx,dy,span} of !closedDoor?[]:Array.isArray(closedDoor)?closedDoor:[closedDoor]){
      barrier(cx-dx*span/2,cy-dy*span/2,cx+dx*span/2,cy+dy*span/2);
    }
    // Posts are isolated obstructions. Leave open water between them.
    for(const {x,y,z,h:height} of posts){
      if(x<x0+4*cell||y<y0+4*cell||x>x0+(n-5)*cell||y>y0+(n-5)*cell)continue;
      const k=index(x,y);
      let contact=0;
      for(let j=-3;j<=3;j++)for(let i=-3;i<=3;i++){
        const p=k+j*n+i;
        if(!depth[p]||level[p]<z-.025||level[p]>z+height)continue;
        contact=Math.max(contact,depth[p]);
        const w=Math.max(0,1-Math.hypot(i,j)/3.6);
        current[p]=Math.min(1.55,current[p]+.8*w);
        foam[p]=Math.max(foam[p],w*Math.min(.72,.18+.48*current[p]));
      }
      if(contact)solid[k]=1;
    }
    furniture(parts);
    wetCount=0;
    for(let k=0;k<size;k++){
      if(solid[k]||!depth[k])depth[k]=vel[k]=foam[k]=h[k]=0;
      else active[wetCount++]=k;
    }
    currents();
    bank.fill(0);
    for(let i=0;i<wetCount;i++){
      const k=active[i];
      if(margin(k))continue;
      for(const d of neighbours)if(solid[k+d]||!depth[k+d]){bank[k]=1;break;}
    }
  }
  function openPath(center,dx,dy){
    const steps=Math.max(Math.abs(dx),Math.abs(dy));
    for(let j=1;j<=steps;j++){
      if(!depth[center+Math.round(j*dx/steps)+Math.round(j*dy/steps)*n])return false;
    }
    return true;
  }
  function impulse(x,y,power,fromEye=true){
    const center=index(x,y);
    const dx=Math.round((x-prior.x)/cell),dy=Math.round((y-prior.y)/cell);
    if(!depth[center]||fromEye&&!openPath(index(prior.x,prior.y),dx,dy))return false;
    for(let j=-4;j<=4;j++)for(let i=-4;i<=4;i++){
      const k=center+i+j*n;
      if(!depth[k])continue;
      if((i||j)&&!openPath(center,i,j))continue;
      const d=(i*i+j*j)*.21;
      const weight=Math.exp(-d)*power*Math.min(1,depth[k]*15);
      vel[k]+=(1-d)*weight;
      foam[k]=Math.min(1,foam[k]+weight*.8);
    }
    return true;
  }

  // The hydraulic solution supplies the current. Keep its direction
  // and put the normal component on each shared wet face. Reach a few
  // cells around an obstruction with a short pressure relaxation. This
  // correction steers tracers, never adds to the recorded water volume.
  // The window follows the viewer. Its outermost wet samples are
  // neither a physical bank nor a source of pressure.
  const margin=k=>k<2*n||k>=size-2*n||k%n<2||k%n>=n-2;
  function currents(){
    u.fill(0);v.fill(0);
    for(let i=0;i<wetCount;i++){
      const k=active[i];
      if(depth[k+1])u[k]=(vx[k]+vx[k+1])*.5;
      if(depth[k+n])v[k]=(vy[k]+vy[k+n])*.5;
    }
    pressure.fill(0);
    for(let i=0;i<wetCount;i++){
      const k=active[i];
      divergence[k]=margin(k)?0:u[k]-u[k-1]+v[k]-v[k-n];
      c2[k]=clamp(9.81*depth[k],.16,2.6);
    }
    for(let j=0;j<6;j++){
      const a=j%2?scratch:pressure,b=j%2?pressure:scratch;
      for(let i=0;i<wetCount;i++){
        const k=active[i];
        b[k]=.25*((depth[k-1]?a[k-1]:a[k])+(depth[k+1]?a[k+1]:a[k])+
          (depth[k-n]?a[k-n]:a[k])+(depth[k+n]?a[k+n]:a[k])-divergence[k]);
      }
    }
    for(let i=0;i<wetCount;i++){
      const k=active[i];
      if(depth[k+1])u[k]=clamp(u[k]+pressure[k]-pressure[k+1],-2,2);
      if(depth[k+n])v[k]=clamp(v[k]+pressure[k]-pressure[k+n],-2,2);
    }
  }

  // Upwind foam through open faces only. Split the axes to keep each
  // Courant number below .7 even for a 2 m/s stream. A dry face or a
  // chair leg has zero flux in both directions.
  function transport(){
    const ratio=dt/cell;
    for(let i=0;i<wetCount;i++){
      const k=active[i];
      const a=u[k-1],b=u[k];
      scratch[k]=foam[k]+ratio*(a*(a>0?foam[k-1]:foam[k])-b*(b>0?foam[k]:foam[k+1]));
    }
    for(let i=0;i<wetCount;i++){
      const k=active[i];
      const a=v[k-n],b=v[k];
      foam[k]=clamp(scratch[k]+ratio*(a*(a>0?scratch[k-n]:scratch[k])-b*(b>0?scratch[k]:scratch[k+n])),0,1);
    }
  }

  function solve(){
    age+=dt;
    transport();
    for(let i=0;i<wetCount;i++){
      const k=active[i];
      let lap=0;
      // The shallow side limits exchange. Equal and opposite forces
      // across each face reflect part of the wave at a depth change.
      for(const d of neighbours)if(depth[k+d])lap+=Math.min(c2[k],c2[k+d])*(h[k+d]-h[k]);
      const churn=Math.max(0,current[k]-.64);
      let forcing=0;
      if((bank[k]&&current[k])||churn){
        const x=x0+(k%n)*cell,y=y0+Math.floor(k/n)*cell;
        const strike=clamp(pressure[k],-.7,.7);
        if(bank[k])forcing=(.018*current[k]+.062*strike)*Math.sin(12*x+19*y+age*(9+current[k]*4));
        if(churn)forcing+=churn*.023*Math.sin(age*13+x*12.3+Math.sin(y*16.3-age*5));
      }
      vel[k]=clamp((vel[k]+lap*(dt/(cell*cell))+forcing)*damping[k],-.82,.82);
    }
    for(let i=0;i<wetCount;i++){
      const k=active[i];
      const limit=Math.min(.052,depth[k]*.32);
      h[k]=clamp(h[k]+dt*vel[k],-limit,limit);
      foam[k]=Math.min(1,foam[k]*.961+Math.max(0,Math.abs(vel[k])-.17)*.16+
        bank[k]*(Math.max(0,current[k]-.19)*.011+Math.max(0,pressure[k])*.075));
    }
  }
  function wetting(time,seconds,rebuild){
    if(!rebuild&&time===filmTime)return;
    const dt=Math.max(time-filmTime||0,seconds-filmStamp||0);
    const fade=Math.exp(-dt/23);
    filmTime=time;filmStamp=seconds;
    if(!wet&&!marked&&!rebuild)return;
    marked=false;
    for(let k=0;k<size;k++){
      const i=k*4;
      stain[k]*=fade;
      if(level[k]>-90){
        if(rebuild){
          const rate=wick[k]&&seconds>sampled?(level[k]-mean[k])/(seconds-sampled):0;
          // A fast advancing toe sheds a short breaker into the pool.
          // Measure rise from the last hydraulic sample. Seek/reset and
          // simple camera motion cannot start a breaker on still water.
          if(rate>.006&&depth[k]>.002&&depth[k]<.15){
            const bore=Math.min(1,(rate-.006)*14)*Math.min(1,depth[k]*55)*(1-depth[k]/.15);
            const speed=Math.min(1,current[k]*2.5);
            foam[k]=Math.max(foam[k],bore*(.22+.44*speed+.16*bank[k]));
            vel[k]=Math.max(vel[k],bore*(.05+.13*speed));
          }
          // A slow rise leaves time for a porous finish to wick water.
          wick[k]=.008+.037/(1+Math.max(0,rate)*32);
          mean[k]=level[k];
        }
        const splash=Math.max(0,h[k])*1.8+.085*foam[k]+.032*current[k];
        const top=level[k]+wick[k]+splash;
        if(top>=high[k]||stain[k]<.04){high[k]=top;stain[k]=1;}
        marks[i]=level[k]+wick[k];
      }else{
        wick[k]=0;marks[i]=-60;
      }
      if(stain[k]<.025)stain[k]=0;
      if(stain[k])marked=true;
      marks[i+1]=high[k];marks[i+2]=stain[k];marks[i+3]=mean[k];
    }
    film.needsUpdate=true;
  }
  function upload(){
    for(let i=0;i<size;i++){
      pixels[4*i]=128+Math.round(h[i]*2300);
      pixels[4*i+1]=Math.round(foam[i]*255);
      pixels[4*i+2]=bank[i]*255;
      pixels[4*i+3]=Math.min(255,depth[i]*6200);
    }
    texture.needsUpdate=true;
  }
  function impactWakes(sources){
    for(const hit of sources){
      const {x,y,z,nx,ny,reach,width,fall,rate}=hit;
      const cx=x+reach*nx,cy=y+reach*ny;
      if(cx<x0-2||cy<y0-2||cx>x0+n*cell+2||cy>y0+n*cell+2)continue;
      const strength=Math.min(.94,rate*Math.sqrt(19.62*fall)/Math.max(.05,width));
      const count=Math.max(1,Math.ceil(width/cell));
      for(let j=0;j<count;j++){
        const across=width*((j+.5)/count-.5);
        const a=Math.round((cx-ny*across-x0)/cell),b=Math.round((cy+nx*across-y0)/cell);
        if(a<4||b<4||a>=n-4||b>=n-4)continue;
        for(let k=-3;k<=3;k++){
          const i=a+Math.round(k*nx)+n*(b+Math.round(k*ny));
          if(!depth[i]||Math.abs(level[i]-z)>.26)continue;
          const w=strength*(1-Math.abs(k)*.24);
          foam[i]=Math.max(foam[i],w);
          current[i]=Math.max(current[i],1.5*w);
        }
      }
    }
  }
  function update({time,seconds,jump,x,y,feet,d,geometry,walls=[],parts=[],posts=[],door,splash,impacts=[],footfalls=[]}){
    const elapsed=time-lastTime;
    const seek=jump==null?seconds-stamp>1:jump!==previousJump;
    previousJump=jump;
    const reset=!prior||d!==deck||seconds<stamp||seek||elapsed<0||
      Math.hypot(prior.x-x,prior.y-y)>1.1;
    lastTime=time;deck=d;stamp=seconds;
    move(x,y,reset);
    if(reset){splash?.clear();prior={x,y};acc=step=age=0;foot=1;}
    const changed=seconds!==sampled||Math.abs(feet-sampledFeet)>.12;
    // Refresh the wall contact line on the same frame as the rising surface.
    const rebuild=reset||moved||door!==previousDoor||changed;
    previousDoor=door;
    if(rebuild){
      sampledFeet=feet;
      mask(geometry,feet,typeof walls==='function'?walls():walls,parts,door,posts);
      if(wet&&impacts.length)impactWakes(impacts);
      moved=false;
    }
    wetting(time,seconds,rebuild);
    if(rebuild)sampled=seconds;
    const dx=x-prior.x,dy=y-prior.y,walk=Math.hypot(dx,dy);
    prior={x,y};
    if(!wet){if(rebuild)upload();return;}
    // A walker may be across a partition. Start at that shoe, then
    // constrain the impulse by the same solid mask as a visitor's wake.
    if(!reset)for(const f of footfalls){
      if(Math.abs(f.x-x)>5.95||Math.abs(f.y-y)>5.95)continue;
      const i=index(f.x,f.y),h=level[i]-f.z;
      if(!depth[i]||h<.004||h>1.1||!impulse(f.x,f.y,.83*f.power,false))continue;
      if(h>.018)splash?.launch(time,f.x,f.y,level[i],f.nx,f.ny,f.power*Math.min(1,h*7));
    }
    if(walk>.0001&&depth[index(x,y)]){
      // Press a small bow wave ahead of the legs and alternate feet.
      const strength=Math.min(1.4,walk/Math.max(.008,elapsed));
      impulse(x+.31*dx/walk,y+.31*dy/walk,Math.min(.36,walk*4.1));
      step-=walk;
      if(step<=0){
        const u=x+(.24*dx-foot*.13*dy)/walk,v=y+(.24*dy+foot*.13*dx)/walk;
        if(impulse(u,v,.66+.57*strength)){
          const k=index(u,v);
          if(depth[k]>.018&&level[k]-feet<1.1)
            splash?.launch(time,u,v,level[k],dx/walk,dy/walk,strength*Math.min(1,depth[k]*10));
        }
        step=.53;foot=-foot;
      }
    }
    if(!reset)acc+=clamp(elapsed,0,.1);
    if(rebuild||acc>=dt){
      while(acc>=dt){solve();acc-=dt;}
      upload();
    }
  }
  return {texture,area,film,update,dispose(){texture.dispose();film.dispose();},depth,h,foam,solid,index};
}
