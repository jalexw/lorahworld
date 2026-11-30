// fishing-line-views.ts
//
// Every fishing line out in the world as this client draws it (see
// `@lorahworld/common/Fishing`): what the server said of it
// (`fishingLineUpdated`) and when, on this client's clock, its float was
// cast and its fish began to bite — the float flies out from the cast, and
// bobs under from the bite. Pure: the store applies each update through
// `applyFishingLineUpdate`.

import type { FishingLineSnapshot } from "@lorahworld/common/Fishing";
import type { AnnounceFishingLineUpdatedEvent } from "@lorahworld/common/SocketEvents";

export interface IFishingLineView {
  line: FishingLineSnapshot;
  /** When (performance.now()) the float left the rod. */
  cast_at_ms: number;
  /** How long it flies before it lands, in seconds. */
  flight_seconds: number;
  /** When the fish biting now began to (null while none bites). */
  bite_at_ms: number | null;
}

export type TFishingLineViews = Readonly<Record<string, IFishingLineView>>;

/** The lines after one update (the same object when nothing changed). */
export function applyFishingLineUpdate(
  views: TFishingLineViews,
  event: Pick<AnnounceFishingLineUpdatedEvent, "uid" | "line" | "reason">,
  now_ms: number,
  tickrate: number,
): TFishingLineViews {
  const { uid, line } = event;
  if (line === null) {
    if (!views[uid]) {
      return views;
    }
    const next = { ...views };
    delete next[uid];
    return next;
  }
  const flight_seconds: number =
    tickrate > 0 ? Math.max(0, line.lands_tick - line.cast_tick) / tickrate : 0;
  const previous = views[uid];
  const fresh: boolean = event.reason === "cast" || event.reason === "snapshot" || !previous;
  const cast_at_ms: number = fresh
    ? // A line already out when we arrived has long landed
      event.reason === "snapshot"
      ? now_ms - flight_seconds * 1000
      : now_ms
    : previous!.cast_at_ms;
  const bite_at_ms: number | null = line.biting
    ? (previous?.bite_at_ms ?? now_ms)
    : null;
  return { ...views, [uid]: { line, cast_at_ms, flight_seconds, bite_at_ms } };
}
