import {levels} from '../ship/envelope.js';
import {deckName} from '../ship/interdeck.js';
import {centre,deckOf} from '../ship/interdeckSurvey.js';
export const $=id=>document.getElementById(id);
export const clamp=(n,a,b)=>Math.max(a,Math.min(n,b));
export const isProfile=d=>d==='profile'||d==='profileIII';
export const title=d=>d==='profile'?'NARA · Profile':d==='profileIII'?'1911 · Plate III':(d.startsWith('nara-')?'NARA':'1911')+' · '+deckName(deckOf(d));
const nara=d=>'nara-'+d.toLowerCase();
export function height(ship,d,x,y){
  const strip=ship.floors.find(f=>f.d===d)?.strips.find(s=>x>=s.a&&x<=s.b);
  return strip?.z(x,y);
}
function setup(el){
  const w=el.clientWidth,h=el.clientHeight,k=devicePixelRatio;
  el.width=w*k;el.height=h*k;const g=el.getContext('2d');g.scale(k,k);
  return {g,w,h};
}
function path(g,points,close=true){
  g.beginPath();points.forEach(([a,b],i)=>i?g.lineTo(a,b):g.moveTo(a,b));if(close)g.closePath();
}
function dot(g,x,y,r,color){
  g.beginPath();g.arc(x,y,r,0,2*Math.PI);g.fillStyle=color;g.fill();
}
const orange='#ff9a38';
export function drawings(ship,report,spec,survey,select,blank,pin){
  const {list,maps}=survey;
  let item,zoom=1,pan=[0,0],place=false,ink=false,drag,spots=[],pinAt,revisit,matching=false;
  const ims={},map=$('map'),frames=[$('left'),$('right')],menus=[$('first'),$('second')];
  const plans=Object.keys(maps);
  const imageURL=d=>isProfile(d)?'/evidence/plans/'+spec[d].file:(d.startsWith('nara-')?'/alignment/':'/evidence/plans/')+report.sheets[d].plan.file;
  for(const m of menus){
    m.replaceChildren(...plans.map(d=>new Option(title(d),d)));
    m.onchange=()=>{fit();};
  }
  function overview(){
    if(!item)return;
    const {w,h,g}=setup(map),row=h/11,scale=(w-85)/275,x=a=>74+(a+10)*scale,y=d=>(10.5-levels.indexOf(d))*row;
    spots=[];
    for(const f of ship.floors){
      const top=y(f.d),hot=item.decks.includes(f.d);
      if(hot){g.fillStyle='#23373a';g.fillRect(0,top-row/2,w,row);}
      g.font='600 '+clamp(row*.64,10,13)+'px Segoe UI';g.fillStyle=hot?'#ffb775':'#afc2c3';g.fillText(deckName(f.d),6,top+4);
      for(const s of f.strips){
        const pts=[];
        for(let j=0;j<=28;j++){
          const a=s.a+(s.b-s.a)*j/28;
          pts.push([x(a),s.width(a)*row/37]);
        }
        path(g,[...pts.map(([u,v])=>[u,top-v]),...pts.reverse().map(([u,v])=>[u,top+v])]);
        g.fillStyle=hot?'#496169':'#29464f';g.fill();
      }
    }
    const active=x(item.xy[0]);
    g.fillStyle='#ffaf5520';g.fillRect(active-7,0,14,h);
    g.setLineDash([2,3]);g.strokeStyle='#ffc58aba';path(g,[[active,0],[active,h]],false);g.stroke();g.setLineDash([]);
    for(const i of [...list.filter(i=>i!==item),item]){
      const hot=i===item,lead=i.kind==='lead';
      const markers=lead?i.stations.map(s=>({d:s.d,p:[s.pos]})):i.marks;
      for(const m of markers){
        if(['tread','spiral','up','landing'].includes(m.role))continue;
        const pos=m.p.map(([u,v])=>[x(u),y(m.d)-v*row/37]),[a,b]=centre(pos);
        if(lead){
          if(hot)dot(g,a,b,6.5,'#281705');
          dot(g,a,b,hot?4.8:i.local?1.8:2.8,hot?orange:i.local?'#b6ab91':'#f2d398');
        }else{
          path(g,pos,i.kind!=='wall');g.lineWidth=hot?2:1;
          g.strokeStyle=hot?orange:i.kind==='wall'?'#6d8a92':'#63c3b8';g.stroke();
          if(i.kind!=='wall'){g.fillStyle=hot?orange:'#53baaa66';g.fill();}
        }
        spots.push({i,d:m.d,a,b,wall:i.kind==='wall',pos});
      }
    }
    map.lookup=(a,b)=>{
      const d=levels[10-clamp(Math.floor(b/row),0,10)];
      const near=spots.filter(s=>s.d===d).map(s=>[s,Math.hypot(s.a-a,s.b-b)*(s.wall?1.35:1)]).sort((a,b)=>a[1]-b[1]);
      return {d,xy:[(a-74)/scale-10,(y(d)-b)*37/row],i:near.find(([,dist])=>dist<7)?.[0].i};
    };
  }
  map.onpointermove=e=>{
    const {d,i,xy}=map.lookup(e.offsetX,e.offsetY);
    const tip=$('tip');tip.hidden=false;tip.textContent=deckName(d)+'  ·  '+(i?.name??'Inspect this area')+'  ·  '+xy[0].toFixed(1)+' m';
    tip.style.bottom=e.offsetY>map.clientHeight/2?'auto':'4px';tip.style.top=e.offsetY>map.clientHeight/2?'4px':'auto';
  };
  map.onpointerleave=()=>$('tip').hidden=true;
  map.onclick=e=>{
    const {i,d,xy}=map.lookup(e.offsetX,e.offsetY);$('tip').hidden=true;
    document.body.classList.remove('expanded');$('expand').textContent='Expand map';
    if(i&&!e.shiftKey&&!place)select(i,d);else blank(d,xy);
  };
  $('expand').onclick=()=>{$('expand').textContent=document.body.classList.toggle('expanded')?'Close map':'Expand map';overview();};
  function paper(el,sheet){
    const {g,w,h}=setup(el),profile=isProfile(sheet),d=deckOf(sheet);
    const pocket=item.id==='tower'&&!profile&&item.decks.includes(d);
    const before=pocket&&el===frames[1]&&menus.every(m=>m.value==='nara-c');
    const ceiling=item.id==='court'&&profile;
    let im=ims[sheet];
    if(!im){
      im=ims[sheet]=new Image();
      im.onload=im.onerror=draw;
      im.src=imageURL(sheet);
    }
    if(!im.complete||!im.naturalWidth){
      g.fillStyle='#372d22';g.fillText(im.complete?'Drawing unavailable':'Reading drawing…',15,h/2);return;
    }
    const [x,y]=item.xy;
    const z=item.decks.map(l=>height(ship,l,x,y)).filter(Number.isFinite);
    const z0=z.length?(Math.max(...z)+Math.min(...z))/2:14;
    const mid=ceiling&&item.profile.E[Math.floor(item.profile.E.length/2)];
    let base=ceiling?mid:profile?[x,z0]:pocket?survey.preview.spiral.centre:item.xy;
    if(revisit&&(revisit.sheet===sheet||!profile&&!isProfile(revisit.sheet))){
      const inView=ceiling&&Math.abs(revisit.p[0]-mid[0])<5&&Math.abs(revisit.p[1]-mid[1])<1;
      if(!inView)base=revisit.p;
    }
    const projection=maps[sheet],reading=item.run?.pair&&item.run.reads.find(m=>m.sheet===sheet);
    const match=matching&&reading&&!revisit;
    // Translate the paper as a whole in this view only. Screen-to-source
    // remains exact for pins. Never feed the comparison into the solver.
    const origin=match?[reading.raw[0]-item.run.length*15,reading.raw[1]]:projection.pixel(base);
    const wide=item.kind==='wall'||item.kind==='well'||item.id==='Firemen’s passage';
    const width=profile?Math.max(16,item.width+6):reading?7:wide?Math.max(18,item.width+5):Math.max(10,item.width+5);
    const tall=profile?Math.max(10,...z.map(q=>Math.abs(z0-q)*2+5)):reading?5:wide?32:item.id==='court'||item.id==='tower'?10:item.kind==='lead'?7:10;
    const s=(pocket?Math.min(w/4.2,(h-54)/3.35):ceiling?Math.min(w/11.6,(h-45)/3.6):Math.min(w/width,(h-36)/tall))*zoom/30;
    const cx=w/2+pan[0]*s,cy=h/2+16+pan[1]*s;
    const screen=([u,v])=>[cx+(u-origin[0])*s,cy+(v-origin[1])*s];
    const to=p=>screen(projection.pixel(p));
    el.raw=(a,b)=>[(a-cx)/s+origin[0],(b-cy)/s+origin[1]];
    el.scale=s;
    const [l,t]=screen([0,0]);
    g.drawImage(im,l,t,im.width*s,im.height*s);
    if(ink)return;
    const marks=item.marks.filter(m=>m.d===d);
    const points=marks.filter(m=>m.role==='reading'&&m.sheet===sheet);
    const focus=match||revisit?origin:points.length?centre(points.map(m=>m.raw)):origin;
    const [a,b]=screen(focus);
    const rx=Math.max(40,Math.min(w*.48,Math.max(item.width/2+.85,2.1)*30*s)),ry=Math.max(38,Math.min(h*.49,(wide||profile?16:item.kind==='lead'?2:4)*30*s));
    if(!profile&&!wide&&!['blank','court','tower'].includes(item.id)){
      g.fillStyle='#18222642';g.beginPath();g.rect(0,0,w,h);g.roundRect(a-rx,b-ry,rx*2,ry*2,16);g.fill('evenodd');
    }
    function line(p,color,dash=[],lw=1.5,closed=true){
      path(g,p,closed);g.lineWidth=lw;g.setLineDash(dash);g.strokeStyle=color;g.stroke();g.setLineDash([]);
    }
    function spotlight(x,y,width,height){
      g.fillStyle='#10212966';g.beginPath();g.rect(0,0,w,h);
      g.roundRect(x,y,width,height,9);g.fill('evenodd');
    }
    function label(text,x,y,accent=false){
      g.font='bold 13px Segoe UI';
      const size=g.measureText(text).width+18;
      g.fillStyle=accent?'#713509':'#13333a';g.fillRect(x-size/2,y-12,size,24);
      g.fillStyle='#fff';g.fillText(text,x-size/2+9,y+4);
    }
    if(!profile){
      for(const i of list)if(!match&&!pocket&&i.kind!=='lead'&&i!==item)for(const m of i.marks){
        if(m.d!==d||!['wall','cut','base','passage'].includes(m.role))continue;
        if(item.id==='restaurant'&&i.id==='steer engineer stair port')continue;
        line(m.p.map(to),'#1768788c',[5,5],1.3,m.role!=='wall');
      }
      if(pocket){
        const [u,v]=to(survey.preview.spiral.centre);
        spotlight(u-40*s,v-38*s,76*s,77*s);
        const circle=before?ship.cuts.find(c=>c.name===survey.preview.spiral.name&&c.deck==='C').outline:item.shaft;
        line(circle.map(to),'#087594ba',[6,5],2);
      }
      for(const m of marks){
        if(['reading','up','comparison'].includes(m.role))continue;
        const p=m.p.map(to);
        if(m.role==='extent')line(p,'#176878aa',[4,4]);
        else if(item.id==='tower'&&m.role==='trial'){
          const corner=(before?survey.preview.tower[0].outline.map(to):p).slice(2,5);
          line(corner,before?'#ffffffbd':'#733106',[14,10],4,false);
          line(corner,before?'#405760':orange,[14,10],2.5,false);
        }
        else if(m.role==='wall'||m.role==='trial')line(p,'#e36800',[11,4],3,m.role==='trial');
        else line(p,'#ba5204',[],['tread','spiral'].includes(m.role)?1:2);
      }
      for(const m of points)if(m.rect)line(m.rect.map(to),'#a84a05ad',[4,4]);
      if(!points.length&&item.kind==='lead'&&item.id!=='blank'&&!marks.some(m=>m.role==='trial')){
        const pos=item.stations.find(v=>v.d===d)?.pos??item.xy;
        const [u,v]=to(pos);
        g.beginPath();g.arc(u,v,26,0,Math.PI*2);g.strokeStyle='#116177';g.lineWidth=2;g.setLineDash([5,5]);g.stroke();g.setLineDash([]);
      }
    }
    const ring=(a,b,r,color)=>{
      for(let j=0;j<4;j++){
        g.beginPath();g.arc(a,b,r,j*Math.PI/2-.49,j*Math.PI/2+.49);
        g.strokeStyle='#452805';g.lineWidth=5;g.stroke();g.strokeStyle=color;g.lineWidth=3;g.stroke();
      }
    };
    if(item.run&&['B','C'].includes(d)){
      const [px,py]=projection.pixel(item.run.up[1]);
      const runPoint=q=>{
        const [u,v]=projection.pixel(q);
        return match?screen([u-px+reading.raw[0],v-py+reading.raw[1]]):screen([u,v]);
      };
      const p=item.run.outline.map(runPoint),[[u,v],[x,y]]=item.run.up.map(runPoint);
      line(p,'#66320a',[],3);line(p,orange,[],2);
      const angle=Math.atan2(y-v,x-u);
      const wing=a=>[x-10*Math.cos(angle+a),y-10*Math.sin(angle+a)];
      const arrow=[[u,v],[x,y],wing(.55),[x,y],wing(-.55)];
      line(arrow,'#673100',[],5,false);line(arrow,orange,[],3,false);
    }else if(points.length&&item.id!=='restaurant'&&!marks.some(m=>m.role==='trial'))ring(...screen(focus),clamp((points.length>1?65:46)*s,17,Math.min(h,w)*.36),orange);
    if(profile){
      const court=item.id==='court',second=item.id==='second-g';
      for(const l of court||second?['G','F','E']:item.decks){
        if(court){
          const points=item.profile[l].map(to),[u,b]=points[0],[v,e]=points.at(-1);
          if(l==='E'){
            spotlight(u-14,Math.min(b,e)-32,v-u+28,64+Math.abs(e-b));
            line(points,'#783709',[15,10],4,false);
            line(points,orange,[15,10],2.5,false);
            for(const [x,y,name] of [[u,b,'Aft'],[v,e,'Bow']]){
              line([[x,y-30],[x,y-6]],'#853b04',[],2,false);
              label(name,x,y-42,true);
            }
          }else{
            const col='#195664';
            if(l==='F')line([[u-36,b],[u,b]],col,[6,4],2,false);
            else line(points,col,[7,5],2,false);
            label(l==='G'?'G · Floor':'F · Gallery',Math.max(u,50),b+15);
          }
          continue;
        }
        const pos=item.stations?.find(t=>t.d===l)?.pos??item.xy,z=height(ship,l,...pos);
        if(!Number.isFinite(z))continue;
        const [a,b]=to([pos[0],z]);
        if(second){
          const name={G:'G · Access',F:'F · Last modeled flight',E:'E'}[l];
          const ref=l==='G';
          const u=a,v=a+26;
          g.font='600 12px Segoe UI';
          const len=g.measureText(name).width+14;
          const left=clamp(v+6,5,w-len-5);
          const col=ref?'#205a66':'#a44b05';
          line([[u-8,b],[v,b]],col,[7,5],2,false);
          g.fillStyle=col;g.fillRect(left,b-10,len,20);g.fillStyle='white';g.fillText(name,left+7,b+4);
          continue;
        }
        line([[a-28,b],[a-6,b],[a+6,b],[a+28,b]],'#ba5204',[6,4],2,false);
        g.fillStyle='#713407';g.font='bold 13px Segoe UI';g.fillText(deckName(l),a+32,b+4);
      }
    }
    if(pinAt?.sheet===sheet)ring(...screen(pinAt.raw),11,'#fc4764');
    if(ceiling||pocket){
      const caption=ceiling?'E deck · Ink rises ≈ '+Math.round(item.checks.find(c=>c.sheet===sheet).rise*100)+' cm':
        before?'Before · Copied from D':d==='C'?'Revised · C corner':d==='D'?'Approved · D corner':'Comparison · '+deckName(d);
      label(caption,w/2,h-19,!before);return;
    }
    const caption=profile?'Projected heights':reading?match?'Tops matched · translation only':'Master fit · arrow up':item.run&&['B','C'].includes(d)?'Proposed run · arrow up':item.id==='tower'&&d==='D'?'Approved D rim':marks.some(m=>m.role==='trial')?'Proposed rim':item.id==='restaurant'&&d==='D'?'Proposed D landing':points.length?item.context?'Search area':'Plan reading':item.id==='blank'?'Free inspection':item.kind==='lead'?'Projected only':marks.length?'Published':'No published mark';
    g.font='600 12px Segoe UI';const lw=g.measureText(caption).width+18;
    g.fillStyle='#0e252aec';g.fillRect(7,h-29,lw,22);g.fillStyle='#fff';g.fillText(caption,16,h-14);
  }
  function draw(){
    if(!item)return;
    const atCheck=item.id==='tower'?menus[0].value==='nara-c':
      item.id==='court'?isProfile(menus[0].value):true;
    $('agree').disabled=!atCheck;
    $('returnCheck').hidden=atCheck;
    $('returnCheck').textContent=item.id==='tower'?'Return to NARA C':'Return to E slope';
    $('profile').textContent=isProfile(menus[1].value)?'Plan':'Profile';
    frames.forEach((el,j)=>paper(el,menus[j].value));
  }
  function fit(){zoom=1;pan=[0,0];draw();}
  function matchTops(value){
    matching=value;
    $('match').hidden=!item.run?.pair;
    $('match').textContent=matching?'Master fit':'Match tops';
    $('match').removeAttribute('aria-pressed');
  }
  $('match').onclick=()=>{
    revisit=null;matchTops(!matching);
    menus[0].value='nara-c';menus[1].value='nara-b';fit();
  };
  for(const [i,el] of frames.entries()){
    el.onpointerdown=e=>{
      if(place){
        const sheet=menus[i].value,raw=el.raw?.(e.offsetX,e.offsetY),p=raw&&maps[sheet].world(raw);
        if(p){pinAt={sheet,raw,p};draw();pin(pinAt);}
        else $('saved').textContent='Pick a spot inside the scan.';
        return;
      }
      el.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY,...pan];
    };
    el.onpointermove=e=>{if(drag){pan=[drag[2]+(e.clientX-drag[0])/el.scale,drag[3]+(e.clientY-drag[1])/el.scale];draw();}};
    el.onlostpointercapture=()=>drag=null;
    el.onwheel=e=>{
      e.preventDefault();
      const k=clamp(zoom*Math.exp(-e.deltaY*.0018),.18,7);
      pan=[e.offsetX-el.clientWidth/2,e.offsetY-el.clientHeight/2-16].map((v,j)=>pan[j]+v*(zoom/k-1)/el.scale);
      zoom=k;draw();
    };
  }
  const hide=v=>{ink=v;$('ink').setAttribute('aria-pressed',v);draw();};
  $('ink').onclick=()=>hide(!ink);$('fit').onclick=()=>{revisit=null;fit();};
  $('profile').onclick=()=>{
    menus[1].value=isProfile(menus[1].value)?(!isProfile(initial[1])?initial[1]:
      item.id==='court'?'F':item.decks.find(d=>d!==deckOf(menus[0].value))??item.decks[0]):
      isProfile(initial[1])?initial[1]:'profile';
    draw();
  };
  let initial=[];
  function set(i,d,at){
    item=i;pinAt=at;revisit=at;ink=false;$('ink').setAttribute('aria-pressed',false);
    const sheets=[...new Set(i.marks.map(m=>m.sheet).filter(Boolean))];
    const levelsHere=i.decks;
    const one=at?.sheet??(d&&(sheets.find(s=>deckOf(s)===d)??d))??sheets[0]??levelsHere.at(-1);
    const other=levelsHere.find(q=>q!==deckOf(one)&&Math.abs(levels.indexOf(q)-levels.indexOf(deckOf(one)))===1);
    const two=i.id==='tower'&&!isProfile(one)&&maps[nara(deckOf(one))]?(one.startsWith('nara-')?deckOf(one):nara(one)):sheets.find(s=>deckOf(s)!==deckOf(one)&&(!other||deckOf(s)===other))??other??sheets.find(s=>s!==one)??(maps[nara(deckOf(one))]?nara(deckOf(one)):'profile');
    initial=[one,two];
    if(i.id==='tower'&&d==='D'&&!at)initial=['D','nara-c'];
    if(i.id==='court'&&isProfile(at?.sheet))initial=[at.sheet,at.sheet==='profile'?'profileIII':'profile'];
    if(!at&&!d){
      if(i.id==='court')initial=['profile','profileIII'];
      if(i.id==='second-g')initial=['G','profile'];
      if(i.id==='tower')initial=['nara-c','nara-c'];
    }
    matchTops(!!i.run?.pair&&!at);
    menus.forEach((m,j)=>m.value=initial[j]);overview();fit();
  }
  new ResizeObserver(overview).observe(map);
  new ResizeObserver(draw).observe(frames[0]);
  return {set,draw,hide,imageURL,menus,placing:v=>{place=v;document.body.classList.toggle('pin',v);}};
}
