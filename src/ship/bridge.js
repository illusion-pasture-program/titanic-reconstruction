import data from '../../data/evidence/weather-decks.json' with {type:'json'};
import {LayoutConflict} from './relativeLayout.js';
import {upperEdge} from './lifeboats.js';

export function bridge(plan,deck,quarters,measured){
  const {space,cut,wall}=plan;
  const wing=deck.strips.find(s=>s.name==='Bridge wings');
  const half=wing.width(wing.b),wheel=quarters.wheel;
  const rise=wheel.rise,forward=wing.b;
  const bridge=space('navigation-bridge','Navigation bridge','ship navigation',
    {a:wheel.b,b:forward,lo:-half,hi:half},
    {rise,roof:'canvas',skin:'white',noWalls:true,source:'NARA · bridge and 1912 departure photograph'});
  if(bridge.w<3.5||half<3.4)throw new LayoutConflict(bridge.id,'X','Insufficient bridge space');
  wall(bridge,[forward,-half],[forward,half]);
  const photos=data.stuart.find(q=>q.id==='bridge-front-nine-visible-windows');
  const spacing=(2*half-.39)/photos.points.length;
  photos.points.forEach((pt,j)=>{
    cut(bridge,'fore',-half+.195+spacing*(j+.5),spacing*.785,'window',
      {sill:1.065,height:1.015,plain:true,photo:pt,status:'photograph',glass:'glass'});
  });
  const cabs=[],screens=[];
  for(const side of [-1,1]){
    const id='boat-bridge-wing-'+(side<0?'starboard':'port')+'-screen';
    const ink=measured.get(id);
    const a=ink.b,b=wing.a;
    const inner=12.03,outer=upperEdge+.47;
    const cab=space(side<0?'starboard-cab':'port-cab',side<0?'Starboard wing cab':'Port wing cab','bridge lookout',
      {a,b,lo:side>0?inner:-outer,hi:side>0?outer:-inner},
      {rise:2.43,roof:'canvas',skin:'white',source:id,side});
    cabs.push(cab);
    cut(cab,side>0?'starboard':'port',cab.x,.87,'door');
    cut(cab,side>0?'port':'starboard',cab.x,1.09,'window',{sill:1.18,height:.86,plain:true,glass:'glass'});
    for(const a of ['aft','fore'])cut(cab,a,cab.y,1.18,'window',{sill:1.18,height:.86,plain:true,glass:'glass'});
    const from=[ink.a,side*quarters.edge],corner=[a,side*quarters.edge],end=[a,side*inner];
    const screen={id,name:'Wing windbreak',d:'boat',skin:'white',rise:1.06};
    wall(screen,from,corner);wall(screen,corner,end);
    screens.push({from,corner,end});
  }
  const fittings=[
    {kind:'wheel',x:wheel.x+.29,y:0},{kind:'wheel',x:bridge.a+1.13,y:0},
    {kind:'binnacle',x:forward-.82,y:0},
    ...[-3.07,-1.85,-1.12,1.31,2.38].map(y=>({kind:'telegraph',x:forward-(y===1.31?1.22:.78),y})),
    ...[-1,1].map(s=>({kind:'pelorus',x:wing.a-.94,y:s*10.83}))
  ];
  return {bridge,cabs,screens,fittings};
}
