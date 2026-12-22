import {existsSync,mkdirSync,readFileSync,writeFileSync,renameSync} from 'node:fs';
import {join} from 'node:path';
import {randomUUID} from 'node:crypto';

const xyz=v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite);
const label=s=>typeof s==='string'&&s.length<=300;
export function validPin(p){
  const v=p?.view;
  return !!v&&['outside','dock','slice','walk'].includes(v.mode)&&
    label(v.deck)&&xyz(v.feet)&&xyz(v.eye)&&xyz(v.target)&&
    [v.heading,v.pitch].every(Number.isFinite)&&[0,1,2].includes(v.light)&&
    xyz(p.point)&&label(p.part)&&label(p.place)&&typeof p.note==='string'&&
    p.note.trim().length>0&&p.note.length<=2000&&typeof p.resolved==='boolean';
}

// Each request changes one pin. Re-read inside the synchronous update
// so saving from two different tabs cannot replace the entire inbox.
export function walkPins(data,onSaved){
  const dir=join(data,'reviews'),file=join(dir,'walk-pins.json');
  const load=()=>existsSync(file)?JSON.parse(readFileSync(file,'utf8')):[];
  return async(req,res)=>{
    res.setHeader('Content-Type','application/json');
    res.setHeader('Cache-Control','no-store');
    function reply(status,data){res.statusCode=status;res.end(JSON.stringify(data));}
    try{
      if(req.method==='GET')return reply(200,load());
      if(req.method!=='POST')return reply(405,{});
      if(req.headers['content-type']?.split(';')[0]!=='application/json')return reply(415,{});
      req.setEncoding('utf8');
      let body='';
      for await(const chunk of req){
        body+=chunk;
        if(body.length>16384)return reply(413,{});
      }
      let pin;
      try{pin=JSON.parse(body);}catch{return reply(400,{});}
      if(!validPin(pin))return reply(400,{});
      const pins=load(),now=new Date().toISOString();
      if(pin.id){
        const old=pins.find(p=>p.id===pin.id);
        if(!old||old.revision!==pin.revision)return reply(409,{});
        pin={...old,resolved:pin.resolved,note:pin.note,updated:now,revision:old.revision+1};
        pins[pins.indexOf(old)]=pin;
      }else{
        pin={...pin,id:randomUUID(),created:now,updated:now,revision:1};
        pins.unshift(pin);
      }
      mkdirSync(dir,{recursive:true});
      writeFileSync(file+'.tmp',JSON.stringify(pins,null,2)+'\n');
      renameSync(file+'.tmp',file);
      try{onSaved?.();}catch(error){console.warn('Pin saved. HQ sync unavailable.',error);}
      return reply(200,pin);
    }catch(e){
      console.error('Walk pins',e);
      reply(500,{});
    }
  };
}
