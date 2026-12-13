import {macroReceipt,interpolate} from '../../alignment/profile-datum.mjs';
import {toPaper} from './deckStairGuide.js';

export function paperOverlay({step,c,X,Y},report,d){
  const {keel,scale,stations}=macroReceipt.calibrated[step.plan?'profile':d]??macroReceipt.calibrated.profile;
  const inverse=stations.map(([u,x])=>[x,u]);
  const paper=step.plan?toPaper(report.axes[d]):([x,z])=>{
    const u=interpolate(inverse,x);return [u,interpolate(keel,u)-z*scale];
  };
  c.save();c.setLineDash([7,5]);c.globalAlpha=.8;
  const line=pts=>{
    c.beginPath();pts.map(paper).forEach(([u,v])=>c.lineTo(X(u),Y(v)));
    c.lineWidth=4;c.strokeStyle='#fff';c.stroke();c.lineWidth=2.4;c.strokeStyle='#00665b';c.stroke();
  };
  return {line,finish:()=>c.restore()};
}

export function traceBand(pts,color,step,{face,line}){
  for(let j=1;j<pts.length;j++){
    const a=pts[j-1],b=pts[j],v=step.plan?1:2,dx=b[0]-a[0],dv=b[v]-a[v];
    const k=.024/Math.hypot(dx,dv);
    if(!Number.isFinite(k))continue;
    const side=(p,s)=>{const q=p.slice();q[0]-=s*dv*k;q[v]+=s*dx*k;return q;};
    face([side(a,-1),side(b,-1),side(b,1),side(a,1)],color,.93);
  }
  const [x,y,z]=pts[1];line([[x,y,z-.15],[x,y,z+.15]],color);
}