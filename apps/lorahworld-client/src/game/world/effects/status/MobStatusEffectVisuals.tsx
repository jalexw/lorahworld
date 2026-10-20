"use client";

import { useMemo, type ReactElement } from "react";
import { getMobTypeDefinition, type MobTypeId } from "@lorahworld/common/Combat";
import useMobsStore from "@/stores/useMobsStore";
import StatusEffectVisuals from "./StatusEffectVisuals";
import { statusEffectVisualKey } from "./status-effect-visuals";
import { getMobVisualBody } from "./status-visual-body";

export interface MobStatusEffectVisualsProps {
  readonly mob_id: string;
  readonly mob_type_id: MobTypeId;
  /** How high the mob's health bar floats (the top of the mob, near enough). */
  readonly health_bar_height: number;
}

/**
 * The debuffs on a mob — bound, chilled, burning — drawn round it (mount
 * it inside the mob's group). Selects only the set of effects, which the
 * mobs store keeps by identity while unchanged, so the per-tick snapshots
 * re-render nothing.
 */
export default function MobStatusEffectVisuals({
  mob_id,
  mob_type_id,
  health_bar_height,
}: MobStatusEffectVisualsProps): ReactElement | null {
  const visualKey: string = useMobsStore((state) =>
    statusEffectVisualKey(state.mobs[mob_id]?.status_effects),
  );
  const body = useMemo(
    () => getMobVisualBody(getMobTypeDefinition(mob_type_id).hit_radius, health_bar_height),
    [mob_type_id, health_bar_height],
  );
  return <StatusEffectVisuals visualKey={visualKey} body={body} />;
}
