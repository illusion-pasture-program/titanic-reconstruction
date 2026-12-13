import {launch,meanGap,projectPhoto,sensitivity,ribCheck} from '../ship/sternPhoto.js';

const $=id=>document.getElementById(id);
const choices={photoBoth:['approved','live'],photoLive:['live'],photoManual:['manual'],photoPlate:['plate'],photoBare:[]};
const colour={live:'#84305f',approved:'#005e53',manual:'#84305f',plate:'#24489e'};
const name={approved:'NARA',live:'Live blade',manual:'Manual',plate:'Plate III'};

function render(id){
  const canvas=$('heel'),g=canvas.getContext('2d'),keys=choices[id];
  for(const k of Object.keys(choices)){
    $(k).classList.toggle('active',id===k);$(k).setAttribute('aria-pressed',id===k);
  }
  const scale=canvas.width/330;
  const xy=([u,v])=>[(u-1030)*scale,(v-796)*scale];
  g.drawImage($('original'),1030,796,330,185,0,0,canvas.width,canvas.height);
  for(const [i,key] of keys.entries()){
    const curve=projectPhoto(key).map(xy);
    g.save();
    g.beginPath();g.rect(0,0,canvas.width,canvas.height);g.rect(0,xy([0,894])[1],canvas.width,40);g.clip('evenodd');
    g.beginPath();
    for(const p of curve)g.lineTo(...p);
    if(key==='approved')g.setLineDash([22,11]);
    g.lineWidth=10;g.strokeStyle='#fff';g.stroke();
    g.lineWidth=6;g.strokeStyle=colour[key];g.stroke();g.restore();
    const x=38,y=195+i*142,anchor=i?920:858;
    const j=curve.findIndex(p=>p[1]>=xy([0,anchor])[1]);
    const [a,b]=curve[j-1],[c,d]=curve[j],ty=xy([0,anchor])[1],tx=a+(c-a)*(ty-b)/(d-b);
    g.beginPath();g.moveTo(x+255,y+35);g.lineTo(tx-14,ty);
    g.lineWidth=7;g.strokeStyle='white';g.stroke();g.strokeStyle=colour[key];g.lineWidth=4;g.stroke();
    g.fillStyle=colour[key];g.beginPath();g.roundRect(x,y,260,70,10);g.fill();
    g.fillStyle='white';g.font='bold 35px Segoe UI, sans-serif';g.fillText(name[key],x+24,y+47);
  }
  if(keys.length)for(const p of launch.edge){
    g.beginPath();g.arc(...xy(p),7,0,2*Math.PI);g.fillStyle='white';g.fill();g.strokeStyle='#15262c';g.lineWidth=3;g.stroke();
  }
  $('photoReadout').textContent=keys.length?'Mean gap at six points in the original photo · '+keys.map(k=>name[k]+' '+meanGap(k).toFixed(1)+' px').join('   /   '):
    'Edge samples · launch photograph · 31 May 1911';
}
export async function openLaunchPhoto(){
  const dialog=$('reference');
  dialog.showModal();
  for(const id of Object.keys(choices))$(id).onclick=()=>render(id);
  const {manualCloser,total}=sensitivity();
  $('sensitivity').textContent='I varied the top by ±10 px, bottom by ±8 px, apparent width by ±2 px and post reference by 8 px, then tested both hinge references. The manual was closer than NARA in '+manualCloser+' of '+total+' placements. These are sensitivity checks on one image.';
  const ribs=ribCheck();
  $('sensitivity').textContent+=' Using the first and last light ribs for height instead gives a mean gap of '+ribs.manual.toFixed(1)+' px for the manual and '+ribs.live.toFixed(1)+' px for the live blade.';
  try{await $('original').decode();render('photoBoth');}
  catch{$('photoReadout').textContent='Plot unavailable. Check the launch measurements below.';}
}