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
import useActiveGamepadFamily from "@/game/controls/gamepad/useActiveGamepadFamily";
import { resolveGamepadWording } from "@/game/controls/gamepad/gamepad-wording";
import { chooseNpcReply } from "@/game/npcs/npc-reply";
import {
  describeNpcDialog,
  replyForKey,
  type INpcDialogReplyView,
} from "@/game/npcs/npc-dialog-view";

/**
 * A conversation with an NPC, along the bottom of the screen: their
 * portrait, name and title, what they say, and the replies the server
 * offers — clicked (tapped), picked with their number keys, or, with a
 * gamepad, highlighted with the D-pad and picked with its confirm button.
 * A reply is a `chooseDialogOption` (`game/npcs/npc-reply.ts`); the server
 * answers with the next node, which replaces this one, or ends the talk. A
 * reply that ends it closes the panel at once and hands the mouse back to
 * looking around. Escape, a gamepad's back button or the close button
 * walks away mid-talk. One of the menu dialogs (`menu-dialogs.ts`): the
 * game's controls pause while it is open.
 */
export function NpcDialogPanel(): ReactNode {
  const uid: string = useActiveUserUid();
  const connectionRef = useGameServerConnectionRef();
  const shown = useNpcDialogStore((state) => state.shown);
  const awaiting: boolean = useNpcDialogStore((state) => state.awaiting_reply);
  const npc = useNpcsStore((state) => (shown ? state.npcs[shown.npc_id] : undefined));
  const playerName = useSelectedCharacterStore((state) => state.character?.name ?? null);
  const touch: boolean = useTouchControlsStore((state) => state.enabled);
  const gamepad = useActiveGamepadFamily();
  const highlighted: number = useNpcDialogStore((state) => state.highlighted);

  const view = useMemo(
    () => (shown && npc ? describeNpcDialog(shown, npc.npc_type_id, playerName) : null),
    [shown, npc, playerName],
  );

  const choose = useCallback(
    (reply: INpcDialogReplyView): void => {
      chooseNpcReply(connectionRef.current, uid, reply);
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
        {view.replies.map((reply, index) => {
          const lit: boolean = gamepad !== null && index === highlighted;
          return (
            <li key={reply.choice}>
              <button
                type="button"
                disabled={awaiting}
                data-highlighted={lit || undefined}
                onClick={(): void => choose(reply)}
                className={`flex w-full items-baseline gap-2 rounded-md border px-3 py-2 text-left text-sm text-amber-100 transition-colors hover:border-primary/70 hover:bg-primary/15 disabled:opacity-60 ${lit ? "border-primary bg-primary/20 ring-2 ring-primary/60" : "border-white/15 bg-white/5"}`}
              >
                {!touch && gamepad === null && <span className="font-mono text-xs text-primary">{reply.key}.</span>}
                <span>{reply.text}</span>
              </button>
            </li>
          );
        })}
      </ol>
      {gamepad && (
        <p className="text-center text-xs text-white/70">
          {resolveGamepadWording("D-pad picks a reply · {confirm} answers · {back} walks away", gamepad)}
        </p>
      )}
    </div>
  );
}

export default NpcDialogPanel;
