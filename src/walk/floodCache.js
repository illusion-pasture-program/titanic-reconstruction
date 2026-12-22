// Lossless binary pack/unpack + fast input hash for pre-baked hydraulicRun() results.
// Preserves exact TypedArray types (Float32Array, Int32Array, etc.) bit-for-bit.

const CTORS = {
  Float32Array,
  Float64Array,
  Int32Array,
  Uint32Array,
  Uint16Array,
  Int16Array,
  Uint8Array,
};

export function hashHydraulicInput(input, isolateAt) {
  // Node and browser math libraries can disagree on the last few bits
  // of derived opening geometry. Compare SI inputs to nine decimal places
  // only for cache lookup. Neither the solver nor the saved arrays are rounded.
  const text = JSON.stringify({ input, isolateAt: Number.isFinite(isolateAt) ? isolateAt : 'Infinity' },
    (_,v)=>typeof v==='number'&&!Number.isInteger(v)?Number(v.toFixed(9)):v);
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < text.length; i++) {
    const c = text.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 0x01000193) >>> 0;
    h2 = Math.imul(h2 ^ (c + i), 0x85ebca6b) >>> 0;
  }
  return `${h1.toString(16).padStart(8, '0')}${h2.toString(16).padStart(8, '0')}`;
}

export function packFloodRun(run, hash) {
  const blobs = [];
  let byteOffset = 0;

  function walk(val) {
    if (val === null || val === undefined || typeof val !== 'object') {
      return val === Infinity ? { __inf: 1 } : val === -Infinity ? { __inf: -1 } : val;
    }
    if (ArrayBuffer.isView(val)) {
      const ctorName = val.constructor.name;
      if (!CTORS[ctorName]) throw new Error(`Unsupported TypedArray: ${ctorName}`);
      const align = val.BYTES_PER_ELEMENT;
      const pad = (align - (byteOffset % align)) % align;
      byteOffset += pad;
      const idx = blobs.length;
      blobs.push({
        type: ctorName,
        offset: byteOffset,
        length: val.length,
        bytes: new Uint8Array(val.buffer, val.byteOffset, val.byteLength),
      });
      byteOffset += val.byteLength;
      return { __ta: idx };
    }
    if (Array.isArray(val)) return val.map(walk);
    const out = {};
    for (const [k, v] of Object.entries(val)) out[k] = walk(v);
    return out;
  }

  const tree = walk(run);
  const headerObj = {
    version: 1,
    hash,
    blobs: blobs.map(({ type, offset, length }) => ({ type, offset, length })),
    tree,
  };
  const headerBytes = new TextEncoder().encode(JSON.stringify(headerObj));
  const headerPad = (8 - ((4 + headerBytes.byteLength) % 8)) % 8;
  const totalBytes = 4 + headerBytes.byteLength + headerPad + byteOffset;
  const out = new Uint8Array(totalBytes);
  new DataView(out.buffer).setUint32(0, headerBytes.byteLength, true);
  out.set(headerBytes, 4);
  const dataBase = 4 + headerBytes.byteLength + headerPad;
  for (const b of blobs) out.set(b.bytes, dataBase + b.offset);
  return out;
}

export function unpackFloodRun(buffer, expectedHash) {
  const view = new DataView(buffer);
  const headerLen = view.getUint32(0, true);
  const headerJson = new TextDecoder().decode(new Uint8Array(buffer, 4, headerLen));
  const header = JSON.parse(headerJson);
  if (header.version !== 1 || header.hash !== expectedHash) return null;

  const headerPad = (8 - ((4 + headerLen) % 8)) % 8;
  const dataBase = 4 + headerLen + headerPad;
  const arrays = header.blobs.map(({ type, offset, length }) => {
    const Ctor = CTORS[type];
    return new Ctor(buffer, dataBase + offset, length);
  });

  function restore(val) {
    if (val === null || val === undefined || typeof val !== 'object') return val;
    if ('__ta' in val) return arrays[val.__ta];
    if ('__inf' in val) return val.__inf > 0 ? Infinity : -Infinity;
    if (Array.isArray(val)) return val.map(restore);
    for (const k of Object.keys(val)) val[k] = restore(val[k]);
    return val;
  }

  return restore(header.tree);
}
