// active-world-collision.ts
//
// The world the local prediction collides with — terrain, solid blocks and
// open water, kept up to date as chunks stream (`client-world-collision.ts`,
// owned by `PhysicsEngineProvider`) — for anything else that asks the same
// questions the server does: where a fishing rod's aim meets the water and
// whether a cast there can land (`game/fishing/fishing-aim.ts`).

import type { IWorldCollision } from "@lorahworld/common/physics";

let active: IWorldCollision | null = null;

export function setActiveWorldCollision(collision: IWorldCollision | null): void {
  active = collision;
}

/** The live world collision, or null outside a world. */
export function getActiveWorldCollision(): IWorldCollision | null {
  return active;
}
