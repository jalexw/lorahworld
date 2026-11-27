import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { EMOTE_COOLDOWN_SECONDS } from "@lorahworld/common/Emotes";
import type { PlayEmoteRequest } from "@lorahworld/common/SocketEvents";
import type GameServerConnection from "@/lib/GameServerConnection";
import useJoinedWorldStore from "@/stores/useJoinedWorldStore";
import useCameraOrientationStore from "@/stores/useCameraOrientationStore";
import { clearWorldScopedStores } from "@/game/world-session/clear-world-scoped-stores";
import {
  decideEmoteAttempt,
  EMOTE_REFUSALS,
  forgetLastLocalEmote,
  sendLocalEmote,
  type IEmoteAttemptState,
} from "./send-emote";

const READY: IEmoteAttemptState = {
  in_world: true,
  dead: false,
  visible: true,
  last_sent_at_ms: null,
  now_ms: 10_000,
};

describe("decideEmoteAttempt", () => {
  test("a living, seen player in a world may emote", () => {
    expect(decideEmoteAttempt(READY)).toBeNull();
  });

  test("not from the lobby, nor dead, nor unseen", () => {
    expect(decideEmoteAttempt({ ...READY, in_world: false })).toBe("not_in_world");
    expect(decideEmoteAttempt({ ...READY, dead: true })).toBe("dead");
    expect(decideEmoteAttempt({ ...READY, visible: false })).toBe("unseen");
  });

  test("the next emote waits out the server's cooldown", () => {
    const cooldown_ms: number = EMOTE_COOLDOWN_SECONDS * 1000;
    expect(decideEmoteAttempt({ ...READY, last_sent_at_ms: READY.now_ms - cooldown_ms + 1 })).toBe(
      "cooldown",
    );
    expect(decideEmoteAttempt({ ...READY, last_sent_at_ms: READY.now_ms - cooldown_ms })).toBeNull();
  });
});

describe("sendLocalEmote", () => {
  const UID = "11111111-1111-4111-8111-111111111111";

  function fakeConnection(): { connection: GameServerConnection; sent: PlayEmoteRequest[] } {
    const sent: PlayEmoteRequest[] = [];
    const connection = {
      playEmote: (request: PlayEmoteRequest): void => {
        sent.push(request);
      },
    } as unknown as GameServerConnection;
    return { connection, sent };
  }

  // The last emote sent is the module's: start and leave each test without one
  beforeEach(() => {
    forgetLastLocalEmote();
  });
  afterEach(() => {
    useJoinedWorldStore.getState().clearJoinedWorld();
    useCameraOrientationStore.getState().reset();
    forgetLastLocalEmote();
  });

  test("sends the emote facing where the camera looks", () => {
    useJoinedWorldStore.getState().setJoinedWorld("lorahworld");
    useCameraOrientationStore.setState({ yaw: -2.25 });
    const { connection, sent } = fakeConnection();

    expect(sendLocalEmote(connection, UID, "wave")).toBeNull();

    expect(sent).toHaveLength(1);
    expect(sent[0]).toMatchObject({ type: "playEmote", uid: UID, emote_id: "wave", facing_yaw: -2.25 });
  });

  test("holds the next one back for the cooldown — but not into a new world", () => {
    useJoinedWorldStore.getState().setJoinedWorld("lorahworld");
    const { connection, sent } = fakeConnection();
    expect(sendLocalEmote(connection, UID, "wave")).toBeNull();
    expect(sendLocalEmote(connection, UID, "bow")).toBe(EMOTE_REFUSALS.cooldown);

    // Swapping worlds: the next world keeps no record of the last emote
    clearWorldScopedStores();
    useJoinedWorldStore.getState().setJoinedWorld("lorahworld");
    expect(sendLocalEmote(connection, UID, "bow")).toBeNull();
    expect(sent.map((request) => request.emote_id)).toEqual(["wave", "bow"]);
  });

  test("sends nothing, and says why, when the emote would be dropped", () => {
    const { connection, sent } = fakeConnection();
    expect(sendLocalEmote(connection, UID, "wave")).toBe(EMOTE_REFUSALS.not_in_world);
    expect(sent).toEqual([]);
  });
});
