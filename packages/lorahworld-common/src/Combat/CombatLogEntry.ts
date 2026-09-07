import type { ServerProjectileState } from "./ServerProjectileState";
import type { MobTypeId } from "./MobType";

/**
 * Reference to a damageable entity — either a player (by uid) or a mob (by
 * mob instance id). Used in combat log entries and the entityDamaged wire
 * event.
 */
export type TCombatEntityRef =
  | { kind: "player"; uid: string }
  | { kind: "mob"; mob_id: string };

/**
 * Combat happenings recorded by the game state builder during a tick
 * (attacks resolved, healing landed, projectiles spawned/removed, mobs
 * dying). These are
 * transient — they are drained by the tick pipeline after each phase and
 * turned into broadcast events by the post-tick broadcast, which stamps the
 * world id, server tick, and wall-clock timestamp. Keeping them free of
 * those fields keeps the builder deterministic and easy to test.
 */
export type TCombatLogEntry =
  | {
      kind: "projectileSpawned";
      projectile: ServerProjectileState;
    }
  | {
      kind: "projectileRemoved";
      projectile_id: string;
      position: [number, number, number];
      reason: "hit" | "expired";
    }
  | {
      kind: "entityDamaged";
      target: TCombatEntityRef;
      source: TCombatEntityRef;
      amount: number;
      position: [number, number, number];
    }
  | {
      kind: "entityHealed";
      target: TCombatEntityRef;
      /** Who cast the healing (the caster of a healing orb, or the self-healer). */
      source: TCombatEntityRef;
      /** Health actually restored (never past the target's maximum). */
      amount: number;
      position: [number, number, number];
    }
  | {
      kind: "mobDespawned";
      mob_id: string;
      mob_type_id: MobTypeId;
      position: [number, number, number];
      reason: "died" | "despawned";
    };
