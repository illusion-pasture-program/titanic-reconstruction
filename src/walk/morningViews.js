// Camera bookmarks into the ordinary Explore simulation. The coordinates
// describe the observer only. No cast, paths or gestures are staged here.
// Heading and pitch in radians, start and duration in seconds of morning play.
export const morningViews=[
  ['stairs','Under the clock','A',158.15,0,0,.06,1.12,8.45,0,-.05],
  ['family','A walk together','A',115.8,13.34,-2.76,-.208,0,4.32,.64,-.13],
  ['service','Morning service','A',125,12.3,3.02,-.185,0,3.06,-.18,-.116],
  ['tea','First-class breakfast','D',117.866,-5.631,2.68,-.38,3.42,7.88,.08,-.025],
  ['cards','A hand of cards','C',55.01,-6.536,3.05,-.48,1.41,8.8,.064,-.024],
  ['library','A quiet read','C',46.8,-1.78,-.35,-.42,12.33,5.9,.18,.02],
  ['arms','Arm in arm','A',161.55,13.34,-2.83,-.16,2.42,5.36,.68,-.14],
  ['companions','On the after deck','B',47.6,-10.6,0,-.24,0,5.1,.06,.16],
  ['rail','At the rail','boat',137.88,-12.56,-.43,-.13,21.35,10.5,.19,.054]
].map(([id,title,d,x,y,heading,pitch,start,duration,pan,tilt])=>
  ({id,title,d,x,y,heading,pitch,start,duration,pan,tilt}));

export function morningTour(game,root,reduced){
  const frame=document.createElement('div'),caption=document.createElement('div');
  frame.id='sundayFade';caption.id='sundayCaption';
  root.append(frame,caption);
  let index=-1,all=false;
  function end(){
    index=-1;
    root.classList.remove('sundayView');
    frame.hidden=caption.hidden=true;
  }
  end();
  function select(i){
    const shot=morningViews[i];
    if(!shot||!game.morningAt(shot)){end();return;}
    index=i;
    root.classList.add('sundayView');
    const label=document.createElement('span');
    label.textContent=(shot.d==='boat'?'Boat Deck':shot.d+' Deck')+'   ·   9.30 a.m.';
    caption.replaceChildren(label,document.createTextNode(shot.title));
    frame.hidden=caption.hidden=false;
    frame.style.opacity=reduced?'0':'1';
    caption.style.opacity='0';
  }
  function play(id){
    all=id==='tour';
    select(all?0:morningViews.findIndex(s=>s.id===id));
  }
  function update(){
    const shot=morningViews[index];
    if(!shot)return;
    const t=Math.max(0,game.morningTime()-shot.start);
    if(t>=shot.duration){
      if(all&&index+1<morningViews.length)select(index+1);
      else end();
      return;
    }
    const f=t/shot.duration;
    const offset=reduced?0:f*f*(3-2*f);
    game.lookAround(shot.heading+shot.pan*offset,shot.pitch+shot.tilt*offset);
    const next=all&&index+1<morningViews.length;
    frame.style.opacity=reduced?'0':String(Math.max(0,1-t/.36,next?1-(shot.duration-t)/.35:0));
    caption.style.opacity=String(Math.max(0,Math.min(1,(t-.15)*3,(Math.min(3,shot.duration-.28)-t)*2)));
  }
  return {play,end,update,get active(){return index>=0;}};
}
