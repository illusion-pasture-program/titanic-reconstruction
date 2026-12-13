import {rudder} from './rudder.js';
import {ruler,bladeX} from './sternStudy.js';
import {SHIP} from './shipDef.js';
import {keelZ} from './hull.js';

// Native rows of the upper and lower edge of each moving eye and
// bottom of its fixed bearing, Davies-Garner p.41. The heel uses p.28.
const eyes=[[543,576,610],[681,715,748],[821,854,888],[958,991,1026],
  [1093,1129,1163],[1236,1270,1304]];
const bands=[[527,560],[669,695],[809,837],[948,973],[1116,1142]];
const inch=.0254;
export const diameters={stock:23.5*inch,pin:11*inch};
export function assembly({outline=rudder.outline,postTop=SHIP.stern.postTop,
  heel=keelZ(0),postX=0,aperture=SHIP.aperture.x[0]}={}){
  const rule=ruler('book'),height=v=>rule.read([555,v])[1];
  const radius=20/rule.pitch,axis=postX-radius,root=axis-radius-.01;
  const post={x:postX,width:11*inch,end:aperture,base:heel,top:postTop};
  const stock={radius:diameters.stock/2,base:height(437),top:postTop+.26};
  const bearings=eyes.map(([a,b,c],i)=>({
    id:i+1,top:height(a),joint:height(b),bottom:height(c),row:b
  }));
  const ribs=bands.map(([a,b],i)=>({id:i+1,top:height(a),bottom:height(b),
    z:height((a+b)/2),row:(a+b)/2}));
  const collar=height(471);
  // Use the NARA slope from the lower end of the heel step to the
  // post, independently checked on Plate III. Meet the live keel rise.
  const ruleNara=ruler('profile');
  const [xa,za]=ruleNara.read([1545,3900]),[xb,zb]=ruleNara.read([1565,3911]);
  const sole=[[postX-2*radius,heel+2*radius*(za-zb)/(xb-xa)],
    [postX,heel],[aperture,heel+keelZ(aperture-postX)-keelZ(0)]];
  const tip=z=>bladeX(outline,z)+postX;
  if(post.end<=post.x||post.end-post.x<.12)throw Error('rudder/post · X insufficient space before aperture');
  if(sole.some(([,z])=>z>=bearings.at(-1).bottom))throw Error('rudder/heel · Z insufficient depth below lowest bearing');
  if(postTop<=outline[0][1]||stock.base>=postTop)throw Error('rudder/stock · Z counter below blade head');
  for(const p of [...bearings,...ribs]){
    if(p.top>outline[0][1]||(p.joint??p.bottom)<outline.at(-1)[1])
      throw Error('rudder/attachment '+p.id+' · Z beyond blade');
    if(tip(p.top)>=root||tip(p.joint??p.bottom)>=root)
      throw Error('rudder/attachment '+p.id+' · X insufficient blade width');
  }
  // The upper web joins the round shaft above the collar.
  const edge=outline.slice(1,-1).map(([x,z])=>[x+postX,z]);
  if(edge.length<2||edge[0][1]<stock.base||edge.at(-1)[1]>bearings.at(-1).joint)
    throw Error('rudder/web · Z cannot seat blade on stock and heel');
  return {post,sole,stock,axis,radius,root,collar,bearings,ribs,edge,tip};
}
export const fit=assembly();
// The first and last light bands locate the photograph vertically.
// No middle band is used to set either the offset or the scale.
export const photoRows=[[1212,555],[1244,630],[1257,707],[1258,781],[1245,872]];
export const photoScale=(fit.ribs[0].z-fit.ribs.at(-1).z)/(photoRows.at(-1)[1]-photoRows[0][1]);
export const photoErrors=fit.ribs.map((r,i)=>photoRows[0][1]+(fit.ribs[0].z-r.z)/photoScale-photoRows[i][1]).slice(1,-1);

export const checks=[
  {id:'ribs',title:'Five ribs',question:'Do the middle three ribs line up in both views?',
    hint:'Ribs 1 and 5 set the scale. Compare the heights of 2, 3 and 4. Dots mark rib centres measured on the launch photograph.',
    yes:'All three line up',no:'Spacing looks off',image:'launch',crop:[1186,717,408,504],
    detail:'Titanic before launch, 31 May 1911. The chart plots five rib positions measured on the launch photograph. The five modeled rib heights come from page 41, measured from its load waterline. The launch view is oblique, so compare the spacing and order.'},
  {id:'eyes',title:'Hinges',question:'Do all six hinge pairs sit at the same heights as the drawing?',
    hint:'Follow the column down the post. Each teal ring sits on an amber seat. The plain collar above the six pairs is separate.',
    yes:'Six pairs line up',no:'A pair is off',image:'elevation',crop:[565,848,635,1010],
    detail:'The numbers point to the joint between each moving eye and its fixed seat. The manual sets the spacing. The 1911 text gives a 23½-inch stock and 11-inch pins. The photographed fittings on Olympic are a class comparison only.'},
  {id:'section',title:'Taper',question:'Does the blade narrow toward the left edge like the measured section?',
    hint:'Look straight down at rib 3. Follow the two outer edges from the round hinge on the right to the thin tip on the left.',
    yes:'Taper matches',no:'Shape looks off',image:'elevation',crop:[961,820,390,176],
    detail:'The section crosses the third rib. Its outer envelope tapers from about 40 pixels to 8 on the printed section. The web inside is thinner. The pin and eye are concentric. The diagram shows only the measured taper and pin reference.'},
  {id:'heel',title:'Heel support',question:'Does the fixed support turn under the lowest hinge?',
    hint:'Follow amber down the post and around the bottom of the teal hinge. Look for the same step below the pin in the drawing.',
    yes:'Support matches',no:'Support looks off',image:'heel',crop:[540,807,370,307],
    detail:'The schematic illustrates the connection described by the readings. Page 28 has no scale. It shows the lowest seat continuing into the stern frame. The underside follows the slope on NARA to the existing keel rise. Both original profiles put the underside about 48 cm above the keel datum at the post. The model uses 51 cm. The printed manual places it higher.'}
];
export const references={
  launch:['Launch photograph · measured points','/evidence/stern/launch.svg'],
  elevation:['Davies-Garner · p. 41 · measurements','/evidence/stern/elevation.svg'],
  heel:['Davies-Garner · p. 28 · schematic','/evidence/stern/heel.svg']
};
