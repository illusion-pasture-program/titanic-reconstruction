// The owner's yes or no to every note he left on a walk. His picture and words
// stand beside the newest picture from the same spot; Yes closes the note, No
// keeps it open with his words. Nothing in fresh/crew/feedback is changed.
//
//   node fresh/crew/review.mjs [port]     default 5232, in AmundsTray "Titanic Yes or No"
//   node fresh/crew/review.mjs --list     what has been answered, and what has no new picture
//
// New pictures: fresh/out/review/<note>.jpg or .png, taken in the built ship, come
// first; else the newest one a maker took in a test build (fresh/out/walk2/<group>).
// A "No" or an "Unclear from screenshot" comes back when there is a newer picture; a
// "Yes" never does. Unclear is no verdict on the repair: the picture has to be better.
// Answers: fresh/crew/review/answers.json, one line for each answer ever given.
// What is said beside a picture: fresh/crew/review/said.json.
import {createServer} from 'node:http';
import {existsSync, mkdirSync, readFileSync, readdirSync, renameSync, statSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';

const root = join(import.meta.dirname, '../..'), notes = join(root, 'fresh/crew/feedback'), home = join(root, 'fresh/crew/review');
const built = join(root, 'fresh/out/review'), trial = join(root, 'fresh/out/trial'), drafts = join(root, 'fresh/out/walk2'), kept = join(home, 'answers.json');
const json = (p, or) => existsSync(p) ? JSON.parse(readFileSync(p, 'utf8')) : or;
const files = d => existsSync(d) ? readdirSync(d, {withFileTypes: true}) : [];
mkdirSync(home, {recursive: true});

// Makers' pictures up to this hour have been looked through. Any later one comes to him only when the lead
// has seen it and put it into fresh/out/trial.
const LOOKED = Date.parse('2026-12-26T09:42:00-05:00');
/** The best picture of each note: {path, at, ship: 2 the finished ship, 1 a whole trial ship (fresh/out/trial), 0 a maker's test build}. */
function pictures() {
  const got = new Map(), take = (id, path, ship) => { const at = Math.round(statSync(path).mtimeMs), was = got.get(id); if (!was || ship > was.ship || (ship === was.ship && at > was.at)) got.set(id, {path, at, ship}); };
  for (const f of files(built)) { const m = f.name.match(/^0*(\d+)\.(jpg|png|webp)$/); if (m) take(+m[1], join(built, f.name), 2); }
  for (const f of files(trial)) { const m = f.name.match(/^0*(\d+)-after\.(jpg|png|webp)$/); if (m) take(+m[1], join(trial, f.name), 1); }
  for (const g of files(drafts)) if (g.isDirectory()) for (const f of files(join(drafts, g.name))) {
    const m = f.name.match(/^0*(\d+)-(?:after|t\d+)\.(?:png|jpg)$/) ?? f.name.match(/^after2?-0*(\d+)\.(?:png|jpg)$/); if (m && statSync(join(drafts, g.name, f.name)).mtimeMs < LOOKED) take(+m[1], join(drafts, g.name, f.name), 0);
  }
  return got;
}

/** The plan or photograph an answer rests on: fresh/out/trial/<note>-evidence.jpg; its caption is `why` in said.json. */
const proof = id => [join(trial, id + '-evidence.jpg')].find(existsSync);
const walk = n => n.pack === 'fresh-tour' ? 'first walk, 23 December, an old version' : 'your last walk, version 7';
function items() {
  const said = json(join(home, 'said.json'), {}), pics = pictures(), last = new Map(); for (const a of json(kept, [])) last.set(a.id, a);
  return files(notes).filter(f => /^\d+\.json$/.test(f.name)).map(f => JSON.parse(readFileSync(join(notes, f.name), 'utf8'))).filter(n => n.kind === 'note').map(n => {
    // hold: the picture there is does not show the mended state; wait for that of the built ship.
    const s = said[n.id] ?? {}, q = pics.get(n.id), p = s.hold && q?.ship !== 2 ? undefined : q, a = last.get(n.id), open = !a || (a.answer !== 'yes' && p && p.at > Date.parse(a.at)) /* the page may be older than the picture it shows: what counts is when he answered */;
    return {id: n.id, text: n.text, at: n.at, walk: walk(n), old: n.pack === 'fresh-tour', where: n.room?.name ?? n.thing?.name ?? '', new: p?.at ?? 0, ship: p?.ship ?? 0, said: s.said ?? '', left: s.left ?? '', praise: !!s.praise, answer: open ? '' : a.answer, words: a?.words ?? '', before: open && a ? a.words : '', why: proof(n.id) ? s.why ?? 'What this rests on' : ''};
  }).sort((a, b) => a.old - b.old || a.id - b.id);
}

if (process.argv.includes('--list')) {
  const all = items(), row = (t, l) => console.log(`${t}: ${l.length}${l.length ? '  ' + l.map(i => i.id + (i.words ? ` "${i.words}"` : '')).join(', ') : ''}`);
  row('yes', all.filter(i => i.answer === 'yes')); row('no', all.filter(i => i.answer === 'no')); row('unclear from the screenshot', all.filter(i => i.answer === 'unclear')); row('waiting for him', all.filter(i => !i.answer && i.new && !i.praise)); row('no new picture', all.filter(i => !i.answer && !i.new && !i.praise)); row('praise', all.filter(i => i.praise)); process.exit();
}

const PAGE = `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Fixed? Yes or no</title><style>
*{box-sizing:border-box}body{margin:0;background:#14161a;color:#eceae4;font:17px/1.45 system-ui,sans-serif;min-height:100vh;display:flex;flex-direction:column}
header{display:flex;gap:1rem;align-items:center;padding:.6rem 1rem;color:#a9a69d;font-size:.9rem;flex-wrap:wrap}header span{flex:1}
main{flex:1;padding:0 1rem;display:flex;flex-direction:column;gap:.7rem}h1{font-size:1.35rem;line-height:1.3;margin:0;font-weight:600}
#pics{display:grid;grid-template-columns:1fr 1fr;gap:.6rem}figure{margin:0}img{width:100%;display:block;border-radius:6px;background:#000;cursor:zoom-in}figcaption{color:#a9a69d;font-size:.9rem;padding-bottom:.25rem}
#said:empty,#left:empty{display:none}#left{color:#f0c674}p{margin:0}
footer{position:sticky;bottom:0;background:#14161af0;padding:.7rem 1rem 1rem;display:flex;gap:.6rem;flex-wrap:wrap}
button{font:inherit;color:inherit;background:#2a2e36;border:1px solid #444a55;border-radius:8px;padding:.7rem 1.1rem;cursor:pointer}button:focus-visible,input:focus-visible,select:focus-visible{outline:3px solid #8ab4f8;outline-offset:2px}
#yes{background:#1f6b3a;border-color:#2f8f50;flex:1;font-weight:600}#no{background:#8a2f2b;border-color:#b5443f;flex:1;font-weight:600}
input{font:inherit;color:inherit;background:#1d2026;border:1px solid #444a55;border-radius:8px;padding:.7rem;flex:1 1 100%}select{font:inherit;color:inherit;background:#1d2026;border:1px solid #444a55;border-radius:6px;padding:.3rem}
#big{position:fixed;inset:0;background:#000;display:none;cursor:zoom-out}#big img{width:100%;height:100%;object-fit:contain;border-radius:0}#big b{position:absolute;left:1rem;top:1rem;background:#000b;padding:.3rem .7rem;border-radius:6px}
#unclear{background:#6b5416;border-color:#94762a;flex:1;font-weight:600}
dialog{background:#1d2026;color:inherit;border:1px solid #444a55;border-radius:10px;padding:1.2rem;width:min(36rem,92vw)}dialog::backdrop{background:#000a}dialog h2{font-size:1.15rem;margin:0 0 .6rem}dialog textarea{font:inherit;color:inherit;background:#14161a;border:1px solid #444a55;border-radius:8px;padding:.7rem;width:100%;min-height:6rem;display:block}dialog div{display:flex;gap:.6rem;margin-top:.8rem;justify-content:flex-end}#send{background:#6b5416;border-color:#94762a;font-weight:600}textarea:focus-visible{outline:3px solid #8ab4f8;outline-offset:2px}
@media(max-width:700px){#pics{grid-template-columns:1fr}}
</style><header><span id="count" role="status"></span><label>Show <select id="which"><option value="new">last walk</option><option value="old">first walk (old)</option><option value="no">what I said no to</option><option value="unclear">what was unclear</option><option value="yes">what I said yes to</option></select></label></header>
<main><h1 id="text" tabindex="-1"></h1><div id="pics"><figure><figcaption>When you left the note</figcaption><img id="was" alt="The place when the note was left"></figure><figure><figcaption id="tag"></figcaption><img id="now" alt="The same place now"></figure></div><p id="said"></p><p id="left"></p><figure id="proof"><figcaption id="why"></figcaption><img id="ev" alt="The evidence"></figure></main>
<footer><input id="words" aria-label="What is still wrong (optional)" placeholder="Still wrong? Say what, if you like, then No"><button id="back">Back</button><button id="no">No (N)</button><button id="unclear">Unclear from screenshot (U)</button><button id="yes">Yes, fixed (Y)</button><button id="skip">Skip</button></footer><dialog id="ask" aria-labelledby="asked"><h2 id="asked">What would you need to see? (optional)</h2><textarea id="why" aria-labelledby="asked" placeholder="For example: from further back, a video, from the other side"></textarea><div><button id="cancel">Cancel</button><button id="send">Save as unclear</button></div></dialog><div id="big"><img alt=""><b></b></div>
<script>
const $=i=>document.getElementById(i);let all=[],list=[],i=0,busy=false,side='now';
function pick(){const w=$('which').value;list=all.filter(n=>w==='yes'||w==='no'||w==='unclear'?n.answer===w:!n.answer&&n.new&&!n.praise&&n.old===(w==='old'));i=0;show()}
function show(){const n=list[i],end=!n;for(const k of ['pics','yes','no','unclear','skip','words'])$(k).style.display=end?'none':'';$('back').disabled=i===0;
 const mine=all.filter(n=>n.old===($('which').value==='old')&&!n.praise),yes=mine.filter(n=>n.answer==='yes').length,no=mine.filter(n=>n.answer==='no').length,dim=mine.filter(n=>n.answer==='unclear').length,none=mine.filter(n=>!n.answer&&!n.new).length;
 $('count').textContent=(end?'':(i+1)+' of '+list.length+'  ·  ')+yes+' yes, '+no+' no, '+dim+' unclear'+(none?', '+none+' without a new picture yet':'');
 $('proof').style.display=end||!n.why?'none':'';if(!end&&n.why){$('why').textContent=n.why;$('ev').src='/pic/why/'+n.id+'?'+n.new}
 if(end){$('text').textContent=list.length?'That is all of them. Thank you.':'Nothing here to look at.';$('said').textContent=$('left').textContent='';return}
 $('text').textContent=n.id+'. '+n.text;$('was').src='/pic/was/'+n.id;$('now').src='/pic/now/'+n.id+'?'+n.new;$('tag').textContent=['Now, in a test build: light may still differ','Now, in today\\'s trial ship','Now, in the finished ship'][n.ship];
 $('said').textContent=n.said;$('left').textContent=(n.left?'Still open: '+n.left:'')+(n.before?' Last time you said: '+n.before:'');$('words').value=n.answer?n.words:'';scrollTo(0,0);const next=list[i+1];if(next){new Image().src='/pic/now/'+next.id+'?'+next.new;new Image().src='/pic/was/'+next.id}}
async function answer(a){const n=list[i];if(!n||busy)return;busy=true;try{const r=await fetch('/answer',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:n.id,answer:a,words:$('words').value.trim(),picture:n.new})});if(!r.ok)throw 0;n.answer=a;n.words=$('words').value.trim();i++;show()}catch{$('count').textContent='Not saved. Is the server running? Try again.'}busy=false}
function big(s){side=s;$('big').style.display='block';$('big').querySelector('img').src=$(s).src;$('big').querySelector('b').textContent=(s==='was'?'Before':'Now')+'  (arrow keys switch, Esc closes)'}
function ask(){if(!list[i])return;$('why').value=$('words').value;$('ask').showModal();$('why').focus()}
$('unclear').onclick=ask;$('cancel').onclick=()=>$('ask').close();$('send').onclick=()=>{$('words').value=$('why').value;$('ask').close();answer('unclear')};$('yes').onclick=()=>answer('yes');$('no').onclick=()=>answer('no');$('skip').onclick=()=>{i++;show()};$('back').onclick=()=>{if(i){i--;show()}};$('which').onchange=pick;$('was').onclick=()=>big('was');$('now').onclick=()=>big('now');$('ev').onclick=()=>{big('ev');$('big').querySelector('b').textContent='The evidence  (Esc closes)'};$('big').onclick=()=>$('big').style.display='none';
addEventListener('keydown',e=>{if($('ask').open){if(e.key==='Enter'&&!e.shiftKey&&e.target.id==='why'){e.preventDefault();$('send').click()}return}const open=$('big').style.display==='block';if(e.key==='Escape'){$('big').style.display='none';e.target.blur?.();return}if(open){if(e.key.startsWith('Arrow'))big(side==='was'?'now':'was');return}
 if(e.target.id==='words'){if(e.key==='Enter')answer('no');return}if(e.target.tagName==='SELECT'||e.ctrlKey||e.metaKey||e.altKey)return;const k=e.key.toLowerCase();if(k==='y')answer('yes');else if(k==='n')answer('no');else if(k==='u'){e.preventDefault();ask()}else if(e.key==='ArrowRight')$('skip').click();else if(e.key==='ArrowLeft')$('back').click()});
fetch('/items').then(r=>r.json()).then(l=>{all=l;pick()}).catch(()=>$('text').textContent='The list did not load.');
</script></html>`;

const port = +(process.argv[2] ?? 5232);
createServer((q, r) => {
  const send = (code, type, body) => { r.writeHead(code, {'Content-Type': type, 'Cache-Control': 'no-store'}); r.end(body); }, url = new URL(q.url, 'http://x'), pic = url.pathname.match(/^\/pic\/(was|now|why)\/(\d+)$/);
  try {
    if (q.method === 'POST' && url.pathname === '/answer') {
      let text = ''; q.on('data', d => { text += d; if (text.length > 1e5) q.destroy(); });
      q.on('end', () => { try {
        const {id, answer, words, picture} = JSON.parse(text); if (!Number.isInteger(id) || !['yes', 'no', 'unclear'].includes(answer) || !existsSync(join(notes, String(id).padStart(4, '0') + '.json'))) return send(400, 'text/plain', 'no');
        const all = json(kept, []); all.push({id, answer, words: String(words ?? '').slice(0, 4000), at: new Date().toISOString(), picture: +picture || 0});
        writeFileSync(kept + '.new', '[\n' + all.map(a => ' ' + JSON.stringify(a)).join(',\n') + '\n]\n'); renameSync(kept + '.new', kept); send(200, 'application/json', '{}');
      } catch (e) { send(500, 'text/plain', e.message); } }); return;
    }
    if (url.pathname === '/') return send(200, 'text/html; charset=utf-8', PAGE);
    if (url.pathname === '/items') return send(200, 'application/json', JSON.stringify(items()));
    if (pic) { const p = pic[1] === 'was' ? join(notes, pic[2].padStart(4, '0') + '.jpg') : pic[1] === 'why' ? proof(+pic[2]) : pictures().get(+pic[2])?.path; if (p && existsSync(p)) return send(200, p.endsWith('.png') ? 'image/png' : p.endsWith('.webp') ? 'image/webp' : 'image/jpeg' /* a moving picture is an animated webp */, readFileSync(p)); }
    send(404, 'text/plain', 'not here');
  } catch (e) { send(500, 'text/plain', e.message); }
}).listen(port, '0.0.0.0', () => console.log(`http://localhost:${port}/`));
