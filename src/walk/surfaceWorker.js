// Background Web Worker running Rust/WASM resolve_surfaces_wasm off the main thread
// so walk.html boots immediately without blocking 4-5 seconds on coplanar overlap clipping.
import initWasm, { SurfaceWorkspace, resolve_surfaces_wasm } from '../wasm/titanic_wasm.js';

let ready = null;
let wasmMem = null;

async function ensureWasm() {
  if (!ready) {
    ready = initWasm().then((inst) => {
      wasmMem = inst.memory;
    });
  }
  await ready;
}

self.onmessage = async (ev) => {
  const { id, positions, counts, ranks } = ev.data;
  try {
    await ensureWasm();
    let res;
    if (SurfaceWorkspace && wasmMem) {
      const ws = new SurfaceWorkspace(positions.length);
      new Float32Array(wasmMem.buffer, ws.ptr(), positions.length).set(positions);
      res = ws.resolve(counts, ranks);
      ws.free();
    } else {
      res = resolve_surfaces_wasm(positions, counts, ranks);
    }
    const overlaps = res.overlaps();
    const meta = res.meta();
    const bary = res.bary();
    res.free();
    self.postMessage({ id, overlaps, meta, bary }, [meta.buffer, bary.buffer]);
  } catch (err) {
    self.postMessage({ id, error: String(err?.message || err) });
  }
};
