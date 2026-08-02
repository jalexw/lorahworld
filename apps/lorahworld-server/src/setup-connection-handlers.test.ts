import { describe, expect, test } from "bun:test";
import setupConnectionHandlers from "./setup-connection-handlers";
import type { LorahworldServer } from "@/lorahworld-server";
import type { WorldManager } from "@/world/WorldManager";
import type { JoinGameRequest } from "@lorahworld/common/JoinGameRequest";
import type { Character } from "@lorahworld/common/player";
import type { ICharacterStore } from "@/characters/ICharacterStore";
import { CharacterNameTakenError } from "@/db/queries/characters/createCharacter";

const flush = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 0));

const AUTHED_UID = "22222222-2222-2222-2222-222222222222";
const OTHER_UID = "33333333-3333-3333-3333-333333333333";
const CHARACTER_ID = "44444444-4444-4444-4444-444444444444";

const joinRequest = (uid: string): JoinGameRequest => ({
  type: "join",
  uid,
  character_id: CHARACTER_ID,
});

function characterFor(owner_uid: string, name: string = "player_one"): Character {
  return {
    character_id: CHARACTER_ID,
    owner_uid,
    name,
    appearance: {},
  };
}

/** In-memory ICharacterStore fake seeded with a fixed character list. */
function fakeCharacterStore(seed: readonly Character[] = []): ICharacterStore & {
  characters: Character[];
} {
  const characters: Character[] = [...seed];
  return {
    characters,
    listForUser: (owner_uid: string): Promise<readonly Character[]> =>
      Promise.resolve(characters.filter((c) => c.owner_uid === owner_uid)),
    get: (character_id: string): Promise<Character | null> =>
      Promise.resolve(
        characters.find((c) => c.character_id === character_id) ?? null,
      ),
    create: (input): Promise<Character> => {
      if (characters.some((c) => c.name === input.name)) {
        return Promise.reject(new CharacterNameTakenError(input.name));
      }
      const character: Character = {
        character_id: crypto.randomUUID(),
        owner_uid: input.owner_uid,
        name: input.name,
        appearance: input.appearance,
      };
      characters.push(character);
      return Promise.resolve(character);
    },
    updateAppearance: (input): Promise<Character | null> => {
      const character = characters.find(
        (c) =>
          c.character_id === input.character_id &&
          c.owner_uid === input.owner_uid,
      );
      if (!character) {
        return Promise.resolve(null);
      }
      character.appearance = input.appearance;
      return Promise.resolve(character);
    },
  };
}

interface FakeSocket {
  id: string;
  data: { uid?: string };
  handlers: Map<string, (arg: unknown) => void>;
  emitted: { event: string; payload: unknown }[];
  on(event: string, handler: (arg: unknown) => void): void;
  emit(event: string, payload: unknown): void;
}

function fakeSocket(authedUid: string | undefined): FakeSocket {
  return {
    id: "socket-1",
    data: { uid: authedUid },
    handlers: new Map(),
    emitted: [],
    on(event, handler) {
      this.handlers.set(event, handler);
    },
    emit(event, payload) {
      this.emitted.push({ event, payload });
    },
  };
}

/** Wire up handlers and return the per-socket event triggers + a join spy. */
function setup(
  authedUid: string | undefined,
  store: ICharacterStore = fakeCharacterStore([characterFor(AUTHED_UID)]),
): {
  socket: FakeSocket;
  joinCalls: JoinGameRequest[];
  trigger: (event: string, arg?: unknown) => void;
} {
  const joinCalls: JoinGameRequest[] = [];
  const worlds = {
    join: (_socket: unknown, req: JoinGameRequest): Promise<void> => {
      joinCalls.push(req);
      return Promise.resolve();
    },
  } as unknown as WorldManager;

  let connectionHandler: ((socket: unknown) => void) | undefined;
  const server = {
    on: (event: string, handler: (socket: unknown) => void): void => {
      if (event === "connection") {
        connectionHandler = handler;
      }
    },
  } as unknown as LorahworldServer;

  setupConnectionHandlers(server, worlds, store);
  if (!connectionHandler) {
    throw new Error("connection handler was not registered");
  }

  const socket = fakeSocket(authedUid);
  connectionHandler(socket);

  return {
    socket,
    joinCalls,
    trigger: (event, arg) => {
      const handler = socket.handlers.get(event);
      if (!handler) {
        throw new Error(`'${event}' handler was not registered`);
      }
      handler(arg);
    },
  };
}

describe("setupConnectionHandlers playerJoin uid enforcement", () => {
  test("joins when the requested uid matches the authenticated uid", async () => {
    const { socket, joinCalls, trigger } = setup(AUTHED_UID);
    trigger("playerJoin", joinRequest(AUTHED_UID));
    await flush();
    expect(joinCalls).toHaveLength(1);
    expect(joinCalls[0]!.uid).toBe(AUTHED_UID);
    expect(joinCalls[0]!.character_id).toBe(CHARACTER_ID);
    expect(socket.emitted.find((e) => e.event === "joinRejected")).toBeUndefined();
  });

  test("rejects when the requested uid does not match the authenticated uid", async () => {
    const { socket, joinCalls, trigger } = setup(AUTHED_UID);
    trigger("playerJoin", joinRequest(OTHER_UID));
    await flush();
    expect(joinCalls).toHaveLength(0);
    const rejection = socket.emitted.find((e) => e.event === "joinRejected");
    expect(rejection).toBeDefined();
  });

  test("rejects when the socket has no authenticated uid", async () => {
    const { joinCalls, socket, trigger } = setup(undefined);
    trigger("playerJoin", joinRequest(AUTHED_UID));
    await flush();
    expect(joinCalls).toHaveLength(0);
    expect(socket.emitted.find((e) => e.event === "joinRejected")).toBeDefined();
  });
});

describe("setupConnectionHandlers character management", () => {
  test("queryMyCharacters responds with the authenticated user's characters", async () => {
    const { socket, trigger } = setup(AUTHED_UID);
    trigger("queryMyCharacters");
    await flush();
    const response = socket.emitted.find((e) => e.event === "myCharacters");
    expect(response).toBeDefined();
    const payload = response!.payload as { characters: readonly Character[] };
    expect(payload.characters).toHaveLength(1);
    expect(payload.characters[0]!.owner_uid).toBe(AUTHED_UID);
  });

  test("createCharacter creates and acknowledges a new character", async () => {
    const store = fakeCharacterStore();
    const { socket, trigger } = setup(AUTHED_UID, store);
    trigger("createCharacter", { type: "createCharacter", name: "my_hero" });
    await flush();
    const response = socket.emitted.find((e) => e.event === "characterCreated");
    expect(response).toBeDefined();
    const payload = response!.payload as { character: Character };
    expect(payload.character.name).toBe("my_hero");
    expect(payload.character.owner_uid).toBe(AUTHED_UID);
    expect(store.characters).toHaveLength(1);
  });

  test("createCharacter rejects a duplicate character name", async () => {
    const store = fakeCharacterStore([characterFor(OTHER_UID, "taken_name")]);
    const { socket, trigger } = setup(AUTHED_UID, store);
    trigger("createCharacter", { type: "createCharacter", name: "taken_name" });
    await flush();
    const rejection = socket.emitted.find(
      (e) => e.event === "characterActionRejected",
    );
    expect(rejection).toBeDefined();
    expect(socket.emitted.find((e) => e.event === "characterCreated")).toBeUndefined();
  });

  test("updateCharacterAppearance updates a character owned by the user", async () => {
    const store = fakeCharacterStore([characterFor(AUTHED_UID)]);
    const { socket, trigger } = setup(AUTHED_UID, store);
    trigger("updateCharacterAppearance", {
      type: "updateCharacterAppearance",
      character_id: CHARACTER_ID,
      appearance: { shirtColor: "#00ff00" },
    });
    await flush();
    const response = socket.emitted.find((e) => e.event === "characterUpdated");
    expect(response).toBeDefined();
    const payload = response!.payload as { character: Character };
    expect(payload.character.appearance.shirtColor).toBe("#00ff00");
  });

  test("updateCharacterAppearance rejects a character owned by someone else", async () => {
    const store = fakeCharacterStore([characterFor(OTHER_UID)]);
    const { socket, trigger } = setup(AUTHED_UID, store);
    trigger("updateCharacterAppearance", {
      type: "updateCharacterAppearance",
      character_id: CHARACTER_ID,
      appearance: { shirtColor: "#00ff00" },
    });
    await flush();
    const rejection = socket.emitted.find(
      (e) => e.event === "characterActionRejected",
    );
    expect(rejection).toBeDefined();
    expect(socket.emitted.find((e) => e.event === "characterUpdated")).toBeUndefined();
  });
});
