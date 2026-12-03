import {
  isAdminPlayerCommand,
  isAdminWorldCommand,
  type IGameStateBuilder,
} from "@lorahworld/common/GameState";
import type { TGameTickInput } from "./TGameTickEvaluator";
import { error, verbose, warn } from "@/utils/logger";
import type { ClientControlsInput } from "@lorahworld/common/ClientControlsInput";
import type { WorldJoinRequest } from "@lorahworld/common/JoinGameRequest";
import type { PlayerLeftEvent } from "@lorahworld/common/SocketEvents";
import { isWorldInteractionInputType } from "@lorahworld/common/GameModes";

export interface IProcessInputsOpts {
  state: IGameStateBuilder;
  inputs: readonly TGameTickInput[];
}

export interface IProcessInputsResult {
  newPlayersThisTick: Set<string>;
  playersLeavingThisTick: Set<string>;
}

const DEBUG_SAVING_CLIENT_CONTROLS_INPUT = false as const satisfies boolean;

/**
 * Collect a movement input for its player, in arrival order. The client
 * emits one per fixed physics step and the simulation consumes them one per
 * step (see `simulation/player-input-queue.ts` in the common package), so
 * nothing is coalesced here.
 */
function collectMovementInput(
  input: ClientControlsInput,
  newInputsByPlayer: Map<string, ClientControlsInput[]>,
): void {
  const uid: string = input.uid;
  if (DEBUG_SAVING_CLIENT_CONTROLS_INPUT) {
    verbose(
      `[processInputs] Queueing client controls input ${input.sequence} for player '${uid}'...`,
    );
  }
  const queued: ClientControlsInput[] | undefined = newInputsByPlayer.get(uid);
  if (queued) {
    queued.push(input);
  } else {
    newInputsByPlayer.set(uid, [input]);
  }
}

function joinGame(
  joinEvent: WorldJoinRequest,
  state: IGameStateBuilder,
  newPlayersThisTick: Set<string>,
): void {
  const uid: string = joinEvent.uid;
  if (state.currentPlayers.has(uid)) {
    warn(`Player '${uid}' is already in the game! Cannot join again!`);
    return;
  }
  verbose(`[processInputs] Modifying game state to add user '${uid}'`);
  state.joinGame(joinEvent);
  newPlayersThisTick.add(uid);
  return;
}

function leaveGame(
  leaveEvent: PlayerLeftEvent,
  state: IGameStateBuilder,
  playersLeavingThisTick: Set<string>,
): void {
  const uid: string = leaveEvent.uid;
  verbose(`[processInputs] Modifying game state to remove user '${uid}'`);
  state.leaveGame(uid);
  playersLeavingThisTick.add(uid);
  return;
}

// Filter inputs to remove events that do not need to be processed
// E.g. don't process movement inputs on the same tick as the user is leaving
function filterWastefulInputs(
  inputs: readonly TGameTickInput[],
): readonly TGameTickInput[] {
  const playersLeaving: Set<string> = new Set(
    inputs
      .filter((i) => i.type === "playerLeft")
      .map((e): string => e.uid),
  );

  return inputs.filter((input: TGameTickInput): boolean => {
    // An admin command names its *target* in `uid`, and the admin waiting on
    // it needs an answer either way — the builder reports the departed
    // player as not in the world rather than the command vanishing
    if (isAdminPlayerCommand(input) || isAdminWorldCommand(input)) {
      return true;
    }
    if (input.type !== "playerLeft") {
      const uid: string = input.uid;
      if (playersLeaving.has(uid)) {
        // don't include movement/join inputs if they're leaving this tick
        return false;
      }
    }
    return true;
  });
}

export default function processInputs({
  inputs,
  state,
}: IProcessInputsOpts): IProcessInputsResult {
  const newPlayersThisTick = new Set<string>();
  const newInputsByPlayer = new Map<string, ClientControlsInput[]>();
  const playersLeavingThisTick = new Set<string>();

  for (const input of filterWastefulInputs(inputs)) {
    if (
      typeof input !== "object" ||
      !("type" in input) ||
      typeof input.type !== "string"
    ) {
      throw new TypeError(
        "Invalid shape for game input! Expected an object with a 'type' field!",
      );
    }

    // A spectator acts on nothing: their attacks, casts, block edits,
    // chest moves, drops and meals never reach the builder (a map editor's
    // block edits do — they are the map editor's tools)
    if (
      isWorldInteractionInputType(input.type) &&
      "uid" in input &&
      !state.canPlayerMakeInput(input.uid, input.type)
    ) {
      continue;
    }

    switch (input.type) {
      case "join":
        joinGame(input, state, newPlayersThisTick);
        continue;

      case "playerLeft":
        leaveGame(input, state, playersLeavingThisTick);
        continue;

      case "input":
        collectMovementInput(input, newInputsByPlayer);
        continue;

      // Combat actions are discrete events (not coalesced like movement
      // inputs) and resolve immediately against the pre-simulation state;
      // cooldowns, mana, and hit arcs are all enforced by the builder.
      case "meleeAttack":
        state.applyMeleeAttack(input);
        continue;

      case "castSpell":
        state.applyCastSpell(input);
        continue;

      // A bow is drawn and loosed in two discrete steps: the start records
      // the tick the draw began on, the release measures the draw from it
      // and looses the arrow(s) (or just lowers the bow).
      case "startDrawingBow":
        state.applyStartDrawingBow(input);
        continue;

      case "releaseBow":
        state.applyReleaseBow(input);
        continue;

      // The skills dialog: spending a skill point and resetting a tree
      case "spendSkillPoint":
        state.applySpendSkillPoint(input);
        continue;

      case "resetSkillTree":
        state.applyResetSkillTree(input);
        continue;

      // The inventory menu: binding a learned ability to a weapon
      case "setItemAbility":
        state.applySetItemAbility(input);
        continue;

      // Block edits are discrete like combat actions; reach, cell occupancy,
      // and player-overlap rules are all enforced by the builder.
      case "placeBlock":
        state.applyPlaceBlock(input);
        continue;

      // Breaking takes time: the start records the player's in-progress
      // break (or breaks a zero-hardness block at once) and the simulation
      // ticks it to completion; the stop abandons it.
      case "startBreakingBlock":
        state.applyStartBreakingBlock(input);
        continue;

      case "stopBreakingBlock":
        state.applyStopBreakingBlock(input);
        continue;

      // Farming inputs are discrete too: tilling the ground with a hoe,
      // sowing seeds on tilled soil, harvesting a ripe crop or a full hive.
      case "tillSoil":
        state.applyTillSoil(input);
        continue;

      case "plantSeed":
        state.applyPlantSeed(input);
        continue;

      case "harvestBlock":
        state.applyHarvestBlock(input);
        continue;

      // Moving items between a chest and the inventory (the chest dialog).
      case "chestTransfer":
        state.applyChestTransfer(input);
        continue;

      // Inventory actions are discrete too: reordering slots from the
      // inventory menu, throwing an item onto the ground, eating food and
      // drinking potions.
      case "moveInventoryItem":
        state.applyMoveInventoryItem(input);
        continue;

      case "dropInventoryItem":
        state.applyDropInventoryItem(input);
        continue;

      case "consumeInventoryItem":
        state.applyConsumeInventoryItem(input);
        continue;

      // Crafting a recipe from the crafting dialog
      case "craftItem":
        state.applyCraftItem(input);
        continue;

      // Talking to an NPC, and picking a reply (see @lorahworld/common/Npcs)
      case "talkToNpc":
        state.applyTalkToNpc(input);
        continue;

      case "chooseDialogOption":
        state.applyChooseDialogOption(input);
        continue;

      // Shearing a woolly animal (see @lorahworld/common/Combat/mob-fleece)
      case "shearMob":
        state.applyShearMob(input);
        continue;

      // Fishing: casting a line, reeling it in (see @lorahworld/common/Fishing)
      case "castFishingLine":
        state.applyCastFishingLine(input);
        continue;

      case "reelFishingLine":
        state.applyReelFishingLine(input);
        continue;

      // Making a bed one's spawn point in this world
      case "sleepInBed":
        state.applySleepInBed(input);
        continue;

      // Laying a dye on a garment (see @lorahworld/common/Dyes)
      case "dyeItem":
        state.applyDyeItem(input);
        continue;

      // Wearing an item out of the inventory, and taking one off into it
      case "equipItem":
        state.applyEquipItem(input);
        continue;

      case "unequipItem":
        state.applyUnequipItem(input);
        continue;

      // Holding another hotbar slot: the world sees what it holds
      case "selectHeldItem":
        state.applySelectHeldItem(input);
        continue;

      // A player killing their own character: discrete like combat, and
      // resolved at once so the respawn is booked on the very next tick.
      case "suicide":
        state.applySuicide(input);
        continue;

      // An emote: logged for the world to see, unless the player is dead,
      // unseen or inside the emote cooldown (see simulation/emotes/)
      case "playEmote":
        state.applyPlayEmote(input);
        continue;

      // Admin whole-world command: switch the weather (the main thread has
      // already checked the world's atmosphere can have it)
      case "setWeather":
        state.applySetWeather(input);
        continue;

      // Admin whole-world command: switch mob spawning (the row is already
      // written); 'peaceful' also clears the world's monsters this tick,
      // 'no-mobs' every mob
      case "setMobSpawning":
        state.applySetMobSpawning(input);
        continue;

      // Admin whole-world command: switch what a killed player's inventory
      // does (the row is already written); decides the next death
      case "setInventoryOnDeath":
        state.applySetInventoryOnDeath(input);
        continue;

      // Admin whole-world command: switch whether players may change the
      // world's blocks (the row is already written); decides the next edit
      case "setBuilding":
        state.applySetBuilding(input);
        continue;

      // Admin whole-world command: switch whether players may hurt each
      // other (the row is already written); decides the next blow
      case "setPvp":
        state.applySetPvp(input);
        continue;

      // Admin whole-world command: switch whether rifts to dungeons open
      // (the row is already written); disabling closes the open ones
      case "setDungeonPortals":
        state.applySetDungeonPortals(input);
        continue;

      // The server closing the rift to a dungeon that is gone
      case "closeDungeonPortal":
        state.applyCloseDungeonPortal(input);
        continue;

      // The main thread saying which party a player is in (it keeps the
      // parties, across worlds)
      case "setPlayerParty":
        state.applySetPlayerParty(input);
        continue;

      // Admin per-player commands: resolved against the pre-simulation state
      // like the actions above, each answered with exactly one result
      case "healPlayer":
        state.applyHealPlayer(input);
        continue;

      case "openDungeonPortal":
        state.applyOpenDungeonPortal(input);
        continue;

      case "giveItem":
        state.applyGiveItem(input);
        continue;

      case "grantSkillExperience":
        state.applyGrantSkillExperience(input);
        continue;

      case "grantLoadout":
        state.applyGrantLoadout(input);
        continue;

      case "setGodMode":
        state.applySetGodMode(input);
        continue;

      case "setGameMode":
        state.applySetGameMode(input);
        continue;

      // The map editor's tools that answer whoever used them
      case "placePrefab":
        state.applyPlacePrefab(input);
        continue;

      case "editTerrain":
        state.applyEditTerrain(input);
        continue;

      default:
        error(`Unhandled game input event!`);
        throw new Error("Unhandled game input event!");
    }
  }
  state.queuePlayerInputs(newInputsByPlayer);

  return {
    newPlayersThisTick,
    playersLeavingThisTick,
  };
}
