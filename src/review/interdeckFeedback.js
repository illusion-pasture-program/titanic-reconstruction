// The first notebook bound answers to the whole inventory. Preserve the
// original record. Only unchanged items can keep a full individual answer.
const previous='d613575ffa7069db88ab86ad1bfad46b9cbbd252f97b601dc30bfd0604a1cb3a';
const parent='039123620c5f208a29dcc8fa5e7024a04cc4164a12ae19d4fc36ad23b1dcfa55';
const original={
  'bridge-fore':'0ad22836142e92b94cbef8d3f555f6cfd2da24235b3c85e6eedb7e31d35e38b9',
  'bridge-low-0':'a2de7dbc78f0e5069139f8bed7025ee0120a52d46ac411b0aa80ff42aca95ea6',
  'bridge-up-0':'a728353d47a2dbda6b41118a72b3ca5527c93fde4ad46df3338708da8a24efd4',
  stewards:'0e4f475044c6aefda2f8696aa2b512cc56ccf286ac4cd66581d5093d4fc73ab3',
  dining:'bfa140500e966debd2d8e40a42cbec6d509b47e2bca9913e55363add3b364ed8',
  recess:'699c3dab277436b51655487bed3e9f8a8dec1a922a10c27177022ff8393ef40d'
};
async function hash(value,round=false){
  const json=JSON.stringify(value,round?(_,n)=>typeof n==='number'?Number(n.toFixed(8)):n:null);
  const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(json));
  return Array.from(new Uint8Array(bytes),n=>n.toString(16).padStart(2,'0')).join('');
}
export async function notebookScope(receipt,{list,coverage}){
  // Ignore differences in the last floating point bits between JS engines.
  const scope=await hash([receipt.scope,list,coverage],true);
  const fingerprints=new Map(await Promise.all(list.map(async i=>[i.id,await hash([receipt.scope,i],true)])));
  const unchanged=new Set();
  if(receipt.scope===parent)for(const i of list){
    if(original[i.id]&&original[i.id]===await hash([receipt.scope,i]))unchanged.add(i.id);
  }
  function parse(records){
    return records.flatMap(({text,id:key,at})=>{
      let n;
      try{n={...JSON.parse(text),key,at};}catch{return [];}
      if(n.scope===scope)return [n];
      if(n.scope===previous&&receipt.scope===parent){
        if(n.action==='agree'){
          if(unchanged.has(n.id))return [n];
          if(['bridge-aft-p','restaurant'].includes(n.id))return [{...n,action:'route'}];
        }
        if(['comment','flag','resolve'].includes(n.action))return [n];
      }
      if(n.parent===receipt.scope){
        if(['comment','flag','resolve'].includes(n.action))return [n];
        if(n.action==='agree'&&n.fingerprint&&n.fingerprint===fingerprints.get(n.id))return [n];
      }
      return [];
    });
  }
  return {parse,identity:id=>({scope,parent:receipt.scope,fingerprint:fingerprints.get(id)})};
}

export const followUp=['tower','court'];
export const guide={
  tower:['Does the orange L follow both black walls around the spiral on C?','Check the left and bottom edges of the stair pocket. The dashed circle is the shared shaft, still 15 cm off the drawn hub here.','','Yes, the L fits'],
  court:['Does the orange line rise toward the bow at about the same rate as the ink?','Compare the gap at both ends. A small vertical offset is fine. The model shows E deck above the court, before ceiling finishes.','','Yes, the slope fits'],
  'second-g':['Access to G accepted','The inquiry establishes the route. The G plan shows a port run. Its precise turn at F is still unknown.','',''],
  'bridge-aft-s':['Use the same distance from centre on both sides?','Both NARA plans show this ladder. The drawings disagree by 1.50 m across the ship. The trial mirrors the pair at 10.60 m from centre and attaches both tops to the B edge.','Compare the orange uphill arrows.','Keep mirrored pair'],
  'bridge-aft-p':['Does the port ladder meet the bridge edge?','NARA takes precedence here. Titanic’s drawings show the ladder at the straight edge. The 1911 version has it on the angled return by the crane.','Compare the orange uphill arrows.','Keep placement'],
  restaurant:['Does the spiral meet D beside the casing?','The preview joins the revised C opening to a solid landing on D. No hole is cut through D.','Check the circle against the round stair.','Yes, it meets D']
};
