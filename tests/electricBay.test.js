import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {currentFrame,sternFrame,buildTunnels,cargoOnFlat,accessLines,hatchOpenings} from '../alignment/published-tunnels.mjs';
import {macroFrame} from '../src/ship/relativeLayout.js';
import {tankTopZ} from '../src/ship/structures.js';
import {trialRoof} from '../src/review/tunnelView.js';
import {tunnelSource} from '../alignment/tunnel-source.mjs';
import {electricSource} from '../alignment/electric-source.mjs';
import {electricChecks,electricSources} from '../src/review/electricBay.js';
import {electricReport} from '../src/review/electricView.js';
import {toPaper} from '../src/review/deckStairGuide.js';
import {acceptedSection} from '../src/ship/acceptedWallM.js';
import {macroReceipt,interpolate} from '../alignment/profile-datum.mjs';
import receipt from '../data/accepted/tunnel-limits.json' with {type:'json'};
import survey from '../data/evidence/tunnel-limits.json' with {type:'json'};
import report from '../data/evidence/electric-bay.json' with {type:'json'};
const near=(a,b,tol=1e-6)=>assert.ok(Math.abs(a-b)<tol,a+' vs '+b);

test('Published roof follows both measured limits at O, stops at the cargo return and meets M',()=>{
  assert.equal(tunnelSource(process.cwd()).scope,receipt.scope);
  const m=buildTunnels(),f=currentFrame;
  assert.ok(m.gap>.9);
  assert.equal(f.level('orlop',f.station('P')+.5),null);
  near(f.level('orlop',f.station('M')),acceptedSection().bottom);
  near(f.level('orlop',f.station('O')),5.966,.001);
  near(f.level('orlop',f.station('O')+.001),6.675,.001);
  trialRoof(survey).forEach(([x,z],i)=>{near(x,f.roof[i][0]);near(z,f.roof[i][1]);});
  assert.equal(m.divisions.length,5);
  for(const [i,[a,b,c,d]] of m.divisions.entries()){
    for(const [x,y,z] of [a,b])near(z,tankTopZ(x,y));
    for(const [x,,z] of [c,d])near(z,f.level('orlop',x+(i%2?1e-7:0)));
  }
  assert.equal(m.skin.length,96);
  assert.deepEqual(hatchOpenings([{id:'No. 6'}],'orlop',{consensus:{},structuralReadings:{tunnelScope:receipt.scope}}),[]);
});

test('Cargo wall feet track the slope while both rigid leaves clear it over their full swing',()=>{
  const frame=macroFrame(),base=cargoOnFlat();
  const parent=macroFrame({station:id=>frame.station(id)+(id==='O'?.12:0),
    level:(d,x)=>frame.level(d,x)+(d==='orlop'?.08:0)});
  const changed=sternFrame(parent),room=cargoOnFlat(changed);
  near(room.a-base.a,.12);
  near(room.doors[0].width,base.doors[0].width);
  near(room.height,base.height);
  assert.ok(room.z>base.z+.07);
  near(buildTunnels(changed).stations[1][0],frame.station('O')+.12);
  for(const f of [currentFrame,changed]){
    for(let i=0;i<=90;i+=3){
      const r=cargoOnFlat(f,i);
      for(const d of r.doors)for(const [x,,z] of d.leaf.slice(0,2))assert.ok(z>=f.level('orlop',x)-1e-8);
      for(const [j,wall] of r.sections.entries())if(j!==4&&j!==7){
        for(const [x,,z] of wall.slice(0,4))near(z,f.level('orlop',x));
      }
      assert.equal(accessLines(r,'profile')[0].points[0][1],r.sections[0][0][2]);
    }
  }
  assert.throws(()=>sternFrame(macroFrame({station:id=>id==='O'?16:frame.station(id)})),/stern tunnels · X/);
  assert.throws(()=>sternFrame(macroFrame({level:(d,x)=>d==='G'&&x<frame.station('N')?5:frame.level(d,x)})),/stern tunnels · Z/);
});

test('Independent tank divisions and the generating set end distinguish the two 63 ft references',()=>{
  assert.equal(electricSource(process.cwd()).revision,report.revision);
  near(report.bay.M-report.bay.N,63*.3048);
  for(const v of report.validation){
    assert.ok(Math.abs(v.inner)<.1&&Math.abs(v.outer)>.36);
    const [a,b]=report.data[v.id].map(p=>p.points[1]);
    near(v.inner,b.xyz[0]-a.xyz[0],.00001);
  }
  const [a,b]=report.data.foreSet.map(p=>p.points[1]);
  near(a.xyz[0],b.xyz[0],.025);
  assert.ok(Math.abs(b.alt[0]-a.xyz[0])>.6);
  assert.ok(report.data.dividerA[0].points[0].overhang>2);
  assert.equal(report.footprints.length,4);
  for(const {outline,pixels} of report.footprints)outline.forEach(([x,y],i)=>{
    near(tankTopZ(x,y),report.bay.z);
    const [u,v]=toPaper(report.axes.tankTop)([x,y]);
    near(u,pixels[i][0],.01);near(v,pixels[i][1],.01);
  });
});

test('All 24 native electric room traces fit their source and project back in either scale',()=>{
  const r=electricReport(report);
  assert.equal(new Set(electricChecks.map(q=>q.id)).size,12);
  for(const q of electricChecks){
    assert.equal(q.panels.length,2);
    for(const [i,[d,,u,v,,{trace}]] of q.panels.entries()){
      const {path,window:[l,t,w,h]}=electricSources[d];
      const im=readFileSync('evidence/'+path);
      if(d!=='fig')assert.deepEqual([im.readUInt32BE(16),im.readUInt32BE(20)],[w,h]);
      assert.deepEqual(trace[1],q.panels[i][5].target??[u,v]);
      for(const [j,[a,b]] of trace.entries()){
        assert.ok(a>=l&&a<l+w&&b>=t&&b<t+h);
        const pt=r.data[q.id][i].points[j];
        for(const [key,scale] of [['xyz',r.scales.inner],['alt',r.scales.outer]]){
          const [x,y,z]=pt[key];
          if(d==='tankTop'){
            const [p,s]=toPaper(r.axes.tankTop)([x,y]);near(p,a,.01);near(s,b,.01);
          }else if(d==='profile'){
            const f=macroReceipt.calibrated.profile;
            near(interpolate(f.stations,a),x);near(interpolate(f.keel,a)-z*f.scale,b,.001);
          }else{
            const section=q.plane==='section';
            const p=section?1997+x*scale:624+(x-r.bay.N)*scale;
            const baseline=q.plan?[[955,3075],[3120,3053]]:section?[[1360,4856],[2600,4846]]:[[1100,1676],[3350,1662]];
            near(p,a,.001);near(interpolate(baseline,p)-(q.plan?y:z-r.bay.z)*scale,b,.001);
          }
        }
      }
    }
    for(const trial of [false,true])for(const overview of [true,false]){
      const colors=new Set();
      const draw=(points,c)=>{assert.ok(points.flat().every(Number.isFinite));colors.add(c);};
      r.draw(q,trial,{face:draw,line:draw,overview});
      for(const c of [0xffa04d,0x78edd2])assert.ok(colors.has(c),q.id);
    }
  }
});
