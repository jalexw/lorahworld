"use client";

// HeldItemLight.tsx
//
// The light a held item gives off (its type's `held_light`: the torch),
// hung in its flame and flickering with it — burning full at night, only a
// little of it drawn in broad daylight (the atmosphere frame's daylight).
// Mounted by the hand
// that holds the item (`SwappableHeldItem`, inside every character rig: the
// local player's, other players', a mob's) — not by the model, so a torch
// on the ground or in the shader warm-up lights nothing, and not by the
// first-person view model: the local player's rig stays mounted (hidden)
// in first person and its torch keeps lighting the world, so there is
// only ever one light per torch. It goes through the scene's point light
// pool like every glowing thing (`world/lights/`): a torch near the camera
// takes one of the pool's lights, which the shader warm-up has compiled
// for.

import { useMemo, useRef, type ReactElement } from "react";
import { useFrame } from "@react-three/fiber";
import {
  getItemTypeDefinition,
  type IHeldItemLight,
  type ItemTypeId,
} from "@lorahworld/common/Inventory";
import PooledPointLight, { type IPointLightHandle } from "@/game/world/lights/PooledPointLight";
import { atmosphereFrame } from "@/game/world/atmosphere/atmosphere-frame-instance";
import { flameFlickerIntensity, heldLightDaylightScale } from "./flame-flicker";
import { getHeldItemLightAnchorY } from "./held-item-light-anchors";

interface IHeldItemLightProps {
  item_type_id: ItemTypeId;
}

/** The held item's light, or nothing for an item that gives none. */
export default function HeldItemLight({ item_type_id }: IHeldItemLightProps): ReactElement | null {
  const light: IHeldItemLight | undefined = getItemTypeDefinition(item_type_id).held_light;
  if (!light) {
    return null;
  }
  return <FlickeringHeldLight light={light} anchor_y={getHeldItemLightAnchorY(item_type_id)} />;
}

function FlickeringHeldLight({
  light,
  anchor_y,
}: {
  light: IHeldItemLight;
  anchor_y: number;
}): ReactElement {
  const lightRef = useRef<IPointLightHandle | null>(null);
  // Each flame flickers out of step with the others
  const phase: number = useMemo(() => Math.random() * Math.PI * 2, []);
  useFrame(({ clock }): void => {
    if (lightRef.current) {
      lightRef.current.intensity =
        flameFlickerIntensity(clock.elapsedTime, phase, light.intensity, light.flicker) *
        heldLightDaylightScale(atmosphereFrame.daylight);
    }
  });
  return (
    <PooledPointLight
      ref={lightRef}
      position={[0, anchor_y, 0]}
      color={light.color}
      intensity={light.intensity}
      distance={light.radius}
      decay={light.decay}
    />
  );
}
