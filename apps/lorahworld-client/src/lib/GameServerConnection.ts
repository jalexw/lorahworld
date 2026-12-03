import { io, type Socket } from "socket.io-client";
import type { JoinGameRequest } from "@lorahworld/common/JoinGameRequest";
import type {
  StartBreakingBlockRequest,
  StopBreakingBlockRequest,
  TillSoilRequest,
  PlantSeedRequest,
  HarvestBlockRequest,
  ChestTransferRequest,
  CastSpellRequest,
  ClientToServerEvents,
  CreateCharacterRequest,
  CreateWorldRequest,
  CreateWorldResponse,
  DeleteCharacterRequest,
  DeleteWorldResponse,
  DropInventoryItemRequest,
  ConsumeInventoryItemRequest,
  CraftItemRequest,
  TalkToNpcRequest,
  ChooseDialogOptionRequest,
  ShearMobRequest,
  CastFishingLineRequest,
  ReelFishingLineRequest,
  SleepInBedRequest,
  DyeItemRequest,
  EquipItemRequest,
  UnequipItemRequest,
  SelectHeldItemRequest,
  SuicideRequest,
  StartDrawingBowRequest,
  ReleaseBowRequest,
  SpendSkillPointRequest,
  ResetSkillTreeRequest,
  SetItemAbilityRequest,
  MeleeAttackRequest,
  MoveInventoryItemRequest,
  PlaceBlockRequest,
  QueryWorldsResponse,
  QueryServerPerformanceResponse,
  SendChatMessageRequest,
  ServerToClientEvents,
  SetTimeResponse,
  SetWeatherResponse,
  SetMobSpawningResponse,
  SetInventoryOnDeathResponse,
  SetBuildingResponse,
  SetPvpResponse,
  SetDungeonPortalsResponse,
  SwapWorldResponse,
  UpdateCharacterAppearanceRequest,
  HealPlayerRequest,
  HealPlayerResponse,
  GiveItemRequest,
  GiveItemResponse,
  GrantSkillExperienceRequest,
  GrantSkillExperienceResponse,
  GrantLoadoutRequest,
  GrantLoadoutResponse,
  SetGodModeRequest,
  SetGodModeResponse,
  SetGameModeRequest,
  SetGameModeResponse,
  OpenDungeonPortalRequest,
  OpenDungeonPortalResponse,
  PlacePrefabRequest,
  PlacePrefabResponse,
  EditTerrainRequest,
  EditTerrainResponse,
  SendServerAnnouncementRequest,
  SendServerAnnouncementResponse,
  SendPrivateMessageRequest,
  SendPrivateMessageResponse,
  PlayEmoteRequest,
  InviteToPartyRequest,
  InviteToPartyResponse,
  AnswerPartyInviteRequest,
  PartyMemberRequest,
  SendPartyMessageRequest,
  PartyCommandResponse,
} from "@lorahworld/common/SocketEvents";
import type { ClientControlsInput } from "@lorahworld/common/ClientControlsInput";
import type { QueryTerrainRequest } from "@lorahworld/common/Terrain";
import type { GameServerConnectionSettingsFormData } from "./GameServerConnectionSettings";
import type {
  InventoryOnDeathSetting,
  BuildingSetting,
  DungeonPortalsSetting,
  MobSpawningSetting,
  PvpSetting,
  WorldId,
} from "@lorahworld/common/WorldDefinition";
import type { WeatherCondition } from "@lorahworld/common/Atmosphere";
import {
  withClientVersion,
  withGameServerPassword,
  type GameServerHandshakeAuthPayload,
  type GameServerHandshakeIdentity,
} from "./GameServerHandshakeAuth";
import { CLIENT_VERSION } from "./client-version";
import { getFrameProfiler } from "@/game/perf/frame-profiler-instance";
import {
  instrumentSocketEventDispatch,
  type IEventDispatchingSocket,
} from "@/game/perf/socket-event-profiling";

/**
 * Resolves a fresh access token (JWT string) scoped to the game server's
 * audience. Invoked by Socket.IO on every (re)connection so an expired token is
 * never reused.
 */
export type AccessTokenProvider = () => Promise<string>;

/**
 * DEV ONLY: self-declared uid sent raw in the handshake instead of an access
 * token. Only useful against a game server running with
 * DANGEROUSLY_ALLOW_INSECURE_UID_AUTH=true.
 */
export interface InsecureDevUidHandshake {
  insecure_dev_uid: string;
}

export type GameServerConnectionAuth =
  | AccessTokenProvider
  | InsecureDevUidHandshake;

export interface GameServerConnectionHandlers {
  /**
   * Called when the server refuses the connection — most often a missing or
   * incorrect game server password, a rejected access token, or a client
   * version the server does not accept (the error's `data` is then a
   * `ClientVersionRefusal`, see components/game-server-connect-error/). Socket.IO does
   * not retry after a handshake middleware rejection, so the connection is
   * dead once this fires.
   */
  onConnectError?: (error: Error) => void;
}

/**
 * The acknowledgement callback of a request sent with `timeout(timeoutMs)`:
 * settles its promise with the server's answer, or rejects it when none
 * came in time.
 */
function settleAcknowledged<TResponse>(
  timeoutMs: number,
  resolve: (response: TResponse) => void,
  reject: (error: Error) => void,
): (err: Error | null, response: TResponse) => void {
  return (err: Error | null, response: TResponse): void => {
    if (err) {
      reject(new Error(`No response from the server within ${timeoutMs}ms.`));
      return;
    }
    resolve(response);
  };
}

class GameServerConnection {
  protected readonly server: Socket<ServerToClientEvents, ClientToServerEvents>;
  protected readonly game_server_url: string;
  protected readonly game_server_password: string | undefined;
  protected readonly debug: boolean;

  /**
   * @param createSocket Supplies the socket instead of opening a Socket.IO
   * connection to `settings.game_server_url` — how a game played offline
   * hands in its socket to the local game server (`offline/`). `auth` is
   * then unused: whoever made the socket has introduced the player.
   */
  public constructor(
    settings: GameServerConnectionSettingsFormData,
    auth: GameServerConnectionAuth,
    handlers?: GameServerConnectionHandlers,
    createSocket?: () => Socket<ServerToClientEvents, ClientToServerEvents>,
  ) {
    this.game_server_url = settings.game_server_url;
    this.game_server_password = settings.game_server_password;
    this.debug = settings.debug;
    this.server = createSocket
      ? createSocket()
      : this.openSocketIoConnection(auth);
    if (this.debug) {
      this.server.on("connect", (): void => {
        console.log(
          `[GameServerConnection] Connected to '${this.game_server_url}' (socket id: '${this.server.id}')`,
        );
      });
      this.server.on("disconnect", (reason: string): void => {
        console.log(
          `[GameServerConnection] Disconnected from '${this.game_server_url}': ${reason}`,
        );
      });
    }
    // Time every incoming event's handlers (and the React re-render they
    // trigger) for the frame profiler — see game/perf.
    instrumentSocketEventDispatch(
      this.server as unknown as IEventDispatchingSocket,
      getFrameProfiler(),
    );
    // Always reported (not just in debug mode): a rejected handshake — wrong
    // game server password, bad access token — is otherwise invisible, and the
    // client would sit on the loading screen forever.
    this.server.on("connect_error", (e: Error): void => {
      console.error(
        `[GameServerConnection] Connection error for '${this.game_server_url}':`,
        e,
      );
      handlers?.onConnectError?.(e);
    });
    this.connect();
  }

  private openSocketIoConnection(
    auth: GameServerConnectionAuth,
  ): Socket<ServerToClientEvents, ClientToServerEvents> {
    return io(this.game_server_url, {
      path: "/lorahworld.socket/",
      autoConnect: false,
      // Open the WebSocket straight away instead of long-polling first and
      // upgrading (one round of HTTP requests fewer before the handshake);
      // where the WebSocket cannot open (a proxy that refuses the upgrade),
      // fall back to long-polling rather than fail.
      transports: ["websocket", "polling"],
      tryAllTransports: true,
      // Re-evaluated on every (re)connection: acquire a fresh access token and
      // hand it to the server, which validates it during the handshake (or, in
      // insecure dev mode, hand over the self-declared uid). The optional game
      // server password rides along with either identity — servers configured
      // with GAME_SERVER_PASSWORD refuse the handshake without it.
      auth: (cb: (data: GameServerHandshakeAuthPayload) => void): void => {
        const password: string | undefined = this.game_server_password;
        // The client's version rides along with every identity: a server may
        // refuse versions it does not accept (ACCEPTED_CLIENT_VERSIONS)
        const send = (identity: GameServerHandshakeIdentity): void =>
          cb(withClientVersion(withGameServerPassword(identity, password), CLIENT_VERSION));
        if (typeof auth !== "function") {
          console.warn(
            "[GameServerConnection] INSECURE DEV UID AUTH: sending self-declared uid in handshake.",
          );
          send({ uid: auth.insecure_dev_uid });
          return;
        }
        if (this.debug) {
          console.log(
            "[GameServerConnection] Acquiring access token for handshake...",
          );
        }
        auth()
          .then((token: string): void => send({ token }))
          .catch((e: unknown): void => {
            console.error(
              "[GameServerConnection] Failed to acquire access token for connection:",
              e,
            );
            // Still complete the handshake so the server can reject it cleanly.
            send({ token: "" });
          });
      },
    });
  }

  public get io(): Socket<ServerToClientEvents, ClientToServerEvents> {
    return this.server;
  }

  public connect() {
    this.io.connect();
    return;
  }

  /**
   * Close the socket. The server treats the disconnect like a `playerLeave`,
   * so anything this connection had in a world is dropped.
   */
  public disconnect(): void {
    this.io.disconnect();
    return;
  }

  public joinGame(joinGame: JoinGameRequest): void {
    this.io.emit("playerJoin", joinGame);
  }

  public leaveGame(): void {
    this.io.emit("playerLeave");
    return;
  }

  public sendInputs(playerMoveInputEvent: ClientControlsInput): void {
    this.io.emit("playerMove", playerMoveInputEvent);
    return;
  }

  public meleeAttack(request: MeleeAttackRequest): void {
    this.io.emit("meleeAttack", request);
    return;
  }

  public castSpell(request: CastSpellRequest): void {
    this.io.emit("castSpell", request);
    return;
  }

  public placeBlock(request: PlaceBlockRequest): void {
    this.io.emit("placeBlock", request);
    return;
  }

  public startBreakingBlock(request: StartBreakingBlockRequest): void {
    this.io.emit("startBreakingBlock", request);
    return;
  }

  public stopBreakingBlock(request: StopBreakingBlockRequest): void {
    this.io.emit("stopBreakingBlock", request);
    return;
  }

  public tillSoil(request: TillSoilRequest): void {
    this.io.emit("tillSoil", request);
    return;
  }

  public plantSeed(request: PlantSeedRequest): void {
    this.io.emit("plantSeed", request);
    return;
  }

  public harvestBlock(request: HarvestBlockRequest): void {
    this.io.emit("harvestBlock", request);
    return;
  }

  public chestTransfer(request: ChestTransferRequest): void {
    this.io.emit("chestTransfer", request);
    return;
  }

  public moveInventoryItem(request: MoveInventoryItemRequest): void {
    this.io.emit("moveInventoryItem", request);
    return;
  }

  public dropInventoryItem(request: DropInventoryItemRequest): void {
    this.io.emit("dropInventoryItem", request);
    return;
  }

  public consumeInventoryItem(request: ConsumeInventoryItemRequest): void {
    this.io.emit("consumeInventoryItem", request);
    return;
  }

  /** Craft a recipe up to a number of times (the crafting dialog). */
  public craftItem(request: CraftItemRequest): void {
    this.io.emit("craftItem", request);
    return;
  }

  /** Talk to an NPC within reach (the server answers with an npcDialog). */
  public talkToNpc(request: TalkToNpcRequest): void {
    this.io.emit("talkToNpc", request);
    return;
  }

  /** Shear the woolly animal we aim at with the held shears. */
  public shearMob(request: ShearMobRequest): void {
    this.io.emit("shearMob", request);
    return;
  }

  /** Cast the held fishing rod's line at the aimed point on the water. */
  public castFishingLine(request: CastFishingLineRequest): void {
    this.io.emit("castFishingLine", request);
    return;
  }

  /** Reel our fishing line in, landing whatever bites on it. */
  public reelFishingLine(request: ReelFishingLineRequest): void {
    this.io.emit("reelFishingLine", request);
    return;
  }

  /** Make the bed we aim at our spawn point in this world. */
  public sleepInBed(request: SleepInBedRequest): void {
    this.io.emit("sleepInBed", request);
    return;
  }

  /** Lay a dye on a garment we carry or wear. */
  public dyeItem(request: DyeItemRequest): void {
    this.io.emit("dyeItem", request);
    return;
  }

  /** Pick a reply in our conversation with an NPC. */
  public chooseDialogOption(request: ChooseDialogOptionRequest): void {
    this.io.emit("chooseDialogOption", request);
    return;
  }

  /** Wear the wearable in one of our inventory slots. */
  public equipItem(request: EquipItemRequest): void {
    this.io.emit("equipItem", request);
    return;
  }

  /** Say which hotbar slot we hold (so everyone sees what is in our hand). */
  public selectHeldItem(request: SelectHeldItemRequest): void {
    this.io.emit("selectHeldItem", request);
    return;
  }

  /** Take a worn item off into our inventory. */
  public unequipItem(request: UnequipItemRequest): void {
    this.io.emit("unequipItem", request);
    return;
  }

  /** Start drawing the bow in one of our inventory slots. */
  public startDrawingBow(request: StartDrawingBowRequest): void {
    this.io.emit("startDrawingBow", request);
    return;
  }

  /** Let go of the bow being drawn: loose an arrow, or lower it. */
  public releaseBow(request: ReleaseBowRequest): void {
    this.io.emit("releaseBow", request);
    return;
  }

  /** Put a skill tree point into a skill (the skills dialog). */
  public spendSkillPoint(request: SpendSkillPointRequest): void {
    this.io.emit("spendSkillPoint", request);
    return;
  }

  /** Take back every point spent in a skill tree (the skills dialog). */
  public resetSkillTree(request: ResetSkillTreeRequest): void {
    this.io.emit("resetSkillTree", request);
    return;
  }

  /**
   * Bind a learned ability to a weapon in the inventory, or clear one of its
   * ability slots (the inventory menu's abilities panel).
   */
  public setItemAbility(request: SetItemAbilityRequest): void {
    this.io.emit("setItemAbility", request);
    return;
  }

  /** Kill our own character (the chat's /suicide); the server respawns us. */
  public suicide(request: SuicideRequest): void {
    this.io.emit("suicide", request);
    return;
  }

  public queryTerrain(query: QueryTerrainRequest): void {
    this.io.emit("queryTerrain", query);
    return;
  }

  public queryPlayer(uid: string): void {
    this.io.emit('queryPlayer', uid);
    return;
  }

  public queryServerPlayerList(): void {
    this.io.emit('queryServerPlayerList');
    return;
  }

  public queryServerConfig(): void {
    this.io.emit('queryServerConfig');
    return;
  }

  public queryWorldPlayerList(world_id: WorldId): void {
    this.io.emit('queryWorldPlayerList', world_id);
    return;
  }

  public queryMyCharacters(): void {
    this.io.emit('queryMyCharacters');
    return;
  }

  public createCharacter(request: CreateCharacterRequest): void {
    this.io.emit('createCharacter', request);
    return;
  }

  public updateCharacterAppearance(
    request: UpdateCharacterAppearanceRequest,
  ): void {
    this.io.emit('updateCharacterAppearance', request);
    return;
  }

  public deleteCharacter(request: DeleteCharacterRequest): void {
    this.io.emit('deleteCharacter', request);
    return;
  }

  /**
   * Act out an emote (the emote menu, the chat's /emote): the world plays
   * it back to everyone in it, this client included, as a `playerEmoted`.
   */
  public playEmote(request: PlayEmoteRequest): void {
    this.io.emit("playEmote", request);
  }

  /**
   * Whisper to one other player (the chat's /msg and /r). Resolves with the
   * server's acknowledgement — whom it reached, or a refusal with a reason —
   * and rejects if none arrives within `timeoutMs`. The whisper itself comes
   * back as a `privateMessage`, like the recipient's copy.
   */
  public sendPrivateMessage(
    request: SendPrivateMessageRequest,
    timeoutMs: number,
  ): Promise<SendPrivateMessageResponse> {
    return new Promise((resolve, reject): void => {
      this.io
        .timeout(timeoutMs)
        .emit(
          "sendPrivateMessage",
          request,
          (err: Error | null, response: SendPrivateMessageResponse): void => {
            if (err) {
              reject(new Error(`No response from the server within ${timeoutMs}ms.`));
              return;
            }
            resolve(response);
          },
        );
    });
  }

  /**
   * Invite the player named `to` into the local player's party (forming one
   * around them if they have none): the chat's /party invite and /invite,
   * the Players dialog's Invite. Resolves with whom the invitation reached,
   * or the server's refusal.
   */
  public inviteToParty(
    request: InviteToPartyRequest,
    timeoutMs: number,
  ): Promise<InviteToPartyResponse> {
    return new Promise((resolve, reject): void => {
      this.io
        .timeout(timeoutMs)
        .emit("inviteToParty", request, settleAcknowledged(timeoutMs, resolve, reject));
    });
  }

  /** Accept or decline the invitation of the party `party_id`. */
  public answerPartyInvite(
    request: AnswerPartyInviteRequest,
    timeoutMs: number,
  ): Promise<PartyCommandResponse> {
    return new Promise((resolve, reject): void => {
      this.io
        .timeout(timeoutMs)
        .emit("answerPartyInvite", request, settleAcknowledged(timeoutMs, resolve, reject));
    });
  }

  /** Leave the local player's party. */
  public leaveParty(timeoutMs: number): Promise<PartyCommandResponse> {
    return new Promise((resolve, reject): void => {
      this.io.timeout(timeoutMs).emit("leaveParty", settleAcknowledged(timeoutMs, resolve, reject));
    });
  }

  /** As the party's leader, remove the member `uid`. */
  public removeFromParty(
    request: PartyMemberRequest,
    timeoutMs: number,
  ): Promise<PartyCommandResponse> {
    return new Promise((resolve, reject): void => {
      this.io
        .timeout(timeoutMs)
        .emit("removeFromParty", request, settleAcknowledged(timeoutMs, resolve, reject));
    });
  }

  /** As the party's leader, hand the lead to the member `uid`. */
  public promotePartyLeader(
    request: PartyMemberRequest,
    timeoutMs: number,
  ): Promise<PartyCommandResponse> {
    return new Promise((resolve, reject): void => {
      this.io
        .timeout(timeoutMs)
        .emit("promotePartyLeader", request, settleAcknowledged(timeoutMs, resolve, reject));
    });
  }

  /**
   * Say something on the party's channel (the chat's /p). The message comes
   * back as a `partyMessage`, like every other member's copy.
   */
  public sendPartyMessage(
    request: SendPartyMessageRequest,
    timeoutMs: number,
  ): Promise<PartyCommandResponse> {
    return new Promise((resolve, reject): void => {
      this.io
        .timeout(timeoutMs)
        .emit("sendPartyMessage", request, settleAcknowledged(timeoutMs, resolve, reject));
    });
  }

  /** Ask where the local player stands with parties (answered with a `partyUpdated`). */
  public queryParty(): void {
    this.io.emit("queryParty");
  }

  public sendChatMessage(request: SendChatMessageRequest): void {
    this.io.emit('sendChatMessage', request);
    return;
  }

  /**
   * Admin command: set the time of day (0 = sunrise, 0.25 = noon, 0.5 =
   * sunset, 0.75 = midnight) in the named world, or in every world when none
   * is named. Resolves with the server's answer — which is a refusal when the
   * player is not an admin — or rejects if the server never answers.
   */
  public setTime(
    daylight_cycle: number,
    world: WorldId | undefined,
    timeoutMs: number,
  ): Promise<SetTimeResponse> {
    return new Promise((resolve, reject): void => {
      this.io
        .timeout(timeoutMs)
        .emit(
          "setTime",
          daylight_cycle,
          world,
          (err: Error | null, response: SetTimeResponse): void => {
            if (err) {
              reject(
                new Error(`No response from the server within ${timeoutMs}ms.`),
              );
              return;
            }
            resolve(response);
          },
        );
    });
  }

  /**
   * Admin command: switch the weather (clear, cloudy, rain) in the named
   * world, or in every loaded world when none is named. Resolves with the
   * server's answer — a refusal when the player is not an admin, the world is
   * not loaded, or its atmosphere cannot have that weather — or rejects if
   * the server never answers.
   */
  public setWeather(
    weather: WeatherCondition,
    world: WorldId | undefined,
    timeoutMs: number,
  ): Promise<SetWeatherResponse> {
    return new Promise((resolve, reject): void => {
      this.io
        .timeout(timeoutMs)
        .emit(
          "setWeather",
          weather,
          world,
          (err: Error | null, response: SetWeatherResponse): void => {
            if (err) {
              reject(
                new Error(`No response from the server within ${timeoutMs}ms.`),
              );
              return;
            }
            resolve(response);
          },
        );
    });
  }

  /**
   * Admin command: switch a world's mob spawning setting (`standard` |
   * `peaceful` | `no-mobs`), or every world's when `world` is undefined. The
   * setting is persisted and pushed into running worlds, where `peaceful`
   * also clears the monsters already there and `no-mobs` every mob. Resolves with the server's answer — a refusal
   * when the player is not an admin or the world is unknown — or rejects if
   * the server never answers.
   */
  public setMobSpawning(
    mob_spawning: MobSpawningSetting,
    world: WorldId | undefined,
    timeoutMs: number,
  ): Promise<SetMobSpawningResponse> {
    return new Promise((resolve, reject): void => {
      this.io
        .timeout(timeoutMs)
        .emit(
          "setMobSpawning",
          mob_spawning,
          world,
          (err: Error | null, response: SetMobSpawningResponse): void => {
            if (err) {
              reject(
                new Error(`No response from the server within ${timeoutMs}ms.`),
              );
              return;
            }
            resolve(response);
          },
        );
    });
  }

  /**
   * Run the admin `setInventoryOnDeath` command: switch what a killed
   * player's inventory does in the named world (or every world when
   * `world` is undefined). Resolves with the server's acknowledgement —
   * including a refusal when the player is not an admin or the world is
   * unknown — or rejects if the server never answers.
   */
  public setInventoryOnDeath(
    inventory_on_death: InventoryOnDeathSetting,
    world: WorldId | undefined,
    timeoutMs: number,
  ): Promise<SetInventoryOnDeathResponse> {
    return new Promise((resolve, reject): void => {
      this.io
        .timeout(timeoutMs)
        .emit(
          "setInventoryOnDeath",
          inventory_on_death,
          world,
          (err: Error | null, response: SetInventoryOnDeathResponse): void => {
            if (err) {
              reject(
                new Error(`No response from the server within ${timeoutMs}ms.`),
              );
              return;
            }
            resolve(response);
          },
        );
    });
  }

  /**
   * Run the admin `setBuilding` command: switch whether players may change
   * the blocks of the named world (or every world but the dungeons when
   * `world` is undefined). Resolves with the server's acknowledgement —
   * including a refusal when the player is not an admin or the world is
   * unknown — or rejects if the server never answers.
   */
  public setBuilding(
    building: BuildingSetting,
    world: WorldId | undefined,
    timeoutMs: number,
  ): Promise<SetBuildingResponse> {
    return new Promise((resolve, reject): void => {
      this.io
        .timeout(timeoutMs)
        .emit(
          "setBuilding",
          building,
          world,
          (err: Error | null, response: SetBuildingResponse): void => {
            if (err) {
              reject(
                new Error(`No response from the server within ${timeoutMs}ms.`),
              );
              return;
            }
            resolve(response);
          },
        );
    });
  }

  /**
   * Run the admin `setPvp` command: switch whether players may hurt each
   * other in the named world (or every world when `world` is undefined).
   * Resolves with the server's acknowledgement — including a refusal when
   * the player is not an admin or the world is unknown — or rejects if the
   * server never answers.
   */
  public setPvp(
    pvp: PvpSetting,
    world: WorldId | undefined,
    timeoutMs: number,
  ): Promise<SetPvpResponse> {
    return new Promise((resolve, reject): void => {
      this.io
        .timeout(timeoutMs)
        .emit(
          "setPvp",
          pvp,
          world,
          (err: Error | null, response: SetPvpResponse): void => {
            if (err) {
              reject(
                new Error(`No response from the server within ${timeoutMs}ms.`),
              );
              return;
            }
            resolve(response);
          },
        );
    });
  }

  /**
   * Run the admin `setDungeonPortals` command: switch whether rifts to
   * dungeons open in the named world (or every world but the dungeons when
   * `world` is undefined). Resolves with the server's acknowledgement —
   * including a refusal when the player is not an admin or the world is
   * unknown — or rejects if the server never answers.
   */
  public setDungeonPortals(
    dungeon_portals: DungeonPortalsSetting,
    world: WorldId | undefined,
    timeoutMs: number,
  ): Promise<SetDungeonPortalsResponse> {
    return new Promise((resolve, reject): void => {
      this.io
        .timeout(timeoutMs)
        .emit(
          "setDungeonPortals",
          dungeon_portals,
          world,
          (err: Error | null, response: SetDungeonPortalsResponse): void => {
            if (err) {
              reject(
                new Error(`No response from the server within ${timeoutMs}ms.`),
              );
              return;
            }
            resolve(response);
          },
        );
    });
  }

  /**
   * Admin command: list every world stored on the server, with creation time
   * and a snapshot of live state (loaded? how many players?). Resolves with
   * the server's answer — which is a refusal when the player is not an
   * admin — or rejects if the server never answers.
   */
  public queryWorlds(timeoutMs: number): Promise<QueryWorldsResponse> {
    return new Promise((resolve, reject): void => {
      this.io
        .timeout(timeoutMs)
        .emit(
          "queryWorlds",
          (err: Error | null, response: QueryWorldsResponse): void => {
            if (err) {
              reject(
                new Error(`No response from the server within ${timeoutMs}ms.`),
              );
              return;
            }
            resolve(response);
          },
        );
    });
  }

  /**
   * Admin command: the server's latest performance report (each running
   * world's game loop over its last report window, and the main thread's).
   * Resolves with the server's answer — a refusal when the player is not an
   * admin — or rejects if the server never answers.
   */
  public queryServerPerformance(
    timeoutMs: number,
  ): Promise<QueryServerPerformanceResponse> {
    return new Promise((resolve, reject): void => {
      this.io
        .timeout(timeoutMs)
        .emit(
          "queryServerPerformance",
          (err: Error | null, response: QueryServerPerformanceResponse): void => {
            if (err) {
              reject(
                new Error(`No response from the server within ${timeoutMs}ms.`),
              );
              return;
            }
            resolve(response);
          },
        );
    });
  }

  /**
   * Admin command: store a brand new world with the given id, name, terrain
   * generator and settings (no worker runs it until a player joins it).
   * Resolves with the server's answer — the stored world, or a refusal when
   * the id is taken, the generator unknown or the player not an admin — or
   * rejects if the server never answers.
   */
  public createWorld(
    request: CreateWorldRequest,
    timeoutMs: number,
  ): Promise<CreateWorldResponse> {
    return new Promise((resolve, reject): void => {
      this.io
        .timeout(timeoutMs)
        .emit(
          "createWorld",
          request,
          (err: Error | null, response: CreateWorldResponse): void => {
            if (err) {
              reject(
                new Error(`No response from the server within ${timeoutMs}ms.`),
              );
              return;
            }
            resolve(response);
          },
        );
    });
  }

  /**
   * Admin command: permanently delete the named world — terrain and blocks
   * included — kicking any players currently in it back to the lobby. The
   * server's default world is re-created from scratch afterwards (with the
   * currently configured default terrain generator). Resolves with the
   * server's answer — which is a refusal when the player is not an admin —
   * or rejects if the server never answers.
   */
  public deleteWorld(
    world: WorldId,
    timeoutMs: number,
  ): Promise<DeleteWorldResponse> {
    return new Promise((resolve, reject): void => {
      this.io
        .timeout(timeoutMs)
        .emit(
          "deleteWorld",
          world,
          (err: Error | null, response: DeleteWorldResponse): void => {
            if (err) {
              reject(
                new Error(`No response from the server within ${timeoutMs}ms.`),
              );
              return;
            }
            resolve(response);
          },
        );
    });
  }

  /**
   * Admin command: move this player into the named world. Only initiates the
   * swap — the server answers through the acknowledgement and separately
   * sends `worldSwapped`, which is what actually drives the client's
   * leave-and-rejoin into the destination. A world that does not exist yet
   * is refused unless `create` is set. Resolves with the server's answer —
   * which is a refusal when the player is not an admin — or rejects if the
   * server never answers.
   */
  public swapWorld(
    world: WorldId,
    create: boolean,
    timeoutMs: number,
  ): Promise<SwapWorldResponse> {
    return new Promise((resolve, reject): void => {
      this.io
        .timeout(timeoutMs)
        .emit(
          "swapWorld",
          world,
          create,
          (err: Error | null, response: SwapWorldResponse): void => {
            if (err) {
              reject(
                new Error(`No response from the server within ${timeoutMs}ms.`),
              );
              return;
            }
            resolve(response);
          },
        );
    });
  }

  /**
   * Measure the round-trip latency to the server: resolves with the elapsed
   * milliseconds once the server acknowledges the chatPing, or rejects if no
   * acknowledgement arrives within timeoutMs.
   */
  /**
   * Admin command: restore a player's health to full (the requester's when
   * `request.target` is omitted). Resolves with the server's acknowledgement
   * — the game loop's real outcome, or a refusal with a reason — and rejects
   * if no acknowledgement arrives within `timeoutMs`.
   */
  public healPlayer(
    request: HealPlayerRequest,
    timeoutMs: number,
  ): Promise<HealPlayerResponse> {
    return new Promise((resolve, reject): void => {
      this.io
        .timeout(timeoutMs)
        .emit(
          "healPlayer",
          request,
          (err: Error | null, response: HealPlayerResponse): void => {
            if (err) {
              reject(
                new Error(`No response from the server within ${timeoutMs}ms.`),
              );
              return;
            }
            resolve(response);
          },
        );
    });
  }

  /**
   * Admin command: put items into a player's inventory (the requester's when
   * `request.target` is omitted). Acknowledged like healPlayer, reporting how
   * many items landed and how many did not fit.
   */
  public giveItem(
    request: GiveItemRequest,
    timeoutMs: number,
  ): Promise<GiveItemResponse> {
    return new Promise((resolve, reject): void => {
      this.io
        .timeout(timeoutMs)
        .emit(
          "giveItem",
          request,
          (err: Error | null, response: GiveItemResponse): void => {
            if (err) {
              reject(
                new Error(`No response from the server within ${timeoutMs}ms.`),
              );
              return;
            }
            resolve(response);
          },
        );
    });
  }

  /**
   * Admin command: add experience to one of a player's skill trees (the
   * chat's `/xp`). Resolves with the server's acknowledgement — the tree's
   * experience and level afterwards, or a refusal with a reason — and
   * rejects if none arrives within `timeoutMs`.
   */
  public grantSkillExperience(
    request: GrantSkillExperienceRequest,
    timeoutMs: number,
  ): Promise<GrantSkillExperienceResponse> {
    return new Promise((resolve, reject): void => {
      this.io
        .timeout(timeoutMs)
        .emit(
          "grantSkillExperience",
          request,
          (err: Error | null, response: GrantSkillExperienceResponse): void => {
            if (err) {
              reject(
                new Error(`No response from the server within ${timeoutMs}ms.`),
              );
              return;
            }
            resolve(response);
          },
        );
    });
  }

  /**
   * Admin command: max out every one of a player's skill trees and hand them
   * one of each ability weapon, abilities bound (the chat's `/loadout`).
   * Resolves with the server's acknowledgement — the trees maxed and where
   * each weapon landed, or a refusal with a reason — and rejects if none
   * arrives within `timeoutMs`.
   */
  public grantLoadout(
    request: GrantLoadoutRequest,
    timeoutMs: number,
  ): Promise<GrantLoadoutResponse> {
    return new Promise((resolve, reject): void => {
      this.io
        .timeout(timeoutMs)
        .emit(
          "grantLoadout",
          request,
          (err: Error | null, response: GrantLoadoutResponse): void => {
            if (err) {
              reject(
                new Error(`No response from the server within ${timeoutMs}ms.`),
              );
              return;
            }
            resolve(response);
          },
        );
    });
  }

  /**
   * Admin command: switch god mode — nothing can hurt the player — on or off
   * for a player (the chat's `/god`), toggling it when `enabled` is left
   * out. Resolves with the server's acknowledgement — whether it is now on,
   * or a refusal with a reason — and rejects if none arrives within
   * `timeoutMs`.
   */
  public setGodMode(
    request: SetGodModeRequest,
    timeoutMs: number,
  ): Promise<SetGodModeResponse> {
    return new Promise((resolve, reject): void => {
      this.io
        .timeout(timeoutMs)
        .emit(
          "setGodMode",
          request,
          (err: Error | null, response: SetGodModeResponse): void => {
            if (err) {
              reject(
                new Error(`No response from the server within ${timeoutMs}ms.`),
              );
              return;
            }
            resolve(response);
          },
        );
    });
  }

  /**
   * Admin command: put a player in a game mode — survival, or spectator
   * (the chat's `/gamemode`). Resolves with the server's acknowledgement —
   * the mode they are in now and before, or a refusal with a reason — and
   * rejects if none arrives within `timeoutMs`.
   */
  public setGameMode(
    request: SetGameModeRequest,
    timeoutMs: number,
  ): Promise<SetGameModeResponse> {
    return new Promise((resolve, reject): void => {
      this.io
        .timeout(timeoutMs)
        .emit(
          "setGameMode",
          request,
          (err: Error | null, response: SetGameModeResponse): void => {
            if (err) {
              reject(
                new Error(`No response from the server within ${timeoutMs}ms.`),
              );
              return;
            }
            resolve(response);
          },
        );
    });
  }

  /**
   * The map editor's prefab tool: set a prefab down whole where the local
   * player aims. Resolves with the server's acknowledgement — how much it
   * built, or a refusal with a reason (not a map editor, out of reach,
   * ground not generated) — and rejects if none arrives within `timeoutMs`.
   */
  public placePrefab(
    request: PlacePrefabRequest,
    timeoutMs: number,
  ): Promise<PlacePrefabResponse> {
    return new Promise((resolve, reject): void => {
      this.io
        .timeout(timeoutMs)
        .emit(
          "placePrefab",
          request,
          (err: Error | null, response: PlacePrefabResponse): void => {
            if (err) {
              reject(
                new Error(`No response from the server within ${timeoutMs}ms.`),
              );
              return;
            }
            resolve(response);
          },
        );
    });
  }

  /**
   * The map editor's terrain brush: one stroke round where the local player
   * aims. Resolves with the server's acknowledgement — how much ground
   * moved, or a refusal with a reason — and rejects if none arrives within
   * `timeoutMs`.
   */
  public editTerrain(
    request: EditTerrainRequest,
    timeoutMs: number,
  ): Promise<EditTerrainResponse> {
    return new Promise((resolve, reject): void => {
      this.io
        .timeout(timeoutMs)
        .emit(
          "editTerrain",
          request,
          (err: Error | null, response: EditTerrainResponse): void => {
            if (err) {
              reject(
                new Error(`No response from the server within ${timeoutMs}ms.`),
              );
              return;
            }
            resolve(response);
          },
        );
    });
  }

  /**
   * Admin command (the chat's `/rift`): open a rift to a dungeon beside a
   * player. Resolves with the server's acknowledgement — the dungeon world
   * the rift leads to, or a refusal with a reason — and rejects if none
   * arrives within `timeoutMs`.
   */
  public openDungeonPortal(
    request: OpenDungeonPortalRequest,
    timeoutMs: number,
  ): Promise<OpenDungeonPortalResponse> {
    return new Promise((resolve, reject): void => {
      this.io
        .timeout(timeoutMs)
        .emit(
          "openDungeonPortal",
          request,
          (err: Error | null, response: OpenDungeonPortalResponse): void => {
            if (err) {
              reject(
                new Error(`No response from the server within ${timeoutMs}ms.`),
              );
              return;
            }
            resolve(response);
          },
        );
    });
  }

  /**
   * Admin command: send a message to every connected player as a
   * `serverMessage` (the chat's `/announce`). Resolves with the server's
   * acknowledgement — how many players it reached, or a refusal with a
   * reason — and rejects if none arrives within `timeoutMs`.
   */
  public sendServerAnnouncement(
    request: SendServerAnnouncementRequest,
    timeoutMs: number,
  ): Promise<SendServerAnnouncementResponse> {
    return new Promise((resolve, reject): void => {
      this.io
        .timeout(timeoutMs)
        .emit(
          "sendServerAnnouncement",
          request,
          (err: Error | null, response: SendServerAnnouncementResponse): void => {
            if (err) {
              reject(
                new Error(`No response from the server within ${timeoutMs}ms.`),
              );
              return;
            }
            resolve(response);
          },
        );
    });
  }

  public ping(timeoutMs: number): Promise<number> {
    const started: number = performance.now();
    return new Promise((resolve, reject): void => {
      this.io.timeout(timeoutMs).emit("chatPing", (err: Error | null): void => {
        if (err) {
          reject(new Error(`No response from the server within ${timeoutMs}ms.`));
          return;
        }
        resolve(performance.now() - started);
      });
    });
  }
}

export default GameServerConnection;
