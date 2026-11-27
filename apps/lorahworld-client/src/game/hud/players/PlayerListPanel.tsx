"use client";

import type { ReactElement } from "react";
import { Badge, Button, cn } from "@schemavaults/ui";
import { MessageSquareMore } from "lucide-react";
import CharacterHeadshot from "@/components/character-headshot";
import {
  countPlayersOnline,
  describeWhereabouts,
  type IPlayerListRow,
} from "./player-list";

export interface PlayerListPanelProps {
  rows: readonly IPlayerListRow[];
  /**
   * `overlay`: over the game, light on dark like the chat (the Tab peek).
   * `dialog`: in a dialog's card, in the theme's colours.
   */
  tone: "overlay" | "dialog";
  /** Offered on every other playing player's row: start a whisper to them. */
  onWhisper?: (character_name: string) => void;
}

/** Who is online: a headshot, name and badges, and where each one is. */
export default function PlayerListPanel({ rows, tone, onWhisper }: PlayerListPanelProps): ReactElement {
  const { playing, online } = countPlayersOnline(rows);
  const overlay: boolean = tone === "overlay";
  return (
    <div className="flex w-full flex-col gap-2">
      <p className={cn("text-xs", overlay ? "text-white/70" : "text-muted-foreground")}>
        {`${online} online · ${playing} playing`}
      </p>
      <ul className="flex flex-col gap-1.5">
        {rows.map((row: IPlayerListRow) => {
          const whereabouts: string = describeWhereabouts(row);
          const whisperTo: string | null =
            onWhisper !== undefined && !row.is_you ? row.character_name : null;
          return (
            <li
              key={row.uid}
              className={cn(
                "flex flex-row items-center gap-2 rounded-md px-2 py-1",
                overlay
                  ? row.is_you
                    ? "bg-white/15"
                    : "bg-white/5"
                  : row.is_you
                    ? "border border-primary bg-accent"
                    : "border border-border bg-card",
              )}
            >
              <CharacterHeadshot
                appearance={row.appearance}
                characterName={row.character_name}
                className="h-8 w-8"
                pixelSize={32}
              />
              <div className="flex min-w-0 grow flex-col">
                <div className="flex min-w-0 flex-row items-center gap-1.5">
                  <span className="truncate text-sm font-semibold">
                    {row.character_name ?? "Choosing a character…"}
                  </span>
                  {row.is_admin && (
                    <Badge variant="destructive" className="h-4 shrink-0 px-1 text-[10px]">
                      Admin
                    </Badge>
                  )}
                  {row.is_you && <Badge className="h-4 shrink-0 px-1 text-[10px]">You</Badge>}
                </div>
                <span
                  className={cn(
                    "truncate text-xs",
                    overlay
                      ? row.whereabouts === "here"
                        ? "text-emerald-300"
                        : "text-white/60"
                      : "text-muted-foreground",
                  )}
                >
                  {whereabouts}
                </span>
              </div>
              {whisperTo !== null && onWhisper && (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="shrink-0 gap-1"
                  aria-label={`Whisper to ${whisperTo}`}
                  onClick={(): void => {
                    onWhisper(whisperTo);
                  }}
                >
                  <MessageSquareMore className="h-4 w-4" />
                  Whisper
                </Button>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
