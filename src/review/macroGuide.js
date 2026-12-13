// Guided views show only the marks needed for one visual decision.
// Target pixels are scan readings. Model lines are projected independently.
import {bulkhead} from '../ship/structures.js';
export const guides={
  datum:{
    x:105,range:25,ink:'Bottom edge',key:'Keel guide',
    hint:'Look at the narrow boxes in the bright strip. Flag a gap that lasts for several boxes. The deck heights are checked separately.',
    yes:'Yes, it follows',reasons:['The guide crosses the boxes','The guide sits below the boxes','The two drawings disagree','I can’t tell']
  },
  aft:{
    x:40,range:15,ink:'G deck ink',key:'Live G deck',compare:true,
    hint:'Follow the black stroke at each arrow. If a different line fits each drawing, choose “Mixed or unsure”.',
    yes:'Teal is closer',reasons:['Orange is closer','The drawings disagree','Neither line fits','I can’t tell']
  },
  bow:{
    x:200,range:19,ink:'D deck ink',key:'Live D deck',compare:true,
    hint:'Compare the two lines with the black stroke at the arrow. Follow it along the bright strip, skipping any short raised rims.',
    yes:'Teal is closer',reasons:['Orange is closer','The drawings disagree','Neither line fits','I can’t tell']
  },
  step:{
    x:170,range:46,ink:'F deck ink',key:'F deck guide',
    hint:'Between G and E, follow the line above each arrow. It’s solid on NARA and dashed on Plate III.',
    yes:'Yes, I see the dip',reasons:['I see no dip','The dip extends farther','The drawings disagree','I can’t tell']
  }
};
const teal='#006959',orange='#c1460f';
function line(g,pts,color,size,dash=[]){
  g.beginPath();g.strokeStyle=color;g.lineWidth=size;g.setLineDash(dash);
  for(const [x,y] of pts)g.lineTo(x,y);
  g.stroke();g.setLineDash([]);
}
function pointer(g,x,y,text,above){
  const dir=above?-1:1,h=27;
  g.font='600 14px "Segoe UI",sans-serif';
  const w=Math.ceil(g.measureText(text).width)+24;
  const cy=y+dir*40;
  g.fillStyle='#11272c';
  g.beginPath();g.roundRect(x-w/2,cy-h/2,w,h,5);g.fill();
  g.fillStyle='#fff';g.textAlign='center';g.fillText(text,x,cy+5);
  g.beginPath();g.moveTo(x,y+dir*5);g.lineTo(x-7,y+dir*16);g.lineTo(x+7,y+dir*16);g.closePath();
  g.fillStyle='#11272c';g.fill();
  line(g,[[x,cy-dir*h/2],[x,y+dir*14]],'#11272c',3);
}
// The focus band follows the deck. Leave the original ink uncovered
// in the centre of the comparison, including under the pointer tip.
export function highlight({g,w,h,stage,points,raw,screen,Z}){
  const guide=guides[stage.id],d=stage.deck,step=stage.id==='step';
  const target=points.find(p=>p.group==='strip'&&p.nominal===guide.x&&p.deck===d);
  const pixel=target?raw(target.pixel):screen(guide.x,0);
  // On Plate III, point into a dash instead of its end or a white gap.
  // Shift the annotation along the stroke only. The measurement stays put.
  if(g.canvas.id==='profileIII'&&target){
    const slide={aft:-.35,bow:.3,step:.75}[stage.id];
    pixel[0]=raw([target.pixel[0]+slide*38,target.pixel[1]])[0];
  }
  const half=guide.range*.63;
  function curve(proposed){
    const path=[];
    for(let i=0;i<=250;i++){
      const x=guide.x+(i/125-1)*half;
      path.push(screen(x,Z(d,x,proposed)));
    }
    return path;
  }
  const path=curve(true);
  const band=Math.min(47,h*.21),upper=step?band*.7:band,lower=step?Math.max(band,pixel[1]-h/2+20):band*.8;
  g.save();
  g.fillStyle='rgba(13,30,36,.54)';
  g.beginPath();g.rect(0,0,w,h);g.moveTo(path[0][0],path[0][1]-upper);
  for(const [x,y] of path)g.lineTo(x,y-upper);
  for(const [x,y] of path.slice().reverse())g.lineTo(x,y+lower);
  g.closePath();g.fill('evenodd');
  g.restore();
  if(step){
    for(const id of ['G','E']){
      const {x}=bulkhead(id);
      const [u,y]=screen(x,Z(d,x));
      line(g,[[u,y-upper-4],[u,y+lower+5]],'#0f3a40',2);
      g.fillStyle='#0f3a40';g.fillRect(u-12,y+lower+4,24,21);
      g.font='bold 13px Segoe UI';g.textAlign='center';g.fillStyle='white';g.fillText(id,u,y+lower+19);
    }
  }
  g.save();
  if(!step){
    const hole=Math.min(28,w*.046);
    g.beginPath();g.rect(0,0,w,h);g.rect(pixel[0]-hole,0,2*hole,h);g.clip('evenodd');
  }
  if(guide.compare){
    line(g,curve(false),orange,2.6);
  }
  line(g,path,'rgba(255,255,255,.84)',5,[14,8]);
  line(g,path,teal,3.4,[14,8]);
  g.restore();
  pointer(g,pixel[0],pixel[1],guide.ink,false);
}
