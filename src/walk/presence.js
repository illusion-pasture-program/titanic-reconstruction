// Keep the whole session safe, including loading, title, inspector,
// paused and background tabs. This runs independently of WebGL frames.
if(import.meta.env.DEV){
  let url,timer;
  // Reuse Vite's socket when available. If a proxy blocks it the HTTP
  // heartbeat alone still protects the session.
  const clientPath='/@vite/client';
  const channel=import(/* @vite-ignore */ clientPath)
    .then(vite=>vite.createHotContext(import.meta.url)).catch(()=>null);
  function beat(){
    fetch(url+'beat',{method:'POST',cache:'no-store'}).catch(()=>{});
  }
  function start(){
    if(timer)return;
    const id=Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('');
    url='/__titanic/presence/'+id+'/';
    beat();
    channel.then(ws=>ws?.send('titanic:game-tab',id));
    timer=setInterval(beat,10000);
  }
  addEventListener('pagehide',()=>{
    clearInterval(timer);timer=null;
    if(!navigator.sendBeacon?.(url+'leave'))
      fetch(url+'leave',{method:'POST',keepalive:true}).catch(()=>{});
  });
  addEventListener('pageshow',start);
  document.addEventListener('visibilitychange',()=>{if(timer)beat();});
  start();
}
