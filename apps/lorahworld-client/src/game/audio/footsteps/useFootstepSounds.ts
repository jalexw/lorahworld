"use client";

// useFootstepSounds.ts
//
// The local player's footsteps: each frame (once the audio is running) the
// prediction's velocity, crouch and sprint go through the stride tracker
// (`footstep-cadence.ts`); on a step or a landing the ground under the feet
// is looked up — the solid block there, else the terrain's material, and
// the open water (`footstep-ground.ts`) — and a freshly varied recipe for
// that surface plays through the effects bus. Other players' steps are not
// heard, a flier (a spectator) makes none; the frame loop never re-renders
// React for any of it, and a step the browser's audio refuses is dropped,
// never thrown.

import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { getBlockTypeDefinition } from "@lorahworld/common/Blocks";
import usePhysicsEngine from "@/hooks/usePhysicsEngine";
import useActiveUserUid from "@/hooks/useActiveUserUid";
import { getBlockAtCell } from "@/stores/useBlocksStore";
import {
  terrainOnlySampler,
  terrainSurfaceTypeSampler,
  terrainWaterSampler,
} from "@/game/world/terrain/terrain-only-sampler";
import { isGameAudioRunning, playSoundRecipe } from "../GameAudioPlayer";
import {
  advanceFootsteps,
  createFootstepEvent,
  createFootstepState,
  type IFootstepState,
} from "./footstep-cadence";
import { createFootstepGround, resolveFootstepSurface, type IFootstepGround } from "./footstep-ground";
import { footstepRecipe, landingRecipe } from "./footstep-recipes";

/** Feet this far above the terrain stand on a block even where the cell under their centre is empty. */
const ON_BLOCK_CLEARANCE = 0.2;
/** How far out from the centre the footprint's corners are probed for a block (an edge). */
const FOOTPRINT_PROBE = 0.3;
const CORNERS = [
  [FOOTPRINT_PROBE, FOOTPRINT_PROBE],
  [-FOOTPRINT_PROBE, FOOTPRINT_PROBE],
  [FOOTPRINT_PROBE, -FOOTPRINT_PROBE],
  [-FOOTPRINT_PROBE, -FOOTPRINT_PROBE],
] as const;

const event = createFootstepEvent();
const ground: IFootstepGround = createFootstepGround();

function solidBlockMaterialAt(x: number, cell_y: number, z: number): IFootstepGround["block_material"] {
  const block = getBlockAtCell(Math.floor(x), cell_y, Math.floor(z));
  if (!block) {
    return null;
  }
  const definition = getBlockTypeDefinition(block.block_type);
  return definition.solid ? definition.material : null;
}

/** What is under feet at (x, y, z), written into the shared ground record. */
function sampleGround(x: number, y: number, z: number): IFootstepGround {
  const cell_y: number = Math.floor(y - 0.05);
  ground.feet_y = y;
  ground.water_level = terrainWaterSampler()(x, z);
  ground.terrain = terrainSurfaceTypeSampler()(x, z);
  ground.block_material = solidBlockMaterialAt(x, cell_y, z);
  if (ground.block_material === null && y - terrainOnlySampler()(x, z) > ON_BLOCK_CLEARANCE) {
    // Standing on a block's edge, the centre over the drop
    for (const [dx, dz] of CORNERS) {
      ground.block_material = solidBlockMaterialAt(x + dx, cell_y, z + dz);
      if (ground.block_material !== null) {
        break;
      }
    }
  }
  return ground;
}

export default function useFootstepSounds(): void {
  const physicsEngine = usePhysicsEngine();
  const uid: string = useActiveUserUid();
  const stateRef = useRef<IFootstepState>(createFootstepState());

  useFrame((_, delta) => {
    if (
      !isGameAudioRunning() ||
      !physicsEngine.hasPlayer(uid) ||
      physicsEngine.getPlayerMovementMode(uid) !== "walking"
    ) {
      return;
    }
    if (physicsEngine.isPlayerSwimming(uid)) {
      // Afloat there are no footfalls (the strokes splash instead, see
      // `world/water/WaterEffects`); the stride starts afresh ashore
      stateRef.current = createFootstepState();
      return;
    }
    const kind = advanceFootsteps(
      stateRef.current,
      physicsEngine.getVelocity(uid),
      physicsEngine.isPlayerCrouching(uid),
      physicsEngine.isPlayerSprinting(uid),
      delta,
      event,
    );
    if (kind === "none") {
      return;
    }
    const [x, y, z] = physicsEngine.getPosition(uid);
    const surface = resolveFootstepSurface(sampleGround(x, y, z));
    if (surface === null) {
      return;
    }
    try {
      playSoundRecipe(kind === "land" ? landingRecipe(surface, event.impact) : footstepRecipe(surface, event.loudness));
    } catch {
      // A footstep is never worth breaking the frame loop over
    }
  });
}
