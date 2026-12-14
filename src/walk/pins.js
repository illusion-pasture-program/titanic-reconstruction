import {Raycaster,Vector3} from 'three';

const api='/api/reviews/walk-pins',localKey='titanic-walk-pins';
const published=import.meta.env?.PROD;
async function pins(pin){
  if(published){
    const list=JSON.parse(localStorage.getItem(localKey)??'[]');
    if(!pin)return list;
    const item={...pin,id:pin.id??crypto.randomUUID(),updated:new Date().toISOString()};
    localStorage.setItem(localKey,JSON.stringify([item,...list.filter(p=>p.id!==item.id)]));
    return item;
  }
  const res=await fetch(api,pin?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(pin)}:{cache:'no-store'});
  if(res.status===409)throw Error('This pin changed in another tab. Copy your note and reopen the pin.');
  if(!res.ok)throw Error('Could not reach the project’s pin file. Try again.');
  return res.json();
}

// Raycast only the visible ship, excluding the sky, water and hidden decks.
// Instance lists for doors and furniture are rebuilt as the visitor moves.
export function pickSurface(view,x,y){
  const ray=new Raycaster(),hits=[];
  view.camera.updateMatrixWorld();
  view.root.updateWorldMatrix(true,true);
  ray.setFromCamera({x,y},view.camera);
  ray.near=view.camera.near;ray.far=view.camera.far;
  view.root.traverseVisible(o=>{
    if(!o.isMesh||!o.material.visible||o.material.opacity===0)return;
    if(o.isInstancedMesh){
      if(!o.count)return;
      o.computeBoundingSphere();
    }
    if(o.layers.test(view.camera.layers))o.raycast(ray,hits);
  });
  const hit=hits.sort((a,b)=>a.distance-b.distance)[0];
  if(!hit)return null;
  const part=[];
  for(let o=hit.object;o&&o!==view.root;o=o.parent)if(o.name)part.unshift(o.name);
  return {point:view.root.worldToLocal(hit.point).toArray(),part:part.join(' / ').slice(0,300)};
}

export function reviewPins({view,open,add,button,input,notify,snapshot,restore}){
  const $=id=>document.getElementById(id);
  const overlay=$('pinView'),card=$('pinCard'),hint=$('pinHint'),mark=$('pinMark');
  const note=$('pinText'),message=$('pinMessage'),done=$('pinDone'),copy=$('pinCopy');
  const menu=$('pinList'),save=card.querySelector('[type=submit]');
  let item=null,busy=false;
  const count=list=>{
    const n=list.filter(p=>!p.resolved).length;
    menu.textContent=n?'Pins · '+n:'Pins';
  };
  function cancel(){
    if(!busy)overlay.close();
  }
  $('pinClose').onclick=$('pinCancel').onclick=cancel;
  overlay.oncancel=e=>{if(busy)e.preventDefault();};
  overlay.onclose=()=>{
    input.refresh();
    const url=new URL(location.href);
    if(url.searchParams.has('pin')){
      url.searchParams.delete('pin');history.replaceState(null,'',url);
    }
  };
  function project(){
    if(!overlay.open||!item?.point)return;
    const v=view.root.localToWorld(new Vector3(...item.point)).project(view.camera);
    const x=(1+v.x)*50,y=(1-v.y)*50;
    mark.style.left=x+'%';mark.style.top=y+'%';
    card.classList.toggle('above',y>50);
    card.classList.toggle('left',x>50);
  }
  window.addEventListener('resize',()=>requestAnimationFrame(project));
  function show(){
    card.hidden=mark.hidden=false;hint.hidden=true;
    $('pinPlace').textContent=item.place;
    save.textContent=item.id?'Save changes':'Save pin';
    copy.hidden=done.hidden=!item.id;
    done.textContent=item.resolved?'Reopen':'Resolve';
    $('pinClose').textContent=item.id?'Close':'Cancel';
    message.textContent=item.id?'': 'Click another spot to move the pin.';
    note.value=item.note;note.setCustomValidity('');
    project();
    if(!item.id)note.focus();
  }
  function begin(pin){
    input.release();
    item=pin??{...snapshot(),note:'',resolved:false};
    hint.hidden=false;hint.firstElementChild.textContent='Click the spot to flag';
    card.hidden=mark.hidden=true;
    overlay.showModal();
    if(pin)show();
  }
  $('flagSpot').onclick=()=>begin();
  overlay.onclick=e=>{
    if(e.target!==overlay||item.id||busy)return;
    const hit=pickSurface(view,2*e.clientX/innerWidth-1,1-2*e.clientY/innerHeight);
    if(!hit){
      const text='Click a surface on the ship.';
      if(card.hidden)hint.firstElementChild.textContent=text;else message.textContent=text;
      return;
    }
    if(!card.hidden)item.note=note.value;
    Object.assign(item,hit);show();
  };
  note.oninput=()=>note.setCustomValidity('');
  note.onkeydown=e=>{
    if((e.ctrlKey||e.metaKey)&&e.key==='Enter'){e.preventDefault();card.requestSubmit();}
  };
  card.onsubmit=e=>{e.preventDefault();submit(item.resolved);};
  done.onclick=()=>submit(!item.resolved);
  async function submit(resolved){
    if(busy)return;
    if(!note.value.trim()){note.setCustomValidity('Add a note first.');note.reportValidity();return;}
    busy=save.disabled=done.disabled=note.disabled=true;
    message.textContent='Saving…';
    try{
      const saved=await pins({...item,note:note.value.trim(),resolved});
      overlay.close();
      notify(saved.resolved?'Pin resolved':published?'Pin saved in this browser':'Pin saved to project · Shift+F for pins');
      pins().then(count).catch(()=>{});
    }catch(e){message.textContent=e.message;}
    finally{busy=save.disabled=done.disabled=note.disabled=false;}
  }
  copy.onclick=async()=>{
    const url=new URL(location.href);url.search='';url.searchParams.set('pin',item.id);
    try{await navigator.clipboard.writeText(url.href);message.textContent=published?'Link copied for this browser':'Pin link copied';}
    catch{message.textContent=url.href;}
  };
  function visit(pin){
    restore(pin.view);
    view.camera.updateMatrixWorld();
    const url=new URL(location.href);url.searchParams.set('pin',pin.id);
    history.replaceState(null,'',url);
    begin(pin);
    // Restored flood views apply the ship attitude on the next frame.
    requestAnimationFrame(project);
  }
  menu.onclick=async()=>{
    open('Ship review','Improvement pins');
    const host=add('div','Loading pins…');host.className='pinList';
    let list;
    try{list=await pins();count(list);}
    catch(e){host.textContent=e.message;return;}
    if(!host.isConnected)return;
    function display(resolved){
      host.replaceChildren();
      const bar=add('div','',host);bar.className='pinActions';
      for(const state of [false,true]){
        const n=list.filter(p=>p.resolved===state).length;
        button((state?'Resolved':'Open')+' · '+n,()=>display(state),bar).setAttribute('aria-pressed',state===resolved);
      }
      button('Flag a spot',()=>{$('modal').close();begin();},bar);
      const rows=list.filter(p=>p.resolved===resolved);
      if(!rows.length)add('p',resolved?'No resolved pins.':'Press F and click a detail on the ship to flag it.',host);
      for(const p of rows){
        const row=button('',()=>visit(p),host);
        add('small',p.place,row);
        add('span',p.note,row);
        add('b','View ↗',row);
      }
      add('p',published?'Saved in this browser only.':'Saved in this project. Select a pin to return to its view, edit it or mark it resolved.',host);
    }
    display(false);
  };
  return {get active(){return overlay.open;},async load(id){
    try{
      const list=await pins();count(list);
      if(id){
        const pin=list.find(q=>q.id===id);
        if(pin)visit(pin);else notify('Pin unavailable in this project.');
      }
    }catch{if(id)notify('Could not open the pin.');}
  }};
}
