import {accessDefinition,compileAccess,macroFrame} from './relativeLayout.js';
import {reviews,level,profiles} from './structureReviews.js';
import {levelZ,tankTopZ} from './structures.js';
import {halfBreadth} from './hull.js';

const mid=(a,b)=>(a+b)/2;
const flag=(label,value)=>[label,0,1,1,value];
const decks=['B','C','D','E','F','G','orlop','lowerOrlop'];
const m=v=>v.toFixed(2)+' m';
const label=d=>d==='orlop'?'Orlop':d==='lowerOrlop'?'Lower':d;
export function elevation(d,x,frame){
  d=level(d);
  return d==='tankTop'?tankTopZ(x):(frame?.level??levelZ)(d==='lowerOrlop'?'lower orlop':d,x);
}
export function schemaFor(id){
  const r=reviews[id],f=r.region==='f';
  const settings={},labels={},defaults={};
  function add(key,label,row){
    labels[key]=label;settings[key]=row;
    defaults[key]=Object.fromEntries(Object.entries(row).map(([k,v])=>[k,v[4]]));
  }
  function enclosure(k,title,from,flags){
    const row={lip:['Top rim',.08,1.6,0,k==='h1'?1.1:.65],rim:['Deck rim',.03,.65,0,.32]};
    flags.forEach((v,i)=>{const j=decks.indexOf(from)+i;
      row[decks[j]]=flag(label(decks[j])+'–'+label(decks[j+1]),v);});
    add(k,title,row);
  }
  if(r.kind==='cargo'){
    for(const [k,flags] of Object.entries(r.sides))enclosure(k,'No. '+k[1],k==='h1'?'B':'C',flags);
    if(!f)add('bottom','Orlop',{h5:flag('Cut No. 5',0),h6:flag('Cut No. 6',0),
      enclosure:flag('Cargo enclosure',1),gauge:['Wall depth',.15,.6,0,.43],
      door:['Door width',.7,1.65,0,1.22],shift:['Door offset X',-.75,.75,0,-.18],height:['Door height',1.65,2.2,0,1.95]});
  }else if(r.kind==='wings'){
    add('wing','Pair',{gap:['From N',0,.65,0,0],run:['Length',2,3.2,0,2.68],off:['From centre',8.1,8.95,0,8.58],width:['Width',1.45,2.5,0,2.04]});
    enclosure('sides','Walls','B',[1,1,1,1,1]);
    add('bottom','Orlop',{pair:flag('Cut both wings',0)});
  }else if(r.kind==='stairs'){
    add('bank','Bank',{x:['Aft end',f?221.5:14.5,f?223.8:16.2,0,f?222.42:15.05],
      run:['Run',2.4,4.1,0,f?3.34:3.45],width:[f?'Width':'Opening',f?1.7:4.88,f?2.6:6,0,f?2.28:5.51],
      ...(f?{off:['From centre',5.35,5.98,0,5.79],port:flag('Port C–D',1)}:{clear:['Treads',4,5.51,0,4.88]}),
      lanes:['Lanes',1,4,1,f?2:4]});
    add('foot','G to F',{width:['Width',.9,2.3,0,f?1.17:1.29],off:['Centre Y',f?-6:-.7,f?-4.5:.7,0,f?-5.24:0],
      shift:['Shift X',-.7,.7,0,0],run:['Run',2.4,4.1,0,f?3.22:3.41],lanes:['Lanes',1,2,1,1]});
    add('steps','Rises',Object.fromEntries(['D','E','F','G'].flatMap((d,i)=>[
      [d,[d+' risers',11,21,1,[16,15,14,13][i]]],['rev'+d,flag('Flip '+d,0)]
    ])));
  }else{
    add('fan','Divisions',{x:['Closure X',15.5,18,0,16.87],tip:['End ½ width',.4,1,0,.66],
      o:['O ½ width',1.35,2.2,0,1.74],n:['N ½ width',3.15,4.3,0,3.71]});
  }
  return {settings,labels,defaults};
}
function boundsFor(row){
  return [[row.a,row.lo],[row.b,row.lo],[row.b,row.hi],[row.a,row.hi],[row.a,row.lo]];
}
export function structureModel(fit,id,edits={},frame=macroFrame()){
  const B=frame.station;
  const zAt=(d,x)=>elevation(d,x,frame);
  const r=reviews[id],fore=r.region==='f',kind=r.kind;
  const {defaults}=schemaFor(id),v={};
  for(const [key,values] of Object.entries(defaults))v[key]={...values,...edits[key]};
  const model={id,kind,values:v,lines:[],cuts:[],walls:[],flights:[],divisions:[],replaces:[],facts:{},readings:{},gap:Infinity};
  const {lines,cuts,walls,flights,divisions,facts,readings}=model;
  // An interpreted deck height must not pull the very evidence used to test it.
  function compare(d,id,axis,x,y,target){
    const checks=model.comparisons??={};
    (checks[d]??=[]).push({id,axis,origin:[x,y],target});
  }
  const compareHeight=(d,id,x,y,target)=>compare(d,id,1,x,y,target);
  function record(d,name,axis,x,y,target){
    (readings[d]??=[]).push({id:name,axis,origin:[x,y],target});
  }
  function box(d,name,[a,b,p,s],row){
    const x=Math.round(mid(a,b)),y=Math.round(mid(p,s));
    record(d,name+' · aft',0,a,y,row.a);record(d,name+' · forward',0,b,y,row.b);
    record(d,name+' · port edge',1,x,p,row.hi);record(d,name+' · stbd edge',1,x,s,row.lo);
  }
  function draw(d,key,points,type='outline'){
    lines.push({d,key,points,type});
  }
  function shell(row){
    for(const x of [row.a,row.b]){
      const gap=halfBreadth(x,row.z)-Math.max(Math.abs(row.hi),Math.abs(row.lo));
      model.gap=Math.min(model.gap,gap);
    }
  }
  if(kind==='cargo'||kind==='wings'){
    const wings=kind==='wings',w=v.wing;
    const openings=wings?[1,-1].map(sign=>({key:sign===1?'port':'starboard',a:B('N')+w.gap,b:B('N')+w.gap+w.run,
      hi:sign*w.off+w.width/2,lo:sign*w.off-w.width/2})):Object.keys(r.sides).map(key=>{
        const name='No. '+key[1]+' hatch',c=fit.consensus[name];
        if(!c?.x)throw Error('Missing shared footprint for '+name);
        model.replaces.push(name);
        return {key,a:c.x[0],b:c.x[1],lo:c.y[0],hi:c.y[1]};
      });
    for(const [i,row] of openings.entries()){
      const {key,a,b,lo,hi}=row,x=mid(a,b);
      const spec=v[wings?'sides':key],first=wings||key==='h1'?'B':'C';
      const levels=decks.slice(decks.indexOf(first),key==='h1'?8:7);
      const pts=boundsFor(row);
      for(const [j,d] of levels.entries()){
        const z=zAt(d,x);
        const over=d==='orlop'&&!fore&&!v.bottom?.[wings?'pair':key];
        draw(d,key,pts,over?'over':'outline');
        if(over)continue;
        const cut={...row,d,z,lip:j?spec.rim:spec.lip};
        cuts.push(cut);shell(cut);
        const next=levels[j+1];
        const enclosed=spec[d]&&next&&(next!=='orlop'||fore||v.bottom?.[key]);
        const bottom=enclosed?zAt(next,x):z-.08;
        const top=z+cut.lip;
        walls.push({...row,d,bottom,top,enclosed:!!enclosed});
        if(!wings||!i){
          for(const u of [a,b])draw('profile',key,[[u,bottom],[u,top]]);
          draw('profile',key,[[a,top],[b,top]],'rim');
        }
      }
      if(wings){
        for(const [d,pair] of Object.entries(r.boxes))box(d,key,pair[i],row);
      }else{
        for(const [d,rect] of Object.entries(r.boxes[key]))box(d,'No. '+key[1],rect,row);
        const [px,...py]=r.heights[key];
        py.forEach((y,j)=>record('profile','No. '+key[1]+' · '+levels[j],1,px,y,zAt(levels[j],x)));
        if(r.orlopChecks)compareHeight('profile','No. '+key[1]+' · orlop',...r.orlopChecks[key],zAt('orlop',x));
        facts[key]=[m(b-a)+' × '+m(hi-lo),cuts.filter(c=>c.key===key).length+' openings · '+walls.filter(c=>c.key===key&&c.enclosed).length+' spans enclosed'];
      }
    }
    if(wings){
      facts.pair=[m(w.run)+' × '+m(w.width),m(w.off*2)+' between axes'];
      facts.span=[m(model.gap)+' to hull','Minimum at deck edges'];
      facts.foot=v.bottom.pair?['Orlop','Two proposed cuts']:['G deck','Orlop shown for comparison'];
    }else if(!fore){
      const {h5,h6,enclosure,gauge,door}=v.bottom;
      facts.over=[(h5+h6)+' orlop cuts','Dashed = overhead'];
      if(enclosure&&!h5){
        // The inner face lines up with the marked opening above. The two
        // transverse door symbols share an offset from its centre.
        model.cargoAccess=compileAccess(accessDefinition(openings[0],v.bottom),frame);
        const {a,b,lo,hi,key,left,right,z,top}=model.cargoAccess;
        for(const sign of [1,-1]){
          const y=sign*hi,w=y+sign*gauge;
          draw('orlop',key,[[left,w],[a-gauge,w]],'access');
          draw('orlop',key,[[right,w],[b+gauge,w]],'access');
          for(const u of [left,right])draw('orlop',key,[[u,y],[u,w]],'access');
          draw('orlop',key,[[right,y],[right-door*.8,y-sign*door*.6]],'door');
        }
        for(const u of [a-gauge,b+gauge]){
          draw('orlop',key,[[u,lo-gauge],[u,hi+gauge]],'access');
          draw('profile',key,[[u,z],[u,top]],'access');
        }
        draw('profile',key,[[a-gauge,z],[b+gauge,z]],'access');
        facts.over[1]='2 doors · '+m(door)+' wide';
      }
    }
  }else if(kind==='stairs'){
    const bank=v.bank,foot=v.foot;
    for(const [j,d] of ['D','E','F','G'].entries()){
      const top=decks[decks.indexOf(d)-1],k=d==='G'?foot:bank;
      const a=bank.x+(k.shift??0),b=a+k.run;
      const centers=j===3?[foot.off]:fore?(j===0&&bank.port?[bank.off,-bank.off]:[-bank.off]):[0];
      const reverse=!!v.steps['rev'+d],aft=fore!==reverse;
      const start=aft?b:a,end=aft?a:b,z=zAt(d,start),high=zAt(top,end),n=v.steps[d];
      centers.forEach((y,i)=>{
        const lo=y-k.width/2,hi=y+k.width/2;
        const key=d+(y>0&&fore?'P':'S');
        const clear=Math.min(k.clear??k.width,k.width);
        const f={key,a,b,y,lo,hi,clear,start,end,z,high,n,d,top,lanes:k.lanes};
        flights.push(f);shell(f);shell({...f,z:high});
        // The aft symbols follow the descending flights from C, D,
        // E and F. G repeats the last flight at its foot. Forward D
        // includes the foot of the port bank, which stops on D.
        const depicted=fore?(!j?[d,top]:[d]):(d==='G'?[top,d]:[top]);
        for(const sheet of depicted){
          draw(sheet,key,boundsFor(f));
          for(let j=0;j<=k.lanes;j++){
            const u=y+clear*(j/k.lanes-.5);
            draw(sheet,key,[[a,u],[b,u]],'step');
          }
          for(let h=1;h<n;h++){
            const x=start+(end-start)*h/n;
            draw(sheet,key,[[x,y-clear/2],[x,y+clear/2]],'step');
          }
          for(let l=0;l<k.lanes;l++){
            const yc=y+clear*((l+.5)/k.lanes-.5);
            draw(sheet,key,[[start,yc],[end,yc]],'arrow');
          }
        }
        if(!i){
          const path=[[start,z]];
          for(let h=1;h<=n;h++){
            const u=z+(high-z)*h/n;
            path.push([path.at(-1)[0],u],[start+(end-start)*h/n,u]);
          }
          draw('profile',key,path);
          draw('profile',key,[[start,z],[end,high]],'arrow');
        }
      });
      const [u,vv,h,t]=r.slopes[j];
      // The ink endpoints are physical stations. Flipping the interpreted
      // climb must never turn the drawing itself upside down.
      record('profile',top+' deck',1,u,vv,zAt(top,fore?a:b));
      record('profile',d+' deck',1,h,t,zAt(d,fore?b:a));
      record('profile',top+' end',0,u,vv,fore?a:b);
      record('profile',d+' end',0,h,t,fore?b:a);
    }
    for(const [sheet,rects] of Object.entries(r.boxes)){
      const d=level(sheet);
      if(!fore&&d==='F'){
        const [a,b,p,s]=rects[0];record(sheet,'Reduced symbol · centre X',0,Math.round(mid(a,b)),Math.round(mid(p,s)),bank.x+bank.run/2);
        continue;
      }
      // Starboard first so hiding the optional port rise never reassigns a reading.
      for(const [j,rect] of [...rects.entries()].reverse()){
        const y=fore&&rects.length>1&&!j?'P':'S',k=(d==='C'?'D':d)+y;
        const f=flights.find(q=>q.key===k);
        if(!f)continue;
        const [a,b,p,s]=rect,x=Math.round(mid(a,b));
        const name=fore?(y==='P'?'Port':'Starboard'):'Entrance';
        record(sheet,name+' · centre X',0,x,Math.round(mid(p,s)),mid(f.a,f.b));
        record(sheet,name+' · port edge',1,x,p,f.hi);
        record(sheet,name+' · stbd edge',1,x,s,f.lo);
      }
    }
    facts.upper=[m(bank.width)+(fore?' wide':' opening'),(fore?'':m(flights[0].clear)+' treads · ')+bank.lanes+' lanes'];
    facts.middle=[m(bank.run)+' run',m(model.gap)+' min. to shell'];
    facts.lower=[m(foot.width)+' wide',m(foot.run)+' run'];
    facts.climb=[['D','E','F','G'].reduce((n,k)=>n+v.steps[k],0)+' risers','G to C · 4 rises'];
  }else{
    const {x,tip,o,n}=v.fan,O=B('O'),N=B('N'),P=B('P');
    const stations=[[x,tip],[O,o],[N,n]];
    for(const [j,[a,width]] of stations.entries()){
      const [u,p,s,c]=r.divisions[j],name=['Closure','O','N'][j];
      // O and N already have master bulkhead and centreline marks. The
      // inferred symmetric partition pair is not a new survey of those axes.
      const measure=j===0?record:compare;
      measure('tankTop',name,0,u,c,a);
      measure('tankTop',name+' · port',1,u,p,width);
      measure('tankTop',name+' · starboard',1,u,s,-width);
    }
    const roof=[zAt('orlop',P),zAt('orlop',O),zAt('orlop',O+.001),zAt('orlop',N)];
    const startZ=zAt('orlop',P+r.slopeStart);
    for(const [sheet,pts] of Object.entries(r.flats)){
      const xs=[P,O,O,N];
      pts.forEach(([u,y],j)=>{
        compareHeight(sheet,['Aft flat','O aft','O forward','N'][j],u,y,j===0?startZ:roof[j]);
        if(j===1||j===3)compare(sheet,['P','O','','N'][j],0,u,y,xs[j]);
      });
      // Preserve the full trace as a check, including between stations.
      const [aft,step]=pts;
      for(const [u,y] of r.traces[sheet][0]){
        const t=(u-aft[0])/(step[0]-aft[0]);
        compareHeight(sheet,'Sloping flat',u,y,startZ+t*(roof[1]-startZ));
      }
      for(const [u,y] of r.traces[sheet][1])compareHeight(sheet,'O to N flat',u,y,roof[2]);
    }
    for(const side of [1,-1]){
      draw('tankTop','fan',stations.map(([u,w])=>[u,side*w]));
      for(const [j,[a,w]] of stations.slice(0,-1).entries()){
        const [b,h]=stations[j+1];
        const left=zAt('orlop',a+.00001),right=zAt('orlop',b-.00001);
        const lo=side*w,hi=side*h;
        divisions.push([[a,lo,tankTopZ(a,lo)],[b,hi,tankTopZ(b,hi)],[b,hi,right],[a,lo,left]]);
        for(const [u,y] of [[a,lo],[b,hi]])model.gap=Math.min(model.gap,halfBreadth(u,tankTopZ(u))-Math.abs(y));
      }
    }
    const end=zAt('orlop',x);
    divisions.push([[x,-tip,tankTopZ(x)],[x,tip,tankTopZ(x)],[x,tip,end],[x,-tip,end]]);
    draw('tankTop','end',[[x,-tip],[x,tip]]);
    for(const d of ['tankTop','orlop'])for(const a of [P,O,N]){
      const w=halfBreadth(a,zAt(d,a));draw(d,'step',[[a,-w],[a,w]],'rim');
    }
    draw('profile','step',[[P,roof[0]],[O,roof[1]],[O,roof[2]],[N,roof[3]]]);
    draw('profile','end',[[x,tankTopZ(x)],[x,end]]);
    draw('profile','fan',[[P,tankTopZ(P)],[N,tankTopZ(N)]],'rim');
    facts.fan=[m(2*n)+' at N',m(model.gap)+' min. at floor'];
    facts.end=[m(2*tip)+' wide',m(x-P)+' forward of P'];
    facts.step=[m(roof[2]-roof[1])+' step',m(O-P)+' sloped flat'];
  }
  return model;
}
export const linesOn=(model,d)=>model.lines.filter(row=>row.d===(profiles.includes(d)?'profile':level(d)));

// Replace only the legacy envelopes covered by the accepted decision.
// The opening is at the upper end of a stair, never its lowest landing.
export function reviewedOpenings(legacy,deck,models=[]){
  let rows=legacy;
  for(const m of models){
    const hatch=key=>m.kind==='wings'?'No. 4 '+key:'No. '+key[1];
    const stair=f=>m.id==='aft-third'?'third class, aft':'third class, forward, '+
      (f.y>0?'port':f.d==='G'?'starboard, to G deck':'starboard');
    const replaced=new Set(m.cuts.map(q=>hatch(q.key)));
    for(const f of m.flights)replaced.add(stair(f));
    if(m.id==='forward-third')replaced.add('third class, forward, port');
    rows=rows.filter(o=>!replaced.has(o.id));
    const insert=(q,id,kind)=>rows.push({id,kind,x0:q.a,x1:q.b,y0:q.lo,y1:q.hi});
    for(const c of m.cuts)if(c.d===deck)insert(c,hatch(c.key),'hatch');
    for(const f of m.flights)if(f.top===deck)insert(f,stair(f),'stair');
  }
  return rows;
}
