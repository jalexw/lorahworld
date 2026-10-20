import type { ComponentType } from "react";
import type { StatusVisualLayerKind } from "./status-effect-visuals";
import type { StatusLayerProps, TStatusLayerOf } from "./StatusLayerProps";
import BarrierShellLayer from "./BarrierShellLayer";
import LightMoteLayer from "./LightMoteLayer";
import MoteSwarmLayer from "./MoteSwarmLayer";
import BodyGlowLayer from "./BodyGlowLayer";
import FootRipplesLayer from "./FootRipplesLayer";
import BindingRingsLayer from "./BindingRingsLayer";
import FlamesLayer from "./FlamesLayer";

/** The component that draws each kind of status effect layer. */
export const STATUS_LAYER_COMPONENTS: {
  readonly [K in StatusVisualLayerKind]: ComponentType<StatusLayerProps<TStatusLayerOf<K>>>;
} = {
  barrier_shell: BarrierShellLayer,
  light_mote: LightMoteLayer,
  motes: MoteSwarmLayer,
  body_glow: BodyGlowLayer,
  foot_ripples: FootRipplesLayer,
  binding_rings: BindingRingsLayer,
  flames: FlamesLayer,
};

/** The component for a layer of any kind. */
export function getStatusLayerComponent(kind: StatusVisualLayerKind): ComponentType<StatusLayerProps> {
  // Each entry takes its own kind of layer; the caller hands it that layer
  return STATUS_LAYER_COMPONENTS[kind] as ComponentType<StatusLayerProps>;
}
