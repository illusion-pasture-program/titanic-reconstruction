// What the hull form weighs in water: the numbers a naval architect would
// check a set of lines against. Pure; used by the tests and the fitting tool.
// Bare hull only: bossings, rudder and plating are the shell allowance.

import { SHIP as S } from './shipDef.js';
import { halfBreadth, midshipHalfBreadth, X_STERN, X_BOW } from './hull.js';

// Trapezoid sums are plenty at this resolution: the form is smooth.
export function hydrostatics(draft = S.draft, form = undefined, nx = 600, nz = 80) {
  const dx = (X_BOW - X_STERN) / nx, dz = draft / nz;
  let volume = 0, momentX = 0, momentZ = 0, midArea = 0;
  let waterplane = 0, wpMomentX = 0, wpInertia = 0;
  for (let j = 0; j <= nz; j++) {
    const z = j * dz, wz = j === 0 || j === nz ? 0.5 : 1;
    let area = 0, mx = 0, it = 0; // of this waterline
    for (let i = 0; i <= nx; i++) {
      const x = X_STERN + i * dx;
      const y = halfBreadth(x, z, form);
      area += 2 * y * dx;
      mx += 2 * y * dx * x;
      if (j === nz) it += (2 / 3) * y * y * y * dx;
    }
    volume += area * dz * wz;
    momentX += mx * dz * wz;
    momentZ += area * z * dz * wz;
    if (j === nz) { waterplane = area; wpMomentX = mx; wpInertia = it; }
    midArea += 2 * midshipHalfBreadth(z) * dz * wz;
  }
  const L = S.lengthBP, B = S.beam, mid = L / 2;
  return {
    draft, volume, waterplane,
    displacement: volume * (1 + S.form.shellAllowance) * S.seawater, // tonnes
    lcbAft: mid - momentX / volume, // centre of buoyancy, m aft of amidships
    lcfAft: mid - wpMomentX / waterplane, // centre of flotation, m aft of amidships
    kb: momentZ / volume, // centre of buoyancy above the keel
    bm: wpInertia / volume, // transverse metacentric radius
    cb: volume / (L * B * draft), // block coefficient
    cm: midArea / (B * draft), // midship coefficient
    cp: volume / (midArea * L), // prismatic coefficient
    cwp: waterplane / (L * B), // waterplane coefficient
    tonsPerInch: (waterplane * S.seawater * 0.0254) / 1.0160469, // long tons per inch of sinkage
  };
}

// The hull against Harland & Wolff's figures: [name, this hull, theirs, unit, allowed difference].
export function checkAgainstRecords(form = undefined, nx = 600, nz = 80) {
  const H = S.hydrostatics, LT = 1.0160469;
  const load = hydrostatics(S.draft, form, nx, nz);
  const apr = hydrostatics(H.april14.draft, form, nx, nz);
  const oly = hydrostatics(H.olympicLcb.draft, form, nx, nz);
  return [
    ['displacement at load draft', load.displacement / LT, S.displacement / LT, 'tons', 0.003 * S.displacement / LT],
    ['tons per inch at load draft', load.tonsPerInch, H.tonsPerInch, 'tons', 0.01 * H.tonsPerInch],
    ['displacement on 14 April', apr.displacement / LT, H.april14.displacement / LT, 'tons', 0.005 * H.april14.displacement / LT],
    ['waterplane area on 14 April', apr.waterplane, H.april14.waterplane, 'm2', 0.01 * H.april14.waterplane],
    ['centre of flotation aft of amidships', apr.lcfAft, H.april14.lcfAft, 'm', 1.0],
    ['metacentric radius on 14 April', apr.bm, H.april14.bm, 'm', 0.015 * H.april14.bm],
    ['centre of buoyancy aft of amidships', oly.lcbAft, H.olympicLcb.aft, 'm', 0.6],
  ].map(([name, model, record, unit, allowed]) => ({ name, model, record, unit, allowed, ok: Math.abs(model - record) <= allowed }));
}
