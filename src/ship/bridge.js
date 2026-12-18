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
  // st0261 and the Stuart departure print show the wing cap just
  // above the bottom of the forward lights. Height is estimated.
  bridge.wingCap=1.426;
  wall(bridge,[forward,-half],[forward,half]);
  const photos=data.stuart.find(q=>q.id==='bridge-front-nine-visible-windows');
  const spacing=(2*half-.39)/photos.points.length;
  photos.points.forEach((pt,j)=>{
    cut(bridge,'fore',-half+.195+spacing*(j+.5),spacing*.785,'window',
      {sill:1.19,height:.985,plain:true,photo:pt,status:'photograph',glass:'glass'});
  });
  const cabs=[],screens=[];
  for(const side of [-1,1]){
    // Port return seen independently in st0255 and st0289. Keep the
    // aft part open across the ship, with the outboard dial visible.
    // NARA 5722336. The return spans 90 of the 158 pixels from
    // the wheelhouse to the front screen. Fit this ratio to its bay.
    const k=side*half,back=forward-bridge.w*90/158;
    if(back-wheel.b<1.42)throw new LayoutConflict(bridge.id+'/return','X','Bridge passage obstructed');
    wall(bridge,[back,k],[forward,k]);
    cut(bridge,side>0?'port':'starboard',forward-.94,.808,'window',
      {sill:.756,height:1.129,plain:true,outer:true,glass:'glass',returnLight:true,
        status:side>0?'st0255, st0289':'inferred'});
    const id='boat-bridge-wing-'+(side<0?'starboard':'port')+'-screen';
    const ink=measured.get(id);
    const a=ink.b,b=wing.a;
    const inner=12.03,outer=upperEdge+.47;
    const cab=space(side<0?'starboard-cab':'port-cab',side<0?'Starboard wing cab':'Port wing cab','bridge lookout',
      {a,b,lo:side>0?inner:-outer,hi:side>0?outer:-inner},
      {rise:2.43,roof:'canvas',skin:'white',source:id,side});
    cabs.push(cab);
    cut(cab,side>0?'starboard':'port',cab.x,.87,'door',{flush:true});
    cut(cab,side>0?'port':'starboard',cab.x,1.09,'window',{sill:1.18,height:.86,plain:true,glass:'glass'});
    for(const a of ['aft','fore'])cut(cab,a,cab.y,1.18,'window',{sill:1.18,height:.86,plain:true,glass:'glass'});
    const from=[ink.a,side*quarters.edge],corner=[a,side*quarters.edge],end=[a,side*inner];
    const screen={id,name:'Wing windbreak',d:'boat',skin:'white',rise:1.06};
    wall(screen,from,corner);wall(screen,corner,end);
    screens.push({from,corner,end});
  }
  const fittings=[
    // Keep the transverse sightline through the opening in st0289.
    // The former outside helm was right across the far cab door.
    {kind:'wheel',x:wheel.x+.29,y:0},{kind:'wheel',x:forward-1.742,y:0},
    // British inquiry, Report, p.16, steering compass inside the wheel house.
    {kind:'binnacle',x:wheel.x+1.035,y:0},
    {kind:'binnacle',x:forward-.82,y:0},
    // Centred on the ruling (513), NOT the slightly offset binnacle.
    // Three small instrument symbols above the line are to port. Record
    // proportions in each half-span to allow for different edge readings.
    ...[400,438,483,595,631].map(row=>({kind:'telegraph',
      x:forward-(row===400?.665:.826),y:half*(513-row)/(row<513?131:139)})),
    // The port stand in st0255 is just outside the return. Its function
    // and the reflected stand on the far side are interpretations.
    ...[-1,1].map(s=>({kind:'wingStand',x:forward-.912,y:s*(half+.984)}))
  ];
  if(wing.width(forward-.912)<half+1.37)throw new LayoutConflict(bridge.id+'/stand','Y','Outside bridge wing');
  return {bridge,cabs,screens,fittings};
}
