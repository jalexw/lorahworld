"use client";

import useControlledPlayer from "@/hooks/useControlledPlayer";
import { defaultCameraSettings } from "@/lib/CameraSettings";
import Position from "@/lib/Position";
import { PerspectiveCamera } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef, type ReactElement } from "react";
import type { Group, PerspectiveCamera as PerspectiveCameraThree } from "three";
import calculateCameraPosition, {
  getCharacterCameraMetrics,
  type CameraPlacement,
} from "@/lib/CameraPosition";
import usePlayerMovementsStore from "@/stores/usePlayerMovementsStore";
import usePlayerSpawnDetailsStore from "@/stores/usePlayerSpawnDetailsStore";
import useCameraOrientationStore from "@/stores/useCameraOrientationStore";
import useCameraSettingsStore from "@/stores/useCameraSettingsStore";
import useCameraViewModeStore from "@/stores/useCameraViewModeStore";
import usePointerLockMouseLook from "@/game/controls/usePointerLockMouseLook";
import useTouchLook from "@/game/controls/useTouchLook";
import { CAMERA_FRAME_PRIORITY } from "@/game/frameLoopPriorities";
import useLocalPlayerCrouchStore from "@/stores/useLocalPlayerCrouchStore";
import FirstPersonHeldItem from "@/game/items/FirstPersonHeldItem";
import useSprintFieldOfView from "@/game/hooks/useSprintFieldOfView";
import { BASE_FIELD_OF_VIEW_DEGREES } from "@/lib/CameraFieldOfView";
import {
  cameraDistanceFromAnchor,
  clearCameraPlacement,
  getCameraBoomAnchor,
  type ICameraClearance,
} from "@/lib/CameraClearance";
import { THIRD_PERSON_HIDE_CHARACTER_DISTANCE } from "@/lib/CameraCollision";
import getCameraCollisionWorld from "@/game/world/camera-collision-world";
import { getWorldArrivalLook } from "@/stores/useWorldArrivalStore";
import {
  ARRIVAL_VIEW_MODEL_DROP,
  arrivalCameraClearance,
  arrivalViewModelRise,
  placeArrivalCamera,
} from "@/game/world-arrival/arrival-camera";

const WORLD_ORIGIN = [0, 0, 0] as const satisfies [number, number, number];

/**
 * Seconds the first-person view takes to sink into (or rise out of) the
 * crouch, matching the character animation's crossfade so the two move
 * together instead of the eye level snapping.
 */
const CROUCH_CAMERA_EASE_SECONDS = 0.15;

function Camera(): ReactElement {
  const cameraRef = useRef<PerspectiveCameraThree>(null);
  const player = useControlledPlayer();
  const mode = useCameraViewModeStore((state) => state.mode);
  // How far the view has eased into the crouch: 0 standing, 1 crouched
  const crouchFractionRef = useRef<number>(0);
  // How far out along its boom the third-person camera rides: pulled in at
  // once when a wall comes between it and the character, eased back out
  // once the way clears (null: no frame drawn in this mode yet)
  const clearanceRef = useRef<ICameraClearance | null>(null);
  // The first-person held item, held below the frame while arriving
  const viewModelRef = useRef<Group>(null);
  // Eye level, crouch drop and the aim ray's origin ride the character's
  // rig and height (appearances are join-time data, so once per player)
  const cameraMetrics = useMemo(
    () => getCharacterCameraMetrics(player.appearance),
    [player.appearance],
  );

  // Click-to-lock mouse look drives the camera orientation store (frozen
  // while the player is dead and waiting to respawn)
  usePointerLockMouseLook(player.uid);

  // With the touch controls on, a finger dragged across the canvas does
  // the same (frozen while dead too)
  useTouchLook(player.uid);

  // The view opens up while the player sprints
  useSprintFieldOfView(cameraRef, player.uid);

  // Restore the character model when leaving first-person (or unmounting):
  // the frame loop below hides it while the first-person view is active.
  useEffect(() => {
    clearanceRef.current = null;
    return () => {
      const model = player.modelRef.current;
      if (model) {
        model.visible = true;
      }
    };
  }, [mode, player]);

  useFrame((_state, delta: number) => {
    if (cameraRef.current) {
      // Follow the rendered character mesh itself (smoothed, client
      // predicted) so the camera and character never move relative to each
      // other; before the model mounts, fall back to the last server state.
      // This reads the position `useCharacterPositionController` wrote
      // earlier in the same frame — see `frameLoopPriorities`.
      const model = player.modelRef.current;
      let playerPosition: [number, number, number];
      if (model) {
        playerPosition = [
          model.position.x,
          model.position.y,
          model.position.z,
        ];
      } else {
        // Model not mounted yet (the character stays hidden until the server
        // announces its spawn): aim at the freshest position we know of —
        // last server movement, else the scheduled spawn location — so the
        // character fades in right where the camera is already looking.
        const serverMovement =
          usePlayerMovementsStore.getState().player_positions[player.uid];
        const scheduledSpawn =
          usePlayerSpawnDetailsStore.getState().player_spawn_details[
            player.uid
          ];
        playerPosition = serverMovement
          ? serverMovement.position
          : scheduledSpawn
            ? scheduledSpawn.spawn_location
            : WORLD_ORIGIN;
      }
      // Ease the eye level toward the crouch state the player is holding
      const crouchTarget: number = useLocalPlayerCrouchStore.getState()
        .crouching
        ? 1
        : 0;
      const easeStep: number = Math.min(
        1,
        delta / CROUCH_CAMERA_EASE_SECONDS,
      );
      crouchFractionRef.current +=
        (crouchTarget - crouchFractionRef.current) * easeStep;

      const { yaw, pitchByMode } = useCameraOrientationStore.getState();
      // The third-person framing the player tuned in the game menu. Read
      // straight off the store so slider changes land the same frame.
      const { distance, height, shoulderOffset } =
        useCameraSettingsStore.getState();
      const characterPosition = new Position(
        playerPosition[0],
        playerPosition[1],
        playerPosition[2],
      );
      const placement: CameraPlacement = calculateCameraPosition(
        characterPosition,
        { yaw, pitch: pitchByMode[mode] },
        { ...defaultCameraSettings, mode, distance, height, shoulderOffset },
        crouchFractionRef.current,
        cameraMetrics,
      );

      // Keep the camera out of the walls: trace its boom from the character
      // and pull it in to just in front of anything solid in the way
      const anchor: Position = getCameraBoomAnchor(
        characterPosition,
        crouchFractionRef.current,
        cameraMetrics,
      );
      // Arriving in the world, the camera swoops down from a high shot into
      // this placement (world-arrival/), kept out of the world on its way
      const arrival: number = getWorldArrivalLook().camera;
      const swooping: boolean = arrival < 1;
      const pass = arrivalCameraClearance(mode, arrival, cameraMetrics.boomPivotRise);
      const { placement: cleared, clearance } = clearCameraPlacement({
        placement: swooping
          ? placeArrivalCamera({ settled: placement, anchor, yaw, progress: arrival, mode })
          : placement,
        anchor,
        mode: pass.mode,
        world: getCameraCollisionWorld(),
        pivotRise: pass.pivotRise,
        previous:
          pass.mode === "third_person"
            ? { clearance: clearanceRef.current, delta }
            : undefined,
      });
      clearanceRef.current = clearance;

      if (model) {
        // In first-person the controlled character's own head would fill the
        // frame, so hide the model while this view is active — and likewise
        // while a wall has pulled the third-person camera right in on them,
        // or the arrival's swoop has come down to their eyes.
        model.visible =
          (mode !== "first_person" || swooping) &&
          cameraDistanceFromAnchor(cleared, anchor) >=
            THIRD_PERSON_HIDE_CHARACTER_DISTANCE;
      }
      const viewModel = viewModelRef.current;
      if (viewModel) {
        const rise: number = arrivalViewModelRise(arrival);
        viewModel.visible = rise > 0;
        viewModel.position.y = -ARRIVAL_VIEW_MODEL_DROP * (1 - rise);
      }
      const { position, lookTarget } = cleared;
      cameraRef.current.position.set(position.x, position.y, position.z);
      cameraRef.current.lookAt(lookTarget.x, lookTarget.y, lookTarget.z);
    }
  }, CAMERA_FRAME_PRIORITY);

  return (
    <PerspectiveCamera
      ref={cameraRef}
      makeDefault
      fov={BASE_FIELD_OF_VIEW_DEGREES}
    >
      {/* The first-person view model rides as a child of the camera, so it
          follows every camera move for free; the third-person view shows the
          item in the character's actual hand instead. */}
      {mode === "first_person" && (
        <group ref={viewModelRef}>
          <FirstPersonHeldItem />
        </group>
      )}
    </PerspectiveCamera>
  );
}

export default Camera;
