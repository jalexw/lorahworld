// npc-body.ts
//
// An NPC's bulk, from their appearance the way a player's is (see
// `@/player/character-metrics`): the upright cylinder the client's aim
// tests for "talk to" (feet to the top of the head, the hitbox's radius),
// and the height their name tag floats at.

import {
  getCharacterStandingHeight,
  getPlayerHitboxRadius,
} from "@/player/character-metrics";
import type { INpcTypeDefinition } from "./NpcTypeDefinition";

export interface INpcBody {
  /** From their feet to the top of their head. */
  readonly height: number;
  readonly radius: number;
}

export function getNpcBody(definition: Pick<INpcTypeDefinition, "appearance">): INpcBody {
  return {
    height: getCharacterStandingHeight(definition.appearance),
    radius: getPlayerHitboxRadius(definition.appearance),
  };
}
