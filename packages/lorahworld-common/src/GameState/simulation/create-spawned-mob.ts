import type { ServerMobState } from "@/Combat/ServerMobState";
import type { MobTypeDefinition } from "@/Combat/MobType";
import { rollMobVariantId } from "@/Combat/mob-variants";

export interface ICreateSpawnedMobOpts {
  readonly definition: MobTypeDefinition;
  /** Where it stands: on the ground, the server's mob position convention. */
  readonly position: [number, number, number];
  /** Which way it faces — and first wanders. */
  readonly facing_yaw: number;
  /** The tick it spawns on (it picks its first wander heading then). */
  readonly server_tick: number;
  /** Random source in [0, 1) for its variant roll, injectable for tests. */
  readonly roll?: () => number;
}

/**
 * A freshly spawned mob of a type, at full health and standing still,
 * wearing a variant rolled from the type's variants (if it has any). Both
 * the ambient spawner and the structures' garrisons put mobs out through
 * this, adding whatever else they stamp on them (a guard's home).
 */
export function createSpawnedMob(opts: ICreateSpawnedMobOpts): ServerMobState {
  const { definition, position, facing_yaw, server_tick } = opts;
  const variant_id: string | undefined = rollMobVariantId(definition, opts.roll);
  return {
    mob_id: crypto.randomUUID(),
    mob_type_id: definition.mob_type_id,
    ...(variant_id !== undefined ? { variant_id } : {}),
    position,
    velocity: [0, 0, 0],
    health: definition.max_health,
    facing_yaw,
    wander_yaw: facing_yaw,
    next_wander_tick: server_tick,
  };
}

export default createSpawnedMob;
