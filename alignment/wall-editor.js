import {axes,metres} from './network.mjs';
import {lineAxis} from './shared-walls.mjs';

const $=id=>document.getElementById(id);
const names={x:['Aft','Forward'],y:['Starboard','Port'],z:['Bottom','Top']};
const label=(axis,side)=>side==='line'?axis.toUpperCase()+' line':names[axis][side==='high'?1:0]+' wall';
const same=(a,b)=>a.id===b.id && a.side===b.side;

export function wallEditor(plans,update,draw){
  const source=$('wall-source'),sheet=$('wall-sheet'),target=$('wall-target');
  const form=$('wall-form'),toggle=$('wall-toggle'),add=$('wall-add');
  let state,options=[],candidates=[],highlights=[];
  const from=()=>options[source.selectedIndex];
  const to=()=>candidates[target.selectedIndex-1];

  function faces(o){
    if(!o || !['box','line'].includes(o.kind) || o.points.length<2)return [];
    const p=plans[o.deck],ax=axes(p),raw=o.points.map(s=>metres(p,s));
    const points=state.geometry[o.id]??raw;
    const ix=raw.map((_,i)=>i);
    function face(axis,side,indices){
      const a=ax.indexOf(axis);
      return {o,axis,side,indices,ref:{id:o.id,side},
        position:indices.reduce((s,i)=>s+points[i][a],0)/indices.length};
    }
    if(o.kind==='line')return [face(lineAxis(o,ax,raw),'line',ix)];
    return ax.flatMap((axis,a)=>{
      const order=[...ix].sort((i,j)=>raw[i][a]-raw[j][a]);
      return [face(axis,'low',order.slice(0,2)),face(axis,'high',order.slice(-2))];
    });
  }

  function show(open){
    form.hidden=!open;
    toggle.textContent=open?'Cancel':'Share a wall';
    toggle.setAttribute('aria-expanded',String(open));
    if(open)chooseSource();
    else render(state);
    draw();
  }
  toggle.onclick=()=>show(form.hidden);

  function chooseSource(){
    const f=from(),prev=sheet.value;
    const choices=Object.entries(plans).filter(([,p])=>axes(p).includes(f.axis));
    sheet.replaceChildren(...choices.map(([d,p])=>new Option(d===f.o.deck?'This drawing · '+p.label:p.label,d)));
    sheet.value=choices.some(([d])=>d===prev)?prev:f.o.deck;
    chooseTarget();
  }

  function chooseTarget(){
    const f=from(),d=sheet.value;
    candidates=state.observations.filter(o=>o.deck===d&&o.feature!==f.o.feature&&!o.hold&&!o.pendingMirror)
      .flatMap(faces).filter(g=>g.axis===f.axis)
      .sort((a,b)=>Math.abs(a.position-f.position)-Math.abs(b.position-f.position));
    target.replaceChildren(new Option(candidates.length?'Choose a wall…':'No compatible walls',''),
      ...candidates.map((g,i)=>new Option(g.o.feature+' · '+label(g.axis,g.side)+' · '+g.position.toFixed(2)+' m',String(i))));
    preview();
  }

  function preview(){
    const f=from(),g=to();
    highlights=[f,...(g&&g.o.deck===f.o.deck?[g]:[])];
    const duplicate=g&&state.links.some(l=>l.axis===f.axis&&
      ((same(l.a,f.ref)&&same(l.b,g.ref))||(same(l.b,f.ref)&&same(l.a,g.ref))));
    add.disabled=!g||duplicate||state.busy;
    $('wall-preview').textContent=duplicate?'These walls are already linked.':g?
      'Current separation '+Math.abs(f.position-g.position).toFixed(3)+' m · Links follow existing ties. Known coordinates take priority.':
      'The selected wall is blue. Compatible walls are listed nearest first.';
    draw();
  }
  source.onchange=chooseSource;
  sheet.onchange=chooseTarget;
  target.onchange=preview;
  add.onclick=()=>{
    const f=from(),g=to();
    if(!f||!g||add.disabled)return;
    form.hidden=true;
    update([...state.links,{axis:f.axis,a:f.ref,b:g.ref}]);
  };

  function render(next){
    const o=next.o,reset=o?.id!==state?.o?.id;
    state=next;
    highlights=[];
    options=faces(o);
    $('walls').hidden=!options.length;
    if(!options.length)return;
    if(reset || o.hold || o.pendingMirror){
      form.hidden=true;
      sheet.replaceChildren();
    }
    toggle.textContent=form.hidden?'Share a wall':'Cancel';
    toggle.setAttribute('aria-expanded',String(!form.hidden));
    toggle.disabled=!!(o.hold||o.pendingMirror||state.busy);
    const list=$('wall-list');
    list.replaceChildren();
    const find=ref=>state.observations.find(q=>q.id===ref.id);
    state.links.forEach((link,i)=>{
      const {axis,a,b}=link,result=state.results[i];
      const member=result?.members.find(m=>m.id===o.id);
      if(a.id!==o.id&&b.id!==o.id&&!member)return;
      const row=document.createElement('div'),text=document.createElement('div');
      const info=document.createElement('div'),remove=document.createElement('button');
      row.className='wall-link'+(result?.issue?' issue':'');
      const lhs=find(a),rhs=find(b);
      const describe=(q,ref)=>q.feature.replace(/ (\S)$/,'\u00a0$1')+(ref.side==='line'?'':' · '+label(axis,ref.side).toLowerCase());
      text.textContent=describe(lhs,a)+' ↔ '+describe(rhs,b);
      info.className='hint';
      const where=[...new Set([lhs.deck,rhs.deck].map(d=>plans[d].label))].join(' / ');
      info.textContent=state.busy?'Solving…':result?.issue??(where+' · '+axis+' = '+result.value.toFixed(4)+' m'+
        (result.members.length>2?' · '+result.members.length+' sightings':''));
      text.append(info);
      remove.textContent='Unlink';
      remove.onclick=()=>{form.hidden=true;update(state.links.filter((_,j)=>j!==i));};
      row.append(text,remove);list.append(row);
      const f=options.find(f=>f.axis===axis&&f.side===member?.side);
      if(f&&!result.issue)highlights.push(f);
    });
    if(form.hidden || reset){
      source.replaceChildren(...options.map(f=>new Option(label(f.axis,f.side)+' · '+f.axis+' = '+f.position.toFixed(2)+' m',f.axis+'-'+f.side)));
    }else if(!state.busy)chooseSource();
  }
  return {render,highlights:()=>highlights};
}