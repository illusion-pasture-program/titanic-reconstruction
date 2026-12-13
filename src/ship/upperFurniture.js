import {arrangement} from './arrangement.js';

// Native pixels in White Star Line, Plan of First Class Accommodation (SSHS-FIRST-1912, image 5). Along the staff saloon the
// end tables have one row of four, the other four tables have two rows.
// The starboard chairs are entirely clear of the port serving aisle.
export function upperFurniture(p){
  const source='White Star Line 1912 · C deck';
  const saloon=p.ids.get('c-maids');
  const put=arrangement(saloon,source,[978,1910,2439,59.8],saloon.lo);
  for(const x of [1055,1226,1389,1545,1692,1848])put('staffTable',x,2363,1,.226);
  for(const [i,x] of [1102,1175,1274,1345,1434,1496,1589,1649,1740,1805].entries()){
    for(const y of [2310,2345,2381,2417])put('cane',x,y,i%2?-1:1,.194);
  }
  for(const n of [62,55]){
    const port=n===62,r=p.ids.get('cabin-c-'+n);
    const loc=arrangement(r,source,port?[4592,4827,1560,57]:[4606,4831,2546,59],port?r.lo:r.hi);
    const [x,y]=port?[4712,1391]:[4715,2721];
    loc('round',x,y);
    for(const [u,v,t] of port?[[4655,1391,-1],[4769,1391,1],[4712,1338,2],[4712,1446,0]]:
      [[4658,2721,-1],[4772,2721,1],[4715,2664,2],[4715,2784,0]])loc('rose',u,v,t,.19);
    if(port){
      loc('silk',4625,1307,3);
      loc('cabinet',4802,1397,1,.282);
      loc('carmine',4792,1530,1.57);
    }else{
      loc('silk',4771,2585,2);
      loc('cabinet',4820,2714,1,.282);
      loc('carmine',4629,2843,-.45);
    }
    r.source='NARA 5722336 and '+source;
    r.note='Seating and table from the furnished plan. The shallow wall fronts are unresolved.';
  }
}
