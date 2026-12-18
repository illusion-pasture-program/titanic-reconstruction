import {covers} from './tableService.js';
import {arrangement} from './arrangement.js';
import {box,sides} from './accommodation.js';
import {pitch} from './saloonHalls.js';

// The Shipbuilder, June 1911, p.22, Fig.14, Fig.31 and Plate II.
// The 9 ft pitch is specified. Transverse offsets and phase are fits.
function columns(r,frames,y,limits,omitted=[]){
  (r.girders??=[]).push({y,limits,frames,omitted});
  const put=arrangement(r,'Shipbuilder 1911 p.22 · 9 ft, position inferred',[0,r.w,0,1]);
  for(const s of sides)for(const n of frames){
    put('fluted',n*pitch,s*y,0,0);
    Object.assign(r.arrangement.at(-1),{point:null,inferred:true});
  }
}

// Points in a survey of photo 2 (origin 2150,2350 at .88 px per native
// pixel), checked in photos 4 and 5 and Fig. 76. Longitudinal placement
// uses the room walls or the two actual casing faces as appropriate.
// Small chair symbols are regenerated from the pattern at each table.
const title='White Star Line 1912 · Dining saloon, sheets 2, 4 and 5';
export function firstTables(r){
  const groups=[];
  // Local X coordinates are measured from the after wall.
  const x=u=>(u-116)*r.w/589;
  const [aft,fore]=r.central;
  const middle=u=>aft-r.a+(u-264)*(fore-aft)/321;
  const size=16.84;
  columns(r,[10,13,16,19,22,25,28],3.135,r.central);
  // Fig. 14 places the outer row at about 8.6 m. Do not assume
  // a support through a round table, the centre oval or the foremost
  // four-top. The beam runs on over those unresolved locations.
  columns(r,[1,7,10,13,16,22,25,28,31],8.61,[r.a,r.b],[4,19,34,37]);
  for(const s of sides){
    const place=(kind,u,v,t=0)=>groups.push({kind,u,v,x:x(u),y:s*(290-v)/size,t:s===1||kind==='fiveEnd'?t:2-t});
    for(const u of [135,300,352,483,526,686])place('pair',u,68);
    for(const [k,u,v,t] of [
      ['four',130,93],['five',168,88],['six',216,88],['six',268,88],['four',306,101],
      ['four',333,101],['fiveEnd',359,101],['six',411,82],['fiveEnd',465,101,2],['four',490,101],
      ['four',517,101],['six',555,92],['six',602,92],['five',649,92],['four',695,108]
    ])place(k,u,v,t);
    place('four',130,137);
    groups.at(-1).x=1.395; // Keep the Plate IV pantry doorway clear.
    for(const u of [182,240,582,640])place('ring8',u,139);
    place('oval10',412,139);
    place('four',694,149);
    // Back-to-back tables yield a narrow serving aisle beyond each T.
    for(const [i,center] of [13,25].entries()){
      for(const j of sides){
        const u=(i?503:318)+j*25;
        for(const z of sides){
          const kind=z===1?'pair':'trio';
          groups.push({kind,u,v:z===1?131:147,x:center*pitch+j*1.444,y:s*(8.88+z*.408),t:s===1?2:0});
        }
      }
    }
    for(const [k,u,v] of [
      ['eight',140,186],['four',191,192],['four',221,192],['eight',262,187],
      ['six',316,187],['eight',368,187],['four',412,192],['eight',456,187],
      ['six',508,187],['eight',558,187],['four',601,193],['four',631,193],['eight',681,187]
    ])place(k,u,v);
    for(const [k,u] of [['fourEnd',316],['five',364],['pair',411],['five',458],['five',506],['fourEnd',550]]){
      groups.push({kind:k,u,v:248,x:middle(u),y:s*(k==='pair'?2.335:2.19),t:s===1?2:0});
    }
  }
  for(const [k,u] of [['four',289],['sixSide',339],['oval12',410],['fourCross',481],['sixSide',537]])
    groups.push({kind:k,u,v:290,x:middle(u),y:0,t:0});
  const put=arrangement(r,title,[0,r.w,0,1]);
  const lay=(kind,g,x,y,t,limit,i)=>{
    put(kind,x,-y,t,limit);
    Object.assign(r.arrangement.at(-1),{point:[g.u,g.y<0?580-g.v:g.v],group:i});
  };
  for(const [i,g] of groups.entries()){
    lay(g.kind,g,g.x,g.y,g.t,.326,i);
    const c=Math.cos(Math.PI*g.t/2),s=Math.sin(Math.PI*g.t/2);
    for(const q of covers(g.kind)){
      const u=q.dx+q.nx*.302,v=q.dy+q.ny*.302;
      lay('host',g,g.x+c*u-s*v,g.y+c*v+s*u,g.t+q.turn,.31,i);
    }
  }
  r.seating=groups.map(g=>({...g,count:covers(g.kind).length}));
}

export function firstReception(p,{reception:r,c,elbow}){
  columns(r,[4,7,10,13,16],5.73,[r.a,r.banks[0].shellSpan[1]]);
  const grand=p.hole('grand'),lift=p.hole('bow elevator');
  r.avoid=[box(grand.a-.894,lift.b+.62,-4.29,4.29),box(grand.a-2.58,grand.a,-1.82,1.82)];
  const put=arrangement(r,'White Star Line 1912 · Reception, sheets 2, 4 and 6',[705,705+r.w*277/(c-r.a),290,16.84]);
  for(const s of sides){
    const add=(kind,u,v,t=0,d=.275)=>put(kind,u,s===1?v:580-v,s===1?t:2-t,d);
    for(const [u,v,n,t] of [[780,132,4,.5],[820,84,3,2],[821,118,3,0],[869,86,4,.5],[870,130,4,.5],[914,119,3,0]]){
      add('tea',u,v);
      for(let i=0;i<n;i++){
        const a=t+i*4/n;
        add('carmine',u+13.24*Math.sin(a*Math.PI/2),v+13.24*Math.cos(a*Math.PI/2),a);
      }
    }
    for(const [u,v,t] of [[722,79,2.52],[774,71,2],[717,142,-1],[809,160,-.65],[921,72,2]])
      add('silk',u,v,t);
    for(const [u,v,t] of [[717,107,3],[717,179,3],[718,202,-1],[747,174,0],[779,173,0],[820,174,.56],
      [870,173,0],[955,175,0],[974,123,1],[974,145,1],[944,74,2],[747,73,2]])add('carmine',u,v,t);
    const stroke=add.bind(null,'posy');
    for(const [u,v] of [[747,99],[754,110],[762,99],[907,169],[918,169],[914,182]])stroke(u,v);
    if(s===1)add('silk',965,84,1.5);
    else add('piano',962,84,1.55,.37);
  }
  for(const y of [247,263,315,332])put('carmine',854,y,3,.313);
  put('silk',854,290,3,.34);
  const place=arrangement(r,'White Star Line 1912 · Arches in sheet 6',[0,r.w,0,1]);
  place('silk',elbow-r.a-.482,7.17,1); // The port copy conflicts with the service stair.
  for(let i=-2;i<=2;i++)place(i%2?'silk':'carmine',r.w-.456,i*1.766,1);
}
