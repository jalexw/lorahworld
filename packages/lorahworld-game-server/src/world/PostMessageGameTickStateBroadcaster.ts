// PostMessageGameTickStateBroadcaster.ts
//
// The IGameTickStateBroadcaster used inside a world worker. The worker has no
// access to Socket.IO, so instead of emitting directly, each event is posted to
// the main thread, which relays it to the world's room (see WorldHandle). The
// payloads are exactly what the main thread passes to `emit`.

import type { IGameTickStateBroadcaster, TBroadcastAudience } from "@/game-loop";
import type {
  AnnouncePlayerJoinedServerEvent,
  AnnouncePlayerSpawnedEvent,
  AnnouncePlayerSpawnScheduledEvent,
  WorldTimeSyncEvent,
  AnnounceWorldPlayerListEvent,
  AnnouncePlayerJoinedWorldEvent,
  AnnounceMobStateEvent,
  AnnounceMobDespawnedEvent,
  AnnounceEntitiesOutOfRangeEvent,
  AnnounceProjectileSpawnedEvent,
  AnnounceProjectileRemovedEvent,
  AnnounceEntityDamagedEvent,
  AnnounceEntityHealedEvent,
  AnnounceSpellEffectPlayedEvent,
  AnnounceBlockPlacedEvent,
  AnnounceBlockBrokenEvent,
  AnnounceBlockUpdatedEvent,
  AnnounceBlockBreakingStartedEvent,
  AnnounceBlockBreakingStoppedEvent,
  AnnounceInventoryUpdatedEvent,
  AnnouncePlayerEquipmentUpdatedEvent,
  AnnouncePlayerHeldItemUpdatedEvent,
  AnnouncePlayerEmotedEvent,
  AnnounceSkillsUpdatedEvent,
  AnnounceDroppedItemUpdatedEvent,
  AnnounceDroppedItemRemovedEvent,
  AnnounceServerMessageEvent,
  AnnounceDungeonStatusEvent,
  AnnounceTutorialStatusEvent,
  AnnounceNpcsInWorldEvent,
  AnnounceNpcDialogEvent,
  AnnounceSpawnPointUpdatedEvent,
  AnnounceQuestLogEvent,
  AnnounceFishingLineUpdatedEvent,
  AnnounceMapEditedEvent,
} from "@lorahworld/common/SocketEvents";
import {
  packMapEditedEvent,
  packedMapEditedEventTransferables,
} from "@lorahworld/common/SocketEvents";
import type {
  PlayerMovementEvent,
  PlayerStateUpdatedEvent,
} from "@lorahworld/common/player";
import {
  packTerrainPayload,
  packedTerrainPayloadTransferables,
  type OnLoadTerrainEvent,
} from "@lorahworld/common/Terrain";
import type { TWorldBroadcastMessage } from "./world-messages";
import { countPerfEvent } from "@lorahworld/common/Perf";

/** Where a message for an audience goes: one player's room, several players' rooms, or the world (neither). */
function routeTo(audience: TBroadcastAudience | undefined): Pick<TWorldBroadcastMessage, "to_uid" | "to_uids"> {
  if (audience === undefined) {
    return {};
  }
  return typeof audience === "string" ? { to_uid: audience } : { to_uids: audience };
}

/** Sends a message (and the buffers it hands over) to whoever runs the world. */
export type TPostWorldBroadcast = (
  message: TWorldBroadcastMessage,
  transfer?: ArrayBuffer[],
) => void;

class PostMessageGameTickStateBroadcaster implements IGameTickStateBroadcaster {
  private readonly postBroadcast: TPostWorldBroadcast;

  /**
   * @param postBroadcast Where the messages go: a worker thread's global
   * `postMessage` (to its parent thread), or an in-process world's port.
   */
  public constructor(postBroadcast: TPostWorldBroadcast) {
    this.postBroadcast = postBroadcast;
  }

  private post(message: TWorldBroadcastMessage, transfer?: ArrayBuffer[]): void {
    countPerfEvent("broadcast.messages");
    this.postBroadcast(message, transfer);
  }

  public timeSync(e: WorldTimeSyncEvent): void {
    this.post({ type: "broadcast", event: "timeSync", payload: e });
  }

  public playerJoinedWorld(e: AnnouncePlayerJoinedWorldEvent): void {
    this.post({
      type: "broadcast",
      event: "playerJoinedWorld",
      payload: e
    });
  }

  public playerMoved(e: PlayerMovementEvent, audience?: TBroadcastAudience): void {
    this.post({ type: "broadcast", event: "playerMoved", payload: e, ...routeTo(audience) });
  }

  public playerLeft(uid: string, server_tick: number): void {
    this.post({
      type: "broadcast",
      event: "playerLeft",
      payload: { type: "playerLeft", server_tick, uid },
    });
  }

  public worldPlayerList(e: AnnounceWorldPlayerListEvent): void {
    this.post({ type: "broadcast", event: "worldPlayerList", payload: e });
    return;
  }

  public playerSpawned(e: AnnouncePlayerSpawnedEvent, to_uid?: string): void {
    this.post({ type: "broadcast", event: "playerSpawned", payload: e, to_uid });
    return;
  }

  public playerSpawnScheduled(e: AnnouncePlayerSpawnScheduledEvent, to_uid?: string): void {
    this.post({ type: "broadcast", event: "playerSpawnScheduled", payload: e, to_uid });
    return;
  }

  public playerStateUpdated(e: PlayerStateUpdatedEvent, audience?: TBroadcastAudience): void {
    this.post({ type: "broadcast", event: "playerStateUpdated", payload: e, ...routeTo(audience) });
    return;
  }

  public mobStateUpdated(e: AnnounceMobStateEvent, audience?: TBroadcastAudience): void {
    this.post({ type: "broadcast", event: "mobStateUpdated", payload: e, ...routeTo(audience) });
    return;
  }

  public mobDespawned(e: AnnounceMobDespawnedEvent): void {
    this.post({ type: "broadcast", event: "mobDespawned", payload: e });
    return;
  }

  public entitiesOutOfRange(e: AnnounceEntitiesOutOfRangeEvent, to_uid: string): void {
    this.post({ type: "broadcast", event: "entitiesOutOfRange", payload: e, to_uid });
    return;
  }

  public projectileSpawned(e: AnnounceProjectileSpawnedEvent): void {
    this.post({ type: "broadcast", event: "projectileSpawned", payload: e });
    return;
  }

  public projectileRemoved(e: AnnounceProjectileRemovedEvent): void {
    this.post({ type: "broadcast", event: "projectileRemoved", payload: e });
    return;
  }

  public entityDamaged(e: AnnounceEntityDamagedEvent): void {
    this.post({ type: "broadcast", event: "entityDamaged", payload: e });
    return;
  }

  public entityHealed(e: AnnounceEntityHealedEvent): void {
    this.post({ type: "broadcast", event: "entityHealed", payload: e });
    return;
  }

  public spellEffectPlayed(e: AnnounceSpellEffectPlayedEvent): void {
    this.post({ type: "broadcast", event: "spellEffectPlayed", payload: e });
    return;
  }

  public blockPlaced(e: AnnounceBlockPlacedEvent): void {
    this.post({ type: "broadcast", event: "blockPlaced", payload: e });
    return;
  }

  public blockBroken(e: AnnounceBlockBrokenEvent): void {
    this.post({ type: "broadcast", event: "blockBroken", payload: e });
    return;
  }

  public blockUpdated(e: AnnounceBlockUpdatedEvent): void {
    this.post({ type: "broadcast", event: "blockUpdated", payload: e });
    return;
  }

  public blockBreakingStarted(e: AnnounceBlockBreakingStartedEvent): void {
    this.post({ type: "broadcast", event: "blockBreakingStarted", payload: e });
    return;
  }

  public mapEdited(e: AnnounceMapEditedEvent): void {
    // Packed here like a terrain payload: a castle's blocks cross over as
    // transferred buffers and go out as binary attachments
    const payload = packMapEditedEvent(e);
    this.post(
      { type: "broadcast", event: "mapEdited", payload },
      packedMapEditedEventTransferables(payload),
    );
  }

  public blockBreakingStopped(e: AnnounceBlockBreakingStoppedEvent): void {
    this.post({ type: "broadcast", event: "blockBreakingStopped", payload: e });
    return;
  }

  public inventoryUpdated(e: AnnounceInventoryUpdatedEvent, to_uid: string): void {
    this.post({ type: "broadcast", event: "inventoryUpdated", payload: e, to_uid });
    return;
  }

  public playerHeldItemUpdated(
    e: AnnouncePlayerHeldItemUpdatedEvent,
    to_uid?: string,
  ): void {
    this.post({ type: "broadcast", event: "playerHeldItemUpdated", payload: e, to_uid });
  }

  public playerEquipmentUpdated(
    e: AnnouncePlayerEquipmentUpdatedEvent,
    to_uid?: string,
  ): void {
    this.post({ type: "broadcast", event: "playerEquipmentUpdated", payload: e, to_uid });
    return;
  }

  public playerEmoted(e: AnnouncePlayerEmotedEvent): void {
    this.post({ type: "broadcast", event: "playerEmoted", payload: e });
    return;
  }

  public skillsUpdated(e: AnnounceSkillsUpdatedEvent, to_uid: string): void {
    this.post({ type: "broadcast", event: "skillsUpdated", payload: e, to_uid });
    return;
  }

  public droppedItemUpdated(
    e: AnnounceDroppedItemUpdatedEvent,
    to_uid?: string,
  ): void {
    this.post({ type: "broadcast", event: "droppedItemUpdated", payload: e, to_uid });
    return;
  }

  public droppedItemRemoved(e: AnnounceDroppedItemRemovedEvent): void {
    this.post({ type: "broadcast", event: "droppedItemRemoved", payload: e });
    return;
  }

  public terrainLoaded(e: OnLoadTerrainEvent, to_uid?: string): void {
    // Packed here so the main thread only relays it: the bulk moves over
    // as transferred buffers (no copy) and goes out as binary attachments
    // (no JSON encoding)
    const payload = packTerrainPayload(e);
    this.post(
      { type: "broadcast", event: "terrainLoaded", payload, to_uid },
      packedTerrainPayloadTransferables(payload),
    );
  }

  public serverMessage(e: AnnounceServerMessageEvent, to_uid?: string): void {
    this.post({ type: "broadcast", event: "serverMessage", payload: e, to_uid });
    return;
  }

  public dungeonStatus(e: AnnounceDungeonStatusEvent, to_uid?: string): void {
    this.post({ type: "broadcast", event: "dungeonStatus", payload: e, to_uid });
    return;
  }

  public tutorialStatus(e: AnnounceTutorialStatusEvent, to_uid: string): void {
    this.post({ type: "broadcast", event: "tutorialStatus", payload: e, to_uid });
    return;
  }

  public npcsInWorld(e: AnnounceNpcsInWorldEvent, to_uid: string): void {
    this.post({ type: "broadcast", event: "npcsInWorld", payload: e, to_uid });
    return;
  }

  public spawnPointUpdated(e: AnnounceSpawnPointUpdatedEvent, to_uid: string): void {
    this.post({ type: "broadcast", event: "spawnPointUpdated", payload: e, to_uid });
  }

  public questLog(e: AnnounceQuestLogEvent, to_uid: string): void {
    this.post({ type: "broadcast", event: "questLog", payload: e, to_uid });
  }

  public fishingLineUpdated(e: AnnounceFishingLineUpdatedEvent, to_uid?: string): void {
    this.post({ type: "broadcast", event: "fishingLineUpdated", payload: e, to_uid });
  }

  public npcDialog(e: AnnounceNpcDialogEvent, to_uid: string): void {
    this.post({ type: "broadcast", event: "npcDialog", payload: e, to_uid });
    return;
  }
}

export {
  PostMessageGameTickStateBroadcaster,
  PostMessageGameTickStateBroadcaster as default,
};
