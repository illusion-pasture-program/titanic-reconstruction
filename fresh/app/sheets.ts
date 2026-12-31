// What a surface picture says of itself, read from the first bytes of its PNG:
// how wide it is, and whether its normal picture is packed the new way, with
// occlusion in blue and metal in alpha. crew/TEXTURES.md, "How the maps are
// packed". No browser needed, so tests can read the same thing.
export interface Sheet { width: number; height: number; maps: boolean }
export const MAPS = 'occlusion metal';
// Sheets of 2,048 lie in an array of their own and are counted from here.
export const BIG = 1000;

export function sheetOf(b: Uint8Array): Sheet {
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength), text = (from: number, n: number) => String.fromCharCode(...b.subarray(from, from + n));
  if (b.length < 33 || v.getUint32(0) !== 0x89504e47) throw Error('This is not a PNG');
  const out = {width: v.getUint32(16), height: v.getUint32(20), maps: false};
  for (let at = 8; at + 12 <= b.length;) {
    const n = v.getUint32(at), kind = text(at + 4, 4); if (kind === 'IDAT') break;
    if (kind === 'tEXt' && text(at + 8, Math.min(n, 80)) === 'maps\0' + MAPS) out.maps = true;
    at += 12 + n;
  }
  return out;
}

// The same picture packed for the card by fresh/pack: BC7 blocks, a byte a
// pixel, every smaller size made beforehand. `png` is the size in bytes of the
// PNG it was made from; `levels` say where each size lies.
export interface Packed extends Sheet { png: number; levels: {at: number; bytes: number; row: number; size: number}[] }
const HEAD = 64, VERSION = 1;
export function packedOf(b: ArrayBuffer): Packed | null {
  if (b.byteLength < HEAD) return null;
  const v = new DataView(b), width = v.getUint32(8, true), n = v.getUint32(12, true), levels: Packed['levels'] = [];
  if (v.getUint32(0) !== 0x54424337 || v.getUint32(4, true) !== VERSION) return null;
  let at = HEAD;
  // Sizes below 4 pixels still take a whole block.
  for (let i = 0; i < n; i++) { const size = Math.max(4, width >> i); levels.push({at, bytes: size * size, row: size * 4, size}); at += size * size; }
  return at === b.byteLength ? {width, height: width, maps: v.getUint32(16, true) === 1, png: v.getUint32(20, true), levels} : null;
}

// Which array and layer each picture goes to.
export function layers(list: {name: string; color: Sheet; normal: Sheet}[]) {
  const small: number[] = [], big: number[] = [];
  const slot = list.map(({name, color: c, normal: n}, i) => {
    if (c.width !== n.width || c.width !== c.height || n.width !== n.height || c.width !== 1024 && c.width !== 2048) throw Error(`Surface ${name}: both pictures must be 1024 or both 2048 square, not ${c.width} x ${c.height} and ${n.width} x ${n.height}`);
    const to = c.width === 2048 ? big : small; to.push(i);
    return to === big ? BIG + big.length - 1 : small.length - 1;
  });
  return {small, big, slot};
}
