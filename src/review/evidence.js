import {tankTopHalfBreadth,tankTopKnuckle,tankTopZ} from '../ship/structures.js';

const $=id=>document.getElementById(id);
const m=x=>x.toFixed(2)+' m';
const cm=x=>Math.round(100*x)+' cm';

// Show original plate details so a correction to the registered drawing
// can never serve as its own evidence.
export function comparisons(bay,plans){
  const {evidence}=bay.turbine;
  const [g,f,e,d]=bay.rows;
  const dialog=document.createElement('dialog');
  dialog.id='evidence';
  dialog.setAttribute('aria-labelledby','evidence-title');
  dialog.innerHTML=`<div class="row"><span class="tag">Review 03 · Drawing comparison</span><button autofocus>Close</button></div>
    <h2 id="evidence-title"></h2><p id="explain"></p><div id="details"></div><p id="finding"></p>`;
  document.body.append(dialog);
  dialog.querySelector('button').onclick=()=>dialog.close();
  function crop(key,title,x,y,w,h,highlight){
    const card=document.createElement('figure'),source=plans[key];
    const image=new Image(),canvas=document.createElement('canvas');
    const caption=document.createElement('figcaption');
    caption.textContent=title;
    canvas.width=w*2;canvas.height=h*2;
    image.onload=()=>{
      const ctx=canvas.getContext('2d');
      ctx.scale(2,2);
      ctx.drawImage(image,x,y,w,h,0,0,w,h);
      if(highlight){
        const [u,v,a,b]=highlight;
        ctx.lineWidth=2;ctx.strokeStyle='#ab354e';
        ctx.strokeRect(u-x,v-y,a,b);
      }
    };
    image.onerror=()=>caption.textContent+=' · Image unavailable';
    image.src=(key.startsWith('nara-')?'/alignment/':'/evidence/plans/')+source.file;
    const zoom=document.createElement('button');
    zoom.className='zoom-source';
    zoom.title='Enlarge '+title;
    zoom.setAttribute('aria-pressed','false');
    zoom.setAttribute('aria-label',zoom.title);
    zoom.onclick=()=>{
      const large=card.classList.toggle('enlarged');
      zoom.title=(large?'Shrink ':'Enlarge ')+title;
      zoom.setAttribute('aria-label',zoom.title);
      zoom.setAttribute('aria-pressed',String(large));
      if(large)card.scrollIntoView({block:'nearest'});
    };
    zoom.append(canvas);
    card.append(zoom,caption);
    $('details').append(card);
  }
  function open(id){
    let title,why,finding;
    $('details').replaceChildren();
    switch(id){
      case 'G.aft':{
        title='The small rectangle appears again below G';
        const delta=Math.hypot(g.corner.x-evidence.corner[0],g.corner.y-evidence.corner[1]);
        why='The orlop is the next level down. Its rectangle projects from the same side of the room. The two inside corners are '+cm(delta)+' apart after registration.';
        crop('G','G · Upper left of the opening',2200,110,270,180,[2308,170,72,66]);
        crop('orlop','Orlop · One level below',2178,119,270,180,[2286,183,75,61]);
        crop('tankTop','Tank top · Machinery below',2137,112,270,180,[2244,181,72,66]);
        finding='Keep the corner clear on G. A hoist is a possible interpretation. The orlop repeat supports a link between levels. The tank plan shows no matching enclosure, so the lower extent is still uncertain.';
        break;
      }
      case 'G.front':
        title='A platform inside the turbine casing';
        why='The dashed lines at both discharge recesses end near L. Compare the narrow strip on Plate V to the single boundary on F and the orlop below.';
        crop('G','Shipbuilder · Plate V',2620,48,268,860,[2782,174,38,600]);
        crop('orlop','Orlop · One level below G',2690,140,192,660,[2776,150,22,640]);
        crop('F','F · Single boundary at L',2670,242,252,500,[2801,284,20,412]);
        finding='The proposed casing reaches L. The blue strip is a '+m(g.platformEnd-g.x1)+' platform inside it on G. There is no second wall at its edge. Its use as a walkway and whether it ran uninterrupted past the machinery are uncertain. Select Section to cut through it.';
        break;
      case 'F.front':
        title='Where the opening meets bulkhead L';
        why='The G opening ends '+m(g.ends[1]-g.x1)+' before L. The other drawings help distinguish an outline on one deck from a wall continuing through the ship.';
        crop('F','F · Opening reaches L',2704,244,192,460,[2802,286,20,403]);
        crop('G','G · Two lines before the tear',2680,140,192,660,[2779,174,42,596]);
        crop('orlop','Orlop · One line at L',2690,140,192,660,[2776,150,22,640]);
        crop('E','E · Separate passage',2714,300,192,360,[2768,373,47,201]);
        finding='The casing meets L on G and F. Only G has a proposed internal platform. E has its own '+m(e.ends[1]-e.x1)+' passage.';
        break;
      case 'F.aft':
      case 'profile.floor':
        title='Where G and F end above the switchboard';
        why='The left edge of the opening on F is '+cm(Math.abs(f.x0-g.x0))+' '+(f.x0>=g.x0?'closer to':'farther from')+' the bow than on G. The side drawing shows the change in two stages. The narrow marking beside the F opening was previously called a stair without enough evidence.';
        crop('G','G · Left edge',2210,305,225,344,[2310,323,19,305]);
        crop('F','F · Left edge',2225,305,225,344,[2310,368,37,272]);
        crop('profile','Profile · Line above Switch Board',2100,1657,342,355,[2200,1883,112,31]);
        finding='At the pin, the continuous line above the switchboard was about '+cm(evidence.gRise)+' below G. I spread the correction across the adjacent stores to keep the lines straight. The deck heights are unchanged. The upper stroke ends earlier. No deck spans the machinery here.';
        break;
      case 'profile.bottom':{
        title='The floor rises at the sides';
        const x=bay.station,h=tankTopHalfBreadth(x);
        why='“Tank top” means the floor above the double bottom. The “wings” are simply the two short sloping parts where it meets the curved hull. Their exact shape is estimated.';
        crop('profile','Profile · Below the turbine',2220,1900,620,266,[2262,2091,548,33]);
        crop('tankTop','Tank top · Machinery foundations',2220,32,600,896);
        finding='At x = '+m(x)+' the floor is '+m(tankTopZ(x))+' above the keel at the center. It starts rising '+m(tankTopKnuckle(x))+' out from the center and reaches '+m(tankTopZ(x,h))+' at the hull. Move the Section slider to compare other positions.';
        break;
      }
      case 'hull':{
        const {scan,join,samples,vertices}=bay.turbine.hull;
        title='Deck edges and the hull';
        why='I checked '+vertices+' points along the modeled edges on G, F, E and D against the hull at the same height. The largest gap was '+(1000*join).toFixed(2)+' mm.';
        crop('G','Port · Outer line above the inner line',2330,40,470,90);
        crop('G','Starboard · Outer line below the inner line',2330,840,470,90);
        finding='On G, '+samples+' samples of the outer stroke between registration stations differ from the hull by at most '+(scan*30).toFixed(2)+' source pixels ('+(scan*100).toFixed(1)+' cm). This checks the fit to the drawing. It cannot establish historical accuracy.';
        break;
      }
      default:{
        title='One wall through E and D';
        why='Before adjusting the turbine drawings, I measured the left wall on each drawing. I averaged paired readings on B and C, then took the median of B, C, D, E and the profile. The estimate is '+m(evidence.aft)+'. The current model uses '+m(e.x0)+'.';
        for(const s of evidence.sources.filter(s=>!s.inset)){
          const {d:key,u,a,b,x,level}=s;
          const other=evidence.sources.find(p=>p.d===key&&p.inset);
          const label=level==='profile'?'NARA profile':level+(key.startsWith('nara')?' · NARA':' · Shipbuilder');
          crop(key,label+' · '+m(x)+(other?' outer, '+m(other.x)+' inner':''),Math.floor(u)-55,Math.floor((a+b)/2)-122,268,244,[u-6,a,12,b-a]);
        }
        finding='Both A plans show a second outline about 65 cm inside the outer one. I excluded A from the estimate. On D the long top and left strokes are centered on the shared outline. The corner stays separate, at x = '+m(d.corner.x)+'.';
      }
    }
    $('evidence-title').textContent=title;
    $('explain').textContent=why+' Click a drawing to enlarge it.';
    $('finding').textContent=finding;
    if(id==='G.front'){
      const source=document.createElement('a');
      source.href='https://www.titanicmodel.net/uploads/4/1/6/0/41607523/titanics_engine_rooms_part_2_back_to_the_boilers.pdf#page=2';
      source.target='_blank';source.rel='noopener';
      source.textContent='Condenser outlets · Back to the Boilers, p. 2 ↗';
      $('finding').append(' ',source);
    }
    dialog.showModal();dialog.scrollTop=0;
  }
  const compare=document.createElement('button');
  compare.textContent='Compare drawings';
  $('show').after(compare);
  const audit=document.createElement('button');
  $('overall').after(audit);
  audit.onclick=()=>open('hull');
  function update(c){
    compare.onclick=()=>open(c.id);
    const {ok}=bay.turbine.hull;
    audit.textContent=ok?'✓ Hull checked':'Check hull fit';
    audit.classList.toggle('done',ok);
  }
  return {update,open};
}
