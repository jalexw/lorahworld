// LobbyRequests.ts
//
// The lobby's requests: the local player's characters (listing, creating,
// restyling, deleting) and what the server, its players and a world look
// like right now. Each is answered by its own event (`myCharacters`,
// `characterCreated`, `serverPlayerList`, `serverConfig`, …).

import type { WorldId } from "@lorahworld/common/WorldDefinition";
import type {
  CreateCharacterRequest,
  DeleteCharacterRequest,
  UpdateCharacterAppearanceRequest,
} from "@lorahworld/common/SocketEvents";
import { InventoryRequests } from "./InventoryRequests";

export abstract class LobbyRequests extends InventoryRequests {
  public queryPlayer(uid: string): void {
    this.io.emit("queryPlayer", uid);
  }

  public queryServerPlayerList(): void {
    this.io.emit("queryServerPlayerList");
  }

  public queryServerConfig(): void {
    this.io.emit("queryServerConfig");
  }

  public queryWorldPlayerList(world_id: WorldId): void {
    this.io.emit("queryWorldPlayerList", world_id);
  }

  public queryMyCharacters(): void {
    this.io.emit("queryMyCharacters");
  }

  public createCharacter(request: CreateCharacterRequest): void {
    this.io.emit("createCharacter", request);
  }

  public updateCharacterAppearance(request: UpdateCharacterAppearanceRequest): void {
    this.io.emit("updateCharacterAppearance", request);
  }

  public deleteCharacter(request: DeleteCharacterRequest): void {
    this.io.emit("deleteCharacter", request);
  }
}

export default LobbyRequests;
