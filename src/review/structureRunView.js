import {windows,groups} from './structureRun.js';
import {acceptedSection} from '../ship/acceptedWallM.js';
const $=id=>document.getElementById(id);
export const runWindows=Object.fromEntries(Object.entries(windows).map(([k,v])=>[k,v.slice(1)]));
export function runGuide({c,X,Y,w,h,s,panel,step}){
  const [,,u,v,span,{trace,tag,ref,refName}]=panel;
  const [tx,ty]=panel[5].target??[u,v];
  const x=X(tx),y=Y(ty),gap=Math.min(71,(panel[5].gap??span*.108)*s);
  const orange='#d95105',muted='#235c64';
  const screen=([a,b])=>[X(a),Y(b)];
  const pts=trace.map(screen);
  const vertical=step.group===0,dir=step.id==='port'?-1:1;
  const box=pts.reduce(([l,t,r,b],[a,z])=>[Math.min(l,a),Math.min(t,z),Math.max(r,a),Math.max(b,z)],[x,y,x,y]);
  const pad=gap+11;
  c.save();
  c.beginPath();c.rect(0,0,w,h);
  c.roundRect(box[0]-pad,box[1]-pad,box[2]-box[0]+2*pad,box[3]-box[1]+2*pad,14);
  c.fillStyle='#0e212b74';c.fill('evenodd');
  function path(arr,compare){
    c.beginPath();arr.forEach(([a,b])=>c.lineTo(a,b));
    c.setLineDash(compare?[7,6]:[]);c.lineJoin='round';c.lineCap='round';
    c.globalAlpha=compare?.61:1;
    c.lineWidth=compare?4:6;c.strokeStyle='#fff8ee';c.stroke();
    c.lineWidth=compare?2:3.7;c.strokeStyle=compare?muted:orange;c.stroke();
    c.globalAlpha=1;c.setLineDash([]);
  }
  c.save();c.beginPath();c.rect(0,0,w,h);
  c.moveTo(x+gap,y);c.arc(x,y,gap,0,Math.PI*2);c.clip('evenodd');
  if(step.id==='eFlare'){
    const [a,b]=pts.at(-2);
    c.beginPath();c.rect(0,0,w,h);c.moveTo(a+gap,b);c.arc(a,b,gap,0,Math.PI*2);c.clip('evenodd');
  }
  if(ref.length)path(ref.map(screen),true);
  if(panel[5].strokes){
    for(const stroke of panel[5].strokes)path(stroke.map(screen),false);
  }else path(pts,false);
  c.restore();
  function label(text,a,b,compare){
    c.font='bold 13px Segoe UI, sans-serif';c.textBaseline='middle';
    const width=c.measureText(text).width+20;
    a=Math.max(6,Math.min(w-width-6,a-width/2));
    b=Math.max(20,Math.min(h-20,b));
    c.fillStyle=compare?'#edf7f6e3':'#ffa04d';
    c.beginPath();c.roundRect(a,b-14,width,28,5);c.fill();
    c.fillStyle=compare?muted:'#301b09';c.fillText(text,a+10,b);
  }
  if(x<0||y<0||x>w||y>h){c.restore();return;}
  const under=step.id==='starboard'&&panel[0]==='g';
  const diagonal=step.id==='aftRim'||step.id==='n';
  const direction=panel[5].direction;
  const [side,down]=({left:[-1,0],right:[1,0],lowerRight:[.71,.71],lowerLeft:[-.71,.71],
    upperRight:[.71,-.71],upperLeft:[-.71,-.71],diagonal:[-.71,.71]})[direction]??[diagonal?-.71:vertical&&!under?dir:0,diagonal?.71:vertical&&!under?0:1];
  const start=Math.max(15,Math.min(35,gap*.61));
  const dist=Math.max(gap+17,start+22);
  path([[x+side*dist,y+down*dist],[x+side*(start+7),y+down*(start+7)]],false);
  c.save();c.translate(x+side*start,y+down*start);
  c.rotate(-Math.atan2(side,down));c.beginPath();c.moveTo(0,0);c.lineTo(-7,12);c.lineTo(7,12);c.closePath();
  c.strokeStyle='white';c.lineWidth=1.5;c.stroke();c.fillStyle=orange;c.fill();c.restore();
  label(tag,x+side*(dist+54),y+down*(dist+(diagonal||side&&down?27:12)),false);
  if(step.id==='stop')label(refName,x-side*140,Y(ref[0][1])+26,true);
  else if(refName&&w>385&&h>245){
    const [a,b]=screen(step.id==='down'?ref[1]:ref[Math.floor((ref.length-1)/2)]);
    const far=direction?x-side*(dist+53):vertical?x-dir*(dist+52):Math.max(82,Math.min(w-82,a+(b>y+gap*.5?95:0)));
    const top=direction?y-dist-20:vertical?y-48:b>y+gap*.5?y+dist+27:y-dist-22;
    if(top>52&&a>0&&a<w&&b>0&&b<h){
      path([[far,top],[a,b]],true);label(refName,far,top,true);
    }
  }
  c.restore();
}

export function runEvidence(step,report){
  $('title').textContent=groups[step.group]+' · '+step.title;
  $('explain').textContent=step.detail;
  const rows=[];
  const coord=pair=>pair.map(n=>n.toFixed(2)).join(' / ');
  report.data[step.id].forEach(({points},i)=>{
    const label=step.panels[i][1],j=1;
    const {xyz:[x,y,z],earlier,nominal}=points[j];
    rows.push([label+' · '+(step.group?'station / height':'station / port'),coord(step.group?[x,z]:[x,y])+' m'],
      ['Earlier alignment',coord(earlier)+' m']);
    if(step.group&&nominal!==null)rows.push(['Relative to general deck',Math.round(100*(z-nominal))+' cm']);
    if(step.group&&points.length===4)rows.push(['Change to next corner',Math.round(100*(points[2].xyz[2]-z))+' cm']);
  });
  $('metrics').replaceChildren(...rows.map(([label,v])=>{
    const row=document.createElement('div'),b=document.createElement('b');b.textContent=v;row.append(label,b);return row;
  }));
  $('limit').textContent='Values at the second vertex of each trace, measured from the aft perpendicular. '+(step.group?
    'Heights are above the keel using the accepted profile scales. Earlier values use the archived local warp. No new ties are fitted.':
    'Positive offsets are to port. The independent deck trial uses N and L without tying M. Earlier values use the live sheet registration. The two drawings are from the same 1911 plate.');
  $('evidence').showModal();
}

// Trace strips show observations at scale. Their thickness and separation
// are display aids and never become dimensions in the model.
export function runReport({data}){
  function draw(step,trial,{line,face}){
    const plan=step.group===0;
    const colors=[0xffa04d,0x7ddbcc];
    if(plan){
      const {path}=acceptedSection();
      if(step.id==='face')line(path.map(([x,z])=>[x,0,z]),0xeaf4f6);
    }
    data[step.id].forEach(({points},i)=>{
      const pts=points.map(({xyz:[x,y,z],earlier:[a,b]})=>plan?
        [trial?x:a,trial?y:b,z]:[trial?x:a,i?-.7:.7,trial?z:b]);
      for(let k=1;k<pts.length;k++){
        const prev=pts[k-1],next=pts[k];
        const offset=([x,y,z])=>plan?[x,y,z-.16]:[x,y-.32,z];
        face([prev,next,offset(next),offset(prev)],colors[i],.84);
      }
      if(!plan&&points.every(p=>Number.isFinite(p.nominal)))
        line(points.map(({xyz,nominal})=>[xyz[0],i?-.7:.7,nominal]),0x738c99);
    });
    return 'Orange shows the left drawing, teal the right. '+(plan?
      'Traces sit at G and the switchboard shelf for comparison. '+(step.id==='face'?'White shows the approved section. ':''):
      'The two traces are separated sideways for visibility. Grey shows the general deck height. ')+
      'Only the drawn runs are shown. Strip thickness is illustrative.';
  }
  return {before:{},trial:{},data,draw};
}