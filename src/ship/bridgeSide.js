import {LayoutConflict} from './relativeLayout.js';
import {shellBreadth} from './sidelights.js';
import {deckZ} from './hull.js';

// st0304. The dark aperture in the steel is smaller than the white
// joinery around it on the inside (st0230). The stations, room, and
// finished sill still come from the partition, including on the curve.
export const isBridgeSide=o=>o.owner.d==='B'&&o.axis==='X'&&Math.abs(o.p[1])>13;
export function bridgeGlass(o){
  const h=.94,w=o.width;
  const sill=Math.max(o.sill,Math.min(1.22,o.sill+o.height-h));
  if(o.height<h||sill<1.133||w<.19)
    throw new LayoutConflict(o.owner.id+'/sash',w<.19?'X':'Z','No room above B moulding');
  return {sill,h,w,z:sill+h/2};
}
export function bridgeShell(x,k){
  const w=shellBreadth(x,deckZ('B',x));
  if(w<Math.abs(k)-.085)throw new LayoutConflict('B/side','Y','Window wall outside shell');
  return Math.sign(k)*Math.max(w,Math.abs(k)+.104);
}


// st0386 and Stuart span both ends. The covered run begins under A.
// NARA 5722336 on B shows swings near x 3811/3946 and 9677 (pixels).
export function endScreens(plan,strip,A){
  const screens=[];
  for(const dir of [-1,1]){
    const front=dir===1,anchor=front?plan.side.b:plan.side.a;
    const edge=front?strip.b:strip.a,roof=front?A.b:A.a;
    const length=dir*(edge-anchor),cover=dir*(roof-anchor);
    const id='B/'+(front?'forward':'second-class')+' promenade';
    if(cover<5.74||length-cover<1.06)
      throw new LayoutConflict(id,'X','No free end beyond covered run');
    const gates=front?[length*.513]:[length*.145,length*.289];
    const posts=[];
    const n=front?3:5;
    for(let j=1;j<=n;j++){
      const pitch=(cover-.094)/n;
      let u=j*pitch;
      for(const k of gates)if(Math.abs(u-k)<.715)u=k+(u<k?-.715:.715);
      if(u<pitch*.6||u>cover-.074||gates.some(k=>k-.473<0||k+.473>cover))
        throw new LayoutConflict(id,'X','Gate swing obstructed');
      posts.push(anchor+dir*u);
    }
    const width=x=>strip.width(x)+.038*Math.min(1,Math.abs(edge-x));
    if(Math.min(...posts.map(width))<11.98)
      throw new LayoutConflict(id,'Y','Exposed deck too narrow for supporting line');
    const wall=plan.walls.find(t=>isBridgeSide(t)&&Math.abs((front?t.q:t.p)[0]-anchor)<.001);
    if(!wall)throw new LayoutConflict(id,'X','Missing end of window wall');
    const join=Math.abs(bridgeShell(anchor,wall.p[1]));
    screens.push({dir,front,id,anchor,edge,roof,length,cover,posts,width,gates,join,
      pipe:front?posts.splice(1,1)[0]:null,turn:front?1.935:2.519,h:1.031});
  }
  return screens;
}
