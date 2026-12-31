// Background Web Worker for streaming chunk fetch + gzip decompression + byte-unshuffling.
// Keeps 100% of DecompressionStream and unshuffle loops off the main render thread!

const STRIDE = 32, LIGHT_STRIDE = 8;

async function gunzip(url: string): Promise<ArrayBuffer> {
  const r = await fetch(url);
  if (!r.ok) throw Error(`${url}: HTTP ${r.status}`);
  return new Response(r.body!.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
}

function unshuffle(src: Uint8Array, dst: Uint8Array, count: number, stride: number) {
  for (let b = 0; b < stride; b++) {
    const off = b * count;
    for (let i = 0; i < count; i++) dst[i * stride + b] = src[off + i];
  }
}

function decodeCell(buf: ArrayBuffer) {
  const dv = new DataView(buf);
  if (dv.getUint32(0, true) !== 0x4C4C4543) throw Error('Bad CELL magic');
  const nv = dv.getUint32(4, true), ni = dv.getUint32(8, true), flags = dv.getUint32(12, true);
  const useU16 = (flags & 1) !== 0;
  let at = 16;
  const verts = new Uint8Array(nv * STRIDE);
  unshuffle(new Uint8Array(buf, at, nv * STRIDE), verts, nv, STRIDE);
  at += nv * STRIDE;
  const lights = new Uint8Array(nv * LIGHT_STRIDE);
  unshuffle(new Uint8Array(buf, at, nv * LIGHT_STRIDE), lights, nv, LIGHT_STRIDE);
  at += nv * LIGHT_STRIDE;
  let indices: Uint32Array;
  if (useU16) {
    const raw = new Uint8Array(ni * 2);
    unshuffle(new Uint8Array(buf, at, ni * 2), raw, ni, 2);
    const u16 = new Uint16Array(raw.buffer);
    indices = new Uint32Array(ni);
    for (let i = 0; i < ni; i++) indices[i] = u16[i];
  } else {
    const raw = new Uint8Array(ni * 4);
    unshuffle(new Uint8Array(buf, at, ni * 4), raw, ni, 4);
    indices = new Uint32Array(raw.buffer);
  }
  return {nv, ni, verts, lights, indices};
}

function decodeKindPack(buf: ArrayBuffer) {
  const dv = new DataView(buf);
  if (dv.getUint32(0, true) !== 0x4341504B) throw Error('Bad KPAC magic');
  const nKinds = dv.getUint32(4, true), totalNv = dv.getUint32(8, true), totalNi = dv.getUint32(12, true), flags = dv.getUint32(16, true);
  const useU16 = (flags & 1) !== 0;
  let at = 20;
  const records: {kindId: number; vOff: number; nv: number; iOff: number; ni: number}[] = [];
  for (let i = 0; i < nKinds; i++) {
    records.push({
      kindId: dv.getUint32(at, true),
      vOff: dv.getUint32(at + 4, true),
      nv: dv.getUint32(at + 8, true),
      iOff: dv.getUint32(at + 12, true),
      ni: dv.getUint32(at + 16, true),
    });
    at += 20;
  }
  const verts = new Uint8Array(totalNv * STRIDE);
  unshuffle(new Uint8Array(buf, at, totalNv * STRIDE), verts, totalNv, STRIDE);
  at += totalNv * STRIDE;
  const lights = new Uint8Array(totalNv * LIGHT_STRIDE);
  unshuffle(new Uint8Array(buf, at, totalNv * LIGHT_STRIDE), lights, totalNv, LIGHT_STRIDE);
  at += totalNv * LIGHT_STRIDE;
  let indices: Uint32Array;
  if (useU16) {
    const raw = new Uint8Array(totalNi * 2);
    unshuffle(new Uint8Array(buf, at, totalNi * 2), raw, totalNi, 2);
    const u16 = new Uint16Array(raw.buffer);
    indices = new Uint32Array(totalNi);
    for (let i = 0; i < totalNi; i++) indices[i] = u16[i];
  } else {
    const raw = new Uint8Array(totalNi * 4);
    unshuffle(new Uint8Array(buf, at, totalNi * 4), raw, totalNi, 4);
    indices = new Uint32Array(raw.buffer);
  }
  return {totalNv, totalNi, verts, lights, indices, records};
}

self.onmessage = async (ev: MessageEvent) => {
  const {reqId, kind, url} = ev.data as {reqId: number; kind: 'cell' | 'kind'; url: string};
  try {
    const buf = await gunzip(url);
    if (kind === 'cell') {
      const dec = decodeCell(buf);
      (self as any).postMessage(
        {reqId, ok: true, result: dec},
        [dec.verts.buffer, dec.lights.buffer, dec.indices.buffer],
      );
    } else {
      const dec = decodeKindPack(buf);
      (self as any).postMessage(
        {reqId, ok: true, result: dec},
        [dec.verts.buffer, dec.lights.buffer, dec.indices.buffer],
      );
    }
  } catch (err: any) {
    (self as any).postMessage({reqId, ok: false, error: err?.message ?? String(err)});
  }
};
