import {arrangement} from './arrangement.js';

// Symbol centres at half the 3000 px printed figure width. Each row
// describes a visible grouping. Preserve offsets and asymmetry. PX grows
// forward, PY grows to starboard. The walls come from the Titanic plan.
const each=(f,list)=>{for(const row of list)f(...row);};
const fan=(f,list,kind='saloon')=>each((x,y,dx,dy)=>f(kind,x,y,Math.atan2(x-dx,y-dy)*2/Math.PI),list);
const four=(put,x,y,diagonal=false,k='saloon',pitch=31)=>{
  put('cards',x,y,diagonal?.5:0);
  for(let j=0;j<4;j++){
    const q=j+(diagonal?.5:0);
    put(k,x+pitch*Math.sin(Math.PI*q/2),y+pitch*Math.cos(Math.PI*q/2),q);
  }
};
const sofa=(f,x,y,t)=>f('sofa',x,y,t,.24);

function lounge(r){
  const at=arrangement(r,'Shipbuilder 1911 · Fig. 80',[216,951,423,41.25]);
  at('hearth',935,422,1,.25);
  for(const y of [359,423,487])at('books',435,y,3,.29);
  for(const s of [1,-1]){
    const put=(k,x,y,t=0,l)=>at(k,x,s>0?y:846-y,s>0?t:2-t,l);
    sofa(put,238,125,3);
    put('low',270,125,1);
    put('saloon',300,101,1);
    put('saloon',300,150,1);
    for(const x of [354,555,611,812]){
      const sign=x===354||x===611?1:-1;
      sofa(put,x,125,sign===1?3:1);
      put('low',x+sign*32,125,1);
    }
    for(const x of [448,711]){
      put('cards',x,54);
      for(const i of [-1,1]){
        put('saloon',x+i*35,55,i);
        put('saloon',x+i*79,74,i>0?1.55:2.45,.32);
        put('saloon',x+i*28,150,i>0?.53:-.53);
      }
    }
    put('oval',451,180);
    fan(put,[[416,202,451,180],[455,218,451,180],[492,202,451,180]]);
    put('low',713,178);
    sofa(put,713,209,0);
    put('saloon',655,199,-.36);put('saloon',776,199,.36);
    four(put,899,126,true);
    four(put,544,299,true);
    four(put,715,299);
    sofa(put,867,348,1.32);
    fan(put,[[814,325,867,348],[929,342,867,348],[620,321,714,423]]);
  }
  sofa(at,932,241,1);at('low',899,246,1);at('saloon',864,246,3);
  for(const x of [552,713])at('oval',x,421,1);
  fan(at,[[682,385,713,421],[740,385,713,421],[759,421,713,421],[692,462,713,421],[741,457,713,421]]);
}

function reading(r){
  const f=arrangement(r,'Shipbuilder 1911 · Fig. 80',[951,1477,423,41.25]);
  f('hearth',966,294,3,.245);
  sofa(f,982,182,3);sofa(f,1129,524,0);sofa(f,999,510,-.42);
  sofa(f,1254,454,1);sofa(f,1255,334,1);
  f('tea',1027,492);
  fan(f,[[1016,460,1027,492],[1055,503,1027,492],[990,383,1132,440],[1253,394,1132,440]],'cane');
  for(const x of [1061,1163])for(const y of [270,301,334])f('cane',x,y,x>1100?1:3);
  four(f,1130,439,false,'cane');
  four(f,1130,187,false,'cane');
  for(const [x,y,turn] of [[1130,60,2],[1386,90,2],[1386,277,0],[1453,183,1]]){
    f('writing',x,y,turn,.24);
    for(const s of [-1,1])f('cane',x+(turn===1?0:s*44),y+(turn===1?s*44:0),turn);
  }
  for(const [x,y,s] of [[1042,112,-1],[1215,107,1]]){
    f('tea',x,y);
    fan(f,[[x+34*s,y-16,x,y],[x,y-31,x,y],[x-19*s,y+24,x,y]]);
  }
  four(f,1372,190,true,'cane');
  for(const x of [974,1282])f('plant',x,86,0,.27);
}

function smoke(r){
  const f=arrangement(r,'Shipbuilder 1911 · Fig. 83',[355,1111,429,38.48]);
  f('hearth',427,429,3,.25);
  f('low',565,429,1);
  sofa(f,745,432,1);
  for(const s of [1,-1]){
    const put=(k,x,y,t=0,l)=>f(k,x,s>0?y:858-y,s>0?t:2-t,l);
    sofa(put,618,391,-.73);
    put('saloon',744,334,1);put('saloon',744,373,1);
    for(const x of [550,929]){
      sofa(put,x,87,2);put('low',x,116);
      put('saloon',x-54,87,2);put('saloon',x+54,87,2);
    }
    for(const [x,y] of [[457,113],[644,111],[834,111],[1020,109],[421,132],[678,130],[1060,126]])
      put('saloon',x,y,x<550||x>780&&x<940?2.44:1.55);
    for(const [x,y,t] of [[709,155,1],[754,155,3]]){
      put('low',x,y,t);
      for(const dy of [-32,32])put('saloon',x,y+dy,t);
    }
    for(const [x,y,diag] of [[531,181,true],[635,181,true],[516,301,false],[651,301,false]])
      four(put,x,y,diag,'saloon',29);
    put('tea',867,175);
    fan(put,[[839,157,867,175],[848,199,867,175]]);
    sofa(put,976,213,.47);put('low',951,193,.47);put('saloon',933,178,-1.51);
    sofa(put,1089,183,1);put('low',1062,183,1);put('saloon',1089,129,1.64);
  }
  sofa(f,379,654,3);f('low',410,654,1);f('saloon',442,654,1);
  f('saloon',425,613,2.18);f('saloon',435,697,-.16);
}
function palm(r,s){
  const f=arrangement(r,'Shipbuilder 1911 · Fig. 83',[17,355,429,38.48]);
  const put=(k,x,y,t=0,l)=>f(({tea:'palmTea',cane:'palmChair',sofa:'palmSofa'})[k]??k,
    x,s>0?y:858-y,s>0?t:2-t,l);
  const set=(x,y,diag=false)=>{
    put('tea',x,y);
    for(let j=0;j<4;j++){
      const t=j+(diag?.5:0);
      put('cane',x+28*Math.sin(t*Math.PI/2),y+28*Math.cos(t*Math.PI/2),t);
    }
  };
  // Reserve the recessed window lining, sill and climbing stems behind
  // the cane backs, including the two diagonal returns of the bay.
  sofa(put,184,48,2);put('tea',184,75);
  for(const [x,y] of [[126,50],[245,50],[96,75],[273,74]])put('cane',x,y,x<184?2.47:1.53);
  for(const [x,y] of [[32,85],[32,293],[333,85],[333,279]])put('plant',x,y,0,.275);
  for(const x of [119,218]){
    put('tea',x,285);
    for(const i of [-1,1])put('cane',x+29*i,285,i);
    put('cane',x,258,2);
  }
  set(130,143,true);set(222,143,true);
  if(s>0){
    sofa(put,333,159,1);put('tea',306,159,1);
    put('cane',288,133,2.71);put('cane',288,181,3.26);
  }else{
    set(188,224);
    for(const y of [105,213]){
      put('tea',329,y);put('cane',301,y,3);
      for(const i of [-1,1])put('cane',329,y+i*28,i<0?2:0);
    }
  }
}
export function promenadeFurniture(plan){
  const room=k=>plan.ids.get('a-'+k);
  lounge(room('lounge'));reading(room('reading'));smoke(room('smoke'));
  palm(room('palm-port'),1);palm(room('palm-starboard'),-1);
  // White Star first-class foldout, A. Measurements on sheet 2,
  // crop starting at 3070,679 viewed at 2.72x. The seats on the
  // aft wall leave a clear opening to the starboard corridor.
  const r=room('entrance'),put=arrangement(r,'White Star Line · sheet 2, A entrance',[51,551,496,428/r.hi]);
  for(const [k,x,y] of [['saloon',82,396],['sofa',82,503],['saloon',82,603],['sofa',83,220],
    ['sofa',172,125],['sofa',182,873]])put(k,x,y,3,y===220?.374:.19);
  for(const [x,y] of [[518,151],[523,843]])put('sofa',x,y,1);
  for(const [x,y] of [[361,103],[441,103],[363,882],[444,882]])put('saloon',x,y,y<496?2:0);
}
