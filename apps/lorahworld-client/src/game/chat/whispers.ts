// whispers.ts
//
// The chat's side of private messages (pure): which way a whisper went,
// how its line is headed, and how `/msg`'s arguments split into whom it is
// for and what it says — character names can have spaces in them, so the
// split leans on the names of the players online.

import type {
  AnnouncePrivateMessageEvent,
  PrivateMessageParty,
} from "@lorahworld/common/SocketEvents";
import type { WhisperDirection } from "@/stores/useChatStore";

export interface IWhisperLine {
  direction: WhisperDirection;
  /** The other player: whom it is from, or whom it went to. */
  party: PrivateMessageParty;
  text: string;
}

/** A whisper the server sent, as the local player's chat shows it. */
export function whisperFromEvent(
  event: AnnouncePrivateMessageEvent,
  localUid: string,
): IWhisperLine {
  const outgoing: boolean = event.from.uid === localUid;
  return {
    direction: outgoing ? "outgoing" : "incoming",
    party: outgoing ? event.to : event.from,
    text: event.message,
  };
}

/** What heads a whisper's line: "From Wren:" or "To Wren:". */
export function formatWhisperPrefix(
  direction: WhisperDirection,
  party: Pick<PrivateMessageParty, "character_name">,
): string {
  return `${direction === "incoming" ? "From" : "To"} ${party.character_name}:`;
}

export type TWhisperArguments =
  | { ok: true; to: string; message: string }
  | { ok: false };

/**
 * Split `/msg`'s arguments into the recipient and the message. A name in
 * double quotes is taken as written (`/msg "Sir Wren" hi`); otherwise the
 * longest online player's name the words start with wins, in any case
 * (`/msg sir wren hi` → "Sir Wren"); failing both, the first word names
 * them and the server says whether anyone answers to it.
 */
export function parseWhisperArguments(
  args: readonly string[],
  onlineNames: readonly string[],
): TWhisperArguments {
  const words: string[] = args.filter((word) => word.length > 0);
  const first: string | undefined = words[0];
  if (first === undefined) {
    return { ok: false };
  }
  if (first.startsWith('"')) {
    const joined: string = words.join(" ");
    const close: number = joined.indexOf('"', 1);
    if (close > 1) {
      const message: string = joined.slice(close + 1).trim();
      return message
        ? { ok: true, to: joined.slice(1, close).trim(), message }
        : { ok: false };
    }
  }
  let best: { name: string; words: number } | null = null;
  for (const name of onlineNames) {
    const nameWords: string[] = name.trim().split(/\s+/);
    if (nameWords.length >= words.length) {
      continue; // nothing would be left to say
    }
    const matches: boolean = nameWords.every(
      (word, i) => word.toLowerCase() === words[i]?.toLowerCase(),
    );
    if (matches && (best === null || nameWords.length > best.words)) {
      best = { name, words: nameWords.length };
    }
  }
  const to: string = best?.name ?? first;
  const message: string = words.slice(best?.words ?? 1).join(" ").trim();
  return message ? { ok: true, to, message } : { ok: false };
}
