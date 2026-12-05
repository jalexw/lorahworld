// WorldActionRequests.ts
//
// What the local player does in the world they are in — joining and
// leaving it, moving, fighting, building, farming, fishing, talking —
// sent without an acknowledgement: the world answers in its broadcasts.

import type { JoinGameRequest } from "@lorahworld/common/JoinGameRequest";
import type { ClientControlsInput } from "@lorahworld/common/ClientControlsInput";
import type { QueryTerrainRequest } from "@lorahworld/common/Terrain";
import type {
  CastFishingLineRequest,
  CastSpellRequest,
  ChestTransferRequest,
  ChooseDialogOptionRequest,
  HarvestBlockRequest,
  MeleeAttackRequest,
  PlaceBlockRequest,
  PlantSeedRequest,
  PlayEmoteRequest,
  ReelFishingLineRequest,
  ReleaseBowRequest,
  ShearMobRequest,
  SleepInBedRequest,
  StartBreakingBlockRequest,
  StartDrawingBowRequest,
  StopBreakingBlockRequest,
  SuicideRequest,
  TalkToNpcRequest,
  TillSoilRequest,
} from "@lorahworld/common/SocketEvents";
import { GameServerConnectionCore } from "./GameServerConnectionCore";

export abstract class WorldActionRequests extends GameServerConnectionCore {
  public joinGame(joinGame: JoinGameRequest): void {
    this.io.emit("playerJoin", joinGame);
  }

  public leaveGame(): void {
    this.io.emit("playerLeave");
  }

  public sendInputs(playerMoveInputEvent: ClientControlsInput): void {
    this.io.emit("playerMove", playerMoveInputEvent);
  }

  public meleeAttack(request: MeleeAttackRequest): void {
    this.io.emit("meleeAttack", request);
  }

  public castSpell(request: CastSpellRequest): void {
    this.io.emit("castSpell", request);
  }

  /** Start drawing the bow in one of our inventory slots. */
  public startDrawingBow(request: StartDrawingBowRequest): void {
    this.io.emit("startDrawingBow", request);
  }

  /** Let go of the bow being drawn: loose an arrow, or lower it. */
  public releaseBow(request: ReleaseBowRequest): void {
    this.io.emit("releaseBow", request);
  }

  public placeBlock(request: PlaceBlockRequest): void {
    this.io.emit("placeBlock", request);
  }

  public startBreakingBlock(request: StartBreakingBlockRequest): void {
    this.io.emit("startBreakingBlock", request);
  }

  public stopBreakingBlock(request: StopBreakingBlockRequest): void {
    this.io.emit("stopBreakingBlock", request);
  }

  public tillSoil(request: TillSoilRequest): void {
    this.io.emit("tillSoil", request);
  }

  public plantSeed(request: PlantSeedRequest): void {
    this.io.emit("plantSeed", request);
  }

  public harvestBlock(request: HarvestBlockRequest): void {
    this.io.emit("harvestBlock", request);
  }

  public chestTransfer(request: ChestTransferRequest): void {
    this.io.emit("chestTransfer", request);
  }

  /** Shear the woolly animal we aim at with the held shears. */
  public shearMob(request: ShearMobRequest): void {
    this.io.emit("shearMob", request);
  }

  /** Cast the held fishing rod's line at the aimed point on the water. */
  public castFishingLine(request: CastFishingLineRequest): void {
    this.io.emit("castFishingLine", request);
  }

  /** Reel our fishing line in, landing whatever bites on it. */
  public reelFishingLine(request: ReelFishingLineRequest): void {
    this.io.emit("reelFishingLine", request);
  }

  /** Make the bed we aim at our spawn point in this world. */
  public sleepInBed(request: SleepInBedRequest): void {
    this.io.emit("sleepInBed", request);
  }

  /** Talk to an NPC within reach (the server answers with an npcDialog). */
  public talkToNpc(request: TalkToNpcRequest): void {
    this.io.emit("talkToNpc", request);
  }

  /** Pick a reply in our conversation with an NPC. */
  public chooseDialogOption(request: ChooseDialogOptionRequest): void {
    this.io.emit("chooseDialogOption", request);
  }

  /**
   * Act out an emote (the emote menu, the chat's /emote): the world plays
   * it back to everyone in it, this client included, as a `playerEmoted`.
   */
  public playEmote(request: PlayEmoteRequest): void {
    this.io.emit("playEmote", request);
  }

  /** Kill our own character (the chat's /suicide); the server respawns us. */
  public suicide(request: SuicideRequest): void {
    this.io.emit("suicide", request);
  }

  public queryTerrain(query: QueryTerrainRequest): void {
    this.io.emit("queryTerrain", query);
  }
}

export default WorldActionRequests;
