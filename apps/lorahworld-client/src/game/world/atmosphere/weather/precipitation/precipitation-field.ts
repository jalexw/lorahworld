// precipitation-field.ts
//
// Where each raindrop and snowflake sits in its tile of falling space (see
// `precipitation-box.ts`) and its own phase for the flutter — seeded and
// deterministic, so the field looks the same on every mount (and in tests)
// without Math.random. The particles come in random order, so drawing the
// first n of them draws an even scatter at any density.

import { seededStream } from "../../atmosphere-hash";

/** `count` places in the unit cube, three numbers each in [0, 1). */
export function seededUnitPositions(count: number, seed: number): Float32Array {
  const next = seededStream(seed);
  const positions = new Float32Array(Math.max(0, count) * 3);
  for (let i = 0; i < positions.length; i++) {
    positions[i] = next();
  }
  return positions;
}

/** `count` phases in [0, 1). */
export function seededPhases(count: number, seed: number): Float32Array {
  const next = seededStream(seed);
  const phases = new Float32Array(Math.max(0, count));
  for (let i = 0; i < phases.length; i++) {
    phases[i] = next();
  }
  return phases;
}
