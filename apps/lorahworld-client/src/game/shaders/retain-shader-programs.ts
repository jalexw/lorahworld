// retain-shader-programs.ts
//
// three.js destroys a compiled shader program as soon as the last material
// using it is disposed, and compiles it again from scratch the next time a
// material needs it. In this game the materials that come and go are the
// transient ones — a fireball, an impact flash, a mob, a dropped staff — so
// every wizard's fireball after the previous one landed, or every goblin
// after the last one died, paid the full compile (tens to hundreds of
// milliseconds on the main thread) all over again.
//
// Retaining a program means taking one extra use of it, so disposals never
// bring its count to zero. The set of programs the game compiles is small
// and bounded (one per material variant, not per material), so keeping them
// all for the session costs a little GPU memory and nothing per frame.

/** The part of a three.js `WebGLProgram` retention touches. */
export interface IRetainableShaderProgram {
  /** How many materials hold the program; three destroys it at zero. */
  usedTimes: number;
}

/**
 * Take one extra use of every program in `programs` not yet in `retained`
 * (three's live list, `renderer.info.programs`), recording it there.
 * Returns how many were newly retained.
 */
export function retainShaderPrograms(
  programs: readonly IRetainableShaderProgram[],
  retained: WeakSet<IRetainableShaderProgram>,
): number {
  let added = 0;
  for (const program of programs) {
    if (retained.has(program)) {
      continue;
    }
    retained.add(program);
    program.usedTimes += 1;
    added += 1;
  }
  return added;
}
