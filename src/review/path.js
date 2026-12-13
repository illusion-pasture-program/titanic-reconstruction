import {path as enginePath,stages as engineStages} from './checks.js';

const $=id=>document.getElementById(id);

// Plain-language captions for the same saved decision and its existing target.
export function caption(check){
  if(check.id!=='D.shoulder')return check;
  return {...check,label:'Galley floor on D',
    question:'Should the galley floor cover the engine room at D, leaving only the smaller opening toward the bow (right)?'};
}

export function reviewPath(session,bay,revision,go,prepare,refresh,selectStage){
  const galley=!!bay.partition;
  const {stages,path}=bay.stairs??bay.machinery??bay.boilers??bay.turbine??(galley?bay.partition:{stages:engineStages,path:enginePath});
  const unit=bay.stairs?'Review '+bay.stairs.number:bay.machinery?'Review 05':bay.boilers?'Review 04':bay.turbine?'Review 03':galley?'Review 02':'Review 01';
  const dialog=$('review-dialog');
  const open=items=>items.find(c=>!session.answered(c));
  const total=path.length;
  const count=items=>items.filter(session.answered).length;
  $('meter').max=total;
  const groups=stages.map(stage=>{
    const button=document.createElement('button');
    if(!stage.profile&&!galley)button.dataset.deck=stage.deck;
    button.onclick=()=>selectStage(stage);
    if(!bay.boilers||bay.machinery)$('levels').append(button);
    const line=document.createElement('div'),heading=document.createElement('strong');
    const items=document.createElement('span');
    line.append(heading,items);
    $('checklist').append(line);
    const links=stage.items.map(c=>{
      const link=document.createElement('button');
      link.title=caption(c).question;
      link.onclick=()=>{dialog.close();go(c);};
      items.append(link);
      return link;
    });
    return {stage,button,heading,links};
  });
  let current;
  function update(c=current){
    current=c;
    const done=count(path),complete=done===total,approved=session.approval;
    $('total').textContent=approved?'✓ '+unit+' approved':done+' of '+total+' confirmed';
    $('meter').value=done;
    $('guide').textContent=approved?'Approval recorded. Reopen to make changes.':complete?'All checks confirmed. '+unit+' still needs your approval.':
      bay.stairs?'Q / A changes level · Check the uphill arrows and landing at each rise.':bay.machinery?'Plate VI · Six checks from tank top to C':bay.boilers?'Three pairs of boiler rooms · Confirm each transition.':bay.turbine?'Compare the drawings for each decision, then approve the review.':galley?'Review the partition lines. Doorways and fittings come later.':'Confirm each check, then approve Review 01. You can skip and return.';
    $('resume').textContent=approved?'View approval':complete?'Finish review →':done?'Resume review →':'Start review →';
    for(const {stage,button,heading,links} of groups){
      const n=count(stage.items),all=n===stage.items.length;
      const label=(galley||bay.machinery||bay.stairs?stage.label:stage.profile?'Profile':stage.deck)+' '+n+'/'+stage.items.length;
      button.textContent=(all?'✓ ':'')+label;
      button.title=stage.label+' · '+n+' of '+stage.items.length+' confirmed';
      button.classList.toggle('done',all);
      button.setAttribute('aria-pressed',String(stage.items.some(item=>item.id===c.id)));
      heading.textContent=stage.label+' · '+n+'/'+stage.items.length;
      links.forEach((link,i)=>{
        const check=stage.items[i],yes=session.answered(check);
        link.textContent=(yes?'✓ ':'○ ')+caption(check).label;
        link.classList.toggle('done',yes);
      });
    }
    $('decision-title').textContent=approved?unit+' approved':complete?'Ready for your approval':done+' of '+total+' confirmed';
    $('scope').textContent=bay.stairs?.scope??(bay.stairs?.number==='08'?'Both firemen’s spirals from D to the passage, the trunk at B, the crossing at C and the boiler-room approach at D. Approval adds the route and drawing ties to the master model. Winding, treads, threshold dimensions and the raised floor are interpretations. Pipework and door mechanisms are excluded.':bay.stairs?.number==='07'?'Aft Grand C–A and aft second class F–B. Approval applies six rises and their full-sheet measurements to the ship alongside Review 06. Counts, curves and the side of ascent below C are inferred. The offset stair on G is excluded.':bay.stairs?'Two passenger stairs between F and Boat. Approval applies the shared drawing anchors and the twelve rises to the live ship. Counts, curved treads and the lower turns are reconstructions. Lift service, ornament and surrounding rooms are outside this review.':bay.machinery?'Rooms 1 and 2 only. Ten boiler shells, inferred seating and fifteen separate uptake legs feeding one collector through C. Plate VI sets the outer limits. Figure 46 shows the gaps and curved feet. The individual tapers and junctions are inferred. This excludes pipework, firing equipment and the remaining boiler rooms.':bay.boilers?'K to D · Six boiler rooms and three casing envelopes, tank top to C. Amber shows the casing, blue the end trunks. NARA guides the bends and the plates set deck intersections. The purple line is a section reference only. Transverse transitions are inferred. Individual flues and fittings are outside this review.':bay.turbine?'M to L · Tank top through D. Includes proposed corner cuts on G and D, shared E/D sides, stepped casing walls and the fit to the existing shell. The machinery and spaces above D are outside this review.':galley?'D deck · 20 wall runs around the accepted engine casing. Full-height partitions to C are provisional. Doors, fittings and thickness are excluded.':approved&&approved.revision!==revision?
      'Approved at rev '+approved.revision+' · Wall links applied at rev '+revision+'. The NARA galley floor is registered to D.':
      'D through G and the profile · Rev '+revision+' · '+bay.proposed.length+' proposed wall links. Includes your saved edge edits.');
    $('receipt').textContent=approved?'Approved'+(approved.approvedAt?' '+new Date(approved.approvedAt).toLocaleString():'')+
      ' · Draft '+approved.draftVersion+' · '+approved.scope.slice(0,10):'';
    $('decision-hint').textContent=approved?'Reopen to change answers or geometry. This withdraws approval.':
      !complete?'Choose any question or continue with the first open one.':
      session.dirty?$('saved').textContent:'Approval records this version. Your original marks stay intact.';
    $('decision').textContent=session.busy?'Saving…':approved?'Reopen review':complete?'Approve '+unit:'Continue review →';
    const failed=bay.machinery?!bay.machinery.fits&&!approved:bay.turbine&&!bay.turbine.hull.ok&&!approved;
    if(failed)$('decision-hint').textContent=bay.machinery?'The flues need clearance at the deck openings.':'Hull fit needs attention before approval. Open the hull check above.';
    $('decision').disabled=session.busy||(complete&&(session.dirty||failed));
    $('dismiss').disabled=session.busy;
    dialog.querySelectorAll('#checklist button').forEach(el=>el.disabled=session.busy);
  }
  function summary(){
    prepare();
    $('decision-error').textContent='';
    update();
    dialog.showModal();
    $('dismiss').focus();
  }
  $('summary').onclick=summary;
  $('resume').onclick=()=>{
    const next=open(path);
    if(next)go(next);else summary();
  };
  $('dismiss').onclick=()=>dialog.close();
  dialog.oncancel=e=>{if(session.busy)e.preventDefault();};
  $('decision').onclick=async()=>{
    const next=open(path);
    if(next){dialog.close();go(next);return;}
    $('decision-error').textContent='';
    try{
      await session.decide(session.approval?'reopen':'approve');
      refresh();
      $('dismiss').focus();
    }catch(e){$('decision-error').textContent=e.message;}
  };
  function advance(check,delta,skipConfirmed=false){
    const index=path.findIndex(c=>c.id===check.id);
    for(let n=1;n<=total;n++){
      const next=path[(index+n*delta+total)%total];
      if(!skipConfirmed||!session.answered(next))return go(next);
    }
    summary();
  }
  session.onChange(()=>update());
  return {update,advance};
}
