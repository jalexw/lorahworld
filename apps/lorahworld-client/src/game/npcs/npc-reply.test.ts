import { afterEach, describe, expect, test } from "bun:test";
import type GameServerConnection from "@/lib/GameServerConnection";
import useNpcDialogStore from "@/stores/useNpcDialogStore";
import useNpcsStore from "@/stores/useNpcsStore";
import { chooseHighlightedNpcReply, chooseNpcReply, readNpcDialogView } from "./npc-reply";

/** A connection that records the replies sent. */
function recordingConnection(): { connection: GameServerConnection; sent: Array<{ choice: number; node_id: string }> } {
  const sent: Array<{ choice: number; node_id: string }> = [];
  const connection = {
    chooseDialogOption: (request: { choice: number; node_id: string }): void => {
      sent.push({ choice: request.choice, node_id: request.node_id });
    },
  } as unknown as GameServerConnection;
  return { connection, sent };
}

function talkToMaren(): void {
  useNpcsStore.setState({
    npcs: { maren: { npc_id: "maren", npc_type_id: "elder_maren" } as never },
  });
  useNpcDialogStore.getState().showNode({ npc_id: "maren", node_id: "greet", choices: [0, 2] });
}

afterEach(() => {
  useNpcDialogStore.getState().closeDialog();
  useNpcsStore.setState({ npcs: {} });
});

describe("the highlighted reply", () => {
  test("starts on the first reply of every node and moves round the list", () => {
    talkToMaren();
    expect(useNpcDialogStore.getState().highlighted).toBe(0);
    useNpcDialogStore.getState().moveHighlight(-1);
    expect(useNpcDialogStore.getState().highlighted).toBe(1);
    useNpcDialogStore.getState().moveHighlight(1);
    expect(useNpcDialogStore.getState().highlighted).toBe(0);
    useNpcDialogStore.getState().moveHighlight(1);
    talkToMaren();
    expect(useNpcDialogStore.getState().highlighted).toBe(0);
  });

  test("is what a gamepad's confirm sends", () => {
    talkToMaren();
    const { connection, sent } = recordingConnection();
    useNpcDialogStore.getState().moveHighlight(1);
    expect(readNpcDialogView()?.replies[1]?.choice).toBe(2);
    expect(chooseHighlightedNpcReply(connection, "player")).toBeTrue();
    expect(sent).toEqual([{ choice: 2, node_id: "greet" }]);
    // One reply at a time: the next waits for the server's answer
    expect(useNpcDialogStore.getState().awaiting_reply).toBeTrue();
    expect(chooseHighlightedNpcReply(connection, "player")).toBeFalse();
    expect(sent).toHaveLength(1);
  });
});

describe("chooseNpcReply", () => {
  test("a reply that ends the talk closes the panel at once", () => {
    talkToMaren();
    const { connection, sent } = recordingConnection();
    expect(chooseNpcReply(connection, "player", { choice: 0, ends: true })).toBeTrue();
    expect(sent).toHaveLength(1);
    expect(useNpcDialogStore.getState().open).toBeFalse();
  });

  test("sends nothing with no conversation shown", () => {
    const { connection, sent } = recordingConnection();
    expect(chooseNpcReply(connection, "player", { choice: 0, ends: false })).toBeFalse();
    expect(chooseHighlightedNpcReply(connection, "player")).toBeFalse();
    expect(sent).toEqual([]);
  });
});
