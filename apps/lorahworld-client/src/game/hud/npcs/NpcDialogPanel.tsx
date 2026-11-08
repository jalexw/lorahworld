"use client";

import { useCallback, useEffect, useMemo, type ReactNode } from "react";
import { Button } from "@schemavaults/ui";
import { X } from "lucide-react";
import { getNpcTypeDefinition } from "@lorahworld/common/Npcs";
import CharacterHeadshot from "@/components/character-headshot";
import useActiveUserUid from "@/hooks/useActiveUserUid";
import useSelectedCharacterStore from "@/hooks/useSelectedCharacterStore";
import useGameServerConnectionRef from "@/game/hooks/useGameServerConnectionRef";
import useNpcDialogStore from "@/stores/useNpcDialogStore";
import useNpcsStore from "@/stores/useNpcsStore";
import useTouchControlsStore from "@/stores/useTouchControlsStore";
import { requestGamePointerLock } from "@/game/controls/game-canvas-pointer-lock";
import {
  describeNpcDialog,
  replyForKey,
  type INpcDialogReplyView,
} from "@/game/npcs/npc-dialog-view";

/**
 * A conversation with an NPC, along the bottom of the screen: their
 * portrait, name and title, what they say, and the replies the server
 * offers — clicked (tapped), or picked with their number keys. A reply is
 * a `chooseDialogOption`; the server answers with the next node, which
 * replaces this one, or ends the talk. A reply that ends it closes the
 * panel at once and hands the mouse back to looking around. Escape (or the
 * close button) walks away mid-talk. One of the menu dialogs
 * (`menu-dialogs.ts`): the game's controls pause while it is open.
 */
export function NpcDialogPanel(): ReactNode {
  const uid: string = useActiveUserUid();
  const connectionRef = useGameServerConnectionRef();
  const shown = useNpcDialogStore((state) => state.shown);
  const awaiting: boolean = useNpcDialogStore((state) => state.awaiting_reply);
  const npc = useNpcsStore((state) => (shown ? state.npcs[shown.npc_id] : undefined));
  const playerName = useSelectedCharacterStore((state) => state.character?.name ?? null);
  const touch: boolean = useTouchControlsStore((state) => state.enabled);

  const view = useMemo(
    () => (shown && npc ? describeNpcDialog(shown, npc.npc_type_id, playerName) : null),
    [shown, npc, playerName],
  );

  const choose = useCallback(
    (reply: INpcDialogReplyView): void => {
      const dialog = useNpcDialogStore.getState();
      if (!dialog.shown || dialog.awaiting_reply) {
        return;
      }
      connectionRef.current?.chooseDialogOption({
        type: "chooseDialogOption",
        uid,
        npc_id: dialog.shown.npc_id,
        node_id: dialog.shown.node_id,
        choice: reply.choice,
        timestamp: Date.now(),
      });
      if (reply.ends) {
        dialog.closeDialog();
        requestGamePointerLock();
      } else {
        dialog.markAwaitingReply();
      }
    },
    [connectionRef, uid],
  );

  // The number keys pick a reply; Escape walks away
  useEffect(() => {
    if (!view) {
      return;
    }
    function onKeyDown(event: KeyboardEvent): void {
      if (event.key === "Escape") {
        useNpcDialogStore.getState().closeDialog();
        return;
      }
      const reply = view ? replyForKey(view, event.key) : null;
      if (reply) {
        event.preventDefault();
        choose(reply);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return (): void => window.removeEventListener("keydown", onKeyDown);
  }, [view, choose]);

  if (!view || !npc) {
    return null;
  }
  const appearance = getNpcTypeDefinition(npc.npc_type_id).appearance;
  return (
    <div
      role="dialog"
      aria-label={`Talking to ${view.speaker}`}
      data-testid="npc-dialog-panel"
      className={`pointer-events-auto absolute left-1/2 z-30 flex w-[calc(100vw-2rem)] max-w-2xl -translate-x-1/2 select-none flex-col gap-3 rounded-lg border border-primary/50 bg-black/80 p-4 text-white shadow-2xl backdrop-blur-sm ${touch ? "bottom-3" : "bottom-24"}`}
    >
      <div className="flex items-center gap-3">
        <CharacterHeadshot
          appearance={appearance}
          characterName={view.speaker}
          className="h-12 w-12 shrink-0 rounded-md border border-primary/40 bg-black/40"
        />
        <div className="flex min-w-0 flex-col">
          <p className="font-display text-lg font-bold leading-tight tracking-wide text-primary">{view.speaker}</p>
          <p className="truncate text-xs text-white/70">{view.title}</p>
        </div>
        <Button
          variant="ghost"
          size="icon"
          className="ml-auto shrink-0 rounded-full text-white/70 hover:text-white"
          onClick={(): void => useNpcDialogStore.getState().closeDialog()}
        >
          <X className="h-5 w-5" />
          <span className="sr-only">Walk away</span>
        </Button>
      </div>
      <div className={`flex flex-col gap-2 leading-relaxed text-white/95 ${touch ? "text-sm" : "text-base"}`} aria-live="polite">
        {view.lines.map((line, index) => (
          <p key={`${index}:${line}`}>{line}</p>
        ))}
      </div>
      <ol className="flex flex-col gap-1.5">
        {view.replies.map((reply) => (
          <li key={reply.choice}>
            <button
              type="button"
              disabled={awaiting}
              onClick={(): void => choose(reply)}
              className="flex w-full items-baseline gap-2 rounded-md border border-white/15 bg-white/5 px-3 py-2 text-left text-sm text-amber-100 transition-colors hover:border-primary/70 hover:bg-primary/15 disabled:opacity-60"
            >
              {!touch && <span className="font-mono text-xs text-primary">{reply.key}.</span>}
              <span>{reply.text}</span>
            </button>
          </li>
        ))}
      </ol>
    </div>
  );
}

export default NpcDialogPanel;
