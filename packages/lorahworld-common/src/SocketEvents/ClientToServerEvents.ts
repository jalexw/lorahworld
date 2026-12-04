import type { ClientControlsInput } from "@/ClientControlsInput";
import type { JoinGameRequest } from "./JoinGameRequest";
import type { CreateCharacterRequest } from "./CreateCharacterRequest";
import type { UpdateCharacterAppearanceRequest } from "./UpdateCharacterAppearanceRequest";
import type { DeleteCharacterRequest } from "./DeleteCharacterRequest";
import type { QueryTerrainRequest } from "@/Terrain";
import type { WorldId } from "@/WorldDefinition";
import type { SendChatMessageRequest } from "./SendChatMessageRequest";
import type {
  SendPrivateMessageRequest,
  SendPrivateMessageResponse,
} from "./SendPrivateMessageRequest";
import type {
  InviteToPartyRequest,
  InviteToPartyResponse,
} from "./InviteToPartyRequest";
import type { AnswerPartyInviteRequest } from "./AnswerPartyInviteRequest";
import type { PartyMemberRequest } from "./PartyMemberRequest";
import type { SendPartyMessageRequest } from "./SendPartyMessageRequest";
import type { PartyCommandResponse } from "./PartyCommandResponse";
import type { PlayEmoteRequest } from "./PlayEmoteRequest";
import type { MeleeAttackRequest } from "./MeleeAttackRequest";
import type { CastSpellRequest } from "./CastSpellRequest";
import type { PlaceBlockRequest } from "./PlaceBlockRequest";
import type { StartBreakingBlockRequest } from "./StartBreakingBlockRequest";
import type { TillSoilRequest } from "./TillSoilRequest";
import type { PlantSeedRequest } from "./PlantSeedRequest";
import type { HarvestBlockRequest } from "./HarvestBlockRequest";
import type { ShearMobRequest } from "./ShearMobRequest";
import type { CastFishingLineRequest } from "./CastFishingLineRequest";
import type { ReelFishingLineRequest } from "./ReelFishingLineRequest";
import type { SleepInBedRequest } from "./SleepInBedRequest";
import type { DyeItemRequest } from "./DyeItemRequest";
import type { CraftItemRequest } from "./CraftItemRequest";
import type { TalkToNpcRequest } from "./TalkToNpcRequest";
import type { ChooseDialogOptionRequest } from "./ChooseDialogOptionRequest";
import type { ChestTransferRequest } from "./ChestTransferRequest";
import type { StopBreakingBlockRequest } from "./StopBreakingBlockRequest";
import type { MoveInventoryItemRequest } from "./MoveInventoryItemRequest";
import type { DropInventoryItemRequest } from "./DropInventoryItemRequest";
import type { ConsumeInventoryItemRequest } from "./ConsumeInventoryItemRequest";
import type { EquipItemRequest } from "./EquipItemRequest";
import type { UnequipItemRequest } from "./UnequipItemRequest";
import type { SelectHeldItemRequest } from "./SelectHeldItemRequest";
import type { SuicideRequest } from "./SuicideRequest";
import type { StartDrawingBowRequest } from "./StartDrawingBowRequest";
import type { ReleaseBowRequest } from "./ReleaseBowRequest";
import type { SpendSkillPointRequest } from "./SpendSkillPointRequest";
import type { ResetSkillTreeRequest } from "./ResetSkillTreeRequest";
import type { SetItemAbilityRequest } from "./SetItemAbilityRequest";
import type { SetTimeResponse } from "./SetTimeRequest";
import type { SetWeatherResponse } from "./SetWeatherRequest";
import type { WeatherCondition } from "@/Atmosphere/WeatherCondition";
import type { SetMobSpawningResponse } from "./SetMobSpawningRequest";
import type { SetInventoryOnDeathResponse } from "./SetInventoryOnDeathRequest";
import type { SetDungeonPortalsResponse } from "./SetDungeonPortalsRequest";
import type { SetBuildingResponse } from "./SetBuildingRequest";
import type { SetPvpResponse } from "./SetPvpRequest";
import type {
  BuildingSetting,
  DungeonPortalsSetting,
  InventoryOnDeathSetting,
  MobSpawningSetting,
  PvpSetting,
} from "@/WorldDefinition";
import type { QueryWorldsResponse } from "./QueryWorldsRequest";
import type { QueryServerPerformanceResponse } from "./QueryServerPerformanceRequest";
import type {
  CreateWorldRequest,
  CreateWorldResponse,
} from "./CreateWorldRequest";
import type { DeleteWorldResponse } from "./DeleteWorldRequest";
import type { SwapWorldResponse } from "./SwapWorldRequest";
import type { HealPlayerRequest, HealPlayerResponse } from "./HealPlayerRequest";
import type { GiveItemRequest, GiveItemResponse } from "./GiveItemRequest";
import type {
  GrantSkillExperienceRequest,
  GrantSkillExperienceResponse,
} from "./GrantSkillExperienceRequest";
import type {
  GrantLoadoutRequest,
  GrantLoadoutResponse,
} from "./GrantLoadoutRequest";
import type {
  SetGodModeRequest,
  SetGodModeResponse,
} from "./SetGodModeRequest";
import type {
  SetGameModeRequest,
  SetGameModeResponse,
} from "./SetGameModeRequest";
import type {
  OpenDungeonPortalRequest,
  OpenDungeonPortalResponse,
} from "./OpenDungeonPortalRequest";
import type { PlacePrefabRequest, PlacePrefabResponse } from "./PlacePrefabRequest";
import type { EditTerrainRequest, EditTerrainResponse } from "./EditTerrainRequest";
import type {
  SendServerAnnouncementRequest,
  SendServerAnnouncementResponse,
} from "./SendServerAnnouncementRequest";

export interface ClientToServerEvents {
  playerJoin: (joinGameRequest: JoinGameRequest) => void;
  playerMove: (input: ClientControlsInput) => void;
  meleeAttack: (request: MeleeAttackRequest) => void;
  castSpell: (request: CastSpellRequest) => void;
  placeBlock: (request: PlaceBlockRequest) => void;
  /**
   * Start breaking (mining) the aimed-at block with the item in the named
   * hotbar slot. The block gives way after its hardness (shortened by the
   * item's mining speed) worth of ticks, announced with blockBroken; the
   * start itself is announced with blockBreakingStarted so everyone sees
   * the cracks. A new start replaces the player's current break.
   */
  startBreakingBlock: (request: StartBreakingBlockRequest) => void;
  /** Abandon the current break (progress forfeited); a no-op otherwise. */
  stopBreakingBlock: (request: StopBreakingBlockRequest) => void;
  /**
   * Till the aimed-at ground with the hoe in the named hotbar slot: the
   * cell becomes TILLED_SOIL (announced with blockPlaced), clearing any
   * grass tuft or flower standing in it. Ignored where the ground cannot
   * be tilled (see `@/Farming/tilling.ts`).
   */
  tillSoil: (request: TillSoilRequest) => void;
  /**
   * Sow one of the seeds in the named hotbar slot on the aimed-at tilled
   * soil: it becomes the seeds' crop at its first stage (blockPlaced) and a
   * seed leaves the stack. Ignored unless the cell holds the crop's soil.
   */
  plantSeed: (request: PlantSeedRequest) => void;
  /**
   * Harvest the aimed-at ripe crop or full bee hive (whatever is held): its
   * harvest pops out of the cell, scaled by the player's botany skills,
   * the block starts over (blockUpdated) and botany earns experience.
   * Ignored for anything not ready to harvest.
   */
  harvestBlock: (request: HarvestBlockRequest) => void;
  /**
   * Shear the aimed-at woolly animal (a sheep) with the shears in the named
   * hotbar slot: its wool pops out beside it and it stays shorn — the
   * mob's `mobStateUpdated` says `shorn` — until its fleece grows back
   * (see `@/Combat/mob-fleece`). Ignored for anything but shears, a mob
   * with no fleece or already shorn, and one out of reach.
   */
  shearMob: (request: ShearMobRequest) => void;
  /**
   * Cast a fishing line with the rod in the named hotbar slot at the aimed
   * point on open water (see `@/Fishing`): everyone in the world hears
   * `fishingLineUpdated` as the float flies out, and again when a fish
   * bites or gets away. Ignored for anything but a rod, a swimmer, and a
   * target that is not open water deep enough within reach with nothing in
   * the way.
   */
  castFishingLine: (request: CastFishingLineRequest) => void;
  /**
   * Reel the player's line in: a fish biting is landed — into their
   * pockets, `fishingLineUpdated` saying what (`catch`) — and anything
   * else brings the line back empty. Ignored with no line out.
   */
  reelFishingLine: (request: ReelFishingLineRequest) => void;
  /**
   * Make the aimed-at bed the player's spawn point in this world (whatever
   * is held): they hear `spawnPointUpdated`, and wake beside it on their
   * next respawn there for as long as it stands. Ignored out of reach and
   * for a cell holding no bed.
   */
  sleepInBed: (request: SleepInBedRequest) => void;
  /**
   * Move items between the aimed-at chest and the player's inventory (the
   * chest dialog): take a chest slot's stack, store an inventory slot's, or
   * take everything that fits. Within reach only; the chest's new contents
   * go out as blockUpdated, the inventory as inventoryUpdated. Ignored when
   * nothing moves.
   */
  chestTransfer: (request: ChestTransferRequest) => void;
  /** Reorder the player's own inventory slots (inventory menu). */
  moveInventoryItem: (request: MoveInventoryItemRequest) => void;
  /**
   * Lay one dye from an inventory slot on a garment that takes a dye — a
   * stack in the inventory or a worn piece (the inventory menu; see
   * `@/Dyes`). The inventory goes out as inventoryUpdated, a worn piece's
   * new colour as playerEquipmentUpdated. Ignored when nothing would change.
   */
  dyeItem: (request: DyeItemRequest) => void;
  /** Throw items out of an inventory slot onto the ground. */
  dropInventoryItem: (request: DropInventoryItemRequest) => void;
  /**
   * Eat one food item, or drink one potion, out of an inventory slot: food
   * starts (or tops up) the player's health regeneration effect, a potion
   * lays its status effects and restores its health and mana (see
   * `@/Potions`). Refused silently for dead players, slots holding neither,
   * and a draught that would do nothing (food or a healing potion at full
   * health, a mana potion at full mana).
   */
  consumeInventoryItem: (request: ConsumeInventoryItemRequest) => void;
  /**
   * Craft a recipe up to `count` times (the crafting dialog): ingredients
   * out of the inventory, the output in — by hand, or within reach of the
   * recipe's station (a workbench, a campfire, an alchemy table; see
   * `@/Crafting`). The owner hears an inventoryUpdated (and a brew's
   * alchemy experience as skillsUpdated). Ignored when not one craft can be
   * made.
   */
  craftItem: (request: CraftItemRequest) => void;
  /**
   * Talk to an NPC within earshot (see `@/Npcs`): the conversation begins
   * at the node of their dialog that fits the player, who hears it as an
   * `npcDialog`. Ignored for the dead, spectators and NPCs out of reach.
   */
  talkToNpc: (request: TalkToNpcRequest) => void;
  /**
   * Pick a reply in a conversation with an NPC: its actions are done
   * (finishing a tutorial step, handing over items) and the player hears
   * the next node as an `npcDialog` — or the end of the talk. Refused for
   * a node they were not shown or a reply they were not offered.
   */
  chooseDialogOption: (request: ChooseDialogOptionRequest) => void;
  /**
   * Wear the wearable in an inventory slot (swapping out whatever was worn
   * in its equipment slot). Everyone in the world hears the result as a
   * `playerEquipmentUpdated`.
   */
  equipItem: (request: EquipItemRequest) => void;
  /** Take a worn item off into the inventory (ignored when there is no room). */
  unequipItem: (request: UnequipItemRequest) => void;
  /**
   * Which hotbar slot the player holds in their hand, sent when it changes
   * and on joining a world. The server holds whatever its own copy of the
   * inventory has in that slot, and everyone in the world hears it as a
   * `playerHeldItemUpdated` (ignored for players not in the world).
   */
  selectHeldItem: (request: SelectHeldItemRequest) => void;
  /**
   * Start drawing the bow in an inventory slot (left mousedown with a bow
   * equipped). The server times the draw from the tick this lands on;
   * ignored without arrows for the bow, for a slot holding no bow, and for
   * dead players.
   */
  startDrawingBow: (request: StartDrawingBowRequest) => void;
  /**
   * Let go of the bow being drawn: with `fire`, loose an arrow along the
   * aim, as strong as the measured draw allows (a draw too short to loose
   * anything just lowers the bow; no arrow is spent) — announced as one
   * `projectileSpawned` per arrow and an `inventoryUpdated` for the arrow
   * spent; without `fire`, lower the bow with no shot.
   */
  releaseBow: (request: ReleaseBowRequest) => void;
  /**
   * Put one of a skill tree's unspent points into one of its skills (the
   * skills dialog). Refused silently when the skill cannot take it (see
   * `SkillTrees/skill-points.ts`); otherwise answered with the player's
   * new progress as a `skillsUpdated` to their own room.
   */
  spendSkillPoint: (request: SpendSkillPointRequest) => void;
  /**
   * Take back every point spent in a skill tree, keeping its experience and
   * level; answered with a `skillsUpdated` to the player's own room.
   */
  resetSkillTree: (request: ResetSkillTreeRequest) => void;
  /**
   * Bind one of the player's learned ability skills to a weapon in their
   * inventory — a spell to a staff of its school, a technique to a sword —
   * or clear one of the weapon's ability slots (`skill_id: null`). Refused
   * silently when the weapon cannot hold it (see
   * `ItemAbilities/item-ability-binding.ts`); otherwise answered with an
   * `inventoryUpdated` to the player's own room (the bindings ride on the
   * item stack).
   */
  setItemAbility: (request: SetItemAbilityRequest) => void;
  /**
   * Kill the player's own character (the chat's `/suicide`): they drop to
   * zero health at once, unmitigated by Defense, and the ordinary respawn
   * flow books their spawn. Announced like any death (entityDamaged with the
   * player as both source and target, then playerSpawnScheduled). Refused
   * silently for dead or unspawned players.
   */
  suicide: (request: SuicideRequest) => void;
  /**
   * Act out an emote (see `@/Emotes`): a wave, a bow, a dance… facing the
   * way the player looks. The world announces it to everyone in it as a
   * `playerEmoted`, the performer included. Dropped silently for the dead,
   * for players nobody can see (a spectator) and inside the emote cooldown
   * after the player's last one.
   */
  playEmote: (request: PlayEmoteRequest) => void;
  playerLeave: () => void;
  createCharacter: (request: CreateCharacterRequest) => void;
  updateCharacterAppearance: (request: UpdateCharacterAppearanceRequest) => void;
  deleteCharacter: (request: DeleteCharacterRequest) => void;
  queryMyCharacters: () => void;
  queryServerPlayerList: () => void;
  queryServerConfig: () => void;
  queryWorldPlayerList: (world: WorldId) => void;
  queryTerrain: (query: QueryTerrainRequest) => void;
  queryPlayer: (uid: string) => void;
  sendChatMessage: (request: SendChatMessageRequest) => void;
  /**
   * Whisper to one other player (the chat's `/msg`, `/r`): the server finds
   * them among the players in a world — by character name, any case, or
   * uid — and sends the whisper to every connection of both players as a
   * `privateMessage`, nobody else hearing it (the server's log records who
   * whispered to whom, never what). The acknowledgement names the
   * recipient, or refuses with a reason: the sender has not joined a world,
   * nobody by that name is playing, or the recipient is the sender.
   */
  sendPrivateMessage: (
    request: SendPrivateMessageRequest,
    ack: (response: SendPrivateMessageResponse) => void,
  ) => void;
  /**
   * Invite another player into one's party (see @/Parties), found among the
   * players in a world like a whisper's recipient — by character name, any
   * case, or uid. A player in no party forms one around themselves. The
   * player asked hears a `partyNotice` and finds the invitation in their
   * `partyUpdated` until they answer or it lapses; asking again renews it.
   * The acknowledgement names them, or refuses with a reason: the inviter
   * has not joined a world, nobody by that name is playing, they are
   * already in a party, the party is full (invitations count), or it is the
   * inviter themselves.
   */
  inviteToParty: (
    request: InviteToPartyRequest,
    ack: (response: InviteToPartyResponse) => void,
  ) => void;
  /**
   * Accept or decline an invitation (`party_id` names the party). Accepting
   * joins it — refused while in another party, or once the invitation has
   * lapsed or the party broken up; everyone in it hears `joined` and gets
   * the new `partyUpdated`.
   */
  answerPartyInvite: (
    request: AnswerPartyInviteRequest,
    ack: (response: PartyCommandResponse) => void,
  ) => void;
  /**
   * Leave the party. The lead passes to the next member to have joined; a
   * party left with one member and no invitation out breaks up.
   */
  leaveParty: (ack: (response: PartyCommandResponse) => void) => void;
  /** The party's leader removes a member. Refused to anyone else. */
  removeFromParty: (
    request: PartyMemberRequest,
    ack: (response: PartyCommandResponse) => void,
  ) => void;
  /** The party's leader hands the lead to another member. Refused to anyone else. */
  promotePartyLeader: (
    request: PartyMemberRequest,
    ack: (response: PartyCommandResponse) => void,
  ) => void;
  /**
   * Say something to the party alone (the chat's `/p`): to every connection
   * of every member as a `partyMessage`, whichever world they are in.
   * Refused outside a party, and in the lobby (a message is signed with the
   * character played).
   */
  sendPartyMessage: (
    request: SendPartyMessageRequest,
    ack: (response: PartyCommandResponse) => void,
  ) => void;
  /** Where the player stands with parties, answered with a `partyUpdated`. */
  queryParty: () => void;
  /**
   * Latency probe used by the chat's /ping command: the server invokes the
   * acknowledgement immediately, so the caller's elapsed time is the
   * round-trip latency.
   */
  chatPing: (ack: () => void) => void;
  /**
   * Admin command: set the time of day. `daylight_cycle` is the phase to set,
   * in [0, 1] (0 = sunrise, 0.25 = noon, 0.5 = sunset, 0.75 = midnight), and
   * `world` names the world to set it in — leaving it unset (undefined) sets
   * every world on the server. The clock keeps running from the new time.
   *
   * Refused (with a reason on the acknowledgement) for players that are not
   * listed in the server's admins table. The acknowledgement is part of the
   * signature so Socket.IO can time it out; the server tolerates a client that
   * omits it.
   */
  setTime: (
    daylight_cycle: number,
    world: WorldId | undefined,
    ack: (response: SetTimeResponse) => void,
  ) => void;
  /**
   * Admin command: switch a world's weather (`clear`, `cloudy`, `rain`) and
   * start a fresh spell of it. `world` names the world — leaving it unset
   * (undefined) targets every loaded world. Weather is live state, not
   * persisted, so only worlds with a running worker are affected, and a
   * world whose atmosphere can never have the condition (a cavern) is
   * skipped and reported in `unsupported_worlds`.
   *
   * Refused (with a reason on the acknowledgement) for players that are not
   * listed in the server's admins table; the server tolerates a client that
   * omits the acknowledgement.
   */
  setWeather: (
    weather: WeatherCondition,
    world: WorldId | undefined,
    ack: (response: SetWeatherResponse) => void,
  ) => void;
  /**
   * Admin command: switch a world's mob spawning setting (`standard` |
   * `peaceful` | `no-mobs`). `world` names the world —
   * leaving it unset (undefined) targets every world on the server. The
   * setting is written to the world's row (so it survives the world being
   * unloaded) and pushed into any running worker, where it applies on the
   * next tick; switching a world to `peaceful` also removes every monster
   * already in it (announced with `mobDespawned`, reason `despawned`), so
   * the world is immediately free of damage-dealing mobs while its animals
   * stay, and switching to `no-mobs` removes every mob, animals included.
   *
   * Refused (with a reason on the acknowledgement) for players that are not
   * listed in the server's admins table; the server tolerates a client that
   * omits the acknowledgement.
   */
  setMobSpawning: (
    mob_spawning: MobSpawningSetting,
    world: WorldId | undefined,
    ack: (response: SetMobSpawningResponse) => void,
  ) => void;
  /**
   * Admin command: switch what a killed player's inventory does in the named
   * world (or every world when `world` is undefined): 'keep_all',
   * 'drop_all' or 'keep_equipment'. Persisted to the world's row and pushed
   * into any running worker, where it decides the next death. Answered
   * through the acknowledgement — a refusal with a reason for players that
   * are not listed in the server's admins table.
   */
  setInventoryOnDeath: (
    inventory_on_death: InventoryOnDeathSetting,
    world: WorldId | undefined,
    ack: (response: SetInventoryOnDeathResponse) => void,
  ) => void;
  /**
   * Admin command: switch whether rifts to dungeons open in the named world
   * (or every world but the dungeons when `world` is undefined): 'enabled'
   * or 'disabled'. Persisted to the world's row and pushed into any running
   * worker; disabling closes the rifts standing open there. Answered
   * through the acknowledgement — a refusal with a reason for players that
   * are not listed in the server's admins table.
   */
  setDungeonPortals: (
    dungeon_portals: DungeonPortalsSetting,
    world: WorldId | undefined,
    ack: (response: SetDungeonPortalsResponse) => void,
  ) => void;
  /**
   * Admin command: switch whether players may change the blocks of the
   * named world (or every world when `world` is undefined): 'enabled' or
   * 'disabled' — no placing, breaking, tilling or sowing (a dungeon world
   * starts disabled). Persisted to the world's row and pushed into any
   * running worker, where it decides the next edit and announces itself on
   * the next timeSync. Answered through the acknowledgement — a refusal
   * with a reason for players that are not listed in the server's admins
   * table.
   */
  setBuilding: (
    building: BuildingSetting,
    world: WorldId | undefined,
    ack: (response: SetBuildingResponse) => void,
  ) => void;
  /**
   * Admin command: switch whether players may hurt each other in the named
   * world (or every world when `world` is undefined): 'enabled' or
   * 'disabled' — a player's strikes and damaging projectiles pass through
   * the other players. Persisted to the world's row and pushed into any
   * running worker, where it decides the next blow. Answered through the
   * acknowledgement — a refusal with a reason for players that are not
   * listed in the server's admins table.
   */
  setPvp: (
    pvp: PvpSetting,
    world: WorldId | undefined,
    ack: (response: SetPvpResponse) => void,
  ) => void;
  /**
   * Admin command: list every world stored on the server, with creation time
   * and a snapshot of live state (loaded? how many players?). Answered through
   * the acknowledgement — a refusal with a reason for players that are not
   * listed in the server's admins table.
   */
  queryWorlds: (ack: (response: QueryWorldsResponse) => void) => void;
  /**
   * Admin command: the server's latest performance report (each running
   * world's game loop over its last report window, and the main thread's).
   * Answered through the acknowledgement — a refusal with a reason for
   * players that are not listed in the server's admins table.
   */
  queryServerPerformance: (
    ack: (response: QueryServerPerformanceResponse) => void,
  ) => void;
  /**
   * Admin command: store a brand new world with the chosen id, name,
   * terrain generator (a world generator or a test world fixture) and
   * settings. Its clock starts now; no worker runs it until a player joins
   * it. Answered through the acknowledgement with the stored definition — a
   * refusal with a reason when the id is taken (or mid-deletion), the
   * generator is unknown, or the player is not listed in the server's
   * admins table.
   */
  createWorld: (
    request: CreateWorldRequest,
    ack: (response: CreateWorldResponse) => void,
  ) => void;
  /**
   * Admin command: permanently delete the named world — terrain and blocks
   * included — kicking any players currently in it back to the lobby (each
   * receives a `worldDeleted` event). Deleting the server's default world
   * re-creates it from scratch with the currently configured default terrain
   * generator, so the server always keeps a world for joins to land in.
   * Answered through the acknowledgement — a refusal with a reason for
   * players that are not listed in the server's admins table.
   */
  deleteWorld: (
    world: WorldId,
    ack: (response: DeleteWorldResponse) => void,
  ) => void;
  /**
   * Admin command: move the requesting player into the named world. The
   * server records a pending destination and answers through the
   * acknowledgement; the actual move happens when the client, prompted by
   * the `worldSwapped` event, leaves and rejoins. A world that does not
   * exist yet is refused unless `create` is set, in which case it is
   * created from scratch (default terrain generator, fresh clock) when the
   * swap lands. Refused (with a reason on the acknowledgement) for players
   * that are not listed in the server's admins table.
   */
  swapWorld: (
    world: WorldId,
    create: boolean | undefined,
    ack: (response: SwapWorldResponse) => void,
  ) => void;
  /**
   * Admin command: restore a player's health to full. `request.target`
   * names the player (character name or uid; omitted means the requester),
   * who may be in any world — the server runs the heal in the world they
   * are playing in and answers through the acknowledgement once the game
   * loop has applied it, so a refusal (dead, not spawned, not online) is
   * the real outcome and not a guess. Refused (with a reason on the
   * acknowledgement) for players that are not listed in the server's
   * admins table.
   */
  healPlayer: (
    request: HealPlayerRequest,
    ack: (response: HealPlayerResponse) => void,
  ) => void;
  /**
   * Admin command: put items into a player's inventory (target resolved
   * exactly like healPlayer's). Stacked Minecraft-style; the acknowledgement
   * reports how many landed and how many did not fit, and is a refusal when
   * nothing fit at all. Admins only, like healPlayer.
   */
  giveItem: (
    request: GiveItemRequest,
    ack: (response: GiveItemResponse) => void,
  ) => void;
  /**
   * Admin command (the chat's `/xp`): add experience to one of a player's
   * skill trees (target resolved exactly like healPlayer's). The
   * acknowledgement reports the tree's experience and level afterwards; the
   * player hears their new progress as a `skillsUpdated`. Admins only.
   */
  grantSkillExperience: (
    request: GrantSkillExperienceRequest,
    ack: (response: GrantSkillExperienceResponse) => void,
  ) => void;
  /**
   * Admin command (the chat's `/loadout`): max out every one of a player's
   * skill trees, every skill learned, and hand them one of each ability
   * weapon (every staff and the iron sword) with its abilities bound,
   * hotbar slots first (target resolved exactly like healPlayer's). The
   * acknowledgement lists the trees maxed, where each weapon landed and any
   * that did not fit; the player hears a `skillsUpdated` and an
   * `inventoryUpdated`. Admins only.
   */
  grantLoadout: (
    request: GrantLoadoutRequest,
    ack: (response: GrantLoadoutResponse) => void,
  ) => void;
  /**
   * Admin command (the chat's `/god`): make a player invulnerable — no
   * monster, spell or arrow takes any of their health — or mortal again
   * (`enabled`; omitted toggles). Remembered for the player across worlds
   * until turned off or the server restarts. Target resolved exactly like
   * healPlayer's; the acknowledgement says whether they are now in god
   * mode. Admins only.
   */
  setGodMode: (
    request: SetGodModeRequest,
    ack: (response: SetGodModeResponse) => void,
  ) => void;
  /**
   * Admin command (the chat's `/gamemode`): put a player in a game mode —
   * survival, spectator (no-clip flight, unseen by other players, ignored
   * by monsters, touching nothing) or map editor (an admin's: flying,
   * untouched, editing the map; refused for a target who is not an admin)
   * — see @/GameModes. Remembered for the player across worlds until
   * switched back or the server restarts. Target resolved exactly like
   * healPlayer's; the acknowledgement names the mode they are in now and
   * the one before. Admins only.
   */
  setGameMode: (
    request: SetGameModeRequest,
    ack: (response: SetGameModeResponse) => void,
  ) => void;
  /**
   * Admin command (the chat's `/rift`): tear a rift to a dungeon open right
   * beside a player (target resolved exactly like healPlayer's) — the named
   * dungeon, or one rolled like any rift's — whatever the world's dungeon
   * portal setting. The acknowledgement names the dungeon world the rift
   * leads to, or why it could not open. Admins only.
   */
  openDungeonPortal: (
    request: OpenDungeonPortalRequest,
    ack: (response: OpenDungeonPortalResponse) => void,
  ) => void;
  /**
   * The map editor's prefab tool (see @/Prefabs): set a pre-made structure
   * down whole where the requester aims — its ground layer in the anchor
   * cell, turned by quarter turns, a castle rolled from the seed — clearing
   * the cells it claims. Only for the requester, and only in a game mode
   * that edits the map; broadcast as one `mapEdited`. The acknowledgement
   * says how much was built, or why nothing was. Admins only.
   */
  placePrefab: (
    request: PlacePrefabRequest,
    ack: (response: PlacePrefabResponse) => void,
  ) => void;
  /**
   * The map editor's terrain brush (see @/MapEditor): one stroke raising,
   * lowering, flattening or smoothing the smooth ground round a point, the
   * ground cover on it moved along. Only for the requester, and only in a
   * game mode that edits the map; broadcast as one `mapEdited`. The
   * acknowledgement says how much ground moved, or why none did. Admins
   * only.
   */
  editTerrain: (
    request: EditTerrainRequest,
    ack: (response: EditTerrainResponse) => void,
  ) => void;
  /**
   * Admin command (the chat's `/announce`): send `request.message` to every
   * connected player — in a world or still in the lobby — as a
   * `serverMessage`, from the server rather than from the admin's character.
   * The acknowledgement reports how many players it reached, or is a refusal
   * with a reason for players that are not listed in the server's admins
   * table.
   */
  sendServerAnnouncement: (
    request: SendServerAnnouncementRequest,
    ack: (response: SendServerAnnouncementResponse) => void,
  ) => void;
}
