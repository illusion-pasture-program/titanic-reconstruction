// Build the walk controls and update notices, headings and loading progress.
const $=id=>document.getElementById(id),el=$('ocean'),modal=$('modal'),host=$('content');
const add=(tag,label,parent=host)=>{
  const e=document.createElement(tag);e.textContent=label;parent.append(e);return e;
};
const button=(text,fn,parent)=>{const b=add('button',text,parent);b.onclick=fn;return b;};
const pressed=(e,on)=>e.setAttribute('aria-pressed',on);
let timer;
function notify(message){
  clearTimeout(timer);$('notice').textContent=message;
  timer=setTimeout(()=>$('notice').textContent='',2900);
}
const frame=()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
async function stage(value,text){
  $('stage').textContent=text;$('loading').querySelector('progress').value=value;
  await frame();
}
const yawName=t=>['Bow','Port bow','Port','Port quarter','Stern','Starboard quarter','Starboard','Starboard bow'][((Math.round(t*4/Math.PI)%8)+8)%8];

export {$,el,modal,host,add,button,pressed,notify,frame,stage,yawName};

export function voyageTitle(){
  document.body.classList.add('voyage','boardingTitle');
  $('loading').querySelector('small').textContent='White Star Line  ·  April 1912';
  $('loading').querySelector('h2').textContent='R.M.S. Titanic';
}
