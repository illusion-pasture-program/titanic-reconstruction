import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {checks} from '../src/review/deckQuestions.js';
import {stairGuide,toPaper} from '../src/review/deckStairGuide.js';
import {project} from '../alignment/deck-fit.mjs';
import {reportPath} from '../alignment/deck-source.mjs';

const {trial,before}=JSON.parse(readFileSync(reportPath));
const close=(a,b,e=1e-4)=>assert.ok(Math.abs(a-b)<e,a+' vs '+b);
for(const check of checks.filter(c=>['grand','forward'].includes(c.id))){
  for(const panel of check.panels){
    test(check.title+' on '+panel[0]+' compares the same feature on the scan and 3D stair',()=>{
      const {boxes,control,ink,axis}=stairGuide(trial,panel);
      const fit=trial.sheets[panel[0]].fit;
      const pixels=toPaper(fit);
      assert.equal(boxes.length,panel[0]==='E'?2:1);
      for(const box of boxes){
        const xs=box.map(([x])=>x);
        const x=check.id==='grand'?Math.min(...xs):(Math.min(...xs)+Math.max(...xs))/2;
        close(x,control.value);
        for(const p of box){
          const v=project(fit,pixels(p));
          close(v[0],p[0]);close(v[1],p[1]);
        }
      }
      for(const p of axis)close(p[0],control.value);
      for(const p of ink)close(p[0],control.raw[0]);
      const q=pixels([control.value,control.xy[1]]);
      close(q[0],control.target[0],.05);close(q[1],control.target[1],.05);
      close(project(fit,control.raw)[0]-control.value,control.error,.001);
      assert.ok(Math.abs(before.controls[panel[5]].error)<.01);
    });
  }
}