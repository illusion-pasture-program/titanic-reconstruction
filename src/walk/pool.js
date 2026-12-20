import * as T from 'three';
import {height} from './structure.js';
import {poolPosts,poolRailLines,railRadius,railSetback,railOverhang,bathBeam,bathBays as bayCount} from '../ship/bathFloors.js';
import {ceilingAt} from './joinery.js';
import {roundRail} from './curves.js';
import {raise,reviewPart} from './batch.js';
import {LayoutConflict} from '../ship/relativeLayout.js';

function ceramic(g,n,r){
  const m=n/12;
  g.fillStyle='#949794';g.fillRect(0,0,n,n);
  for(let i=0;i<12;i++)for(let j=0;j<12;j++){
    g.fillStyle='hsl('+(161+12*r())+' 15% '+(86+9*r())+'%)';
    g.fillRect(i*m,j*m,m-1.45,m-1.45);
    g.fillStyle='#fff9';g.fillRect(i*m,j*m,m-1.45,1.9);
  }
}

const foot=.3048;
const railHeight=.94;
// The end stanchions stand just beyond the ends of the opening.
const postSpacing=q=>(q.length+2*railOverhang)/bayCount;

// st0279 and st0280. The ruler marks feet from the tank floor.
// Keep that scale independent of the fitted sheer and the water level.
export function depthMarks(q){
  const max=q.rim[1]-q.bottom;
  if(!(max>foot&&max<10*foot))throw new LayoutConflict('F/swimming/gauge','Z','Check the range of the depth gauge');
  // The last numbered mark in the print reads 6 FT. The board
  // continues up to the rim, with no seventh numeral visible.
  return Array.from({length:Math.min(6,Math.floor((max-.052)/foot))},(_,j)=>q.bottom+foot*(j+1));
}
function poolGauge(q){
  const marks=depthMarks(q);
  return (g,n)=>{
    const h=q.rim[1]-q.bottom;
    // Keep comparable texel density on both axes. A square map on
    // the narrow gauge loses the figures to the horizontal mip level.
    g.canvas.width=Math.round(n*.158/h);
    g.fillStyle='#eeeada';g.fillRect(0,0,g.canvas.width,n);
    g.scale(g.canvas.width/.158,n/h);
    g.fillStyle='#232221';g.font='bold 133px Georgia';g.textBaseline='middle';
    marks.forEach((z,i)=>{
      g.save();g.translate(.015,q.rim[1]-z);g.scale(.001,.001);
      g.fillText(String(i+1),0,0);
      if(i===marks.length-1){g.font='bold 51px Georgia';g.fillText('FT',66,16);}
      g.restore();
      g.fillRect(.112,q.rim[1]-z,.046,.004);
    });
    for(let j=1;j*foot/4<h;j++)g.fillRect(.142,h-j*foot/4,.017,.002);
  };
}

function brick(g,n,r){
  g.fillStyle='#93948b';g.fillRect(0,0,n,n);
  const w=n/8,h=n/16;
  for(let j=0;j<16;j++)for(let i=-1;i<8;i++){
    g.fillStyle='hsl(47 21% '+(88+8*r())+'%)';
    g.fillRect(w*(i+(j%2)/2),j*h,w-1.5,h-1.5);
  }
}
// View-dependent approximation of the pale ceiling and two dark side
// rails in Fig. 88. Only the reflected light ripples. The water stays at
// a single elevation while the real coping follows the sheer of F deck.
export function poolPalette(mat,tile,model){
  const q=model.baths.pool;
  const room=model.houses.F.ids.get('f-swimming');
  const soffit=x=>ceilingAt(model,room,x,q.y)-bathBeam.drop-bathBeam.flangeDrop-bathBeam.thickness/2-q.line;
  const enamel=tile(512,1.8288,1.8288,ceramic);
  const surface=new T.ShaderMaterial({
    uniforms:{time:{value:0},origin:{value:new T.Vector3(q.x,q.y,q.line)},
      halfSize:{value:new T.Vector2(q.length/2,q.width/2)},
      rimAboveWater:{value:new T.Vector2(q.rim[0]-q.line,q.rim[1]-q.line)},
      soffit:{value:new T.Vector2(soffit(q.a),soffit(q.b))},
      flange:{value:bathBeam.width/2},
      frames:{value:new T.Vector2(room.frames[0]-q.x,room.frames[1]-room.frames[0])},
      rail:{value:new T.Vector3(postSpacing(q),railHeight,railSetback)},
      posts:{value:new T.Vector3(q.length/bayCount,poolPosts(q)[0].y-q.hi,poolPosts(q)[0].radius)}},
    transparent:true,depthWrite:false,side:T.DoubleSide,
    vertexShader:`
      varying vec3 p;
      void main(){ p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); }`,
    fragmentShader:`
      varying vec3 p;
      uniform vec3 origin;
      uniform vec2 halfSize;
      uniform vec2 rimAboveWater;
      uniform vec2 soffit;
      uniform float flange;
      uniform vec2 frames;
      uniform vec3 rail;
      uniform vec3 posts;
      uniform float time;
      void main(){
        vec2 a=p.xy-origin.xy;
        vec3 look=normalize(p-vec3(cameraPosition.x,-cameraPosition.z,cameraPosition.y));
        vec2 w=vec2(.0);
        for(int j=0;j<7;j++){
          float k=float(j)+1.;
          vec2 d=vec2(cos(8.7*k),sin(8.7*k));
          w+=d*cos(dot(d,a)*k*9.125+sin(a.x*k+time)+time*sqrt(k)*2.7)*.021;
        }
        vec3 normal=normalize(vec3(w,1.));
        vec3 ray=reflect(look,normal);
        vec2 dist=(sign(ray.xy)*(halfSize+vec2(1.4,.88))-a)/(ray.xy+vec2(.00001));
        float t=min(dist.x,dist.y);
        float slope=(soffit.y-soffit.x)/(2.*halfSize.x);
        float ceiling=(.5*(soffit.x+soffit.y)+a.x*slope)/max(.01,ray.z-ray.x*slope);
        vec2 roof=a+ceiling*ray.xy;
        float coffer=smoothstep(flange-.018,flange+.018,abs(fract((roof.x-frames.x)/frames.y+.5)-.5)*frames.y);
        float sky=t>ceiling?.71+.42*coffer:.54;
        float setback=ray.y>0.?posts.y:rail.z;
        float reach=((halfSize.y+setback)*sign(ray.y)-a.y)/(ray.y+.00001);
        float edge=a.x+ray.x*reach;
        if(abs(edge)<halfSize.x){
          // The two end heights differ with sheer. Only the inboard
          // side has pillars reaching above the rails to the overhead.
          float h=reach*ray.z-mix(rimAboveWater.x,rimAboveWater.y,.5+.5*edge/halfSize.x);
          float station=edge/rail.x;
          bool pillar=ray.y>0.&&abs(fract(edge/(2.*posts.x))-.5)*2.*posts.x<posts.z;
          if(h<.066||abs(h-rail.y)<.031)sky*=.12;
          else if((pillar&&h<2.47)||abs(h-.31)<.01||abs(h-.615)<.01||
            (h<rail.y&&abs(fract(station*.5+.5)-.5)*2.*rail.x<.014))sky=.84;
        }
        float f=.063+.91*pow(1.-max(0.,dot(-look,normal)),4.);
        vec3 water=vec3(.014,.207,.239)+.09*vec3(1.3*w.y+1.8*w.x);
        gl_FragColor=vec4(mix(water,sky*vec3(1.,.99,.96),f),.48+.5*f);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
  return {bathWater:surface,
    depthBoard:mat(0xffffff,.36,.02,tile(1024,1,1,poolGauge(q))),
    stripe:mat(0x0e2434,.47,.01,enamel),
    tankSide:mat(0xe9eae1,.38,.01,tile(512,1.2192,1.2192,brick)),
    ceramic:mat(0xffffff,.28,.035,enamel,{bumpMap:enamel,bumpScale:.002}),
    underTile:mat(0xd5e2de,.34,.07,enamel,{bumpMap:enamel,bumpScale:.002})};
}

// The two corner flights have the same run in Plate V. Their rises
// differ with sheer. Keep the shoes seated on the flat tank bottom.
export function poolFlights({a,b,lo,hi,bottom,rim}){
  const path='F/swimming/stairs',run=1.638;
  if(!(b-a>2*run+.2))throw new LayoutConflict(path,'X','Corner flights overlap');
  if(!(hi-lo>1.02))throw new LayoutConflict(path,'Y','Steps extend past the well');
  return [a,b].map((x,i)=>{
    const sign=i?-1:1,z=rim[i],rise=z-bottom,n=Math.round(rise/.184);
    if(!(n>=5&&n<=14))throw new LayoutConflict(path,'Z','Check the rise of the tank flight');
    const at=(y,j)=>[x+sign*run*j/n,lo+y,z-rise*j/n];
    return {at,n,sign};
  });
}
// Estimate diffuse visibility at the tile vertices from the actual
// tread rectangles. Directions are cosine-weighted in the inward
// hemisphere. A ray stopped by two treads counts only once.
const samples=128;
const rays=Array.from({length:samples},(_,i)=>{
  const f=(i+.5)/samples,angle=i*Math.PI*(3-Math.sqrt(5));
  return [Math.sqrt(f)*Math.cos(angle),Math.sqrt(f)*Math.sin(angle),Math.sqrt(1-f)];
});
const treadWidth=.756,treadDepth=.196;
const centre=.438;
const ledgeHeight=4.5*foot;
export function treadLight(flights,tank){
  const steps=flights.flatMap(({at,n})=>Array.from({length:n-1},(_,i)=>at(centre,i+1)));
  return ([x,y,z],[nx,ny,nz])=>{
    let hits=0,blocked=0;
    sample:for(const [a,b,c] of rays){
      const u=nz?a:c*nx-a*ny,v=nz?b:c*ny+a*nx,w=nz?c:b;
      if(Math.abs(w)<1e-9)continue;
      for(const [sx,sy,sz] of steps){
        const t=(sz-z)/w;
        if(t>0&&Math.abs(x+t*u-sx)<treadDepth/2&&Math.abs(y+t*v-sy)<treadWidth/2){
          hits++;continue sample;
        }
      }
      // At the bottom the clear opening bounds the visible overhead.
      // Intersect the sloping rim plane before testing its four edges.
      // White tile returns some indirect light (reflectance inferred).
      if(tank&&nz){
        const {a,b,lo,hi,rim}=tank,slope=(rim[1]-rim[0])/(b-a);
        const t=(rim[0]+(x-a)*slope-z)/(w-u*slope);
        if(t<0||x+t*u<a||x+t*u>b||y+t*v<lo||y+t*v>hi)blocked++;
      }
    }
    return 1-(.88*hits+.47*blocked)/samples;
  };
}

// Interpolate in the plane of each panel, preserving the real tile
// coordinates and the raked top edge. No additional faces over the tile.
function tiledPanel(b,key,[p,q,r,s],normal,light,low=1,high=low){
  const rowCount=Math.ceil(Math.hypot(...s.map((v,i)=>v-p[i]))/.117);
  const cols=Math.ceil(Math.hypot(...q.map((v,i)=>v-p[i]))/.117);
  let last;
  for(let j=0;j<=rowCount;j++){
    const t=j/rowCount;
    const row=Array.from({length:cols+1},(_,i)=>{
      const u=i/cols;
      const point=p.map((v,k)=>(1-t)*(v+(q[k]-v)*u)+t*(s[k]+(r[k]-s[k])*u));
      return {point,value:light(point,normal)*(low+(high-low)*t)};
    });
    if(last)for(let i=0;i<cols;i++){
      const corners=[last[i],last[i+1],row[i+1],row[i]];
      b.face(key,corners.map(c=>c.point),corners.map(c=>c.value));
    }
    last=row;
  }
}

// The forward flight in 0280 has a light tiled cheek all the way
// down to the floor. Fig. 88 looks the other way and shows open steps.
function poolStairs(b,flights){
  b=reviewPart(b,'stairs');
  for(const {at,n,sign} of flights){
    const solid=sign<0,floor=at(centre,n)[2];
    const going=Math.abs(at(0,1)[0]-at(0,0)[0]);
    const rise=at(0,0)[2]-at(0,1)[2];
    // Cut the sloping timbers horizontally at both bearings. A square
    // end on a pitched beam left a corner sticking through each deck.
    const scale=Math.hypot(going,rise)/rise;
    const stringer=(key,y,width,low,high,shade)=>{
      const point=(j,d,w)=>{
        const [x,v,z]=at(y+w*width/2,j);
        return [x+sign*d*scale,v,z];
      };
      const section=j=>[[low,-1],[high,-1],[high,1],[low,1]].map(([d,w])=>point(j,d,w));
      const top=section(0),foot=section(n);
      if(sign<0){top.reverse();foot.reverse();}
      const grain=at(y,n).map((u,i)=>u-at(y,0)[i]);
      b.face(key,top,shade,null,null,grain);
      b.face(key,foot.slice().reverse(),shade,null,null,grain);
      for(let i=0;i<4;i++){
        const j=(i+1)%4;
        b.face(key,[foot[i],foot[j],top[j],top[i]],shade,null,null,grain);
      }
    };
    for(const y of [centre-.34,centre+.34]){
      stringer('dark',y,.064,-.069,.041,.83);
      stringer('walnut',y,.074,.041,.069,.73);
      if(!solid)for(const j of [0,n]){
        const [x,v,z]=at(y,j);
        b.box('gunmetal',x,v,z,.138*scale+.026,.099,.024);
      }
    }
    for(let i=1;i<n;i++){
      const [u,v,h]=at(centre,i);
      if(solid){
        const nose=u+sign*(going/2-.004);
        const start=i===1?at(0,0)[0]:nose-sign*going;
        const edge=v+treadWidth/2+.021;
        // Continue the wall tile grid around the perpendicular return.
        const top=h-.075;
        b.face('tankSide',[[start,edge,floor],[nose,edge,floor],[nose,edge,top],[start,edge,top]],
          [.7,.75,.94,.88]);
        const wall=at(0,0)[1],base=i===n-1?floor:top-rise;
        b.face('tankSide',[[start,edge,top],[nose,edge,top],[nose,wall,top],[start,wall,top]],.88);
        b.face('tankSide',[[nose,edge,base],[nose,wall,base],
          [nose,wall,top],[nose,edge,top]],.75);
        b.box('dark',nose,v,h-rise,.027,treadWidth,rise-.064,.45);
        if(i===1)b.box('dark',at(0,0)[0]+sign*.041,v,h,.036,treadWidth,rise,.48);
        b.box('ceramic',(start+nose)/2,edge-.022,top-.018,Math.abs(start-nose),.044,.035);
      }
      b.box('dark',u,v,h-.091,treadDepth,treadWidth,.091,.63);
      b.box('walnut',u+sign*.10,v,h-.089,.008,treadWidth,.088,.42);
      for(const d of [.041,.06])b.box('brass',u+sign*d,v,h-.003,.006,.60,.004,.67);
      for(const s of [-1,1]){
        const y=v+s*.34;
        b.rod('silver',[u,y,h-.025],[u,y+s*.046,h-.025],.018,10,.016,.88,true);
        b.box('iron',u,y,h-.071,.092,.047,.018);
      }
    }
  }
}

// A wall grip returns onto each end stanchion and slopes beside the
// steps. Its section, stand-off and bends are inferred from the print.
export function stepGrip({a,b,lo,bottom,rim},flights){
  const level=bottom+ledgeHeight+.058;
  const ends=flights.map(({at,n,sign},i)=>{
    const x=i?b:a,y=lo+.116,z=rim[i];
    const point=(run,h)=>[x+sign*run,y,z+h];
    return [[x-sign*railOverhang,lo-railSetback,z+.281],
      [x-sign*.022,lo+.064,z+.281],point(.025,.264),point(.092,.218),
      point(.145,.151),[at(0,n*.575)[0],y,level+.075],
      [at(0,n*.62)[0],y,level]];
  });
  return ends[0].concat(ends[1].reverse());
}
function poolRails(b,m,q){
  b=reviewPart(b,'support posts');
  const {a,lo}=q,lines=poolRailLines(q),posts=poolPosts(q);
  for(const {x,y,radius} of posts){
    const p=h=>[x,y,height(m,'F',x,y)+h],top=height(m,'E',x,y)-.20;
    b.rod('paint',p(.004),[x,y,top],radius,16,radius,1,false,true);
    b.rod('iron',p(.002),p(.042),.063,16,.057,.78,true);
    b.rod('white',[x,y,top-.081],[x,y,top+.025],.059,16,.076,.93,true);
    // The dark band continues across the pillar. Seat the two
    // timber ends in a collar instead of projecting a lateral spur.
    b.rod('dark',p(railHeight-railRadius),p(railHeight+railRadius),radius+.006,20,radius+.006,1,true,true);
  }
  b=reviewPart(b,'railings');
  for(const y of Object.values(lines)){
    const point=(x,h)=>[x,y,height(m,'F',x,y)+h];
    const xs=Array.from({length:bayCount+1},(_,i)=>a-railOverhang+postSpacing(q)*i);
    for(const [i,x] of xs.entries()){
      if(i%2)continue;
      const endPost=i===0||i===bayCount;
      b.rod('white',point(x,.016),point(x,endPost?railHeight-.08:railHeight),.014,12,.014,1,false,true);
      b.rod('iron',point(x,.006),point(x,.032),.034,12,.029,.85,true);
      b.rod('paint',point(x,.032),point(x,.082),.023,12,.014);
      for(const h of [.31,.615])b.rod('paint',point(x,h-.019),point(x,h+.019),.022,10,.022,.88,true);
      if(!endPost)b.rod('iron',point(x,railHeight-.053),point(x,railHeight-.016),.016,10,.03);
      if(endPost){
        const s=i===0?1:-1;
        const elbow=Array.from({length:10},(_,i)=>{
          const t=i*Math.PI/18;
          return point(x+s*.08*(1-Math.cos(t)),railHeight-.08+.08*Math.sin(t));
        });
        roundRail(b,'iron',elbow,.024);
        // The dark return beside the flight in 0280 continues down
        // from the elbow. Sleeve the post through the handover to china.
        if(y<lo){
          b.rod('iron',point(x,.281),point(x,railHeight-.08),.024,12,.024,1,true,true);
          b.rod('brass',point(x,.258),point(x,.308),.032,12,.032,.8,true);
        }
        b.rod('brass',point(x+s*.074,railHeight),point(x+s*.109,railHeight),.041,12,.041,.82,true);
      }
    }
    for(const h of [.31,.615,railHeight]){
      const wood=h===railHeight,key=wood?'dark':'white',radius=wood?railRadius:.01;
      // Stop each span inside the socket. Keep the thin intermediate
      // posts on the same axis as the top and both lower rails.
      let span=[point(xs[0]+(wood?.091:0),h)];
      for(let i=1;i<bayCount;i++){
        if(i%2===0){span.push(point(xs[i],h));continue;}
        if(y!==lines.boxes)continue;
        const post=posts[(i-1)/2],inset=post.radius-(wood?.006:.002);
        span.push(point(post.x-inset,h));
        roundRail(b,key,span,radius);
        span=[point(post.x+inset,h)];
      }
      span.push(point(xs.at(-1)-(wood?.091:0),h));
      roundRail(b,key,span,radius);
    }
  }
}

export function drawPool(b,m,d){
  b=reviewPart(b,'tank lining');
  const q=m.baths.pool,{a,b:end,lo,hi,outline,bottom,line}=q;
  const base=outline.map(([x,y])=>[x,y,bottom]);
  const rim=outline.map(([x,y],i)=>[x,y,q.rim[i]]);
  if(d==='G'){
    // Give adjoining plates one common arris. Carry the bottom plate
    // out to that same footprint, with a bed under the tile surface.
    const outside=([x,y,z])=>[x+.054*Math.sign(x-q.x),y+.054*Math.sign(y-q.y),z];
    const bed=base.map(outside),top=rim.map(outside);
    b.prism('steel',bed.map(p=>raise(p,-.09)),.08);
    for(let i=0;i<4;i++){
      const j=(i+1)%4;
      b.face('steel',[raise(bed[i],-.01),raise(bed[j],-.01),top[j],top[i]]);
      b.face('ceramic',[raise(base[i],-.01),raise(base[j],-.01),base[j],base[i]]);
    }
    for(let i=0;i<=10;i++){
      const x=a+(end-a)*i/10;
      const z=height(m,'G',x,q.y);
      b.box('gunmetal',x,q.y,z,.081,q.width+.122,bottom-z-.09);
    }
    return;
  }
  const gy=hi-.304*q.width,gx=end-.145,h=q.rim[1];
  const wet=outline.map(([x,y])=>[x,y,line]);
  const flights=poolFlights(q),light=treadLight(flights,q);
  tiledPanel(b,'underTile',base,[0,0,1],light);
  // The tile bond continues around the trough. Use the masonry
  // ledge as the break in the finish, independent of the water state.
  for(let i=0;i<4;i++){
    const j=(i+1)%4;
    const at=(k,h)=>raise(base[k],h),ledge=ledgeHeight;
    const row=(a,c)=>[at(i,a),at(j,a),at(j,c),at(i,c)];
    const normal=[[0,1,0],[-1,0,0],[0,-1,0],[1,0,0]][i];
    const tile=(k,p,l,h=l)=>tiledPanel(b,k,p,normal,light,l,h);
    tile('tankSide',row(0,.138),.54,.9);
    tile('tankSide',row(.138,ledge-.114),.9);
    tile('tankSide',row(ledge-.114,ledge),.9,.57);
    tile('ceramic',[at(i,ledge),at(j,ledge),raise(rim[j],-.17),raise(rim[i],-.17)],.78,.96);
    tile('ceramic',[raise(rim[i],-.17),raise(rim[j],-.17),rim[j],rim[i]],.96,.39);
  }
  b.face('bathWater',wet);
  b=reviewPart(b,'coping and trough');
  for(let j=0;j<4;j++){
    const u=rim[j],v=rim[(j+1)%4];
    b.beam('dark',u,v,.112,.122);
    // Thin rounded nosing above the edge of the lining.
    b.rod('dark',raise(u,.059),raise(v,.059),.031,12,.031,.88,true,true);
    b.beam('walnut',raise(u,-.098),raise(v,-.098),.116,.079,.68);
    b.beam('iron',raise(u,-.146),raise(v,-.146),.122,.017);
    b.beam('walnut',raise(u,.059),raise(v,.059),.119,.018,.66);
    // The submerged trough is horizontal. It and the dark border
    // across the bottom are visible under the full bath, too.
    const lip=p=>[p[0],p[1],bottom+ledgeHeight];
    const start=lip(u),finish=lip(v);
    const cheek=lo+centre+treadWidth/2+.021;
    if(j===1)start[1]=cheek;
    if(j===3)finish[1]=cheek;
    if(j===0){
      // Stop at the actual stepped face at trough height, not a
      // fraction of the stair run that changes with the depth.
      const {at,n}=flights[1],going=end-at(0,1)[0];
      let last=1;
      while(last<n-1&&at(0,last+1)[2]-.075>start[2])last++;
      finish[0]=at(0,last)[0]-going/2+.004;
    }
    b.beam('stripe',start,finish,.099,.114);
    b.beam('dark',raise(start,.038),raise(finish,.038),.109,.042);
    if(j!==0){
      const offset=[[0,0],[-1,0],[0,-1],[1,0]][j];
      const grip=p=>[p[0]+offset[0]*.103,p[1]+offset[1]*.103,p[2]+.049];
      if(j===1||j===3){
        // Return the end grips into the tile, just clear of the
        // long grip and the stair cheek.
        const outward=j===1?1:-1;
        start[1]+=outward*.17;
        finish[1]-=outward*.17;
      }
      const line=[grip(start),grip(finish)];
      if(j!==2){
        line.unshift([start[0],start[1],line[0][2]]);
        line.push([finish[0],finish[1],line[1][2]]);
      }
      if(j===1){
        const left=grip([end,gy-.108,lip(u)[2]]),right=grip([end,gy+.108,lip(u)[2]]);
        roundRail(b,'china',[line[0],line[1],left,[end,left[1],left[2]]],.02);
        roundRail(b,'china',[[end,right[1],right[2]],right,line[2],line[3]],.02);
      }else roundRail(b,'china',line,.02);
      const count=Math.ceil(Math.hypot(start[0]-finish[0],start[1]-finish[1])/1.16);
      for(let k=0;k<count;k++){
        const p=start.map((x,i)=>x+(finish[i]-x)*(k+.5)/count);
        b.rod('brass',p,grip(p),.014,8,.018);
      }
    }
    const inset=j%2===0?.112:0;
    const edge=([x,y,z])=>[x-Math.sign(x-q.x)*inset,y,z+.0035];
    b.beam('stripe',edge(base[j]),edge(base[(j+1)%4]),.224,.007,.52);
  }
  for(let i=1;i<4;i++){
    const y=hi-i*q.width/4;
    b.beam('stripe',[a+.112,y,bottom+.00175],[end-.112,y,bottom+.00175],.078,.0035,.71);
  }
  b=reviewPart(b,'depth gauge');
  // The gauge is on the forward wall. Keep its face clear of the
  // trough and coping. The upper grip is offset to starboard of it.
  for(const z of [bottom+.093,h-.211])b.box('iron',gx+.091,gy,z,.117,.11,.036);
  b.box('white',gx+.026,gy,bottom,.052,.158,h-bottom);
  b.face('depthBoard',[[gx-.001,gy+.079,bottom],[gx-.001,gy-.079,bottom],
    [gx-.001,gy-.079,h],[gx-.001,gy+.079,h]],1,[[0,0],[1,0],[1,1],[0,1]]);
  for(const s of [-1,1])b.box('cream',gx+.012,gy+s*.084,bottom,.028,.011,h-bottom,.68);
  b=reviewPart(b,'hand grips');
  const z=h-.253;
  for(const j of [-1,1]){
    const y=q.y+.481*j;
    b.rod('iron',[end,y,z],[end-.128,y,z],.026);
    b.rod('brass',[end-.067,y,z],[end-.092,y,z],.049,12,.035,.81,true);
    b.rod('iron',[end-.128,y-.017,z],[end-.128,y+.017,z],.054,12,.054,1,true);
  }
  b.rod('dark',[end-.128,q.y-.548,z],[end-.128,q.y+.548,z],.043,14,.043,1,true,true);
  for(const j of [-1,1])b.rod('brass',[end-.128,q.y+.534*j,z],[end-.128,q.y+.553*j,z],.044,12,.037,.81,true);
  const grip=stepGrip(q,flights);
  roundRail(b,'china',grip,.026);
  for(const p of [grip[4],grip[6],grip.at(-5),grip.at(-7)]){
    // The first lug is above the wall. Seat it on the rounded coping.
    const anchor=Math.min(p[2],height(m,'F',p[0],lo)+.059);
    b.rod('brass',[p[0],lo,anchor],p,.016,10,.021);
  }
  for(let i=1;i<6;i++){
    const x=grip[6][0]+(grip[7][0]-grip[6][0])*i/6,z=grip[6][2];
    b.rod('brass',[x,lo,z],[x,lo+.116,z],.016,10,.021);
  }
  poolRails(b,m,q);
  poolStairs(b,flights);
}
