// CameraClearance.ts
//
// Applies the camera collision (CameraCollision.ts) to a placement from
// `calculateCameraPosition`. Both views hang the camera off a boom from
// the middle of the character's head, at eye level (sinking as they
// crouch) — a point their own collision body always keeps clear of the
// world. The first-person boom is the short step from there to just in
// front of the face. The third-person boom has an elbow: it rises from the
// eyes to a pivot just over the head (lower under a low ceiling), then
// runs back to where the camera wants to be. A wall behind the character
// draws the camera in along that second leg, so it comes in and down
// toward the pivot and looks out over the character's head: they stay in
// the bottom of the frame, clear of the crosshair, rather than vanishing
// below it (a boom pivoting high above them) or filling it (one pivoting
// at their eyes).
//
// The render camera (`game/camera.tsx`) and the crosshair's block target
// (`aimed-block-target.ts`) both go through here, so the cell the crosshair
// marks is the one under it on screen even with the camera pulled in.

import Position from "@/lib/Position";
import type { CameraViewMode } from "@/lib/CameraSettings";
import type {
  CameraPlacement,
  ICharacterCameraMetrics,
} from "@/lib/CameraPosition";
import {
  easeCameraBoomFraction,
  FIRST_PERSON_CAMERA_COLLISION_MARGIN,
  THIRD_PERSON_CAMERA_COLLISION_MARGIN,
  THIRD_PERSON_CAMERA_PROBE_RADIUS,
  measureCameraBoomClearance,
  placeAlongCameraBoom,
  type ICameraCollisionWorld,
} from "@/lib/CameraCollision";

/**
 * Where the camera's boom starts, in either view: the middle of the
 * character's head at eye level (lowered by the crouch as far as `crouchFraction`
 * has eased in).
 */
export function getCameraBoomAnchor(
  playerPosition: Position,
  crouchFraction: number,
  metrics: ICharacterCameraMetrics,
): Position {
  const crouched: number = Math.min(1, Math.max(0, crouchFraction));
  return new Position(
    playerPosition.x,
    playerPosition.y + metrics.eyeHeight - metrics.crouchEyeDrop * crouched,
    playerPosition.z,
  );
}

export interface IClearCameraPlacementOpts {
  readonly placement: CameraPlacement;
  /** The boom's start (`getCameraBoomAnchor`). */
  readonly anchor: Position;
  readonly mode: CameraViewMode;
  readonly world: ICameraCollisionWorld;
  /**
   * How far the third-person pivot rises above the anchor: the
   * character's `boomPivotRise` (see `getCharacterCameraMetrics`).
   */
  readonly pivotRise: number;
  /**
   * Last frame's clearance and the seconds since, to ease the camera back
   * out once the way clears (`easeCameraBoomFraction`). Omitted, the
   * camera goes straight to this frame's clearance.
   */
  readonly previous?: { readonly clearance: ICameraClearance | null; readonly delta: number };
}

/** How far out along each leg of its boom the camera rides (0 in, 1 out). */
export interface ICameraClearance {
  /** The eyes up to the pivot (1 in first person, which has no pivot). */
  readonly pivot: number;
  /** The pivot (in first person, the eyes) out to the camera. */
  readonly boom: number;
}

export interface IClearedCameraPlacement {
  readonly placement: CameraPlacement;
  readonly clearance: ICameraClearance;
}

/**
 * The placement with its camera pulled in clear of the world. The
 * third-person look target is a point far down the aim ray, so it stays
 * put and the crosshair still marks what the character aims at; the
 * first-person look target is one step ahead of the eye, so it moves with
 * the camera.
 */
export function clearCameraPlacement({
  placement,
  anchor,
  mode,
  world,
  pivotRise,
  previous,
}: IClearCameraPlacementOpts): IClearedCameraPlacement {
  const ease = (current: number | undefined, clearance: number): number =>
    previous ? easeCameraBoomFraction(current ?? null, clearance, previous.delta) : clearance;

  if (mode === "first_person") {
    const boom: number = measureCameraBoomClearance({
      anchor,
      desired: placement.position,
      world,
      margin: FIRST_PERSON_CAMERA_COLLISION_MARGIN,
    });
    const position: Position = placeAlongCameraBoom(anchor, placement.position, boom);
    const { lookTarget } = placement;
    return {
      placement: {
        position,
        lookTarget: new Position(
          lookTarget.x + position.x - placement.position.x,
          lookTarget.y + position.y - placement.position.y,
          lookTarget.z + position.z - placement.position.z,
        ),
      },
      clearance: { pivot: 1, boom },
    };
  }

  const leg = (from: Position, to: Position): number =>
    measureCameraBoomClearance({
      anchor: from,
      desired: to,
      world,
      margin: THIRD_PERSON_CAMERA_COLLISION_MARGIN,
      probe_radius: THIRD_PERSON_CAMERA_PROBE_RADIUS,
    });
  const fullPivot = new Position(anchor.x, anchor.y + pivotRise, anchor.z);
  const pivotFraction: number = ease(previous?.clearance?.pivot, leg(anchor, fullPivot));
  const pivot: Position = placeAlongCameraBoom(anchor, fullPivot, pivotFraction);
  // A ceiling that lowers the pivot lowers the whole boom with it
  const desired = new Position(
    placement.position.x,
    placement.position.y + pivot.y - fullPivot.y,
    placement.position.z,
  );
  const boomFraction: number = ease(previous?.clearance?.boom, leg(pivot, desired));
  return {
    placement: {
      position: placeAlongCameraBoom(pivot, desired, boomFraction),
      lookTarget: placement.lookTarget,
    },
    clearance: { pivot: pivotFraction, boom: boomFraction },
  };
}

/** How far the camera ended up from its boom's anchor. */
export function cameraDistanceFromAnchor(
  placement: CameraPlacement,
  anchor: Position,
): number {
  return Math.hypot(
    placement.position.x - anchor.x,
    placement.position.y - anchor.y,
    placement.position.z - anchor.z,
  );
}
