import {along} from './batch.js';
import {height} from './structure.js';

// A separate upper vent and the catch under the bottom rail appear
// in both sets of portraits (st0286–287 and 403–404). The rack below
// the main light is not a second opening through the bulkhead.
export function officerLight(b,p,o){
  const {sill:z,height:h,ventOpen}=o;
  const s=Math.sign(o.k);
  const at=(t,u,d=0)=>{
    const [x,y,base]=along(...p,t);
    return [x,y+s*d,base+u];
  };
  const rail=z+h*.716,top=z+h;
  for(const t of [0,1]){
    b.beam('dark',at(t,z-.021),at(t,top+.022),.055,.132);
    b.beam('walnut',at(t,z,.072),at(t,rail,.072),.039,.039);
    for(const u of [z+.086,rail-.13]){
      b.rod('iron',at(t,u,.092),at(t,u+.082,.092),.015,10);
      b.rod('brass',at(t,u+.067,.094),at(t,u+.069,.094),.016,10);
    }
  }
  for(const u of [z,rail,top])b.beam('dark',at(0,u),at(1,u),.145,.054);
  b.beam('dark',at(0,z+.051,.068),at(1,z+.051,.068),.041,.035);
  const d=ventOpen?.158:.078;
  for(const t of [.016,.984])b.beam('dark',at(t,top,.073),at(t,rail+.01,d),.038,.041);
  b.beam('dark',at(0,rail+.01,d),at(1,rail+.01,d),.041,.043);
  b.face('screenGlass',[at(0,rail+.01,d),at(1,rail+.01,d),at(1,top,.073),at(0,top,.073)]);
  b.rod('iron',at(.5,z-.017,.011),at(.5,z-.017,.067),.068,16,.064,1,true);
  b.rod('brass',at(.5,z-.021,.071),at(.5,z-.021,.102),.016,10,.022,1,true);
}

// Inner door opens into the passage. In the photograph the shadow of
// the folded outer leaf falls across the low fitting beyond its hinge.
export function folded(o){
  const y=o.k+Math.sign(o.k)*.138;
  return [[o.end-.05,y],[o.end+o.width-.148,y]];
}
export function weatherLeaf(b,p,o){
  const [a,c]=folded(o),s=Math.sign(o.k);
  const width=c[0]-a[0],base=p[1][2]+.158,h=o.height-.189;
  const at=(t,u,d=0)=>[a[0]+width*t,a[1]+s*d,base+u];
  const box=(x,z,w,v,d=.047)=>b.box('white',...at(x,z),width*w,d,v);
  const y=h-.427,half=.225;
  box(.5,0,1,.13);box(.5,h-.09,1,.09);
  for(const t of [.06,.94])box(t,.13,.12,h-.22);
  box(.5,.681,.76,.155);box(.5,.13,.76,.551,.023);
  box(.5,.836,.76,y-half-.836,.023);
  box(.5,y+half,.76,h-.09-y-half,.023);
  const margin=.38-half/width;
  for(const t of [.12+margin/2,.88-margin/2])box(t,y-half,margin,2*half,.023);
  // True light through the panel. Both faces share a circular reveal.
  for(let j=0;j<40;j++){
    const ring=(i,r,v)=>{
      const u=Math.cos(i*Math.PI/20),k=Math.sin(i*Math.PI/20);
      r??=half/Math.max(Math.abs(u),Math.abs(k));
      return at(.5+r*u/width,y+k*r,v);
    };
    for(const f of [-1,1]){
      const v=f*.0115;
      b.face('white',[ring(j,null,v),ring(j+1,null,v),ring(j+1,.184,v),ring(j,.184,v)]);
      b.face('iron',[ring(j,.184,v),ring(j+1,.184,v),ring(j+1,.169,v*1.55),ring(j,.169,v*1.55)]);
    }
    b.face('brass',[ring(j,.169,-.018),ring(j+1,.169,-.018),ring(j+1,.169,.018),ring(j,.169,.018)]);
    b.face('glass',[at(.5,y),ring(j,.169,0),ring(j+1,.169,0)]);
  }
  // The weather leaf stands off the wall when folded back. Cranked
  // straps bridge the offset between the jamb, pintle and hinge stile.
  for(const z of [.13,h*.49,h-.24]){
    b.rod('brass',at(0,z,-.054),at(0,z+.097,-.054),.018,16,.018,1,true,true);
    b.beam('paint',at(0,z+.021,-.142),at(0,z+.021,-.054),.045,.038);
    b.beam('brass',at(0,z+.067,-.054),at(.115,z+.067,-.021),.015,.041);
  }
  // A retaining hook on the free edge, inferred from the secured pose.
  b.rod('iron',at(.935,.923,-.139),at(.935,.923,-.021),.012,8);
  for(const [lo,hi,r,t] of [[.0235,.062,.021,.016],[.062,.08,.031,.036],[.08,.107,.036,.021]])
    b.rod('brass',at(.93,.768,lo),at(.93,.768,hi),r,14,t,1,true,true);
}

export function officerFronts(b,m,plan){
  const {roof,exits}=plan.quarters;
  for(const door of exits){
    const {k}=door,s=Math.sign(k);
    const at=(x,h,d=0)=>[x,k+s*d,height(m,'boat',x,k)+h];
    const lights=plan.openings.filter(t=>t.officerLight&&t.k===k).sort((a,b)=>a.centre-b.centre);
    const fore=lights.filter(t=>t.centre>door.end);
    for(const t of lights){
      b.rod('brass',at(t.start,1.544,.074),at(t.start,1.544,.108),.012,8);
      b.rod('brass',at(t.start,1.524,.109),at(t.start,1.576,.109),.009,8);
      const x=t.centre-.42;
      b.rod('iron',at(x,1.558,.001),at(x,1.558,.051),.017,9);
      b.rod('iron',at(x,1.558,.05),at(x,1.579,.075),.018,9);
    }
    const join=(i,j)=>.5*(fore[i].centre+fore[j].centre);
    // Two strake laps, two hooded lights and the line of low round
    // fittings. Colour and diameter of the latter are approximations.
    for(const [l,r] of [[roof.a,door.start],[door.end,roof.b]]){
      for(const h of [.329,.974])b.beam('white',at(l,h,.009),at(r,h,.009),.021,.022);
    }
    b.beam('white',at(roof.a,roof.rise-.041,.034),at(roof.b,roof.rise-.041,.034),.129,.081);
    const small=s<0?[door.end+.375,fore[2].end+.519,join(3,4),fore[5].centre-.361]:
      [door.end+.375,join(1,2),join(4,5),join(7,8)];
    for(const x of small){
      const barrel=(a,c,r,t,key)=>b.rod(key,at(x,.174,a),at(x,.174,c),r,32,t,1,true,true);
      barrel(0,.027,.159,.159,'paint');
      barrel(.027,.078,.131,.135,'white');
      barrel(.078,.083,.102,.102,'iron');
      b.rod('iron',at(x-.156,.174,.05),at(x+.156,.174,.05),.012,8);
    }
    for(const x of s<0?[join(0,1)+.149,fore[4].start-.231]:[join(0,1),join(6,7)]){
      const lamp=d=>at(x,1.982,d);
      b.rod('iron',lamp(.007),lamp(.08),.12,22,.109,1,true,true);
      b.rod('china',lamp(.078),lamp(.147),.094,22,.082,1,true,true);
      b.rod('brass',lamp(.148),lamp(.16),.09,22,.09,1,true,true);
      b.rod('frosted',lamp(.161),lamp(.182),.076,20,.07,1,true,true);
      const hood=(i,d)=>at(x+.138*Math.cos(i*Math.PI/20),1.982+.138*Math.sin(i*Math.PI/20),d);
      for(let i=0;i<20;i++)b.face('white',[hood(i,.03),hood(i,.232),hood(i+1,.232),hood(i+1,.03)]);
    }
  }
}
