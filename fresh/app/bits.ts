// The word that every corner of a triangle carries beside its material, and every thing that stands:
// which part of the ship it belongs to, which door leaf or part of a machine it turns with, and
// whether it is indoors. Written by build.mjs, read by the page, the flood and the checks.
//
//   bits 0-12   part, the low 13 bits
//   bits 13-26  door leaf, or part of a machine (0: none)
//   bits 27-29  part, three more: on 25 December 2026 the ship had 9,972 parts, and 13 bits
//               hold 8,192. The leaf had these bits and never used them, so older packs read the same.
//   bit 30      the leaf is a part of a machine (WORKS in ship/works.mjs is 1 << 17)
//   bit 31      indoors
//
// In a thing that stands, bits 16-24 are lent to the page while it fades (forms.ts).
// The same is written out by hand in scene.wgsl, renderer.ts and flood/src/main.rs.
export const PARTS = 1 << 16, LEAVES = 1 << 14, WORK = 0x40000000, INDOORS = 0x80000000;
export const LEAF_BITS = 0x47ffe000, PART_BITS = 0x38001fff;
/** The number of the part. */
export const partOf = (word: number) => word & 0x1fff | word >>> 14 & 0xe000;
/** The number of the leaf; a part of a machine has WORKS added to it. */
export const leafOf = (word: number) => word >>> 13 & 0x23fff;
/** The word of a part, a leaf and indoors or not. */
export const wordOf = (part: number, leaf = 0, indoors = false) => {
  if (!(part >= 0 && part < PARTS) || (leaf & ~0x23fff) !== 0) throw Error(`No bits for part ${part} and leaf ${leaf}`);
  return (part & 0x1fff | (part >>> 13) << 27 | leaf << 13 | (indoors ? INDOORS : 0)) >>> 0;
};
