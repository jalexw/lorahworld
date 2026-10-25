"use client";

// TorchModel.tsx
//
// The `torch` item in the hand: a stout wooden handle wrapped at its head
// in dark, pitch-soaked cloth, and a flame standing on it — a pale core in
// an orange shell, both self-lit, licking up and swaying a little. Its
// light is not part of the model: the hand that holds it hangs one in the
// flame (`held-light/HeldItemLight.tsx`), so a torch lying on the ground or
// drawn by the shader warm-up lights nothing.
//
// Follows the held-item convention (see {@link HeldItemModel}): the grip
// point sits at the origin and the torch extends along the +Y axis.

import { useMemo, useRef, type ReactElement } from "react";
import { extend, useFrame } from "@react-three/fiber";
import {
  ConeGeometry,
  CylinderGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  SphereGeometry,
} from "three";
import {
  TORCH_BELOW_GRIP,
  TORCH_FLAME_BASE_Y,
  TORCH_FLAME_HEIGHT,
  TORCH_FLAME_RADIUS,
  TORCH_HANDLE_LENGTH,
  TORCH_HANDLE_TOP_Y,
  TORCH_WRAP_HEIGHT,
  TORCH_WRAP_RADIUS,
} from "./torch-dimensions";
import { TORCH_SPRITE_PALETTE } from "@/game/world/textures/light-sprites";
import { paletteHex } from "./palette-color";

extend({ ConeGeometry, CylinderGeometry, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, SphereGeometry });

// Painted from the hotbar icon's own palette (game/world/textures/light-sprites.ts)
const TORCH_PALETTE = {
  wood: paletteHex(TORCH_SPRITE_PALETTE, "h"),
  wood_shade: paletteHex(TORCH_SPRITE_PALETTE, "d"),
  wrap: paletteHex(TORCH_SPRITE_PALETTE, "w"),
  wrap_band: paletteHex(TORCH_SPRITE_PALETTE, "b"),
  flame: paletteHex(TORCH_SPRITE_PALETTE, "f"),
  flame_core: paletteHex(TORCH_SPRITE_PALETTE, "y"),
} as const;

/** How much the flame licks: its stretch, its swell and its sway. */
const FLICKER_STRETCH = 0.12;
const FLICKER_SWELL = 0.06;
const FLICKER_SWAY_RADIANS = 0.06;

export default function TorchModel(): ReactElement {
  const flameRef = useRef<Group>(null);
  // Each torch flickers out of step with the others
  const phase: number = useMemo(() => Math.random() * Math.PI * 2, []);

  useFrame(({ clock }) => {
    const flame = flameRef.current;
    if (!flame) {
      return;
    }
    const t: number = clock.elapsedTime + phase;
    const stretch: number = 1 + FLICKER_STRETCH * (Math.sin(t * 9.7) * 0.6 + Math.sin(t * 23.1) * 0.4);
    const swell: number = 1 + FLICKER_SWELL * Math.sin(t * 13.3);
    flame.scale.set(swell, stretch, swell);
    flame.rotation.z = FLICKER_SWAY_RADIANS * Math.sin(t * 6.1);
    flame.rotation.x = FLICKER_SWAY_RADIANS * 0.6 * Math.sin(t * 4.3 + 1.2);
  });

  const handleCenterY: number = TORCH_HANDLE_LENGTH / 2 - TORCH_BELOW_GRIP;
  const wrapCenterY: number = TORCH_HANDLE_TOP_Y + TORCH_WRAP_HEIGHT * 0.2;

  return (
    <group>
      {/* The handle, a little thicker toward its head */}
      <mesh position={[0, handleCenterY, 0]}>
        <cylinderGeometry args={[0.036, 0.03, TORCH_HANDLE_LENGTH, 8]} />
        <meshStandardMaterial color={TORCH_PALETTE.wood} roughness={0.9} />
      </mesh>
      <mesh position={[0, -TORCH_BELOW_GRIP, 0]}>
        <sphereGeometry args={[0.03, 8, 6]} />
        <meshStandardMaterial color={TORCH_PALETTE.wood_shade} roughness={0.9} />
      </mesh>

      {/* The pitch-soaked wrapping, bound with a darker band */}
      <mesh position={[0, wrapCenterY, 0]}>
        <cylinderGeometry args={[TORCH_WRAP_RADIUS, TORCH_WRAP_RADIUS * 0.85, TORCH_WRAP_HEIGHT, 10]} />
        <meshStandardMaterial color={TORCH_PALETTE.wrap} roughness={0.6} />
      </mesh>
      <mesh position={[0, wrapCenterY - TORCH_WRAP_HEIGHT * 0.3, 0]}>
        <cylinderGeometry args={[TORCH_WRAP_RADIUS * 1.06, TORCH_WRAP_RADIUS * 1.06, 0.025, 10]} />
        <meshStandardMaterial color={TORCH_PALETTE.wrap_band} roughness={0.7} />
      </mesh>

      {/* The flame: a pale core in an orange shell, licking from its base */}
      <group ref={flameRef} position={[0, TORCH_FLAME_BASE_Y, 0]}>
        <mesh position={[0, TORCH_FLAME_RADIUS * 0.3, 0]}>
          <sphereGeometry args={[TORCH_FLAME_RADIUS, 10, 8]} />
          <meshBasicMaterial color={TORCH_PALETTE.flame} transparent opacity={0.85} depthWrite={false} />
        </mesh>
        <mesh position={[0, TORCH_FLAME_HEIGHT * 0.55, 0]}>
          <coneGeometry args={[TORCH_FLAME_RADIUS * 0.92, TORCH_FLAME_HEIGHT * 0.75, 10]} />
          <meshBasicMaterial color={TORCH_PALETTE.flame} transparent opacity={0.85} depthWrite={false} />
        </mesh>
        <mesh position={[0, TORCH_FLAME_RADIUS * 0.25, 0]}>
          <sphereGeometry args={[TORCH_FLAME_RADIUS * 0.58, 10, 8]} />
          <meshBasicMaterial color={TORCH_PALETTE.flame_core} />
        </mesh>
        <mesh position={[0, TORCH_FLAME_HEIGHT * 0.4, 0]}>
          <coneGeometry args={[TORCH_FLAME_RADIUS * 0.52, TORCH_FLAME_HEIGHT * 0.5, 10]} />
          <meshBasicMaterial color={TORCH_PALETTE.flame_core} />
        </mesh>
      </group>
    </group>
  );
}
