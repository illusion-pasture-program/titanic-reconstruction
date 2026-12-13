import {arrangement} from './arrangement.js';

// Positions are inferred within the room from the patterns shown in
// the photographs. Dimensions remain in metres for every prototype.
export function design(r,source){
  const accept=arrangement(r,source,[0,r.w,0,1],r.lo);
  return (kind,x,y,turn=0,limit=.139)=>{
    accept(kind,x,-y,turn,limit);
    const mark=r.arrangement.at(-1);
    mark.inferred=true;mark.point=null;
  };
}

function library(r){
  const put=design(r,'The Shipbuilder 1911 · Figs. 115 and 116');
  const sides=[1,-1],cy=r.h/2;
  const group=(x,y,k,n=4,t=0)=>{
    put(k,x,y);
    for(let j=0;j<n;j++){
      const turn=t+j*4/n,a=turn*Math.PI/2,dist=k==='round'?1.002:.793;
      put('rose',x+dist*Math.sin(a),y-dist*Math.cos(a),turn,.186);
    }
  };
  for(const sign of sides){
    const y=cy+sign*3.062;
    for(const x of [.298,.609,.842])put('pier',x*r.w,y,0,0);
    put('books',r.ring[5][0]-r.a-.319,cy+.781*sign,1);
    put('books',r.ring[5][0]-r.a-.319,cy+2.347*sign,1);
    for(const [j,x] of [.136,.368,.608,.844].entries()){
      group(x*r.w,cy+sign*(j===0?5.342:6.547),'cards',4,.5);
    }
    for(const x of [.279,.539,.777])group(x*r.w,cy+sign*1.742,'tea',4,.5);
    for(const x of [.465,.758])group(x*r.w,cy+sign*3.989,'cards',3,sign>0?0:2);
    put('writing',r.w-.481,cy+sign*6.254,1);
  }
}

function third(r,s){
  const put=design(r,'The Shipbuilder 1911 · Fig. 119 and description of smoking room');
  const y=v=>s>0?v:r.h-v;
  for(const f of [.253,.737]){
    put('pier',f*r.w,y(6.868),0,0);
    for(const v of [6.37,7.364])for(const u of [-1.039,1.039])
      put('settle',f*r.w+u,y(v),v>6.9?s<0?2:0:s<0?0:2,.19);
    for(const v of [4.995,8.754]){
      for(const u of [-.889,.89]){
        const x=f*r.w+u;
        put('cards',x,y(v));
        for(const k of [-1,1])put('cane',x+.628*k,y(v),k);
      }
    }
  }
  for(const x of [1.914,4.78]){
    put('settle',x,y(.594),s===1?0:2);
    put('cards',x,y(1.717));
    for(const k of [-1,1])put('cane',x+.709*k,y(1.717),k);
  }
}
function mess(r,s){
  const put=design(r,'Inferred crew dining · benches and tables');
  const y=n=>s===1?n:r.h-n;
  if(s<0){
    for(const x of [1.497,4.262])put('mess',x,y(5.279));
    for(const x of [6.643,8.818,11.153,13.417])put('mess',x,y(3.452-.207*Math.max(0,x-10)),1);
    put('cabinet',.584,y(4.103),0);
  }else{
    for(const x of [1.104,3.386,5.792])put('mess',x,y(2.819),1);
    put('cabinet',r.w-.375,y(2.104),1);
  }
}
export function endFurniture(p){
  library(p.ids.get('c-library'));
  third(p.ids.get('c-3general'),-1);
  third(p.ids.get('c-3smoke'),1);
  mess(p.ids.get('c-firemen'),-1);
  mess(p.ids.get('c-seamen'),1);
  const r=p.ids.get('c-crew-galley'),put=design(r,'Galley allowances · equipment types inferred');
  for(const x of [.85,2.29,3.71,5.075])put('pantry',x,r.h-.629-.133*x,2);
  put('staffTable',3.056,4.19);
  put('wash',r.w-.409,2.179,1);
  put('cabinet',.546,4.193,3);
  put('shelves',3.125,1.534,3);
}
