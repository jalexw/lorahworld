"use client";

import { useState, type KeyboardEvent, type ReactElement } from "react";
import {
  cn,
  Dialog,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@schemavaults/ui";
import { listEmotes, type EmoteDefinition } from "@lorahworld/common/Emotes";
import GameDialogContent from "@/game/hud/dialog/GameDialogContent";
import useEmoteMenuStore from "@/stores/useEmoteMenuStore";
import useGameServerConnectionRef from "@/game/hooks/useGameServerConnectionRef";
import useActiveUserUid from "@/hooks/useActiveUserUid";
import { sendLocalEmote } from "@/game/emotes/send-emote";
import { EMOTE_ICONS } from "@/game/emotes/emote-icons";
import { emoteIndexForKey, emoteWheelSpot } from "./emote-wheel-layout";

const EMOTES: readonly EmoteDefinition[] = listEmotes();

/**
 * The emote menu (G, or the touch menu's Emotes button): every emote on a
 * wheel — click one, or press its number — and your character acts it out
 * for everyone in sight. The middle says what the emote under the pointer
 * does, or why one could not be done.
 */
export default function EmoteMenuDialog(): ReactElement {
  const open: boolean = useEmoteMenuStore((state) => state.open);
  const setOpen = useEmoteMenuStore((state) => state.setOpen);
  const connectionRef = useGameServerConnectionRef();
  const uid: string = useActiveUserUid();
  const [hovered, setHovered] = useState<EmoteDefinition | null>(null);
  const [refusal, setRefusal] = useState<string | null>(null);

  function onOpenChange(next: boolean): void {
    setOpen(next);
    setHovered(null);
    setRefusal(null);
  }

  function play(emote: EmoteDefinition): void {
    const connection = connectionRef.current;
    if (!connection) {
      return;
    }
    const reason: string | null = sendLocalEmote(connection, uid, emote.id);
    if (reason !== null) {
      setRefusal(reason);
      return;
    }
    onOpenChange(false);
  }

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>): void {
    const index: number | null = emoteIndexForKey(event.key, EMOTES.length);
    if (index === null) {
      return;
    }
    event.preventDefault();
    // Picking closes the menu at once, so by the time the key reached the
    // window the hotbar's binding would no longer see a dialog open and
    // would take the same number as a hotbar slot
    event.stopPropagation();
    play(EMOTES[index]!);
  }

  const centre: EmoteDefinition | null = hovered;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <GameDialogContent className="flex flex-col gap-2 sm:max-w-md" onKeyDown={onKeyDown}>
        <DialogHeader className="pr-10">
          <DialogTitle className="font-display tracking-wide">Emotes</DialogTitle>
          <DialogDescription>
            Act something out for everyone in sight. Click one or press its number; G
            or Esc closes.
          </DialogDescription>
        </DialogHeader>
        <div className="relative mx-auto aspect-square w-full max-w-[22rem]">
          <div
            className={cn(
              "absolute left-1/2 top-1/2 flex w-[44%] -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-1 text-center",
            )}
            aria-live="polite"
          >
            {refusal ? (
              <p className="text-sm text-destructive">{refusal}</p>
            ) : centre ? (
              <>
                <p className="font-display text-base text-primary">{centre.display_name}</p>
                <p className="text-xs text-muted-foreground">{centre.description}</p>
              </>
            ) : (
              <p className="text-xs text-muted-foreground">
                Moving off ends a dance or a rest; a wave, point, clap or shrug plays on the
                move.
              </p>
            )}
          </div>
          {EMOTES.map((emote: EmoteDefinition, index: number) => {
            const Icon = EMOTE_ICONS[emote.id];
            const spot = emoteWheelSpot(index, EMOTES.length);
            return (
              <button
                key={emote.id}
                type="button"
                aria-label={`${emote.display_name} (${index + 1})`}
                title={emote.description}
                onClick={(): void => {
                  play(emote);
                }}
                onPointerEnter={(): void => {
                  setHovered(emote);
                  setRefusal(null);
                }}
                onPointerLeave={(): void => {
                  setHovered((current) => (current === emote ? null : current));
                }}
                onFocus={(): void => {
                  setHovered(emote);
                }}
                style={{ left: `${spot.left_percent}%`, top: `${spot.top_percent}%` }}
                className={cn(
                  "absolute flex h-[4.5rem] w-[4.5rem] -translate-x-1/2 -translate-y-1/2 flex-col items-center justify-center gap-0.5",
                  "rounded-full border border-border bg-card text-card-foreground shadow-sm",
                  "hover:border-primary hover:bg-accent focus-visible:border-primary focus-visible:outline-none",
                  "active:scale-95",
                )}
              >
                <Icon className="h-6 w-6 text-primary" aria-hidden />
                <span className="text-xs font-medium leading-none">{emote.display_name}</span>
                <span className="text-[10px] leading-none text-muted-foreground">{index + 1}</span>
              </button>
            );
          })}
        </div>
      </GameDialogContent>
    </Dialog>
  );
}
