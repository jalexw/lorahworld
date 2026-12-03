"use client";

import type { ReactElement } from "react";
import { Button, cn } from "@schemavaults/ui";
import { Crown } from "lucide-react";
import { useShallow } from "zustand/react/shallow";
import type { PartyInviteView, PartyMemberView, PartyView } from "@lorahworld/common/Parties";
import useActiveUserUid from "@/hooks/useActiveUserUid";
import usePartyStore from "@/stores/usePartyStore";
import useJoinedWorldStore from "@/stores/useJoinedWorldStore";
import usePlayerStatesStore from "@/stores/usePlayerStatesStore";
import useTouchControlsStore from "@/stores/useTouchControlsStore";
import useActiveGamepadFamily from "@/game/controls/gamepad/useActiveGamepadFamily";
import type { GamepadFamily } from "@/game/controls/gamepad/gamepad-family";
import { usePlayerIsDead } from "@/game/hooks/usePlayerAlive";
import { describePartyMemberWhereabouts } from "@/game/party/party-roster";
import usePartyActions, { type IPartyActions } from "@/game/party/usePartyActions";
import { partyInviteCardHint, partyInviteInput } from "@/game/party/party-invite-answer";
import { getHealthBarFill } from "../health-bar";
import { getManaBarFill } from "../mana-bar";

function Bar({ fraction, className, label }: { fraction: number; className: string; label: string }): ReactElement {
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(fraction * 100)}
      className="h-1.5 w-full overflow-hidden rounded-full border border-gray-400/50 bg-black/40"
    >
      <div
        className={cn("h-full rounded-full transition-[width] duration-200", className)}
        style={{ width: `${fraction * 100}%` }}
      />
    </div>
  );
}

/** A member's health and mana, while they play in the local player's world. */
function MemberBars({ uid }: { uid: string }): ReactElement | null {
  const shown = usePlayerStatesStore(
    useShallow((state) => {
      const current = state.player_states[uid];
      return {
        health: current ? Math.round(current.health) : undefined,
        max_health: current?.max_health,
        mana: current ? Math.round(current.mana) : undefined,
        max_mana: current?.max_mana,
      };
    }),
  );
  const dead: boolean = usePlayerIsDead(uid);
  if (shown.health === undefined || shown.max_health === undefined) {
    return null;
  }
  if (dead) {
    return <p className="text-[10px] leading-none text-red-300">Fallen — respawning</p>;
  }
  const health = getHealthBarFill(shown.health, shown.max_health);
  const mana =
    shown.mana !== undefined && shown.max_mana !== undefined ? getManaBarFill(shown.mana, shown.max_mana) : null;
  return (
    <div className="flex flex-col gap-0.5">
      <Bar fraction={health.fraction} className={health.colorClassName} label="Health" />
      {mana && <Bar fraction={mana.fraction} className={mana.colorClassName} label="Mana" />}
    </div>
  );
}

function MemberFrame({
  party,
  member,
  local_world,
}: {
  party: PartyView;
  member: PartyMemberView;
  local_world: string | null;
}): ReactElement {
  const where: string | null = describePartyMemberWhereabouts(member, local_world);
  return (
    <li aria-label={member.character_name} className="flex flex-col gap-0.5">
      <div className="flex min-w-0 flex-row items-center gap-1">
        {party.leader_uid === member.uid && (
          <Crown aria-label="Leader" className="h-3 w-3 shrink-0 text-primary" />
        )}
        <span
          className={cn(
            "truncate text-xs font-semibold drop-shadow",
            member.online ? "text-emerald-200" : "text-white/50",
          )}
        >
          {member.character_name}
        </span>
        {where !== null && where !== "here" && (
          <span className="ml-auto shrink-0 text-[10px] text-white/60">{where}</span>
        )}
      </div>
      {where === "here" && <MemberBars uid={member.uid} />}
    </li>
  );
}

function InviteCard({
  invite,
  actions,
  hint,
}: {
  invite: PartyInviteView;
  actions: IPartyActions;
  /** How to answer where the buttons are out of reach (the mouse held by the game, a gamepad). */
  hint: string | null;
}): ReactElement {
  return (
    <li className="flex flex-col gap-1 rounded-md border border-emerald-400/50 bg-black/40 p-1.5">
      <p className="text-xs">
        <span className="font-semibold text-emerald-200">{invite.from.character_name}</span> invites you
        to their party
      </p>
      <div className="flex flex-row gap-1">
        <Button
          type="button"
          size="sm"
          className="pointer-events-auto h-6 px-2 text-xs"
          onClick={(): void => actions.answer(invite, true)}
        >
          Accept
        </Button>
        <Button
          type="button"
          size="sm"
          variant="outline"
          className="pointer-events-auto h-6 px-2 text-xs"
          onClick={(): void => actions.answer(invite, false)}
        >
          Decline
        </Button>
      </div>
      {hint && <p className="text-[10px] leading-none text-white/60">{hint}</p>}
    </li>
  );
}

export interface PartyFramesProps {
  /** `corner`: on its own in the top-left corner. `column`: in a column of the HUD's. */
  placement: "corner" | "column";
}

/**
 * The local player's party on the HUD: every other member's name (the
 * leader crowned) with their health and mana while they play in the same
 * world — or where they are, or that they are away — and the invitations
 * waiting on the player, to accept or decline (with how to reach them
 * where the buttons are out of reach: O at a keyboard, whose mouse the
 * game holds, the game menu on a gamepad). Nothing outside a party with
 * none waiting.
 */
export default function PartyFrames({ placement }: PartyFramesProps): ReactElement | null {
  const uid: string = useActiveUserUid();
  const party: PartyView | null = usePartyStore((state) => state.party);
  const invites = usePartyStore((state) => state.invites);
  const local_world: string | null = useJoinedWorldStore((state) => state.world);
  const actions: IPartyActions = usePartyActions();
  const touch: boolean = useTouchControlsStore((state) => state.enabled);
  const gamepad: GamepadFamily | null = useActiveGamepadFamily();
  const inviteHint: string | null = partyInviteCardHint(partyInviteInput(touch, gamepad));
  const others: PartyMemberView[] = party?.members.filter((member) => member.uid !== uid) ?? [];
  if (others.length === 0 && invites.length === 0) {
    return null;
  }
  return (
    <section
      aria-label="Party"
      className={cn(
        "flex w-44 select-none flex-col gap-1.5 rounded-lg bg-black/30 p-2 text-white backdrop-blur-sm",
        placement === "corner" && "absolute left-3 top-3",
      )}
    >
      {party && others.length > 0 && (
        <>
          <h2 className="font-display text-[11px] uppercase tracking-wider text-emerald-300">Party</h2>
          <ul className="flex flex-col gap-1.5">
            {others.map((member) => (
              <MemberFrame key={member.uid} party={party} member={member} local_world={local_world} />
            ))}
          </ul>
        </>
      )}
      {invites.length > 0 && (
        <ul aria-label="Party invitations" className="flex flex-col gap-1">
          {invites.map((invite) => (
            <InviteCard key={invite.party_id} invite={invite} actions={actions} hint={inviteHint} />
          ))}
        </ul>
      )}
    </section>
  );
}
