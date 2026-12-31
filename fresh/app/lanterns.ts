// The ship's lanterns from afar. A lens of .21 m is a quarter of a dot wide at a kilometre and falls between
// the samples; the light of it does not. So from there each is a round spot of a dot and a half, with all the
// light its lamp sends to the eye, which falls with the square of the distance and with nothing else.
//
// Sectors: Board of Trade rules of 1910, article 2. Masthead: right ahead to two points abaft the beam (112.5
// degrees) on both sides. Side lights: the same on their own side only. Stern light, where one is carried
// (article 10): the twelve points that are left. The model has no stern light yet; when one is built with the
// feed el/stern-light it is drawn here too.
import type {Vec3} from '../../src/engine/math';

export type Lantern = {p: Vec3; color: Vec3; power: number; feed?: string};
export const ABAFT = 112.5, LENS = .21, DOT = .75, ROW = 8; // DOT: where the spot has fallen to 1/e, in dots of the picture
const EDGE = 2; // degrees over which it is cut off: the flame has some width
const SECTOR: Record<string, [number, number]> = {'el/masthead-light': [-ABAFT, ABAFT], 'el/side-light/port': [0, ABAFT], 'el/side-light/starboard': [-ABAFT, 0], 'el/stern-light': [ABAFT, 360 - ABAFT]};
export const lanternsOf = <T extends {feed?: string}>(lamps: T[]) => lamps.filter(l => l.feed !== undefined && l.feed in SECTOR);

// How much of a lantern is seen in this direction, degrees from right ahead, to port positive.
export function shows(feed: string, bearing: number) {
  const [a, b] = SECTOR[feed], mid = (a + b) / 2, off = Math.abs(((bearing - mid) % 360 + 540) % 360 - 180);
  return Math.max(0, Math.min(1, ((b - a) / 2 - off) / EDGE + .5));
}

// For each that is seen: place, half the width of its square and height in the picture (-1 to 1), light in the
// middle of the spot. `focal` in dots. Near by the drawn lens is wide enough and takes over.
export function spots(list: Lantern[], eye: ArrayLike<number>, focal: number, size: [number, number]): Float32Array {
  const rows: number[] = [], reach = DOT * 2.4;
  for (const l of list) {
    const v = [0, 1, 2].map(k => eye[k] - l.p[k]), d = Math.hypot(...v), wide = LENS * focal / d, far = 1 - Math.max(0, Math.min(1, (wide - 1) / 1.5));
    const seen = far * shows(l.feed!, Math.atan2(v[1], v[0]) * 180 / Math.PI); if (seen <= 0) continue;
    // A white wall at 1 m from a lamp of strength 1 has the value 1; spread over the spot that is this much.
    const bright = seen * l.power * (focal / (d * DOT)) ** 2, out = .2 / d; // before its own glass
    rows.push(...l.p.map((q, k) => q + v[k] * out), reach * 2 / size[0], ...l.color.map(c => c * bright), reach * 2 / size[1]);
  }
  return new Float32Array(rows);
}

export class Lanterns {
  private d: GPUDevice; private list: Lantern[]; private rows: GPUBuffer | null = null; private count = 0; private pipe: GPURenderPipeline | null = null;
  constructor(d: GPUDevice, lamps: Lantern[], layout: GPUPipelineLayout, module: GPUShaderModule, hdr: GPUTextureFormat, depth: GPUTextureFormat) {
    this.d = d; this.list = lanternsOf(lamps); if (!this.list.length) return;
    this.rows = d.createBuffer({size: this.list.length * ROW * 4, usage: GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST});
    const add: GPUBlendState = {color: {srcFactor: 'one', dstFactor: 'one'}, alpha: {srcFactor: 'zero', dstFactor: 'one'}};
    this.pipe = d.createRenderPipeline({layout, vertex: {module, entryPoint: 'vsLantern', buffers: [{arrayStride: ROW * 4, stepMode: 'instance', attributes: [{shaderLocation: 0, offset: 0, format: 'float32x4'}, {shaderLocation: 1, offset: 16, format: 'float32x4'}]}]},
      fragment: {module, entryPoint: 'fsLantern', targets: [{format: hdr, blend: add}]}, depthStencil: {format: depth, depthWriteEnabled: false, depthCompare: 'greater-equal'}, multisample: {count: 4}});
  }
  prepare(eye: ArrayLike<number>, focal: number, size: [number, number]) {
    this.count = 0; if (!this.rows) return; const s = spots(this.list, eye, focal, size); this.count = s.length / ROW; if (this.count) this.d.queue.writeBuffer(this.rows, 0, s);
  }
  draw(p: GPURenderPassEncoder) { if (!this.count || !this.pipe) return false; p.setPipeline(this.pipe); p.setVertexBuffer(0, this.rows!); p.draw(6, this.count); return true; }
}
