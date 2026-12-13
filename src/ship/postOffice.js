import {box} from './accommodation.js';
import {fullSpan,toShell} from './shellRooms.js';
import {design} from './endFurniture.js';
import {LayoutConflict} from './relativeLayout.js';

const source='The Shipbuilder, June 1911 · Plate V';
export const postSizes={sorting:[1.853,.747,1.953],luggage:[1.264,.685,1.167],mailbags:[1.17,.671,1.123]};
export function postOffice(p,w,{C,D},court){
  const no=p.hole('No. 3 hatch'),stairs=p.hole('mail-o');
  const mail=w.stair('mail-f'),pass=p.m.port;
  const {a,b}=no;
  const f=stairs.b;
  const x=w.j(p.trace('g-registered-letter-room').b,-1);
  const top=6.872,ink=p.trace('g-registered-letter-room');
  const left=w.j(ink.a,-1),corner=left+.71,knee=8.984;
  // Keep the square separate from both stair lanes. It is a proposal
  // for the lift, not an additional through-opening in the G deck.
  const recess=D+1.144,edge=4.729,far=5.805;
  const hoist=p.space('g-mail-hoist','Mail lift · G','possible 8-cwt mail hoist',box(D,recess,-far,-edge),{
    source:'1911 · Plate V & p. 114',skin:'paint',
    note:'Square on G and Orlop. Function plausible. Stops and exact travel remain unresolved.'});
  const shoulder=4.486;
  const path=[[D,edge],[D,-court.lo],[mail.a,-court.lo],[mail.a,-stairs.lo],[f,-stairs.lo],
    [f,shoulder],[a,shoulder],[a,top],[corner,top],[corner,knee],[left,knee]];
  // The G arrival is through the end of the opening. The partition
  // returns around the edge with a clear end along the foot of mail-f.
  const body=toShell(p,-1,[[D,far],[recess,far],[recess,edge],...path]);
  const office=p.space('g-post-office','Post office','mail sorting room',body.shape,{
    source,...body.opt,shellEdges:[...body.opt.shellEdges,7],skin:'paint',finish:'pine',view:[.423,.577,-2.353,-.139],
    note:'Sorting desks, pigeonholes and bags inferred. The recess holds a proposed mail lift.'});
  // Open end beside the stair from the Orlop. Keep the coaming closed
  // on the other three sides.
  const partition=toShell(p,-1,[[left,knee],[corner,knee],[corner,top],[x,top]]);
  const letters=p.space('g-registered-letter-room','Registered letters','registered mail office',partition.shape,{
    source,...partition.opt,finish:'pine',contents:['sorting','desk','cabinet','mailbags'],
    note:'The label reads REG LETTERS. Connection, secure storage and furniture are interpretations.'});
  p.opening(letters,'Y',corner,-7.674,.737,{side:'aft',status:'inferred'});
  const lobby=p.space('g-post-office-stair-vestibule','Post office landing','mail and baggage lobby',
    box(f,a,-shoulder,court.lo),{finish:'lino',source,shellEdges:[3]});
  w.door(lobby,'starboard',null,.779);
  const put=design(office,source+' · mail sorting inferred');
  for(const u of [1.223,3.167,5.108])put('sorting',.495,u,3);
  put('sorting',2.578,office.h-.544,2);
  put('staffTable',3.114,3.105);
  put('mailbags',3.328,4.793);
  put('mailbags',office.w-.502,office.h-3.163,1);
  // Port flank follows the inner stair row. A room continuous round
  // the hatch, with its only drawn door into the mail landing.
  const ahead=w.j(pass.a,1),raised=pass.hi+.096;
  const aft=[[ahead,raised],[pass.b+.06,raised],[pass.b+.06,no.hi],[b,no.hi],[b,no.lo],
    [a,no.lo],[a,-top],[x,-top]];
  const room=fullSpan(p,x,C,aft,[],ahead);
  const bag=p.space('g-baggage','First-class baggage','first-class luggage store',room.shape,{
    source,...room.opt,finish:'pine',skin:'paint',view:[.727,.716,1.619,-.221],
    note:'The store wraps around No. 3 hatch. The inner port stair is shown serving the adjacent third-class accommodation. Baggage use is an alternative.'});
  p.opening(bag,'Y',a,-3.891,.792,{status:'symbol',side:'aft'});
  if(C-b<2.28)throw new LayoutConflict('G / No. 3 / baggage store','X','Lost passage past hatch');
  const stow=design(bag,source+' · steamer trunks inferred');
  const trunk=(x,y,k=0)=>stow('luggage',x-bag.a,y-bag.lo,k,.133);
  for(const s of [-1,1]){
    for(let j=0;j<7;j++)trunk(C-.452,s*(.684+j*1.329),1);
    for(let j=0;j<3;j++)for(let i=0;i<(s<0&&!j?3:4);i++)trunk(b+.507-i*1.327,s*(6.899+j*.836),j%2?0:2);
    for(let i=0;i<2;i++)trunk(b+.483-i*1.337,s*4.285);
  }
  return {office,letters,lobby,bag,hoist,ahead};
}
