// Optional Rust/WASM accelerator for hot CPU loops in cleanTitanic2.
// Loaded asynchronously during walk boot; falls back cleanly to JS in Node tests.

let modReady = null;
let wasmMemory = null;
let loadPromise = null;

export function initWasmAccel() {
  if (typeof window === 'undefined') return Promise.resolve(false);
  if (!loadPromise) {
    loadPromise = import('../wasm/titanic_wasm.js')
      .then(async (m) => {
        const inst = await m.default();
        wasmMemory = inst.memory;
        modReady = m;
        return true;
      })
      .catch(() => false);
  }
  return loadPromise;
}

export function wasmActive() {
  return !!modReady;
}

export function bakeLampsWasm(lamps, floor, limit = 512) {
  if (!modReady) return null;
  const flat = new Float32Array(lamps.length * 10);
  for (let i = 0; i < lamps.length; i++) {
    const t = lamps[i];
    const o = i * 10;
    flat[o] = t.x;
    flat[o + 1] = t.y;
    flat[o + 2] = t.z;
    flat[o + 3] = t.watts;
    flat[o + 4] = t.r.a;
    flat[o + 5] = t.r.b;
    flat[o + 6] = t.r.lo;
    flat[o + 7] = t.r.hi;
    flat[o + 8] = floor(t);
    flat[o + 9] = t.mount ?? t.z + 0.38;
  }
  return modReady.bake_lamps_3d(flat, limit);
}

export function resolveSurfacesWasm(batch) {
  if (!modReady || !modReady.resolve_surfaces_wasm) return null;
  let totalFloats = 0;
  const counts = new Uint32Array(batch.length);
  const ranks = new Int32Array(batch.length);
  for (let i = 0; i < batch.length; i++) {
    const arr = batch[i].a.position.array;
    counts[i] = arr.length / 9;
    ranks[i] = batch[i].rank;
    totalFloats += arr.length;
  }
  if (!totalFloats) return { overlaps: 0, meta: new Uint32Array(0), bary: new Float32Array(0) };

  let res;
  if (modReady.SurfaceWorkspace && wasmMemory) {
    const ws = new modReady.SurfaceWorkspace(totalFloats);
    const dst = new Float32Array(wasmMemory.buffer, ws.ptr(), totalFloats);
    let off = 0;
    for (let i = 0; i < batch.length; i++) {
      const arr = batch[i].a.position.array;
      dst.set(arr, off);
      off += arr.length;
    }
    res = ws.resolve(counts, ranks);
    ws.free();
  } else {
    const positions = new Float32Array(totalFloats);
    let off = 0;
    for (let i = 0; i < batch.length; i++) {
      const arr = batch[i].a.position.array;
      positions.set(arr, off);
      off += arr.length;
    }
    res = modReady.resolve_surfaces_wasm(positions, counts, ranks);
  }
  const out = { overlaps: res.overlaps(), meta: res.meta(), bary: res.bary() };
  res.free();
  return out;
}
