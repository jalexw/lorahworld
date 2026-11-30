// explain-admin-player-command-failure.ts
//
// Phrases a world's refusal of an admin per-player command (a failure code
// from the game loop, or the transport's own) for the admin who asked:
// "You are dead…" when they targeted themselves, "Bob is dead…" otherwise.

import type { TAdminPlayerCommandFailureCode } from "@lorahworld/common/GameState";
import type { IConnectedPlayer } from "@/world/WorldManager";

export function explainAdminPlayerCommandFailure(
  code: TAdminPlayerCommandFailureCode,
  player: IConnectedPlayer,
  admin_uid: string,
): string {
  const self: boolean = player.uid === admin_uid;
  const subject: string = self ? "You" : player.character_name;
  const is: string = self ? "are" : "is";
  const has: string = self ? "have" : "has";
  const possessive: string = self ? "Your" : `${player.character_name}'s`;
  switch (code) {
    case "not_in_world":
      return `${subject} ${is} no longer in world '${player.world_id}'.`;
    case "not_spawned":
      return `${subject} ${has} not spawned yet.`;
    case "dead":
      return `${subject} ${is} dead — respawning restores full health.`;
    case "inventory_full":
      return `${possessive} inventory is full.`;
    case "in_dungeon":
      return `${subject} ${is} inside a dungeon — rifts only open outside them.`;
    case "in_village":
      return `${subject} ${is} in a village — no rift ever opens inside one. Step out past its edge first.`;
    case "no_room":
      return `There is no level, clear ground beside ${self ? "you" : player.character_name} for a rift.`;
    case "not_map_editor":
      return `${subject} ${is} not in Map Editor mode — /gamemode map-editor first.`;
    case "out_of_reach":
      return "That is out of the map editor's reach — fly closer.";
    case "not_generated":
      return "Part of that ground has not been generated yet — fly closer so it loads first.";
    case "not_sculptable":
      return "There is no smooth ground there for the terrain brush to shape.";
    case "world_unavailable":
      return `World '${player.world_id}' is not running.`;
    case "timed_out":
      return `World '${player.world_id}' did not answer in time.`;
  }
}

export default explainAdminPlayerCommandFailure;
