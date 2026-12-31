// Walks from room to room with the look of the film on and reports how evenly
// mood and exposure change; then tries the switch of the page, and the night she
// sank with and without the grade. The water is off again at the end.
//
//   node fresh/crew/look/walk.mjs [--pack fresh]
import {page} from './page.mjs';

const i = process.argv.indexOf('--pack'), pack = i < 0 ? 'fresh' : process.argv[i + 1];
const b = await page(`http://localhost:5229/fresh.html?pack=${pack}`); let bad = 0;
const check = (ok, what) => { if (!ok) bad++; console.log(ok ? 'ok   ' : 'WRONG', what); };
try {
  // Three seconds in one place, then a step of 5 m to the next, a picture each 60th.
  const steps = await b.run(`(async () => {
    const {cameraFor} = await import('/fresh/app/renderer.ts'), r = fresh.r, out = [], R = fresh.rooms, sleep = t => new Promise(f => setTimeout(f, t));
    fresh.go('boatdeck'); r.look.grade = 1; r.look.auto = true;
    const at = R.find(m => m.id === 'A-grand' || /grand/.test(m.id)) ?? R[0], near = [...R].filter(m => r.moods.place(m.eye) !== r.moods.place(at.eye)).sort((a, c) => Math.hypot(...a.eye.map((v, k) => v - at.eye[k])) - Math.hypot(...c.eye.map((v, k) => v - at.eye[k])))[0];
    const tex = r.device.createTexture({size: [640, 360], format: 'rgba8unorm', usage: 16}); void tex;
    let was = null, most = 0, name = '';
    for (let n = 0; n < 360; n++) {
      const k = Math.max(0, Math.min(1, (n - 60) / 60)), e = at.eye.map((v, j) => v + (near.eye[j] - v) * k), far = near.eye.map((v, j) => v + (v - at.eye[j]) + (j === 0 ? 1 : 0));
      const m = r.moods.walk(e, 1, 0, 1 / 60); if (was) { const d = Math.max(Math.abs(Math.log(m.key / was.key)), ...m.lamp.map((v, j) => Math.abs(v - was.lamp[j]))); if (d > most) { most = d; name = n + ''; } } was = m; void far; void cameraFor; void sleep;
    }
    return {from: at.name, a: r.moods.place(at.eye), to: near.name, b: r.moods.place(near.eye), most, name, still: r.moods.still};
  })()`);
  check(steps.most < .08, `from ${steps.from} (${steps.a}) to ${steps.to} (${steps.b}): the largest change in one picture is ${steps.most.toFixed(3)}`);
  check(steps.still, 'the mood has settled within four seconds');
  const s = await b.run(`(async () => {
    const wait = t => new Promise(f => setTimeout(f, t)), tone = document.getElementById('tone'), out = {}, L = fresh.r.look, now = () => [tone.value, L.grade, L.grey, L.auto].join(' ');
    const pick = v => { tone.value = v; tone.dispatchEvent(new Event('change')); return now(); };
    out.film = pick('film'); out.neutral = pick('neutral'); out.grey = pick('grey'); out.back = pick('film');
    const g = Object.entries(fresh.views).find(([, v]) => v.grey); if (g) { fresh.go(g[0]); out.photo = now(); fresh.go('boatdeck'); out.after = now(); }
    fresh.go('stuart'); out.stuart = now(); fresh.go('boatdeck'); await wait(1500); out.exposure = L.exposure; return out;
  })()`);
  check(s.film === 'film 1 false true' && s.neutral === 'neutral 0 false true' && /^grey \d true/.test(s.grey) && s.back === s.film, 'the switch: ' + JSON.stringify(s));
  check(!s.photo || /^grey 0 true/.test(s.photo) && s.after === 'film 1 false true', 'a photograph is grey without the grade, and the next view is the film again');
  if (await b.run('!!fresh.r.flood')) {
    for (const g of [0, 1]) for (const [v, t] of [['boatdeck', 6000], ['stairs', 9300]])
      console.log(await b.run(`(async () => { fresh.seek(${t}); fresh.hold(); return fresh.shot('${v}', 1280, 544, 1, 'look-sink-${v}-${g}', {day: .004, grade: ${g}, ${g ? '' : 'exposure: ' + (v === 'boatdeck' ? 9 : 1)}}); })()`));
    await b.run(`(fresh.r.flooding && document.getElementById('sink').click(), 0)`);
    check(!await b.run('fresh.r.flooding'), 'the water is off again');
  } else console.log('no water in this package');
  check(!b.logs.length, 'no errors in the page ' + b.logs.slice(0, 3).join('\n'));
} finally { await b.close(); }
process.exitCode = bad ? 1 : 0;
