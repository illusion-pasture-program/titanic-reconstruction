import {readFileSync,writeFileSync,existsSync,mkdirSync,renameSync} from 'node:fs';
import {join} from 'node:path';
import {randomUUID} from 'node:crypto';
import {byId,relations,limits,defaults} from '../src/review/uptakeSources.js';

function valid(data){
  const inRange=(n,a,b)=>Number.isFinite(n)&&n>=a&&n<=b;
  const string=(s,len)=>typeof s==='string'&&s.length<=len;
  const record=x=>x&&typeof x==='object'&&!Array.isArray(x);
  if(!record(data)||!record(data.pose)||!Array.isArray(data.links)||data.links.length>3000)return false;
  if(!Object.entries(limits).every(([key,[a,b]])=>inRange(data.pose[key],a,b)))return false;
  const ids=new Set();
  return data.links.every(l=>{
    if(!record(l)||!Number.isSafeInteger(l.id)||l.id<=0||ids.has(l.id)||!string(l.name,160)||
      !string(l.note,4000)||!Object.hasOwn(relations,l.relation)||!record(l.marks)||typeof l.fit!=='boolean')return false;
    ids.add(l.id);
    return Object.entries(l.marks).every(([id,m])=>{
      if(!Object.hasOwn(byId,id)||!record(m)||!Array.isArray(m.points))return false;
      const n=m.points.length;
      if(!(m.kind==='point'&&n===1||m.kind==='edge'&&n===2||m.kind==='trace'&&n>=2&&n<=1000))return false;
      return m.points.every(p=>Array.isArray(p)&&p.length===2&&inRange(p[0],0,byId[id].width)&&inRange(p[1],0,5600));
    });
  });
}

// Independent of the alignment workspace and of accepted or draft ship geometry.
export function uptakeLinks(root){
  const dir=join(root,'reviews'),file=join(dir,'uptake-links.json');
  const load=()=>existsSync(file)?JSON.parse(readFileSync(file,'utf8')):{version:0,links:[],pose:defaults};
  return async(req,res)=>{
    const send=(status,value)=>{
      res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store'});
      res.end(JSON.stringify(value));
    };
    try{
      if(req.method==='GET')return send(200,load());
      if(req.method!=='PUT')return send(405,{error:'Use GET or PUT'});
      let body='';
      req.setEncoding('utf8');
      for await(const chunk of req){body+=chunk;if(body.length>4000000)return send(413,{error:'File too large'});}
      const data=JSON.parse(body);
      if(!valid(data))return send(400,{error:'Invalid link data'});
      if(data.version!==load().version)return send(409,{error:'Another tab saved changes'});
      const sources=Object.fromEntries([...new Set(data.links.flatMap(l=>Object.keys(l.marks)))].map(k=>[k,byId[k]]));
      const doc={version:data.version+1,updated:new Date().toISOString(),coordinates:'Full page pixels, top left origin. Photo pose is a hypothesis.',sources,pose:data.pose,links:data.links};
      mkdirSync(dir,{recursive:true});
      const tmp=file+'.'+randomUUID()+'.tmp';
      writeFileSync(tmp,JSON.stringify(doc,null,2)+'\n');
      renameSync(tmp,file);
      send(200,{version:doc.version});
    }catch(e){send(e instanceof SyntaxError?400:500,{error:'Could not read or save links'});}
  };
}
