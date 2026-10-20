// status-effect-instances.ts
//
// An entity's status effects as a plain list, and the pure operations on
// it: lay one on (a second of the same effect refreshes it — the later
// expiry and the stronger magnitude win), read one, take one off, and drop
// the ones that have worn off. Every function returns a new list (or
// undefined once it is empty), so callers simply assign the result back.

import { getDefaultStatusEffectMagnitude } from "./status-effect-registry";
import type { StatusEffectId } from "./StatusEffectId";
import {
  MAX_STATUS_EFFECTS_PER_ENTITY,
  type IStatusEffectReading,
  type TStatusEffectReadings,
  type StatusEffectInstance,
  type StatusEffectList,
} from "./StatusEffectInstance";

function orUndefined(list: StatusEffectInstance[]): StatusEffectInstance[] | undefined {
  return list.length > 0 ? list : undefined;
}

/** The entity's instance of an effect, if it carries one. */
export function findStatusEffect<T extends IStatusEffectReading>(
  list: readonly T[] | undefined,
  effect_id: StatusEffectId,
): T | undefined {
  return list?.find((instance) => instance.effect_id === effect_id);
}

export function hasStatusEffect(
  list: TStatusEffectReadings,
  effect_id: StatusEffectId,
): boolean {
  return findStatusEffect(list, effect_id) !== undefined;
}

/** How strong the entity's effect is: its own magnitude, else the default; 0 without it. */
export function getStatusEffectMagnitude(
  list: TStatusEffectReadings,
  effect_id: StatusEffectId,
): number {
  const instance = findStatusEffect(list, effect_id);
  if (!instance) {
    return 0;
  }
  return instance.magnitude ?? getDefaultStatusEffectMagnitude(effect_id);
}

/**
 * The list with `incoming` laid on. An effect already carried is refreshed
 * rather than doubled: it lasts until the later of the two expiries, at the
 * stronger of the two magnitudes, credited to the newcomer's source.
 */
export function applyStatusEffect(
  list: StatusEffectList,
  incoming: StatusEffectInstance,
): StatusEffectInstance[] {
  const current = findStatusEffect(list, incoming.effect_id);
  const others: StatusEffectInstance[] = (list ?? []).filter(
    (instance) => instance.effect_id !== incoming.effect_id,
  );
  if (!current) {
    return [...others, { ...incoming }].slice(-MAX_STATUS_EFFECTS_PER_ENTITY);
  }
  const magnitude: number | undefined =
    current.magnitude === undefined && incoming.magnitude === undefined
      ? undefined
      : Math.max(
          current.magnitude ?? getDefaultStatusEffectMagnitude(current.effect_id),
          incoming.magnitude ?? getDefaultStatusEffectMagnitude(incoming.effect_id),
        );
  return [
    ...others,
    {
      ...current,
      ...incoming,
      expires_tick: Math.max(current.expires_tick, incoming.expires_tick),
      ...(magnitude !== undefined ? { magnitude } : {}),
    },
  ];
}

/** The list without an effect (undefined once nothing is left). */
export function removeStatusEffect(
  list: StatusEffectList,
  effect_id: StatusEffectId,
): StatusEffectInstance[] | undefined {
  if (!list) {
    return undefined;
  }
  return orUndefined(list.filter((instance) => instance.effect_id !== effect_id));
}

/** The list with one effect's magnitude replaced (a barrier worn down). */
export function setStatusEffectMagnitude(
  list: StatusEffectList,
  effect_id: StatusEffectId,
  magnitude: number,
): StatusEffectInstance[] | undefined {
  if (!list) {
    return undefined;
  }
  return list.map((instance) =>
    instance.effect_id === effect_id ? { ...instance, magnitude: Math.max(0, magnitude) } : instance,
  );
}

/** Whether an instance has worn off by this tick. */
export function isStatusEffectExpired(instance: StatusEffectInstance, server_tick: number): boolean {
  return server_tick >= instance.expires_tick;
}

/** The list without the effects that have worn off by this tick. */
export function pruneExpiredStatusEffects(
  list: StatusEffectList,
  server_tick: number,
): StatusEffectInstance[] | undefined {
  if (!list) {
    return undefined;
  }
  return orUndefined(list.filter((instance) => !isStatusEffectExpired(instance, server_tick)));
}

/** Seconds an instance has left at this tick (0 once worn off). */
export function getStatusEffectSecondsLeft(
  instance: Pick<StatusEffectInstance, "expires_tick">,
  server_tick: number,
  tickrate: number,
): number {
  return Math.max(0, instance.expires_tick - server_tick) / Math.max(1, tickrate);
}
