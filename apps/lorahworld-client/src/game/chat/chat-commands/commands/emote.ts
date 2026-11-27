// /emote — act out an emote (see @lorahworld/common/Emotes): everyone in
// sight sees your character do it, and reads it in their chat. Each emote
// is also its own command (/wave, /dance…), built from the emote registry,
// so adding an emote adds its command.

import {
  findEmoteByName,
  listEmotes,
  type EmoteDefinition,
} from "@lorahworld/common/Emotes";
import { sendLocalEmote } from "@/game/emotes/send-emote";
import type {
  IChatCommandContext,
  IChatCommandDefinition,
} from "../ChatCommandDefinition";

const EMOTE_USAGE: string = `/emote <${listEmotes().map((emote) => emote.id).join("|")}>`;

/** The line /emote prints when it is not told which: every emote, and the key. */
export function describeEmoteChoices(): string {
  return `Emotes: ${listEmotes().map((emote) => emote.id).join(", ")} — or press G for the emote menu.`;
}

function playEmote(emote: EmoteDefinition, { connection, uid, addSystemMessage }: IChatCommandContext): void {
  const refusal: string | null = sendLocalEmote(connection, uid, emote.id);
  if (refusal !== null) {
    addSystemMessage(refusal);
  }
}

export const emote: IChatCommandDefinition = {
  usage: EMOTE_USAGE,
  description: "Act out an emote for everyone in sight (G opens the emote menu).",
  aliases: ["e"],
  run: (args, context): void => {
    const name: string = args.join(" ").trim();
    if (!name) {
      context.addSystemMessage(describeEmoteChoices());
      return;
    }
    const found: EmoteDefinition | null = findEmoteByName(name);
    if (!found) {
      context.addSystemMessage(`Unknown emote '${name}'. ${describeEmoteChoices()}`);
      return;
    }
    playEmote(found, context);
  },
};

/** Each emote as its own command: /wave, /bow, /dance… */
export function createEmoteShortcutCommands(): Readonly<Record<string, IChatCommandDefinition>> {
  return Object.fromEntries(
    listEmotes().map((definition: EmoteDefinition): [string, IChatCommandDefinition] => [
      definition.id,
      {
        usage: `/${definition.id}`,
        description: `Emote: ${definition.description}`,
        run: (_args, context): void => {
          playEmote(definition, context);
        },
      },
    ]),
  );
}

export default emote;
