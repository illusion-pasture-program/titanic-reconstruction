// Wall offsets in metres. The instrument and furniture envelopes are fixed,
// even when the parent compartment is recompiled from a different trace.
export function periodRooms(plan){
  function fit(id,name,view,layout){
    const r=plan.ids.get(id);
    if(!r)return;
    if(id.startsWith('cabin-'))r.displayName=name;
    else if(name)r.name=name;
    r.view=view;
    r.period=true;
    if(r.arrangement)r.arrangement=r.arrangement.filter(q=>!q.period);
    const place=(kind,x,y,turn=0,side=null)=>{
      (r.arrangement??=[]).push({kind,period:true,u:x/r.w,v:y,origin:r.lo,turn,side,limit:0,
        source:id.startsWith('boat-')?'Browne / period apparatus / wreck photographs':'White Star C deck / interpreted fittings',inferred:true});
    };
    layout?.(r,place);
  }
  fit('boat-marconi','Marconi wireless room · MGY',[.85,.47,3.11,-.24],(r,put)=>{
    r.fittingSizes={wireless:[1.96,1.13,1.82]};
    put('wireless',.656,r.h/2,-1);
  });
  fit('boat-silent','Marconi silent room',[.84,.56,-2.82,-.36],(r,put)=>{
    r.fittingSizes={alternator:[1.128,.64,2.04],condenserBank:[1.32,.608,2.11],powerBank:[1.38,.65,1.83]};
    put('alternator',1.303,.421);               // motor set against shared wall
    put('condenserBank',.401,.774,-1);             // condensers on aft bulkhead
    put('powerBank',.79,r.h-.43,2);          // transformer & cells to port
  });
  fit('boat-wireless-bedroom','Wireless operators’ cabin',[.78,.67,-2.84,-.28]);
  fit('c-purser-s-office','Purser’s office',[.45,.366,1.386,-.104],(r,put)=>{
    put('desk',r.w*.51,.64);
    put('strongbox',r.w-.445,1.943,1);
    put('shelves',.36,1.648,-1);
    r.fittingSizes={counter:[1.526,.558,1.072]};
    put('counter',.88,r.h-.38,2);
  });
  fit('c-enquiry-office','Enquiry office',[.779,.325,2.223,-.115],(r,put)=>{
    r.fittingSizes={counter:[1.526,.558,1.072]};
    put('counter',.88,r.h-.38,2);
    put('desk',1.09,.67);
    put('desk',r.w-.99,.67);
    put('shelves',.363,2.36,-1);
    put('shelves',r.w-.363,2.34,1);
    put('cabinet',3.15,r.h-.38,2);
  });
  fit('cabin-c-55','C55 · Straus sitting room',[.33,.87,-1.45,-.19],(r,put)=>{
    // Keep the existing eight measured C55 symbols. Shallow mantel aft.
    r.rug={inset:.297};
    r.fittingSizes={low:[.918,.46,1.148]};
    put('low',.346,1.725,-1);
  });
  fit('cabin-c-57','C57 · Straus stateroom',[.179,.484,.088,-.185],(r,put)=>{
    r.rug={inset:.27};
    put('bedstead',r.w-1.079,r.h-.713,2,'port');
    put('bed',r.w-1.079,.556,2);
    put('wash',r.w-.34,1.857,1);
    put('wardrobe',.364,1.38,-1);
    put('cane',1.12,2.18,-1);
  });
}

export function periodPiece(r,q){
  return !!r.fittingSizes?.[q.kind]||q.kind==='shelves'||
    r.id==='cabin-c-57'&&['bed','bedstead'].includes(q.kind)||
    r.id==='cabin-c-55'&&['low','cabinet','round'].includes(q.kind);
}
