"use client";

import { Fragment, type ReactElement, type RefObject } from "react";
import type { TStatusEffectReadings } from "@lorahworld/common/StatusEffects";
import {
  getStatusEffectVisualLayers,
  parseStatusEffectVisualKey,
} from "./status-effect-visuals";
import { getStatusLayerComponent } from "./status-layer-components";
import type { IStatusVisualBody } from "./status-mote-motion";

export interface StatusEffectVisualsProps {
  /** The effects to draw, as `statusEffectVisualKey` names them. */
  readonly visualKey: string;
  readonly body: IStatusVisualBody;
  readonly effectsRef?: RefObject<TStatusEffectReadings>;
}

/**
 * Every layer of every status effect someone carries, drawn round their
 * body (feet at the origin; mount it inside the group that carries them).
 * Re-renders only when the set of effects changes — each layer animates
 * itself in the frame loop.
 */
export default function StatusEffectVisuals({
  visualKey,
  body,
  effectsRef,
}: StatusEffectVisualsProps): ReactElement | null {
  if (visualKey.length === 0) return null;
  return (
    <>
      {parseStatusEffectVisualKey(visualKey).map((effect_id) => (
        <Fragment key={effect_id}>
          {getStatusEffectVisualLayers(effect_id).map((layer, index) => {
            const Layer = getStatusLayerComponent(layer.kind);
            return <Layer key={index} layer={layer} body={body} effectsRef={effectsRef} />;
          })}
        </Fragment>
      ))}
    </>
  );
}
