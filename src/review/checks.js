// One ordered checklist for the review UI and the approval endpoint.
// Each location is evaluated against the live proposal when it is opened.
function stage(deck,profile=false){
  const items=[];
  function add(key,depends,label,question,locate,span=7){
    items.push({id:deck+'.'+key,deck,profile,depends,label,question,locate,span});
  }
  if(profile){
    add('shoulder',['aft'],'D deck shoulder',
      'Should the wide well close at D and continue upward only forward of the amber step?',r=>[r.x0,0],12);
  }else{
    if(deck==='D'){
      add('L-port',['L'],'Bulkhead L · port','Does L pass through the dark vertical stroke above the stair?',r=>[r.ends[0],5.97],9);
      add('L-starboard',['L'],'Bulkhead L · starboard','Does the line for L resume below the stair?',r=>[r.ends[0],-4.29],8);
      add('aft',['aft','width'],'Upper casing','Does the amber aft edge follow the transverse wall across the full width of the narrow opening?',r=>[r.x0,0],10);
    }else if(deck==='E'){
      add('recess',['L'],'Stair recess','Should the opening stop at L here, leaving the stair recess aft of the green line?',r=>[r.ends[0],0],10);
    }else{
      add('corner',['width','L'],'Aft corner','Does the port casing side run all the way to L at this corner?',r=>[r.ends[0],r.y1]);
    }
    add('width',['width','aft'],'Casing width','Does the amber edge follow the long starboard wall? Dragging it also moves the port side.',r=>[(r.x0+r.x1)/2,r.y0]);
    add('K',['width','K'],'Forward corner','Should the port side of the opening end exactly on K here?',r=>[r.ends[1],r.y1]);
    for(const side of ['port','starboard']){
      add(side,[side],side==='port'?'Port hull':'Starboard hull',
        'Does green follow the center of the outer continuous stroke, leaving the inner line clear?',(r,breadth)=>{
          const mid=(r.ends[0]+r.ends[1])/2;
          return [mid,(side==='port'?1:-1)*breadth(deck,mid)];
        },5);
    }
  }
  return {deck,profile,label:profile?'Profile':deck+' deck',items};
}
export const stages=[...['D','E','F','G'].map(d=>stage(d)),stage('D',true)];
export const path=stages.flatMap(s=>s.items);
