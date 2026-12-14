import {cleanWire,codes,nominal} from '../ship/marconigram.js';
import {height} from './structure.js';

const desk='boat-marconi',plant='boat-silent',berths='boat-wireless-bedroom',
  purser='c-purser-s-office',enquiry='c-enquiry-office',salon='cabin-c-55',cabin='cabin-c-57';
const titles={[desk]:'Wireless watch',[plant]:'Silent room',[berths]:'Off watch',[enquiry]:'Enquiry office',[purser]:'Purser’s office',[salon]:'Straus · C55',[cabin]:'Straus · C57'};
const names={[desk]:'Operate wireless',[plant]:'Run the set',[berths]:'Explore wireless',[enquiry]:'Passenger services',[purser]:'Send a telegram',[salon]:'Explore the suite',[cabin]:'Explore the suite'};
export const actionName=r=>names[r?.id];

// Inspection cameras are relative to each room and never change the navigation grid.
// Values are eye X from aft, Y from centre, height, yaw and pitch.
const shots={
  [desk]:[
    ['Desk',[2.32,-.07,1.49,3.10,-.15],'Browne photographed the operator facing aft. The clock, detector and emergency coil are visible through a second exposure.'],
    ['Form',[1.021,-.136,1.295,3.12,-.799],'The delivered form carries your practice text. The type and ruled paper are illustrative.'],
    ['Keys',[1.18,.436,1.187,3.05,-.59],'The lever closes a low-current circuit. A double relay switches the main set. The second key serves the emergency exercise here.'],
    ['Receiver',[1.09,-.262,1.414,3.05,-.322],'The tuner selects a signal. Clockwork draws an iron band through the detector. The operator hears the result through earphones.'],
    ['Reserve',[1.28,.375,1.312,2.934,-.29],'The ten-inch induction coil uses stored battery power. A pair of aerial sockets sits above it. The separate valves at left are for reception.'],
    ['Tubes',[1.227,-.385,1.406,1.623,-.022],'Passenger messages arrived by pneumatic tube. Look between the tubes for the motor starter.'],
    ['Skylight',[2.21,-.408,1.449,2.87,.594],'The roof opening is over the desk. The insulated aerial lead comes down separately. Frame shape and glazing are inferred.']
  ],
  [plant]:[
    ['Set',[2.588,.251,1.462,-2.81,-.34],'The rotating spark equipment shares this sound-isolated space with the main controls. The set is operated from the desk next door.'],
    ['Motor',[1.623,.347,1.034,-1.772,-.461],'The motor and generator share a shaft. The rotary gap faces aft. Spin-up and meter deflections are illustrative.'],
    ['Switches',[1.321,.229,1.64,-1.571,-.077],'Two switch panels and field regulators were found on this partition. The four meters here show relative supply and load.'],
    ['Disc',[1.163,-.168,.743,-1.89,-.513],'Sixteen studs pass the fixed contacts on each revolution. At the example speed of 2,100 rpm the spark note is 560 Hz.'],
    ['Tuning',[1.614,-.229,1.346,-2.98,-.168],'Four condensers, a commutator, tuning inductance and an oscillation transformer form the high-frequency side. Leads show the grouping only.'],
    ['Cells',[1.551,-.236,1.365,2.055,-.432],'The transformer and reserve accumulators stood on the port side. Emergency sending works with the main set stopped.']
  ],
  [berths]:[['Bunks',null,'The plan puts the shared sleeping cabin on the starboard side. The bunk arrangement, shelf and personal effects are inferred.']],
  [enquiry]:[['Counter',null,'This office and the Purser’s office are separate spaces on the 1912 plan. The pigeonholes and public notices are an interpretation.'],
    ['Post',[2.753,-.497,1.382,2.996,-.116],'Letters and passenger business share this counter. Exact sorting arrangements and lettering are unknown.']],
  [purser]:[['Counter',[1.456,-.347,1.492,1.816,-.082],'Bride described a passenger filling out a form here. The Purser charged for it and the message went up by pneumatic tube.'],
    ['Tube',[1.394,1.141,1.498,2.708,.044],'The connection is documented. The lower terminal position and the travel time are estimates.'],
    ['Accounts',[1.337,1.336,1.533,-1.41,-.161],'A clerk’s writing table, books and strongbox interpret the work of the office. No complete Titanic interior photograph is known here.']],
  [salon]:[['Parlour',null,'The brochure places a round table, four chairs and a couch in C55. The gilt and wood treatment draws on photographs of Olympic.'],
    ['Writing desk',[2.497,-.632,1.277,.577,-.349],'The writing desk is an interpretation of the piece against the forward partition. The stationery is illustrative.'],
    ['Mantel',[1.534,-1.364,1.367,2.86,-.32],'A hearth appears in the Olympic photographic analogue. The exact surround and fittings are unknown for Titanic.'],
    ['Settee',[1.845,-1.264,1.476,1.338,-.16],'The inboard settee and connecting doorway follow the 1912 suite plan. The tea service is an imagined moment.']],
  [cabin]:[['Bedroom',null,'C57 has a four-foot No. 1 bedstead inboard and a narrower bed outboard. The Empire treatment follows a period Olympic view.'],
    ['Outboard bed',[1.151,.834,1.473,-1.156,-.216],'Both beds face the same way. The white and gold woodwork, drapery and fabrics are interpretations.'],
    ['Connection',[2.907,.457,1.498,-.065,-.136],'The door on the forward wall leads to the sitting room. The other end of the room serves the private facilities.']]
};
function sound(wire){
  let ctx,osc,gain,hum,motor;
  function enable(){
    if(!window.AudioContext)return;
    if(!ctx){
      ctx=new AudioContext();
      const channel=type=>{
        const o=ctx.createOscillator(),g=ctx.createGain();o.type=type;g.gain.value=0;
        o.connect(g).connect(ctx.destination);o.start();return [o,g];
      };
      [osc,gain]=channel('sawtooth');[hum,motor]=channel('sine');
    }
    if(ctx.state==='suspended')ctx.resume().catch(()=>{});
  }
  function update(near){
    if(!ctx)return;
    const t=ctx.currentTime;
    hum.frequency.setTargetAtTime(35*wire.speed*2,t,.045);
    motor.gain.setTargetAtTime(near*.036*wire.speed,t,.04);
    osc.frequency.setTargetAtTime(wire.listen?705:wire.hz,t,.002);
    gain.gain.setTargetAtTime(wire.down&&near?(wire.listen?.052*wire.strength:.067):0,t,.004);
  }
  return {enable,update};
}
export function watch({modal,open,button,add,view,model,byId,move,restore}){
  const state=view.period.wire,fx=sound(state);
  let current=null,refresh=null,pose=null,muted=false;
  function resetCamera(){
    view.camera.clearViewOffset();view.camera.updateProjectionMatrix();
  }
  function frame(){
    if(!pose)return;
    const {p,yaw,pitch}=pose;
    const W=innerWidth,H=innerHeight;
    if(W>770)view.camera.setViewOffset(W,H,-(modal.offsetWidth+22)/2,0,W,H);
    else view.camera.setViewOffset(W,H,0,Math.min(H*.49,modal.offsetHeight)/2,W,H);
    view.look(p,yaw,pitch,p.z);
  }
  function show(r){
    const id=r.id,t=byId(id);
    const radio=[desk,plant].includes(id);
    current=id;
    open((r.d==='C'?'C deck':'Boat deck')+'   /   '+(radio?'MGY':'On board'),titles[id]);
    modal.classList.add('watch');
    const row=()=>{const el=add('div','');el.className='watch-row';return el;};
    const tabs=row(),caption=add('p','');
    const shotButtons=[];
    let tuner;
    function choose(i){
      const [,v,note]=shots[id][i];
      caption.textContent=note;
      if(tuner)tuner.hidden=shots[id][i][0]!=='Receiver';
      shotButtons.forEach((el,j)=>el.setAttribute('aria-pressed',i===j));
      if(v){
        const [u,w,h,yaw,pitch]=v,x=r.a+u,y=r.y+w;
        pose={p:{x,y,z:height(model,r.d,x,y)+h,d:r.d},yaw,pitch};
      }else pose={p:{...t.p,z:t.p.z+1.59},yaw:t.heading,pitch:t.pitch};
      frame();
    }
    shots[id].forEach(([title],i)=>shotButtons.push(button(title,()=>choose(i),tabs)));
    choose(0);
    let keyButton,update=()=>{};
    function audio(){
      if(!muted)fx.enable();
    }
    if(radio){
      if(id===desk){
        tuner=add('label','Receiver tuning · practice signal');
        tuner.className='tuning';tuner.hidden=true;
        const knob=add('input','',tuner);knob.type='range';knob.min='0';knob.max='100';knob.value=state.tuning*100;
        const indication=add('span','',tuner);
        knob.oninput=()=>{
          state.tuning=knob.value/100;
          indication.textContent=state.strength>.8?'In tune':state.strength>.23?'Faint signal':'Off station';
        };
        knob.oninput();
      }
      add('small','Power supply');
      const pair=row(),supplies=['Off','Main · 5 kW','Battery'].map((title,i)=>button(title,()=>{
        audio();state.switchTo(['off','main','battery'][i]);refresh();
      },pair));
      const status=add('div','');status.className='watch-line';
      const msg=add('div','');msg.className='watch-form';
      const paper=add('small','',msg),text=add('div','',msg),read=add('div','',msg);
      const controls=row();
      const send=button('Send',()=>{
        audio();
        if(state.auto)state.stop();else state.send();
        refresh();
      },controls);
      const listen=button('Listen',()=>{audio();state.send(true);if(id===desk)choose(shots[id].findIndex(q=>q[0]==='Receiver'));refresh();},controls);
      const mute=button('Mute',()=>{muted=!muted;audio();refresh();},controls);
      if(id===desk){
        keyButton=button('Hold to key  ·  Space',()=>{});
        keyButton.className='key-lever';
        keyButton.onpointerdown=e=>{e.preventDefault();keyButton.setPointerCapture(e.pointerId);audio();state.key(true);};
        keyButton.onlostpointercapture=()=>state.key(false);
        const help=add('details','');add('summary','Morse practice',help);
        add('p','Short tap for a dot. Hold for a dash. Leave a short pause between letters. Listen plays a fictional incoming call. All messages stay in this tab.',help);
        const table=add('div','',help);table.className='morse';
        for(const [c,code] of Object.entries(codes))add('span',c+' '+code,table);
      }
      update=()=>{
        const source=state.reserve?2:state.power?1:0;
        supplies.forEach((b,i)=>b.setAttribute('aria-pressed',source===i));
        const spin=Math.round(state.speed*nominal);
        status.textContent=state.reserve?'Emergency coil · accumulators':state.power?
          (state.ready?'Set ready':'Starting')+' · '+spin+' rpm · '+Math.round(state.hz)+' Hz':
          spin>0?'Coasting · '+spin+' rpm':'Start Main or select Battery to send';
        paper.textContent=state.listen?'Receiving · practice call':({tube:'Tube in transit',practice:'Practice call',waiting:'C deck · waiting',sent:'Sent · simulation'})[state.stage];
        text.textContent=state.listen?'Copy by ear':state.message;
        read.textContent=(state.copy.slice(-22)||'')+' '+(state.listen&&state.strength<.23?'':state.marks)+(state.down?' ▮':'');
        send.textContent=state.auto?'Stop':state.stage==='sent'?'Replay':'Send';
        send.disabled=!state.auto&&(!state.ready||state.transit>0);
        listen.disabled=state.auto;mute.textContent=muted?'Sound on':'Mute';
        if(keyButton){
          keyButton.disabled=!state.ready||state.auto;
          keyButton.setAttribute('aria-pressed',state.down&&!state.listen);
        }
      };
    }else if(id===purser){
      add('small','Practice telegram · local only');
      const field=add('input','');field.type='text';field.maxLength=60;field.value=state.draft;
      field.setAttribute('aria-label','Telegram, letters and numbers');
      field.oninput=()=>{state.draft=cleanWire(field.value);refresh();};
      const submit=button('Send up the tube',()=>{state.submit(field.value);refresh();});
      submit.className='key-lever';
      const line=add('div','');line.className='watch-line';
      update=()=>{
        submit.disabled=!cleanWire(field.value)||state.stage==='tube'||state.auto;
        line.textContent=({practice:'Enter up to 60 letters, digits and spaces.',tube:'Travelling to the Boat Deck…',waiting:'At the wireless desk · open Wireless watch',sent:'Completed · '+state.message})[state.stage];
      };
    }
    const provenance=add('details','');
    add('summary','What survives?',provenance);
    const evidence=id===desk?'Browne’s double exposure gives the arrangement. Bride named the equipment at the US inquiry. Controls hidden by the operator use surviving Marconi instruments as analogues.':
      id===plant?'The 1912 inquiry identifies a 5 kW installation. Wreck images place its panels and machinery here. A period Marconi set supplies construction details. Scale, finish and wiring are inferred.':
      id===berths?'The Boat Deck plan fixes the location between the passage and wireless desk. The loose contents and bunk layout are conjectural.':
      [enquiry,purser].includes(id)?'White Star plotted these offices separately. Bride described the pneumatic tube and the passenger forms at the British inquiry. The counter joinery, grille, books and safe are estimates.':
      'Titanic’s plans establish the connecting rooms and berth sizes. Period Olympic brochure views suggest the decorative scheme. The individual ornaments, dyes and personal objects are interpretive.';
    add('p',evidence,provenance);
    add('small','Visit another space');
    const links=row();
    for(const to of [purser,desk,plant,berths,enquiry,salon,cabin]){
      if(id===to)continue;
      button(titles[to],()=>{
        const there=byId(to);move(there);show(there.room);
      },links);
    }
    const end=button('Return to walk  ·  Esc',()=>modal.close());end.className='return';
    let previous;
    refresh=()=>{
      const token=[state.stage,state.down,state.auto,state.reserve,state.power,state.listen,state.ready,state.marks,state.copy,state.draft,muted,Math.round(state.speed*nominal)].join('|');
      if(previous!==token){previous=token;update();}
    };
    refresh();frame();modal.scrollTop=0;
  }
  function press(e){
    if(!modal.open||current!==desk||e.code!=='Space'||e.altKey||e.ctrlKey||e.target.tagName==='INPUT')return;
    e.preventDefault();
    if(e.repeat)return;
    if(!muted)fx.enable();
    state.key(e.type==='keydown');
  }
  const release=()=>state.key(false);
  window.addEventListener('keydown',press);
  window.addEventListener('keyup',press);
  window.addEventListener('blur',release);
  window.addEventListener('resize',frame);
  function close(){
    release();pose=null;refresh=null;current=null;
    modal.classList.remove('watch');resetCamera();restore();
  }
  return {enter:show,close,
    tick(dt,p){
      if(document.hidden){release();fx.update(0);return;}
      state.advance(dt);
      const r=model.houses.boat.ids.get(desk);
      const near=p?.d==='boat'&&Math.hypot(p.x-r.x,p.y-r.y)<4;
      fx.update(muted||!near?0:current===plant?1:.45);
      if(refresh&&modal.open)refresh();
    }};
}
