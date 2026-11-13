// InMemoryGameServerStorage.ts
//
// The game server's storage (IGameServerStorage.ts) kept in memory: what a
// game played offline runs on, and gone when its page closes. It follows
// the same rules as the dedicated server's Postgres storage (see the stores
// under in-memory/).

import type { ICharacterStateStore } from "@/characters/ICharacterStateStore";
import type { ICharacterStore } from "@/characters/ICharacterStore";
import type {
  IGameServerAdminStore,
  IGameServerStorage,
  IWorldDungeonStore,
  IWorldStore,
} from "./IGameServerStorage";
import {
  createInMemoryCharacterStateStore,
  createInMemoryCharacterStore,
} from "./in-memory/in-memory-character-store";
import {
  createInMemoryStorageState,
  type IInMemoryStorageState,
} from "./in-memory/in-memory-state";
import {
  createInMemoryWorldDungeonStore,
  createInMemoryWorldStore,
} from "./in-memory/in-memory-world-store";
import type { IEnsureAdminExistsOpts } from "./world-storage-types";

export interface IInMemoryGameServerStorageOpts {
  /** The wall clock (ms) new worlds' time starts from; `Date.now` unless a test injects one. */
  now?: () => number;
  /** Mints character ids; `crypto.randomUUID` unless a test injects one. */
  createId?: () => string;
}

export class InMemoryGameServerStorage implements IGameServerStorage {
  public readonly worlds: IWorldStore;
  public readonly dungeons: IWorldDungeonStore;
  public readonly characters: ICharacterStore;
  public readonly characterStates: ICharacterStateStore;
  public readonly admins: IGameServerAdminStore;

  public constructor(opts: IInMemoryGameServerStorageOpts = {}) {
    const state: IInMemoryStorageState = createInMemoryStorageState({
      now: opts.now ?? Date.now,
      createId: opts.createId ?? ((): string => crypto.randomUUID()),
    });
    this.worlds = createInMemoryWorldStore(state);
    this.dungeons = createInMemoryWorldDungeonStore(state);
    this.characters = createInMemoryCharacterStore(state);
    this.characterStates = createInMemoryCharacterStateStore(state);
    this.admins = {
      isAdmin: async (uid: string): Promise<boolean> => state.adminUids.has(uid),
      list: async (): Promise<readonly string[]> => [...state.adminUids],
      ensureExists: async (opts: IEnsureAdminExistsOpts): Promise<void> => {
        state.adminUids.add(opts.uid);
      },
    };
  }
}

export default InMemoryGameServerStorage;
