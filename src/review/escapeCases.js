import {elevation} from '../ship/escapeStudy.js';
const inquiry='https://titanicinquiry.org/BOTInq/';
const testimony=inquiry+'BOTInq18Wilding01.php';
const sources={
  walls:['Inquiry · doors and compartments',inquiry+'BOTReport/botRepWC.php'],
  ends:['Inquiry · discussion after Q11397',inquiry+'BOTInq10Symons01.php'],
  access:['Inquiry · F deck and escape routes',inquiry+'BOTReport/botRepAccomo.php'],
  rooms:['Wilding · Q19919–19925',testimony],
  tunnel:['Scott · Q5573–5588',inquiry+'BOTInq06Scott01.php'],
  ladder:['Cavell · Q4229–4231',inquiry+'BOTInq05Cavell01.php'],
  return:['Secondary account · proposed D return','https://www.encyclopedia-titanica.org/community/threads/water-tight-doors.17850/page-2'],
  plate:['1911 · Plate VI','/evidence/magazine/pages_full/p0322.jpg'],
  section:['1911 · transverse section','/evidence/magazine/figures/p0236_fig_44.jpg'],
  boiler:['1911 · escapes','/evidence/magazine/pages/p0217.jpg']
};
export const cm=n=>Math.round(100*n)+' cm';
export const number=n=>n.toFixed(2)+' m';
const path=(p,ref=false)=>({p,ref});
const box=(x,u,y,v,ref)=>path([[x,y],[u,y],[u,v],[x,v],[x,y]],ref);
const spot=(p,r=.61,ref=false)=>({p:[p],r,ref});
export const isProfile=d=>d.startsWith('profile');
const panel=(sheet,at,width,label,...marks)=>({sheet,at,width,label,marks});
const pair=(label,...panels)=>({label,panels});
// The original views and questions identify the observation the reviewer
// confirmed. These additional measurements are part of the study decision.
export function fitViews(c,fit){
  const stairs=c.id==='E-D',m=fit.model;
  const points=(vertices,...indices)=>path(indices.map(i=>vertices[i]));
  const panels=fit.readings.map(({sheet,points:raw,errors})=>{
    const p=raw.map(r=>r.p);
    const at=[0,1].map(j=>(p[0][j]+p[stairs?2:4][j])/2);
    const peak=Math.max(...errors.map(e=>Math.abs(e.delta)));
    const marks=stairs?[points(p,1,0,3,2),points(p,4,5),...(sheet==='F'?[points(p,1,2)]:[])]:
      [points(p,0,1,2,3,4,5,0)];
    const projection=stairs?[points(m,0,1,2,3,0),points(m,4,5),points(m,6,7)]:[points(m,0,1,2,3,4,5,0)];
    return {...panel(sheet,at,stairs?5.7:10,stairs?'Drawn rails · '+(sheet==='F'?'above linen':'open ends'):'Drawn casing · stair outside',...marks),
      projection,peak};
  });
  const groups=[pair(stairs?'F + E':'Boat deck',...panels),...c.groups.slice(1)];
  const gap=fit.readings.map(r=>cm(r.errors[1].delta)).join(' and ');
  if(!stairs){
    const [a,b]=fit.profile.map(p=>p.p),x=m[1][0];
    groups.push(pair('Side view',
      panel('profile',[x,26.4],11,'Forward wall · model dashed',path([a,b]),path([[x,a[1]],[x,b[1]]],true)),
      {...panels[0],label:'Boat · model dashed',marks:[...panels[0].marks,path([m[1],m[2]],true)],projection:null}));
  }
  return {groups,question:stairs?'Do the orange rails outline the same two flights?':c.question,
    hint:stairs?'Follow the three orange rails. The ends on E extend past the last tread.':'Follow the orange wall around the round stair at top right.',
    finding:stairs?'The old box stopped at the last tread. The E rails continue '+cm(c.item.marks[4].p[0]-c.item.marks[3].p[0])+'. The frames differ by '+cm(c.item.shift)+' across the ship, so the shared stair sits between them.':
      'The forward wall sits '+gap+' ahead of the model on these plans. The side view differs by '+cm(Math.abs(fit.profileGap))+'. The trial keeps one shaft clear of the casing.',
    facts:stairs?['The rail frame is anchored to D. The trial ends it '+cm(fit.overhang)+' beyond the proposed return. The orange traces follow the rails inside the heavy F partition. E has no closing stroke across the tips.',
      'The long strokes beside the court lie at '+fit.nearby.map(q=>q.sheet+' '+number(q.p[1])).join(', ')+' from centre. F and E differ there by only '+cm(fit.nearby[1].p[1]-fit.nearby[2].p[1])+'. Moving either drawing to align the stair alone would move these strokes too.']:
      ['The NARA starboard wall runs through rows 567–568. The inventory used row 554. The 1911 stair pocket ends at row 440, five pixels above the previous reading.',
        'NARA forward wall differences on adjacent decks are '+fit.checks.map(c=>c.deck+' '+cm(c.delta)).join(', ')+'. The profile wall continues straight past A and Boat.',
        'Copying the two Boat corners into the trial would put the pocket wall '+fit.intrusions.map(cm).join(' and ')+' inside the shared stair opening. The model leaves '+cm(fit.clearance)+' aft of the shaft.']};
}
export function cards(study){
  const {ship,cases}=study;
  const rows=[];
  const get=id=>cases.find(c=>c.id===id);
  const add=(item,info)=>{
    rows.push({...info,item,id:item.id,sources:info.refs.map(k=>sources[k])});
  };
  for(const id of ['B-A','A-bow']){
    const item=get(id),{x,base,focus}=item,B=id==='B-A';
    const plan=d=>panel(d,focus,B?9:11,B?'B · aft of both spirals':'Forward face of locker',
      path([[x,-3.7],[x,3.7]]),path([[base,-3.7],[base,3.7]],true),
      ...item.shafts.map(r=>path(r,true)));
    const profile=d=>{
      const z=elevation(ship,B?'G':'orlop',base);
      return panel(d,[(x+base)/2,z+2.6],13,'Step above '+(B?'G':'the orlop'),
        path([[base,z-1.8],[base,z],[x,z],[x,elevation(ship,'D',x)]]),path([[base,z],[base,z+7]],true));
    };
    add(item,{title:B?'Firemen’s quarters':'Forepeak stores',decision:true,
      question:B?'Does the orange wall run aft of both spiral stairs?':'Does the orange line follow the forward wall of the chain locker?',
      hint:B?'Look just left of the two circles. The dashed blue line shows the current wall.':'Compare the orange line to the right edge of the store partition. F labels the chain locker.',
      yes:B?'Yes, aft of both':'Yes, forward edge',
      finding:B?'Stepping B aft puts both existing shafts on the crew side. The plans leave the individual landing doors uncertain.':'The locker sits between the two wall positions. The little box in the store has no clear treads.',
      facts:B?['B moves '+number(-item.offset)+' aft from G up to D. The nearest shaft rim clears it by '+cm(item.clearance)+'.',
        'The G, F, E and D plans and NARA profile differ from this fit by at most '+cm(item.maxError)+'. The D reading checks the head of the rise.',
        'The trial recomputes the bay ownership of the deck surfaces. It keeps the lower watertight trunk and both existing stair axes. No intermediate exit is counted.']:
        ['A moves '+number(item.offset)+' forward in this trial. The inquiry supports the direction. The level of the return is inferred from the locker bottom in the profiles.',
        'G differs by '+cm(item.maxError)+'. Its earlier registration places the same line close to the proposed wall. Keep the G discrepancy visible.',
        'The existing orlop stops at the lower A station. The 3D step shows a proposed tank lid. Neither the lid nor a store ladder has been added to the published floor.'],
      groups:[pair('F + E',plan('F'),plan('E')),pair('G + D',plan('G'),plan('D')),pair('Section',profile('profile'),B?plan('G'):profile('profileIII')),
        ...B?[]:[pair('Store marks',...item.ends.slice(0,2).map(m=>panel(m.sheet,m.p,5,'Unidentified box',spot(m.p,.82))))]],
      refs:['ends','walls','access']});
  }
  const dining=get('H-G');
  const bankPlan=sheet=>panel(sheet,dining.focus,10,'Four lanes · H dashed',
    ...dining.lanes.map(([a,b])=>box(...dining.limits,a,b)),path([[dining.x,-4],[dining.x,4]],true));
  const cross=panel('profile',[131.2,12.46],8,'Opposing diagonals',
    ...[dining.limits,[...dining.limits].reverse()].map(([x,y])=>path([[x,elevation(ship,'F',x)],[y,elevation(ship,'E',y)]])),
    path([[dining.x,10],[dining.x,14.5]],true));
  add(dining,{title:'Dining stair at H',decision:true,question:'Do two stair runs cross in the side view?',
    hint:'Look for a black X inside the orange guides. The dashed blue line is bulkhead H.',
    yes:'Yes, two directions',finding:'Both ends have a floor approach. Either direction would cut across a straight H wall below E. The wall shape is still open.',
    facts:['The inquiry gives a 20 ft width. The four equal lanes reserve '+number(dining.width)+' across the ship. The profile supports opposing slopes and does not assign a direction to each lane.',
      'The two trial slopes hit H at '+dining.clashes.map(m=>number(m.z)).join(' and ')+' above the keel. A through cut would connect watertight spaces.',
      'The forward foot falls in H–G, even though the centre was counted in J–H. Reserve both approaches. Neither counts as a verified escape yet.'],
    groups:[pair('Profile + F',cross,bankPlan('F')),pair('F + E',bankPlan('F'),bankPlan('E'))],refs:['access','walls']});
  const port=get('E-D');
  const portPlan=(d,x)=>panel(d,[port.x+2.9,6.65],10,'Port bank · '+(d==='F'?'lower':'upper')+' end',
    box(...port.band,port.ys[0],port.ys[2]),path([[port.x,4],[port.x,9]],true),path([[x,5.45],[x,8.2]],true));
  add(port,{title:'Port stair beside court',decision:true,
    question:'Do the two orange boxes frame the same pair of flights?',
    hint:'Compare both rows of treads. On F they sit immediately above the word LINEN.',
    yes:'Yes, same pair',finding:'A rise toward the bow fits inside the proposed D return. The last tread clears it by '+cm(port.observedMargins[1])+'. The rail extends '+cm(-port.railGap)+' beyond it.',
    facts:['The No. 1 wing stair centre is '+number(-port.wing)+' aft of E. The gallery stair goes down to G. Neither is a second F–E route here.',
      'A secondary account places the port return 7½ ft forward at F and 15 ft at E. The 3D slope tests that direction only. The reference lines are the original and proposed wall positions.',
      'The last E riser is at pixel 6484. The rails continue to 6493. The two plan centres differ by '+cm(port.shift)+' across the beam. The reverse direction would cross the lower return by '+cm(-port.reverseMargin)+'. Neither lane has been cut.'],
    groups:[pair('F + E',portPlan('F',port.lower),portPlan('E',port.upper)),
      pair('Tread vs rail',...port.marks.slice(3).map((m,j)=>panel('E',[204.67,6.5],3.8,j?'Rail end':'Last tread',
        path([[m.p[0],5.5],[m.p[0],7.46]]),path([[port.upper,5.39],[port.upper,7.61]],true)))),
      pair('Gallery below',...['F','G'].map(d=>panel(d,[199.7,1.45],7,'Separate G–F stair',box(199.13,200.25,0,3.05))))],refs:['walls','access','return']});
  const tunnels=get('Firemen’s passage');
  const groups=tunnels.trunks.flatMap(t=>{
    const show=m=>panel(m.sheet,[t.x,t.y],6.4,'Beside '+t.id+' · '+m.sheet,spot(m.p,.77),path([[t.x,t.y-.22],[t.x,t.y+.22]],true));
    return [{...pair(t.id+' · lower',show(t.marks[0]),show(t.marks[1])),trunk:t},
      {...pair(t.id+' · upper',...t.marks.slice(-2).map(show)),trunk:t}];
  });
  add(tunnels,{title:'Tunnels & electric room',decision:true,question:'Do the orange rings pick out the same small enclosure on both levels?',
    hint:'Compare the box against the vertical wall. The three locations have separate evidence.',
    yes:'Yes, same enclosure',finding:'O and N have marks on four levels. The pipe tunnel near D has a weaker three-level match. No E opening is assumed.',
    facts:['Wilding separates the aft tunnel exit to the steering house, the other tunnel exit to E and the electrical escape at the aft end of its room. Scott describes using an escape from a tunnel.',
      'O is the after-tunnel candidate. N is the electric-room candidate. Their fore-and-aft alignments are stronger than their transverse matches. E has no equally clear box.',
      'The forward pipe tunnel includes the firemen’s passage. Its separate D candidate is beside the entrance. The orlop reading falls beyond the compiled floor. A red ring marks that missing support. Keep the B spirals separate.',
      ...tunnels.trunks.map(t=>t.id+' · '+t.marks.length+' drawings · largest longitudinal error '+cm(t.maxX)+' · spread across the beam '+cm(t.spread))],groups,refs:['rooms','tunnel','access']});
  const stern=get('stern-P');
  const store=m=>panel(m.sheet,stern.focus,8,'Store end · '+m.sheet,spot(m.p,.86));
  add(stern,{title:'After stores',question:'Is the C box farther toward the bow than the F box?',hint:'Both drawings are centred on the F box. The bow is to the right.',
    yes:'Yes, farther forward',finding:'I would keep these separate. The C mark is '+number(stern.drift)+' forward of the F mark. The steering-house escape belongs to the tunnel investigation.',
    facts:['The inquiry lists stores behind P. A distinct passenger stair is unsupported here. A vertical store access remains possible.',
      'The E and D marks move by up to 86 cm between registrations. A temporary change of fit does not justify changing the partition.',
      'The second profile boundary near P is well forward of the store boxes. The tunnel exit to the steering house is documented, though the complete ladder path is unknown.'],
    groups:[pair('F + C',store(stern.marks[0]),store(stern.marks[3])),pair('E + D',...stern.marks.slice(1,3).map(store)),
      pair('Tunnel at P',panel('profile',[11.6,12],10,'Separate vertical trace',path([[12.26,8],[12.26,14.5]])),panel('F',[11.4,0],7,'Centre box near P',spot([11,0],1.03)))],refs:['walls','rooms']});
  for(const n of [3,2,1]){
    const i=get('Uptake '+n);
    const rooms=i.routes.map(m=>m.room);
    const {walk,alternate}=i.routes[0];
    const enter=({path:p},label)=>panel('E',[106.1,2.6],7,label,path(p.slice(2)),path([[walk.path[2][0]+walk.stairMargin,0],[walk.path[2][0]+walk.stairMargin,3.12]],true));
    const side=j=>panel('E',[i.marks[j].p[0],3.26],5.6,'Room '+rooms[j]+' · '+(j?'forward':'aft')+' door',
      spot([i.marks[j].p[0],i.marks[j].p[1]+.34],.74));
    const top=d=>panel(d,i.focus,20,'Upper casing · end spaces',box(i.core[0][0],i.core[2][0],i.core[0][1],i.core[2][1]));
    add(i,{title:'Boiler rooms '+rooms.join(' & '),question:'Is there a door swing at each end of this casing on E?',
      hint:'Look for a short curved stroke above the long black wall inside each ring.',yes:'Yes, both doors',
      finding:'Both marks face the port working passage. Each has floor outside the opening. The two rooms have separate escapes toward Boat.',
      facts:['Wilding places escape ladders in the air trunks at opposite ends of a funnel, with a door at E. The inquiry links this passage to the stewards’ stair.',
        ...i.routes.map(q=>'Room '+q.room+' · '+number(q.door[0])+' from AP · wall difference '+cm(Math.abs(q.gap))+' · projected longitudinal overlap '+number(q.overlap)+' across the G to Boat openings.'),
        'The 3D frames locate the two doors. Their drawn height is symbolic. Gratings, piping and the uptake occupy the opening, so a clear ladder run cannot be inferred from the overlap.',
        'The 70 cm test path has floor support along E, then clips the casing by the stewards’ stair. The E mark is only '+cm(walk.stairMargin)+' behind the cut. The 1911 C position has '+cm(alternate.stairMargin)+' and passes this floor test. The two options remain separate.',
        n===3?'Plate VI shows four ladder segments between D and A. Their stations come from the boiler elevation. The transverse position is unknown.':'Plate VI depicts rooms 1 and 2. Its ladder locations have not been copied to these rooms.'],
      groups:[pair('E doors',side(0),side(1)),pair('Boat deck',top('nara-boat'),top('boat')),
        pair('Stair approach',enter(walk,'E mark · clips rim'),enter(alternate,'C offset · clears rim')),
        ...n===3?[pair('Plate VI',...[0,1].map(j=>panel('plateVI',[i.detail[j].u,1770],1810,j?'Forward ladder':'Aft ladder',
          ...[i.detail[j],i.detail[j+2]].map(q=>path([[q.u,q.v],[q.u,q.w]])))))]:[]],
      refs:['rooms','ladder','access',...n===3?['plate','section']:['boiler']]});
  }
  for(const id of ['engine casing','Turbine']){
    const i=get(id),turb=id==='Turbine';
    const outline=(d,k=d)=>panel(d,i.focus,turb?11:13,d==='nara-boat'?'Titanic · Boat':'1911 · '+k,
      path(i.rings.find(m=>m.deck===k).p.concat([i.rings.find(m=>m.deck===k).p[0]])));
    add(i,{title:turb?'Turbine room':'Reciprocating engines',question:turb?'Does the casing continue beside the round stair?':'Do the outlines frame the engine casing on both plans?',
      hint:turb?'Check the lower part of the casing, clear of the spiral at top right.':'Look at the two end walls on either side of the engine label.',
      yes:turb?'Yes, beside the stair':'Yes, same casing',
      finding:turb?'Wilding puts the escape at the base of the dummy funnel. The restaurant spiral is separate. Only the trial continues the casing above D.':'The documented route climbs through the engine skylight. Wilding also describes doors onto E. The ladder turns are unknown.',
      facts:['A common projection through the starboard half of the deck openings measures '+number(i.b-i.a)+' × '+number(-i.lo)+'. This checks continuity of the envelope only.',
        turb?'The trial uses the revised C return, B ledge and A inset. The published casing ends at D.':'The opening narrows from E to D. No individual grating, landing or E door has been placed.',
        'The wire outlines in 3D are actual deck rims. Nothing inside this projection is certified clear of machinery.'],
      groups:[pair('Boat deck',outline('nara-boat','boat'),outline('boat')),pair('E + D',outline('E'),outline('D')),pair('C + B',outline('C'),outline('B'))],refs:['rooms','access','boiler']});
  }
  return rows;
}

