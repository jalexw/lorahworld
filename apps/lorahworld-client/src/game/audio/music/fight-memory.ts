// fight-memory.ts
//
// The last fight this client saw — a blow struck by or at a hostile mob,
// whoever the other side was, or the player hurt by anyone but themselves
// (not drowning) — and where it was, so the
// music can tell a fight beside the player from one across the valley.
// Written by the combat event handler (`useHandleCombatEvents`), read by
// the music on the render loop. A plain module-level record, like the
// atmosphere frame: noting a blow costs nothing and re-renders nothing.

export interface IFightMemory {
  at_ms: number | null;
  x: number;
  y: number;
  z: number;
}

export const fightMemory: IFightMemory = { at_ms: null, x: 0, y: 0, z: 0 };

/** Note a blow traded with a monster at `position`. */
export function rememberFight(position: readonly [number, number, number], now_ms: number = performance.now()): void {
  fightMemory.at_ms = now_ms;
  [fightMemory.x, fightMemory.y, fightMemory.z] = position;
}

/** Forget it (a new world session). */
export function forgetFight(): void {
  fightMemory.at_ms = null;
}

/** How far the last fight was from (x, y, z). */
export function fightDistance(x: number, y: number, z: number): number {
  return Math.hypot(fightMemory.x - x, fightMemory.y - y, fightMemory.z - z);
}
