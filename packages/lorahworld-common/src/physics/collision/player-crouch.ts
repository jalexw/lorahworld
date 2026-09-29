// player-crouch.ts
//
// Whether a player's body is crouched this step. Holding crouch crouches;
// so does standing somewhere the standing body does not fit — under a
// ceiling lower than the character stands — so letting go of crouch in a
// low tunnel never stands the body up into the roof: it stays down,
// creeping, until it has walked out from under it. Movement never carries
// a body anywhere it does not fit, so this needs no memory of the last
// step: server and prediction work it out from the position alone.

import type { IWorldCollision } from "./WorldCollision";
import {
  playerCollisionBox,
  type IPlayerCollisionBody,
} from "./PlayerCollisionBody";
import { isBodyObstructed } from "./body-contacts";

export function resolvePlayerCrouch(
  world: IWorldCollision,
  position: readonly [number, number, number],
  body: IPlayerCollisionBody,
  wants_to_crouch: boolean,
): boolean {
  if (wants_to_crouch) {
    return true;
  }
  const [x, y, z] = position;
  return isBodyObstructed(world, x, z, y, playerCollisionBox(body, false));
}
