"use client";

import { useEffect, useState, type ReactElement } from "react";
import { cn } from "@schemavaults/ui";
import usePlayerListStore from "@/stores/usePlayerListStore";
import usePartyStore from "@/stores/usePartyStore";
import PlayerListPanel from "./PlayerListPanel";
import useLocalPlayerListRows from "./useLocalPlayerListRows";
import { partyStandingOf } from "@/game/party/party-lookup";

/**
 * Who is online, shown at the top of the screen for as long as Tab is
 * held (see usePlayerListKeyBindings): a glance over the game that takes
 * neither the mouse nor the controls. Once shown it stays mounted, hidden,
 * so the next Tab shows the headshots at once.
 */
export default function PlayerListOverlay(): ReactElement | null {
  const peeking: boolean = usePlayerListStore((state) => state.peeking);
  const [shownOnce, setShownOnce] = useState<boolean>(false);
  useEffect((): void => {
    if (peeking) {
      setShownOnce(true);
    }
  }, [peeking]);
  const rows = useLocalPlayerListRows();
  const party = usePartyStore((state) => state.party);

  if (!shownOnce && !peeking) {
    return null;
  }
  return (
    <div
      aria-label="Players online"
      aria-hidden={!peeking}
      className={cn(
        "pointer-events-none absolute left-1/2 top-3 z-20 w-[min(26rem,calc(100vw-1.5rem))] -translate-x-1/2",
        "rounded-lg border border-white/15 bg-black/65 p-3 text-white shadow-lg backdrop-blur-sm",
        peeking ? "block" : "hidden",
      )}
    >
      <h2 className="mb-1 font-display text-sm tracking-wide text-primary">Players</h2>
      {rows === null ? (
        <p className="text-xs text-white/70">Asking the server who is online…</p>
      ) : (
        <PlayerListPanel
          rows={rows}
          tone="overlay"
          partyStanding={(uid: string) => partyStandingOf(party, uid)}
        />
      )}
      <p className="mt-2 text-[11px] text-white/60">
        /msg &lt;name&gt; &lt;message&gt; whispers to someone — Tab in the chat completes a name.
        O opens the Players dialog: invite someone into your party there.
      </p>
    </div>
  );
}
