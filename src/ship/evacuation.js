import {ramp} from './services.js';

// British report, "Boats" and "Means taken to procure assistance".
// Minutes from collision. Witness times are approximate. The intervals
// between white-star signals and the handling durations are inferred.
export const launchMinutes={7:65,5:75,3:80,1:90,9:100,11:105,13:115,15:115,C:120,
  6:75,8:90,10:100,12:105,14:110,16:115,2:125,4:135,D:145};
export const signals=[65,72,80,87,96,105,114,122].map(t=>t*60);
export function signalAt(t){
  const start=signals.findLast(s=>s<=t);
  if(start==null||t-start>10)return;
  const age=t-start,fall=Math.max(0,age-3.5);
  const flash=age<3.5?.03*ramp(age/.1):(.8*Math.exp(-fall*7)+.45*Math.exp(-fall*.57))*(1-ramp((fall-4)/2));
  return {age,fall,flash,height:age<3.5?49*age-4.905*age*age:111.414-3.1*fall*fall};
}
export function handling(boat,t){
  const drop=launchMinutes[boat.id]*60;
  if(drop==null)return {open:false,swing:0,lower:0,away:0};
  const cutter=boat.kind==='cutter',folded=boat.kind==='collapsible';
  const prepare=folded?drop-450:Math.min(drop-690,2320+Number(boat.id)*53);
  return {open:cutter||t>prepare,swing:cutter?0:ramp((t-prepare-34)/(folded?146:213)),
    lower:ramp((t-drop+96)/96),away:Math.max(0,t-drop)};
}
