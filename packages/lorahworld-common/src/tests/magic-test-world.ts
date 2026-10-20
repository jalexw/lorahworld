// Fixtures for the magic tests: a builder with players standing where a
// test wants them, a focus in their first slot (with spells bound to it),
// trees learned, mobs set down, and casts aimed at a point.

import LorahworldServerGameStateBuilder from "@/GameState/game-state-builder";
import type { ILorahworldServerGameState } from "@/GameState/game-state-schema";
import { DefaultCharacterAppearance } from "@/player";
import type { WorldJoinRequest } from "@/SocketEvents/JoinGameRequest";
import type { CastSpellRequest } from "@/SocketEvents/CastSpellRequest";
import type { ServerMobState } from "@/Combat/ServerMobState";
import type { MobTypeId } from "@/Combat/MobType";
import { getMobTypeDefinition } from "@/Combat/MobType";
import { getSpellCastHeight } from "@/Combat/character-metrics";
import type { SpellId } from "@/Combat/Spell";
import { getExperienceForSkillLevel, type PlayerSkills, type SkillId } from "@/SkillTrees";
import type { ItemTypeId } from "@/Inventory/ItemTypeId";
import MockServerConfig from "./MockServerConfig";
import logger from "./TestsLogger";
import { giveInventoryItem } from "./giveInventoryItem";

export const MAGIC_TEST_CONFIG = MockServerConfig;

export function magicBuilder(): LorahworldServerGameStateBuilder {
  return LorahworldServerGameStateBuilder.defaultGameStateBuilder({
    world_id: "example",
    config: MAGIC_TEST_CONFIG,
    logger,
  }) as LorahworldServerGameStateBuilder;
}

/** Join and spawn a player at `position`; returns their uid. */
export function addMagicPlayer(
  builder: LorahworldServerGameStateBuilder,
  position: [number, number, number] = [0, 0, 0],
): string {
  const uid: string = crypto.randomUUID();
  const join: WorldJoinRequest = {
    type: "join",
    uid,
    character: {
      character_id: crypto.randomUUID(),
      owner_uid: uid,
      name: `p${uid.slice(0, 6)}`,
      appearance: DefaultCharacterAppearance,
    },
  };
  builder.joinGame(join);
  builder.spawnPlayerImmediate(uid);
  builder.exportState().player_positions[uid]!.position = position;
  return uid;
}

/** Give the player these ranks in a tree (with the levels to have earned them). */
export function learnSkills(
  state: ILorahworldServerGameState,
  uid: string,
  tree_id: keyof PlayerSkills,
  ranks: Partial<Record<SkillId, number>>,
): void {
  state.player_skills[uid] = {
    ...state.player_skills[uid],
    [tree_id]: { experience: getExperienceForSkillLevel(12), ranks },
  };
}

/** Put a focus in the player's first slot, with these spells bound to it. */
export function holdFocus(
  state: ILorahworldServerGameState,
  uid: string,
  item_type_id: ItemTypeId,
  abilities: readonly SkillId[] = [],
): void {
  giveInventoryItem(state, uid, item_type_id, 1, 0);
  if (abilities.length > 0) {
    state.player_inventories[uid]!.slots[0] = {
      ...state.player_inventories[uid]!.slots[0]!,
      abilities: [...abilities],
    };
  }
}

export function castFromFirstSlot(
  uid: string,
  spell_id: SpellId,
  yaw: number = 0,
  pitch: number = 0,
): CastSpellRequest {
  return { type: "castSpell", uid, spell_id, inventory_slot: 0, yaw, pitch, timestamp: 1 };
}

/** The pitch that aims a player standing at `from` at a mob's hitbox centre. */
export function pitchTowardsMob(
  state: ILorahworldServerGameState,
  uid: string,
  mob: ServerMobState,
): number {
  const from = state.player_positions[uid]!.position;
  const eye: number = from[1] + getSpellCastHeight(state.player_appearances[uid]);
  const centre: number = mob.position[1] + getMobTypeDefinition(mob.mob_type_id).hitbox_center_height;
  const distance: number = Math.hypot(mob.position[0] - from[0], mob.position[2] - from[2]);
  return Math.atan2(centre - eye, distance);
}

/** Set a mob down in the world, wandering in place. */
export function placeMob(
  state: ILorahworldServerGameState,
  position: [number, number, number],
  mob_type_id: MobTypeId = "slime",
  health: number = 500,
): ServerMobState {
  const mob: ServerMobState = {
    mob_id: crypto.randomUUID(),
    mob_type_id,
    position,
    velocity: [0, 0, 0],
    health,
    facing_yaw: 0,
    wander_yaw: 0,
    next_wander_tick: Number.MAX_SAFE_INTEGER,
  };
  state.mobs[mob.mob_id] = mob;
  return mob;
}

/** Move the world's clock on by whole ticks. */
export function advanceTicks(builder: LorahworldServerGameStateBuilder, ticks: number): void {
  builder.exportState().server_tick += ticks;
}
