import receipt from '../data/accepted/macro.json' with {type:'json'};

if(receipt.status!=='approved'||receipt.approval?.unit!=='macro'||
   receipt.approval.scope!==receipt.scope||receipt.approval.revision!==receipt.revision||
   !['datum','aft','bow','step'].every(id=>receipt.confirmed.includes(id))){
  throw Error('Missing approved profile calibration');
}
export const macroReceipt=receipt;
export function interpolate(rows,u){
  let i=1;
  while(i<rows.length-1&&rows[i][0]<u)i++;
  const [[a,b],[x,y]]=[rows[i-1],rows[i]];
  return b+(y-b)*(u-a)/(x-a);
}

// The two profiles have a measured station axis and a single vertical
// scale each. Local ties measure disagreement with these axes.
export function calibratedProjection(plan,scan){
  if(plan.plane!=='profile')return null;
  const id={naraProfile:'profile',plateIII:'profileIII'}[plan.source];
  if(!id)return null;
  const {file,stations,keel,scale}=receipt.calibrated[id];
  if(plan.file!==file)throw Error('Profile source changed for '+id);
  return (x,y)=>{
    const [u,v]=scan(plan,[x,y]);
    return [interpolate(stations,u),(interpolate(keel,u)-v)/scale];
  };
}

export function previousGrid(id,bytes){
  const grid=receipt.previous.grids[id];
  if(bytes.byteLength!==4*(grid.cols+1)*(grid.rows+1))throw Error('Invalid comparison grid for '+id);
  const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
  return {...grid,offsets:Float64Array.from({length:bytes.byteLength/2},(_,i)=>view.getInt16(i*2,true)/10000)};
}
