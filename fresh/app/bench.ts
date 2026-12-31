// Speed of the page while moving. Walks and turns along set routes, waits for
// the graphics card after every frame, and reports the slow frames as well as
// the usual ones. A still camera hides the worst costs, so none is used here.
//
//   await fresh.bench()             in the page's console
//   await fresh.bench(2560, 1440)   at another size
import {cameraFor, type Renderer, type View} from './renderer';
import type {Vec3} from '../../src/engine/math';

export async function bench(r: Renderer, views: Record<string, View>, w = 1920, h = 1080, frames = 90, only?: string[]) {
  const d = r.device, tex = d.createTexture({size: [w, h], format: 'rgba8unorm', usage: GPUTextureUsage.RENDER_ATTACHMENT}), out: Record<string, any> = {};
  const names = only ?? Object.keys(views).filter((k, i) => k !== 'stuart' && i % 9 === 1);
  for (const name of names) {
    const v = views[name], f = v.forward ?? v.target!.map((t, i) => t - v.eye[i]), yaw = Math.atan2(f[1], f[0]), cpu: number[] = [], all: number[] = [], casts: number[] = [];
    let tris = 0;
    for (let i = 0; i < frames; i++) {
      // One full turn, while stepping up to three metres along the ship.
      const a = yaw + i / frames * Math.PI * 2, eye: Vec3 = [v.eye[0] + 1.5 * Math.sin(i / frames * Math.PI * 2), v.eye[1], v.eye[2]];
      const cam = cameraFor({name: '', eye, target: [eye[0] + Math.cos(a), eye[1] + Math.sin(a), eye[2] - .05], fov: 75}, w, h);
      r.time += 1 / 60; // the sea, the smoke and the flags go on, as they do before the eye
      const t = performance.now();
      r.cast([eye[0], eye[1], eye[2] - 1], [0, 0, -1], 40, true); r.cast(eye, [Math.cos(a), Math.sin(a), 0], 2, true);
      const u = performance.now();
      r.render(cam, w, h, 1, tex.createView(), false);
      const c = performance.now();
      await d.queue.onSubmittedWorkDone();
      casts.push(u - t); cpu.push(c - u); all.push(performance.now() - u); tris += r.triangles / frames;
    }
    const at = (l: number[], q: number) => +[...l].sort((a, b) => a - b)[Math.min(l.length - 1, Math.floor(l.length * q))].toFixed(1);
    out[name] = {usual: at(all, .5), slow: at(all, .95), worst: at(all, 1), cpu: at(cpu, .5), cpuWorst: at(cpu, 1), casts: at(casts, .5), castsWorst: at(casts, 1), mtris: +(tris / 1e6).toFixed(1)};
  }
  tex.destroy();
  return out;
}
