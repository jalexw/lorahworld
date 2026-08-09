// Per-tick combat simulation steps, split out of the game state builder so
// each one reads on its own. Every step is a plain function taking the state
// it mutates (see ICombatSimulationOpts); the builder holds them together and
// owns the combat log they write into.

export type {
  IApplyDamageOpts,
  ICombatSimulationOpts,
} from "./combat-simulation-opts";

export { damagePlayer, damageMob } from "./apply-damage";
export { simulateMobs } from "./simulate-mobs";
export { simulateProjectiles } from "./simulate-projectiles";
export { spawnMobsIfDue } from "./spawn-mobs";
