// All coordinates are absolute pixels, origin top left of pages_full.
// A frame is only the starting viewport. Each view keeps its own observations.
const widths={316:11019,318:11120,320:10940,322:10710};
function source(id,name,page,frame,hint,rotation=0){
  return {id,name,page,frame,hint,rotation,width:widths[page]??4035,height:5600,
    file:'evidence/magazine/pages_full/p0'+page+'.jpg'};
}
export const sources=[
  source('plan','VI · Plan',322,[5450,600,9750,5010],'Aft ←  ·  → Forward'),
  source('elevation','VI · Elevation',322,[460,1840,4820,5050],'Aft ←  ·  → Forward'),
  source('section','44 · Transverse section',236,[122,2550,3572,4700],'Left 24 looking aft  ·  Right 8 looking forward'),
  source('photo','46 · Workshop',238,[210,1720,3355,3900],'Olympic · set uncertain'),
  source('profile','III · Profile',316,[3100,590,8130,3020],'Funnels and hull'),
  source('boat','III · Boat deck',316,[3320,2950,8000,4200],'Boat deck'),
  source('A','III · A deck',316,[3320,4130,8000,5540],'Promenade'),
  ...['B','C','D','E'].map((d,i)=>source(d,'IV · '+d+' deck',318,[3260,310+i*1260,7720,1640+i*1260],'Casing intersections')),
  ...['F','G','Orlop','Tank top'].map((d,i)=>source(d,'V · '+d+(i<2?' deck':''),320,[3200,310+i*1295,7850,1690+i*1295],'Casing and machinery')),
  source('midship','14 · Midship section',211,[935,290,3670,5200],'Midships'),
  source('hoist','48 · Ash hoist',240,[100,1030,1770,4230],'Detail'),
  source('fronts','45 · Boiler fronts',237,[525,335,3850,5390],'Workshop',1),
  source('funnel','47 · Funnel',239,[435,450,3940,5020],'Olympic'),
  source('shop','12 · Boiler shop',206,[360,2870,3530,5180],'Ship uncertain'),
  source('lift','41 · Boiler lift',232,[290,320,3490,2770],'Olympic'),
  source('fans','49 · Stokehold fans',241,[800,395,3550,2440],'Ventilation'),
  source('controller','50 · Fan control',241,[420,3000,2140,5090],'Ventilation'),
  source('telegraph','69 · Telegraph',257,[475,480,2090,2020],'Instruments'),
  source('indicator','70 · Stoking indicator',257,[2270,450,3910,1930],'Instruments'),
  source('specs','p. 44 · Boiler dimensions',235,[100,250,3850,5300],'Printed specifications'),
  source('description','p. 47 · Uptake text',238,[125,225,3670,5330],'Printed account')
];
export const byId=Object.fromEntries(sources.map(s=>[s.id,s]));
export const relations={same:'Same physical feature',station:'Same fore–aft station',height:'Same height',offset:'Same distance from centre',similar:'Similar part only',different:'Different parts',uncertain:'Unsure'};
export const defaults={yaw:42,tilt:-4,roll:0,distance:38,scale:85,u:1775,v:2810};
export const limits={yaw:[-180,180],tilt:[-65,65],roll:[-45,45],distance:[24,160],scale:[15,240],u:[0,4035],v:[0,5600]};
