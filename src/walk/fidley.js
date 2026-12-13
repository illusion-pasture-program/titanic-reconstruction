// Grating edges stop at the rising ladder. A short handhold projects
// through each return so there is room to step off to the next flight.
export function drawFidleys(b,m,d){
  for(const t of m.fidleys??[]){
    const {door:{x,y,z}}=t;
    if(d==='E'){
      for(const s of [-1,1]){
        const u=x+s*.348;
        // The raked casing clips the aft jamb on the first uptake.
        const top=t.room===5&&s<0?1.646:1.917;
        b.box('steel',u,y+.018,z,.056,.105,top);
        for(let i=1;i<=8;i++)b.rod('iron',[u,y+.069,z+top*i/9],[u,y+.082,z+top*i/9],.014,7);
        if(s<0&&top<1.9)b.beam('steel',[u,y+.02,z+top],[x-.089,y+.02,z+1.917],.07,.052);
      }
      const a=t.room===5?x+.132:x;
      b.box('steel',a,y+.018,z+1.912,t.room===5?.495:.767,.105,.056);
      b.box('gunmetal',x,y+.011,z,.679,.116,.033);
      b.rod('brass',[a,y+.03,z+2.115],[a,y+.138,z+2.115],.079,12);
      b.rod('light',[a,y+.137,z+2.115],[a,y+.207,z+2.115],.064,12,.038);
    }
    for(const f of t.floors){
      if(f.d!==d)continue;
      const {a,b:u,lo,hi,z}=f;
      for(const v of [lo,hi-.021])b.box('steel',(a+u)/2,v,z-.058,u-a,.042,.058);
      for(const v of [a,u])b.box('gunmetal',v,(lo+hi)/2,z-.052,.029,hi-lo,.047);
      const count=Math.ceil((u-a)/.052);
      for(let j=1;j<count;j++)b.box('steel',a+(u-a)*j/count,(lo+hi)/2,z-.027,.014,hi-lo,.026);
      for(let j=1;j<=7;j++)b.box('iron',(a+u)/2,lo+j*(hi-lo)/8,z-.041,u-a,.012,.023);
    }
    for(const r of t.runs.filter(r=>r.d===d)){
      for(const sign of [-1,1]){
        const u=r.x+.231*sign;
        b.rod('steel',[u,r.y,r.a],[u,r.y,r.b+.535],.026,8);
        for(let i=0;i<=r.n;i+=4){
          const h=r.a+(r.b-r.a)*i/r.n;
          b.box('gunmetal',u,(r.y+y)/2,h,.031,y-r.y,.054);
        }
        b.rod('brass',[u,r.y,r.b-.16],[u,r.y,r.b+.51],.033,9);
      }
      for(let i=1;i<=r.n;i++){
        const h=r.a+i*(r.b-r.a)/r.n;
        b.rod('steel',[r.x-.232,r.y,h],[r.x+.232,r.y,h],.019,9);
      }
    }
  }
}
