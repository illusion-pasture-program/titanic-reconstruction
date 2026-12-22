import {deckFan} from './deckFans.js';

// Removable slatted footrest folded against the steamer chair. Both
// the rest and back tip away from the walking line towards the rail.
export function deckSeat(b,kind){
  if(kind==='deckFan'){
    deckFan(b);
  }else if(kind==='boatWinch'){
    boatWinch(b);
  }else if(kind==='stowedChair'){
    const line=(key,x,y,z,v,h,w,d=w)=>b.beam(key,[x,y,z],[x,v,h],w,d);
    const bar=(wood,y,z,w,d,h)=>b.box(wood,0,y,z,w,d,h);
    for(const s of [-1,1]){
      line('walnut',s*.219,.104,.027,-.312,1.048,.041,.052);
      line('walnut',s*.22,-.206,.037,.096,.574,.041,.049);
      line('mahogany',s*.219,.071,.556,.306,.009,.036,.043);
      line('walnut',s*.248,-.102,.49,.141,.041,.026,.038);
      line('walnut',s*.244,-.203,.66,.144,.626,.063,.039);
      line('walnut',s*.244,.144,.626,.204,.608,.06,.034);
      for(const [y,z] of [[.081,.538],[-.026,.331],[-.209,.654]]){
        b.rod('brass',[s*.2,y,z],[s*.274,y,z],.017,8,.014,1,true);
      }
    }
    bar('walnut',-.306,1.004,.474,.051,.059);
    bar('mahogany',-.112,.509,.464,.038,.048);
    bar('dark',.033,.182,.447,.04,.046);
    bar('walnut',.093,.514,.468,.051,.038);
    bar('walnut',.312,.006,.472,.052,.042);
    for(let j=-3;j<=3;j++){
      line('walnut',j*.056,-.108,.527,-.301,1.016,.045,.017);
      line('walnut',j*.056,.034,.19,-.1,.511,.044,.017);
      line('mahogany',j*.056,.093,.519,.308,.035,.04,.019);
    }
  }else if(kind==='deckSettee'){
    // Longitudinal boards and three curved cast ends. st0401 shows
    // the scrolls on the outer arm and the reverse of another seat.
    const board=(y,z,w,h)=>b.box('walnut',0,y,z,2.346,w,h);
    for(let i=0;i<7;i++)board(-.153+.072*i,.394+.026*((i-3)/3)**2,.064,.032);
    for(let i=0;i<7;i++)board(-.168-.02*i,.452+i*.072,.034,.053);
    const spiral=(x,y,z,r,s,a)=>{
      const at=j=>{
        const k=j/26,t=a+5.14*k;
        return [x,y+Math.cos(t)*r*(1-k*.78),z+s*Math.sin(t)*r*(1-k*.78)];
      };
      for(let j=0;j<26;j++)b.rod('iron',at(j),at(j+1),.013,6);
      b.rod('iron',at(26),[x+.007,...at(26).slice(1)],.023,9,.023,1,true);
    };
    for(const x of [-1.182,0,1.182]){
      const rail=(y,z,u,v,r=.024)=>b.rod('iron',[x,y,z],[x,u,v],r,8,r,1,true);
      rail(-.19,.362,.284,.389);
      rail(-.156,.358,-.269,.943);
      for(const i of [-1,1]){
        const y=.048+i*.224;
        rail(y,.024,y-.103*i,.374);
        rail(y-.06,.02,y+.018,.02,.02);
        rail(.036,.371,y-.034*i,.148,.014);
      }
      if(!x)continue;
      rail(-.226,.715,.157,.673,.017);
      rail(-.19,.554,.077,.655,.014);
      rail(.156,.405,.167,.67,.016);
      spiral(x,.156,.582,.09,1,Math.PI/2);
      spiral(x,-.043,.605,.062,-1,-Math.PI/2);
    }
  }else return false;
  return true;
}

// The outer end is a concave warping drum, not a black window.
// Fig. 130 is the larger cargo machine and supplies construction
// detail only. st0397 and st0400 set the silhouette here.
function boatWinch(b){
  const y=.471,z=.797;
  b.box('iron',0,0,.004,.892,1.797,.109);
  b.box('gunmetal',0,0,.113,.75,1.734,.092);
  b.box('iron',0,y,.201,.466,.673,.542);
  b.box('steel',0,y,.223,.527,.708,.064);
  const hub=(x,u,r,r2=r,k='iron',cap=true)=>b.rod(k,[x,y,z],[u,y,z],r,56,r2,1,cap,true);
  hub(-.127,.127,.401,.401,'gunmetal');
  hub(-.146,.146,.356);
  for(const s of [-1,1]){
    const step=(a,c,r,v,k='iron')=>hub(s*a,s*c,r,v,k,false);
    step(.138,.237,.294,.174);step(.237,.394,.174,.169,'steel');
    step(.394,.538,.169,.282);step(.538,.57,.282,.284,'gunmetal');
    step(.57,.57,.284,.249,'gunmetal');step(.57,.399,.249,.149);
    hub(s*.371,s*.404,.152,.151,'black');
    hub(s*.397,s*.55,.062,.05,'steel');
    for(const side of [-1,1])for(const dz of [-1,1])
      b.beam('gunmetal',[s*.53,y,z],[s*.529,y+side*.162,z+dz*.162],.026,.031);
    for(const i of [-1,0,1])b.rod('steel',[s*.386,i*.81,.105],[s*.386,i*.81,.142],.028,6,.026,1,true);
    b.rod('iron',[s*.253,.155,.398],[s*.253,-.147,.632],.042,9);
    b.rod('gunmetal',[s*.258,-.051,.24],[s*.258,-.051,.704],.018,7);
    b.rod('steel',[s*.258,-.051,.271],[s*.258,-.051,.511],.043,8,.039,1,true);
  }
  b.box('gunmetal',0,-.437,.204,.489,.628,.695);
  b.box('iron',0,-.471,.799,.542,.706,.167);
  b.rod('iron',[0,-.76,.581],[0,.246,.581],.265,48,.24,1,true,true);
  b.rod('steel',[0,-.763,.581],[0,-.805,.581],.124,32,.09,1,true,true);
  b.rod('iron',[-.274,-.499,.311],[-.369,-.559,1.062],.021,8);
  b.rod('dark',[-.369,-.559,1.062],[-.399,-.593,1.211],.032,8,.036,1,true);
  b.box('steel',-.36,-.331,.276,.116,.244,.037);
}
