import type { RefObject } from "react";
import type { TStatusEffectReadings } from "@lorahworld/common/StatusEffects";
import type { StatusVisualLayer } from "./status-effect-visuals";
import type { IStatusVisualBody } from "./status-mote-motion";

/** What every status effect layer component is given. */
export interface StatusLayerProps<TLayer extends StatusVisualLayer = StatusVisualLayer> {
  readonly layer: TLayer;
  /** The body it is drawn round, its feet at the origin. */
  readonly body: IStatusVisualBody;
  /**
   * The carrier's effects as last broadcast (with magnitudes, for a
   * player), kept current outside React — what a barrier reads to fade as
   * it is worn down. Absent for a mob.
   */
  readonly effectsRef?: RefObject<TStatusEffectReadings>;
}

/** The layer of one kind. */
export type TStatusLayerOf<K extends StatusVisualLayer["kind"]> = Extract<StatusVisualLayer, { kind: K }>;
