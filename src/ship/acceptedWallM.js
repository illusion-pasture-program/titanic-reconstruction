import receipt from '../../data/accepted/wall-m.json' with {type:'json'};
import {wallSection} from './wallM.js';

// The section is approved. The preview's narrow cut is a display convention,
// never a measured footprint or a new control on a deck sheet.
export function acceptedSection(options){
  if(receipt.status!=='approved'||receipt.approval.unit!=='wall-m'||receipt.scope!==receipt.approval.scope||
    receipt.version!==receipt.approval.draftVersion+1||!['top','bottom'].every(id=>receipt.confirmed.includes(id)))
    throw Error('M / missing switchboard section approval');
  return {...wallSection(options),scope:receipt.scope,breadth:null};
}
export const displayHalf=1.3;
export function displayCut({x,dx,top,bottom},z,half=displayHalf){
  if(z==null||z>=top||z<=bottom)return null;
  return [[x,half],[x+dx,half],[x+dx,-half],[x,-half]];
}
export function platePanels(section,levels,breadth,half=displayHalf){
  const {x,top,bottom,dx}=section,fore=x+dx;
  const zs=[...new Set([...levels,top,bottom])].sort((a,b)=>a-b);
  if(!(half>0&&zs[0]<bottom&&zs.at(-1)>top))throw Error('M / switchboard / z or breadth outside plate');
  const panels=[];
  for(let i=1;i<zs.length;i++){
    const a=zs[i-1],b=zs[i],inside=a>=bottom&&b<=top;
    const w=breadth(x,a),v=breadth(x,b);
    if(!inside){panels.push([[x,-w,a],[x,w,a],[x,v,b],[x,-v,b]]);continue;}
    if(!(Math.min(w,v,breadth(fore,a),breadth(fore,b))>half))throw Error('M / switchboard / y outside hull');
    for(const s of [-1,1]){
      const y=half*s;
      panels.push([[x,y,a],[x,s*w,a],[x,s*v,b],[x,y,b]],
        [[x,y,a],[fore,y,a],[fore,y,b],[x,y,b]]);
    }
    panels.push([[fore,-half,a],[fore,half,a],[fore,half,b],[fore,-half,b]]);
  }
  for(const z of [top,bottom])panels.push([[x,-half,z],[fore,-half,z],[fore,half,z],[x,half,z]]);
  return panels;
}