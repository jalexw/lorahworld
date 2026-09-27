"use client";

import { Fragment, useId, type ReactElement, type ReactNode } from "react";
import { Badge, cn } from "@schemavaults/ui";
import type { IChatCommandHelpEntry } from "@/game/chat/chat-commands";

/** `panel`: the lobby's card. `overlay`: white on the in-game dark chat. */
export type ChatCommandHelpTableTone = "panel" | "overlay";

const TONE_CLASSES: Record<
  ChatCommandHelpTableTone,
  { caption: string; header: string; row: string; muted: string; admin: string }
> = {
  panel: {
    caption: "text-foreground",
    header: "text-muted-foreground",
    row: "border-border",
    muted: "text-muted-foreground",
    admin: "text-destructive",
  },
  overlay: {
    caption: "text-yellow-200",
    header: "text-white/60",
    row: "border-white/15",
    muted: "text-white/60",
    admin: "text-red-300",
  },
};

/**
 * An argument list with a line-break opportunity after each `|`, so a long
 * list of choices (/time's named times) wraps between choices rather than
 * mid-word.
 */
function ArgumentChoices({ text }: { text: string }): ReactNode {
  return text.split("|").map(
    (choice: string, index: number): ReactElement => (
      <Fragment key={index}>
        {index > 0 && (
          <>
            |<wbr />
          </>
        )}
        {choice}
      </Fragment>
    ),
  );
}

export interface ChatCommandHelpTableProps {
  commands: readonly IChatCommandHelpEntry[];
  caption: string;
  tone: ChatCommandHelpTableTone;
  className?: string;
}

/**
 * The /help output: one row per chat command with its arguments and what it
 * does, aliases under the name, and admin-only commands marked with a red
 * name and an "Admin" badge (the lobby's badge for admins).
 */
export default function ChatCommandHelpTable({
  commands,
  caption,
  tone,
  className,
}: ChatCommandHelpTableProps): ReactElement {
  const classes = TONE_CLASSES[tone];
  const captionId: string = useId();
  // The caption is a heading above the table rather than a <caption>, so it
  // is the first line of the block and a chat line's timestamp lines up
  // with it.
  return (
    <div className={cn("min-w-0", className)}>
      <p
        id={captionId}
        className={cn("text-sm font-semibold", classes.caption)}
      >
        {caption}
      </p>
      <table
        aria-labelledby={captionId}
        className="mt-1 w-full border-collapse text-left text-xs"
      >
        <thead>
          <tr className={cn("font-medium", classes.header)}>
            <th scope="col" className="pb-0.5 pr-3 font-medium">
              Command
            </th>
            <th scope="col" className="pb-0.5 font-medium">
              Description
            </th>
          </tr>
        </thead>
        <tbody>
          {commands.map(
            (command: IChatCommandHelpEntry): ReactElement => (
              <tr
                key={command.name}
                className={cn("border-t align-top", classes.row)}
              >
                <th
                  scope="row"
                  className="whitespace-nowrap py-1 pr-3 text-left font-normal"
                >
                  <span className="flex flex-row items-center gap-1.5">
                    <span
                      className={cn(
                        "font-mono font-semibold",
                        command.adminOnly && classes.admin,
                      )}
                    >
                      {`/${command.name}`}
                    </span>
                    {command.adminOnly && (
                      <Badge
                        variant="destructive"
                        className="px-1.5 py-0 text-[10px] leading-4"
                      >
                        Admin
                      </Badge>
                    )}
                  </span>
                  {command.aliases.length > 0 && (
                    <span className={cn("block", classes.muted)}>
                      {`alias ${command.aliases.map((alias) => `/${alias}`).join(", ")}`}
                    </span>
                  )}
                </th>
                <td className="min-w-0 py-1 break-words">
                  {command.arguments && (
                    <code className={cn("block font-mono", classes.muted)}>
                      <ArgumentChoices text={command.arguments} />
                    </code>
                  )}
                  {command.description}
                </td>
              </tr>
            ),
          )}
        </tbody>
      </table>
    </div>
  );
}
