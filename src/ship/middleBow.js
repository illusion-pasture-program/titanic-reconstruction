import {box,centre,side} from './accommodation.js';
import {design} from './endFurniture.js';
import {shellBox,fullSpan,toShell} from './shellRooms.js';

export function middleBow(p,fore,cross){
  const {A,B,C,no2,limit,hatch}=fore;
  const {row,body,t,door,j,stair}=no2;
  const key=n=>'f-third-forward-no2-'+n;
  const run=(s,x,y,u,face,names,cuts=[],opt={})=>row(s,x,y,u,face,names.map(key),cuts,
    Object.fromEntries(Object.entries(opt).map(([k,v])=>[key(k),v])));
  const a=j(limit+.735);
  run(1,a,C,4.345,'aft',['port-aft-lower','port-aft-middle','port-aft-upper'],[5.84,7.316]);
  // No numerals are legible in the three cells just aft of C on
  // starboard. Keep the capacity separate from the printed numerals.
  const extra=n=>({berths:n,note:'Door mark, indistinct capacity. Berthing inferred from the opposite tier and usable floor.'});
  run(-1,a,C,3.325,'aft',['starboard-aft-small-upper','starboard-aft-small-lower','starboard-aft-outer'],[5.336,7.483],
    {'starboard-aft-small-upper':extra(2),'starboard-aft-small-lower':extra(2),'starboard-aft-outer':extra(4)});
  const axes=[-3.325,-1.152,1.024,3.103];
  for(let i=1;i<=3;i++)body(key('hatch-aft-'+i),box(a,C,axes[3-i],axes[4-i]),'aft',centre(axes[3-i],axes[4-i]));
  const cut=j(hatch.b),mid=t(key('port-inner-fore')).a-.072,h=7.135;
  cross('C',3.736,.926);
  run(1,C,cut,h,'fore',['port-outer-aft'],[],{'port-outer-aft':{at:h+.814}});
  body(key('port-inner-aft'),box(C,mid,4.345,h),'starboard',C+1.115);
  body(key('port-inner-fore'),box(mid,cut,4.345,h),'fore',5.776);
  const left=t(key('starboard-middle-aft')).b,end=t(key('starboard-middle-fore')).b;
  body(key('starboard-middle-aft'),box(C,left,-7.178,-4.209),'port',centre(C,left));
  body(key('starboard-middle-fore'),box(left,end,-7.178,-4.209),'fore',-6.271);
  run(-1,C,cut,7.178,'port',['starboard-outer-middle'],[],{'starboard-outer-middle':{at:centre(end,cut)}});
  for(const s of [1,-1]){
    const q=p.ids.get(key(s>0?'port-outer-aft':'starboard-outer-middle'));
    const put=design(q,'Inferred from the printed eight');
    for(const [x,y] of [[1.014,1.903],[2.996,1.548]]){
      put('cot',x,s===1?.373:q.h-.373,s===1?0:2);
      put('cot',x,s===1?y:q.h-y,s===1?2:0);
    }
  }
  const inside=p.ids.get(key('port-inner-aft'));
  const place=design(inside,'Inferred from the printed six');
  place('cot',.383,1.031,-1);
  place('cot',1.018,inside.h-.381,2);
  place('cot',1.897,1.031,1);
  const rise=stair('forward-third');
  const onset=j(t(key('central-1-aft')).a),seam=j(t(key('central-1-fore')).a,1),ext=j(Math.max(rise.b,t(key('central-1-fore')).b));
  const front=j(B-2.147);
  run(1,onset,seam,4.077,'aft',['port-small-middle','port-outer-middle'],[5.673]);
  run(1,seam,ext,4.077,'fore',['port-outer-fore']);
  const foot=j(t(key('starboard-two-berth-by-stair')).b,-1);
  run(-1,onset,foot,-rise.lo+.107,'aft',['starboard-two-berth-by-stair']);
  for(let i=1;i<=3;i++){
    body(key('central-'+i+'-aft'),box(onset,seam,axes[3-i],axes[4-i]),'aft',centre(axes[3-i],axes[4-i]));
    body(key('central-'+i+'-fore'),box(seam,ext,axes[3-i],axes[4-i]),'fore',centre(axes[3-i],axes[4-i]));
    body(key('forward-bulkhead-0'+(i+2)),box(front,B,axes[3-i],axes[4-i]),'aft',centre(axes[3-i],axes[4-i]));
  }
  run(1,front,B,axes[3],'aft',['forward-bulkhead-02','forward-bulkhead-01'],[4.684]);
  run(-1,front,B,-axes[0],'aft',['forward-bulkhead-06','forward-bulkhead-07'],[4.801]);

  const first=p.hole('No. 1 hatch');
  const closure=j(first.a-.731),inner=first.hi+.06;
  for(const s of [1,-1]){
    const g=shellBox(p,s,B,closure,3.324);
    const wc=p.space('f-firemens-wc-'+side(s),'Firemen’s closets · '+side(s),'crew toilets',g.shape,
      {...g.opt,finish:'lino',contents:['wc','wc','wc','wc','wash'],note:'The ditto on starboard is read as matching the port-side WCs. Fixture layout inferred.'});
    door(wc,side(-s),closure-.65,.732,true);
  }
  const greasers=j(t('f-junior-greasers').b,-1),junction=j(t('f-watch-three').b);
  const group=shellBox(p,-1,first.a,greasers,inner);
  const jr=p.space('f-junior-greasers','Junior greasers','crew sleeping quarters',group.shape,
    {...group.opt,finish:'lino',berths:4,contents:['cot','cot','wash'],note:'4 Jnr greasers reading provisional.'});
  door(jr,'aft',-3.771);
  // The two banks begin at different frames, leaving room for the
  // greasers against the starboard shell and the hatch in the middle.
  const port=toShell(p,1,[[first.a,inner],[first.b+.046,inner]],first.a,junction);
  const star=toShell(p,-1,[[greasers,inner],[first.b+.046,inner]],greasers,junction);
  const aBank=port.shape.slice(2),bBank=star.shape.slice(2).reverse();
  const shape=[...bBank,...aBank,...port.shape.slice(0,2),...star.shape.slice(0,2).reverse()];
  const shellEdges=[...bBank.slice(1).map((_,i)=>i),...aBank.slice(1).map((_,i)=>i+bBank.length)];
  const g={shape,opt:{banks:[star.opt,port.opt],shellEdges}};
  const watch=p.space('f-watch-three','Firemen · third watch','crew sleeping quarters',g.shape,
    {...g.opt,finish:'lino',berths:53,racks:27,note:'53 men in the British inquiry and on the plan. Rack positions and one single inferred from the available floor.'});
  p.opening(watch,'Y',first.a,3.014,.827,{status:'symbol',side:'aft'});
  for(const [id,name,purpose,from,to] of [['f-chain-locker','Chain locker','chain locker',junction,A],
    ['f-peak-store','Forepeak','store',A,p.deck.strips.at(-1).b-.37]]){
    const q=fullSpan(p,from,to);
    p.space(id,name,purpose,q.shape,{...q.opt,contents:from===junction?[]:['shelves','shelves','cabinet'],note:'No through access at A.'});
  }
  return {watch,greasers,closure,junction};
}
