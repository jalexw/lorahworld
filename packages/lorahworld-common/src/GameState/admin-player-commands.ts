// admin-player-commands.ts
//
// The privileged per-player commands an admin can run against a world's live
// game state: topping a player's health back up (the chat's `/heal`),
// handing them items (`/item`), training their skill trees (`/xp`),
// maxing out the lot at once (`/loadout`), making them invulnerable
// (`/god`), switching their game mode (`/gamemode`), opening a rift to a dungeon
// beside them (`/rift`) — and the map editor's tools that answer whoever
// used them: setting a prefab down whole and a stroke of the terrain brush
// (see `@/MapEditor`), whose target is the map editor themselves. Unlike
// the player inputs, which fire
// and forget, an admin wants to know what happened — was the player dead, did
// the items fit? — so each command carries a `request_id` and the builder
// answers it with exactly one {@link TAdminPlayerCommandResult}, drained per
// tick like the combat log and routed back to whoever asked.
//
// The `uid` on a command is the *target* player: the main thread resolves
// "me" / a character name to a uid (and to the world the player is in)
// before the command ever reaches a world's game loop, which never knows
// who asked.

import type { ItemTypeId } from "@/Inventory/ItemTypeId";
import type { SkillId } from "@/SkillTrees/SkillId";
import type { SkillTreeId } from "@/SkillTrees/SkillTreeId";
import type { DungeonTypeId } from "@/Dungeons/DungeonType";
import type { WorldId } from "@/WorldDefinition";
import type { GameModeId } from "@/GameModes/GameModeId";
import type { BlockCellPosition } from "@/Blocks/Block";
import type { PrefabId, PrefabRotation, IPrefabBounds } from "@/Prefabs/PrefabType";
import type { TerrainBrushToolId } from "@/MapEditor/terrain-brush/TerrainBrush";

interface IAdminPlayerCommandBase {
  /** Correlates the command with the single result it produces. */
  request_id: string;
  /** The player the command acts on. */
  uid: string;
}

/** Restore the player's health to their maximum. */
export interface IHealPlayerCommand extends IAdminPlayerCommandBase {
  type: "healPlayer";
}

/** Put `quantity` items of a type into the player's inventory. */
export interface IGiveItemCommand extends IAdminPlayerCommandBase {
  type: "giveItem";
  item_type_id: ItemTypeId;
  quantity: number;
}

/** Add `amount` experience to one of the player's skill trees. */
export interface IGrantSkillExperienceCommand extends IAdminPlayerCommandBase {
  type: "grantSkillExperience";
  tree_id: SkillTreeId;
  amount: number;
}

/**
 * Max out every one of the player's skill trees (every skill learned to its
 * top rank) and hand them one of each ability weapon — every staff and the
 * iron sword — with its abilities already bound.
 */
export interface IGrantLoadoutCommand extends IAdminPlayerCommandBase {
  type: "grantLoadout";
}

/**
 * Make the player invulnerable — nothing takes any of their health — or
 * mortal again (the chat's `/god`).
 */
export interface ISetGodModeCommand extends IAdminPlayerCommandBase {
  type: "setGodMode";
  enabled: boolean;
}

/**
 * Put the player in a game mode (the chat's `/gamemode`): survival, or
 * spectator — flying through everything, unseen and untouched.
 */
export interface ISetGameModeCommand extends IAdminPlayerCommandBase {
  type: "setGameMode";
  game_mode: GameModeId;
}

/**
 * Tear a rift to a dungeon open right beside the player (the chat's
 * `/rift`), to the named dungeon or one rolled like any rift's — so a
 * dungeon can be tried without waiting for a rift to open by itself.
 */
export interface IOpenDungeonPortalCommand extends IAdminPlayerCommandBase {
  type: "openDungeonPortal";
  dungeon_type_id?: DungeonTypeId;
}

/**
 * Set a pre-made structure down whole where the map editor aims (the map
 * editor's prefab tool, see `@/Prefabs`): the cells it claims cleared, its
 * blocks laid.
 */
export interface IPlacePrefabCommand extends IAdminPlayerCommandBase {
  type: "placePrefab";
  prefab_id: PrefabId;
  /** The cell its ground layer rests in, under its middle. */
  anchor: BlockCellPosition;
  rotation: PrefabRotation;
  /** What a rolled prefab (a castle) is rolled from. */
  seed: number;
}

/** One stroke of the map editor's terrain brush (see `@/MapEditor`). */
export interface IEditTerrainCommand extends IAdminPlayerCommandBase {
  type: "editTerrain";
  tool: TerrainBrushToolId;
  /** The brush's middle on the ground, world (x, z). */
  center: [x: number, z: number];
  radius: number;
  /** The height `flatten` levels to (the ground at the middle when omitted). */
  level?: number;
}

export type TAdminPlayerCommand =
  | IHealPlayerCommand
  | IGiveItemCommand
  | IGrantSkillExperienceCommand
  | IGrantLoadoutCommand
  | ISetGodModeCommand
  | ISetGameModeCommand
  | IOpenDungeonPortalCommand
  | IPlacePrefabCommand
  | IEditTerrainCommand;

/** A weapon `/loadout` handed out: where it landed and what is bound to it. */
export interface IGrantedAbilityWeapon {
  item_type_id: ItemTypeId;
  /** The inventory slot it went into (hotbar slots first). */
  inventory_slot: number;
  abilities: SkillId[];
}

/**
 * Why a command did nothing. Codes rather than sentences, so the main thread
 * — which knows the target's character name — can phrase the refusal for
 * the admin ("Bob is dead"), and so the transport can add its own
 * (`timed_out`, `world_unavailable`) without pretending to be the game loop.
 */
export type TAdminPlayerCommandFailureCode =
  | "not_in_world"
  | "not_spawned"
  | "dead"
  | "inventory_full"
  | "in_dungeon"
  | "in_village"
  | "no_room"
  | "not_map_editor"
  | "out_of_reach"
  | "not_generated"
  | "not_sculptable"
  | "world_unavailable"
  | "timed_out";

export type TAdminPlayerCommandResult =
  | {
      request_id: string;
      ok: true;
      type: "healPlayer";
      uid: string;
      /** The player's health after the heal (their maximum). */
      health: number;
      max_health: number;
    }
  | {
      request_id: string;
      ok: true;
      type: "giveItem";
      uid: string;
      item_type_id: ItemTypeId;
      /** How many items actually landed in the inventory. */
      given: number;
      /** How many did not fit (the inventory filled up part-way). */
      remaining: number;
    }
  | {
      request_id: string;
      ok: true;
      type: "grantSkillExperience";
      uid: string;
      tree_id: SkillTreeId;
      /** The tree's total experience after the grant. */
      experience: number;
      /** The tree's level after the grant. */
      level: number;
    }
  | {
      request_id: string;
      ok: true;
      type: "grantLoadout";
      uid: string;
      /** The trees now maxed out (every tree). */
      skill_trees: SkillTreeId[];
      /** The weapons that landed in the inventory. */
      weapons: IGrantedAbilityWeapon[];
      /** The weapons that did not fit (the inventory filled up). */
      not_given: ItemTypeId[];
    }
  | {
      request_id: string;
      ok: true;
      type: "setGodMode";
      uid: string;
      /** Whether the player is now invulnerable. */
      enabled: boolean;
    }
  | {
      request_id: string;
      ok: true;
      type: "setGameMode";
      uid: string;
      /** The game mode the player is now in. */
      game_mode: GameModeId;
      /** The one they were in before (the same when nothing changed). */
      previous: GameModeId;
    }
  | {
      request_id: string;
      ok: true;
      type: "openDungeonPortal";
      uid: string;
      /** The dungeon world the rift leads to (created on the first entry). */
      dungeon_world_id: WorldId;
      dungeon_type_id: DungeonTypeId;
      /** The rift's bottom cell. */
      position: [x: number, y: number, z: number];
    }
  | {
      request_id: string;
      ok: true;
      type: "placePrefab";
      uid: string;
      prefab_id: PrefabId;
      /** How many blocks it laid, and how many cells it cleared that it left empty. */
      placed: number;
      cleared: number;
      /** The cells it claimed. */
      bounds: IPrefabBounds;
    }
  | {
      request_id: string;
      ok: true;
      type: "editTerrain";
      uid: string;
      tool: TerrainBrushToolId;
      /** How many lattice vertices the stroke moved, in how many tiles. */
      vertices: number;
      tiles: number;
      /** How many blocks of ground cover moved with the ground (or went, where nothing can rest). */
      ground_cover: number;
    }
  | {
      request_id: string;
      ok: false;
      code: TAdminPlayerCommandFailureCode;
    };

export function isAdminPlayerCommand(
  input: unknown,
): input is TAdminPlayerCommand {
  if (typeof input !== "object" || input === null || !("type" in input)) {
    return false;
  }
  return (
    input.type === "healPlayer" ||
    input.type === "giveItem" ||
    input.type === "grantSkillExperience" ||
    input.type === "grantLoadout" ||
    input.type === "setGodMode" ||
    input.type === "setGameMode" ||
    input.type === "openDungeonPortal" ||
    input.type === "placePrefab" ||
    input.type === "editTerrain"
  );
}
