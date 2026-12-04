// registry.ts
//
// Every client event the server listens for → the module that handles it.
// The record is typed against ClientToServerEvents, so a new wire event
// without an entry here (or a listener with the wrong signature) fails to
// compile. Adding an event is: write its handler module, add it below.

import type { TSocketEventHandlerRegistry } from "./SocketEventHandler";
// Connection and lobby
import queryServerConfig from "./server-info/queryServerConfig";
import queryServerPlayerList from "./server-info/queryServerPlayerList";
import playerJoin from "./session/playerJoin";
import playerLeave from "./session/playerLeave";
// Characters (need the database, so decided on the main thread)
import queryMyCharacters from "./characters/queryMyCharacters";
import createCharacter from "./characters/createCharacter";
import updateCharacterAppearance from "./characters/updateCharacterAppearance";
import deleteCharacter from "./characters/deleteCharacter";
// Gameplay inputs, forwarded into the socket's world
import playerMove from "./world-inputs/playerMove";
import meleeAttack from "./world-inputs/meleeAttack";
import castSpell from "./world-inputs/castSpell";
import placeBlock from "./world-inputs/placeBlock";
import startBreakingBlock from "./world-inputs/startBreakingBlock";
import stopBreakingBlock from "./world-inputs/stopBreakingBlock";
import tillSoil from "./world-inputs/tillSoil";
import plantSeed from "./world-inputs/plantSeed";
import harvestBlock from "./world-inputs/harvestBlock";
import chestTransfer from "./world-inputs/chestTransfer";
import moveInventoryItem from "./world-inputs/moveInventoryItem";
import dropInventoryItem from "./world-inputs/dropInventoryItem";
import consumeInventoryItem from "./world-inputs/consumeInventoryItem";
import craftItem from "./world-inputs/craftItem";
import talkToNpc from "./world-inputs/talkToNpc";
import shearMob from "./world-inputs/shearMob";
import castFishingLine from "./world-inputs/castFishingLine";
import reelFishingLine from "./world-inputs/reelFishingLine";
import sleepInBed from "./world-inputs/sleepInBed";
import dyeItem from "./world-inputs/dyeItem";
import chooseDialogOption from "./world-inputs/chooseDialogOption";
import equipItem from "./world-inputs/equipItem";
import unequipItem from "./world-inputs/unequipItem";
import selectHeldItem from "./world-inputs/selectHeldItem";
import suicide from "./world-inputs/suicide";
import playEmote from "./world-inputs/playEmote";
import startDrawingBow from "./world-inputs/startDrawingBow";
import releaseBow from "./world-inputs/releaseBow";
import spendSkillPoint from "./world-inputs/spendSkillPoint";
import resetSkillTree from "./world-inputs/resetSkillTree";
import setItemAbility from "./world-inputs/setItemAbility";
import queryTerrain from "./world-inputs/queryTerrain";
// Chat
import sendChatMessage from "./chat/sendChatMessage";
import chatPing from "./chat/chatPing";
import sendPrivateMessage from "./chat/sendPrivateMessage";
// Parties (kept on the main thread: they span worlds)
import inviteToParty from "./party/inviteToParty";
import answerPartyInvite from "./party/answerPartyInvite";
import leaveParty from "./party/leaveParty";
import removeFromParty from "./party/removeFromParty";
import promotePartyLeader from "./party/promotePartyLeader";
import sendPartyMessage from "./party/sendPartyMessage";
import queryParty from "./party/queryParty";
// Acknowledged admin commands
import setTime from "./admin/setTime";
import setWeather from "./admin/setWeather";
import setMobSpawning from "./admin/setMobSpawning";
import setInventoryOnDeath from "./admin/setInventoryOnDeath";
import setBuilding from "./admin/setBuilding";
import setPvp from "./admin/setPvp";
import setDungeonPortals from "./admin/setDungeonPortals";
import openDungeonPortal from "./admin/openDungeonPortal";
import placePrefab from "./admin/placePrefab";
import editTerrain from "./admin/editTerrain";
import queryWorlds from "./admin/queryWorlds";
import queryServerPerformance from "./admin/queryServerPerformance";
import createWorld from "./admin/createWorld";
import deleteWorld from "./admin/deleteWorld";
import swapWorld from "./admin/swapWorld";
import healPlayer from "./admin/healPlayer";
import giveItem from "./admin/giveItem";
import grantSkillExperience from "./admin/grantSkillExperience";
import grantLoadout from "./admin/grantLoadout";
import setGodMode from "./admin/setGodMode";
import setGameMode from "./admin/setGameMode";
import sendServerAnnouncement from "./admin/sendServerAnnouncement";

export const SOCKET_EVENT_HANDLERS: TSocketEventHandlerRegistry = {
  queryServerConfig,
  queryServerPlayerList,
  playerJoin,
  playerLeave,
  queryMyCharacters,
  createCharacter,
  updateCharacterAppearance,
  deleteCharacter,
  playerMove,
  meleeAttack,
  castSpell,
  placeBlock,
  startBreakingBlock,
  stopBreakingBlock,
  tillSoil,
  plantSeed,
  harvestBlock,
  chestTransfer,
  moveInventoryItem,
  dropInventoryItem,
  consumeInventoryItem,
  craftItem,
  talkToNpc,
  shearMob,
  castFishingLine,
  reelFishingLine,
  sleepInBed,
  dyeItem,
  chooseDialogOption,
  equipItem,
  unequipItem,
  selectHeldItem,
  suicide,
  playEmote,
  startDrawingBow,
  releaseBow,
  spendSkillPoint,
  resetSkillTree,
  setItemAbility,
  queryTerrain,
  sendChatMessage,
  sendPrivateMessage,
  chatPing,
  inviteToParty,
  answerPartyInvite,
  leaveParty,
  removeFromParty,
  promotePartyLeader,
  sendPartyMessage,
  queryParty,
  setTime,
  setWeather,
  setMobSpawning,
  setInventoryOnDeath,
  setBuilding,
  setPvp,
  setDungeonPortals,
  openDungeonPortal,
  placePrefab,
  editTerrain,
  queryWorlds,
  queryServerPerformance,
  createWorld,
  deleteWorld,
  swapWorld,
  healPlayer,
  giveItem,
  grantSkillExperience,
  grantLoadout,
  setGodMode,
  setGameMode,
  sendServerAnnouncement,
};

export default SOCKET_EVENT_HANDLERS;
