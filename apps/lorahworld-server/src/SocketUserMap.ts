// SocketUserMap.ts
//
// Tracks which world (and player) each connected socket belongs to, so the
// main thread can route a socket's inputs to the right world worker and scope
// teardown to the correct world.

import type { PlayerAppearanceDefinition } from "@lorahworld/common/player";

export interface ISocketAssociation {
  world_id: string;
  uid: string;
  // Character the socket joined its world with (id, name and appearance are
  // all set together).
  character_id?: string;
  character_name?: string;
  character_appearance?: PlayerAppearanceDefinition;
}

export class SocketUserMap {
  private socketAssociations: Map<string, ISocketAssociation>;

  public constructor() {
    this.socketAssociations = new Map();
  }

  public associate(socket_id: string, association: ISocketAssociation): void {
    this.socketAssociations.set(socket_id, association);
    return;
  }

  public getAssociation(socket_id: string): ISocketAssociation | undefined {
    return this.socketAssociations.get(socket_id);
  }

  public getAssociatedUser(socket_id: string): string {
    const association = this.socketAssociations.get(socket_id);
    if (association && typeof association.uid === "string") {
      return association.uid;
    }
    throw new Error("Failed to load user associated with given socket ID!");
  }

  /**
   * Every socket association, as [socket_id, association] pairs. Safe to
   * remove entries from while iterating (Map iteration semantics).
   */
  public entries(): IterableIterator<[string, ISocketAssociation]> {
    return this.socketAssociations.entries();
  }

  /** Remove and return a socket's association (if any). */
  public remove(socket_id: string): ISocketAssociation | undefined {
    const association = this.socketAssociations.get(socket_id);
    this.socketAssociations.delete(socket_id);
    return association;
  }
}

export default SocketUserMap;
