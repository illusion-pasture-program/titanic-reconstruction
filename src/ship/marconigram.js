// Local exercise. Timing in seconds, no networking or ship-wide electrical model.
const alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
const marks='.- -... -.-. -.. . ..-. --. .... .. .--- -.- .-.. -- -. --- .--. --.- .-. ... - ..- ...- .-- -..- -.-- --.. ----- .---- ..--- ...-- ....- ..... -.... --... ---.. ----.'.split(' ');
export const codes=Object.fromEntries([...alphabet].map((c,i)=>[c,marks[i]]));
export const dot=.10,studs=16,nominal=2100;
export const cleanWire=s=>s.toUpperCase().replace(/[^A-Z0-9 ]/g,'').trim().replace(/ +/g,' ').slice(0,60);
export function signal(text){
  const runs=[];
  let time=0;
  for(const [i,c] of [...cleanWire(text)].entries()){
    if(c===' '){time+=4*dot;continue;}
    for(const mark of codes[c]){
      const stop=time+dot*(mark==='.'?1:3);
      runs.push({i,c,mark,time,stop});
      time=stop+dot;
    }
    time+=2*dot;
  }
  return runs;
}
export function marconigram(){
  let runs=[],head=0,t=0,pressed=null,rest=0,letter='';
  function commit(){
    if(letter)s.copy+=alphabet[marks.indexOf(letter)]??'·';
    letter='';s.marks='';
  }
  const s={
    speed:0,phase:0,down:false,power:false,reserve:false,auto:false,listen:false,
    draft:'SAFE AND WELL',message:'MGY',stage:'practice',copy:'',marks:'',index:-1,transit:0,band:0,tuning:.5,
    get strength(){return Math.exp(-100*(s.tuning-.5)**2);},
    get ready(){return s.reserve||s.power&&s.speed>.97;},
    get hz(){return s.reserve?25:nominal*studs/60*s.speed;},
    submit(text){
      const form=cleanWire(text);
      if(!form)return false;
      s.stop();s.draft=form;s.message=form;s.stage='tube';s.transit=2.4;return true;
    },
    stop(){
      runs=[];s.down=false;s.auto=false;s.listen=false;s.index=-1;pressed=null;
      rest=0;letter='';s.marks='';
    },
    switchTo(setting){
      s.stop();s.power=setting==='main';s.reserve=setting==='battery';
    },
    send(receive=false){
      if(!receive&&(!s.ready||s.stage==='tube'))return false;
      s.stop();s.copy='';s.auto=true;s.listen=receive;
      runs=signal(receive?'MGY MGY DE MCE':s.message);t=0;head=0;
      s.advance(0);return true;
    },
    key(down){
      if(s.auto||!s.ready)return;
      if(down&&pressed===null){
        if(!letter&&s.copy.length>=60)s.copy='';
        if(rest>=dot*6&&s.copy&&!s.copy.endsWith(' '))s.copy+=' ';
        pressed=0;s.down=true;
      }else if(!down&&pressed!==null){
        letter+=pressed<dot*2?'.':'-';s.marks=letter;pressed=null;s.down=false;rest=0;
      }
    },
    advance(dt){
      if(s.listen||!s.down)s.band=(s.band+dt*.15)%(Math.PI*2);
      const target=Number(s.power);
      s.speed=target+(s.speed-target)*Math.exp(-dt*2.1);
      s.phase=(s.phase+dt*s.speed*nominal/60*Math.PI*2)%(2*Math.PI);
      if(s.transit>0){
        s.transit=Math.max(0,s.transit-dt);
        if(!s.transit)s.stage='waiting';
      }
      if(!s.auto){
        if(pressed!==null)pressed+=dt;
        else if((rest+=dt)>=dot*2.55&&letter)commit();
        return;
      }
      t+=dt;
      while(head<runs.length&&t>=runs[head].stop){
        const r=runs[head++];
        s.marks+=r.mark;
        if(!runs[head]||runs[head].i!==r.i){
          s.copy+=(s.listen&&s.strength<.23?'·':r.c)+(runs[head]?.i>r.i+1?' ':'');s.marks='';
        }
      }
      if(head===runs.length){
        if(!s.listen&&s.stage==='waiting')s.stage='sent';
        s.stop();return;
      }
      s.index=runs[head].i;s.down=t>=runs[head].time;
    }
  };
  return s;
}
