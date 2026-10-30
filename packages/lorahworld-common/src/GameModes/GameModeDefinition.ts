// GameModeDefinition.ts
//
// What a game mode changes about a player, as flags the simulation and the
// client read (see `GameModeId.ts`).

import type { TPlayerMovementMode } from "@/physics/PlayerMovementMode";
import type { GameModeId } from "./GameModeId";

export interface GameModeDefinition {
  id: GameModeId;
  display_name: string;
  /** One line for the wiki and the `/gamemode` usage. */
  description: string;
  /**
   * How the body moves: walking under gravity against the terrain and the
   * blocks, or flying straight through all of it (see `@/physics`).
   */
  movement: TPlayerMovementMode;
  /**
   * Whether other players see them: their character, name and health bar.
   * An unseen player's movement is sent to themselves alone, so nobody
   * else learns where they are.
   */
  visible: boolean;
  /**
   * Whether the world reckons with them as a body: monsters set on them
   * and spawn round them, garrisons rouse for them, blows, arrows and
   * spells hit them, party auras reach them, they pick up drops and breathe
   * under water, a block cannot be placed where they stand and rifts open
   * round them.
   */
  tangible: boolean;
  /**
   * Whether they may act on the world: fight, cast, draw a bow, build,
   * mine and farm, open chests, drop or eat items, and step through
   * portals. Their own pockets, gear and skills are theirs to sort either way.
   */
  interacts: boolean;
  /** Whether nothing that hurts players takes any of their health (`/suicide` still works). */
  invulnerable: boolean;
  /**
   * Whether they shape the world with the map editor's tools (see
   * `@/MapEditor`): any block placed from the palette without carrying it,
   * any block broken at once with nothing dropped, pre-made structures set
   * down whole and the ground sculpted — at the map editor's longer reach,
   * and wherever they are, a world whose building is disabled included.
   * Their block edits get through even when they do not otherwise
   * interact (`isInputAllowedInGameMode`).
   */
  edits_map: boolean;
  /** Whether only an admin may be put in the mode (`/gamemode` refuses anyone else). */
  admin_only: boolean;
}
