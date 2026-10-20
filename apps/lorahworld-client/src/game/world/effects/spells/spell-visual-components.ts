import type { ComponentType } from "react";
import type { SpellVisualKind } from "./spell-effect-visuals";
import type { SpellVisualProps } from "./SpellVisualProps";
import SparkleVisual from "./SparkleVisual";
import AuraRingVisual from "./AuraRingVisual";
import LightningVisual from "./LightningVisual";
import FlameEruptionVisual from "./FlameEruptionVisual";
import WhirlpoolVisual from "./WhirlpoolVisual";
import TornadoVisual from "./TornadoVisual";
import ShockwaveVisual from "./ShockwaveVisual";
import FrostRingVisual from "./FrostRingVisual";
import SnowfallVisual from "./SnowfallVisual";
import ChainBoltVisual from "./ChainBoltVisual";
import BlinkVisual from "./BlinkVisual";

/** The component that plays each kind of spell visual. */
export const SPELL_VISUAL_COMPONENTS: Record<SpellVisualKind, ComponentType<SpellVisualProps>> = {
  sparkle: SparkleVisual,
  aura_ring: AuraRingVisual,
  lightning: LightningVisual,
  flame_eruption: FlameEruptionVisual,
  whirlpool: WhirlpoolVisual,
  tornado: TornadoVisual,
  shockwave: ShockwaveVisual,
  frost_ring: FrostRingVisual,
  snowfall: SnowfallVisual,
  chain_bolt: ChainBoltVisual,
  blink: BlinkVisual,
};
