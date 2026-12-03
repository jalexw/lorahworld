"use client";

import { useMemo, type ReactElement } from "react";
import { Badge, Button } from "@schemavaults/ui";
import { Crown, LogOut, MessageSquare, UserMinus } from "lucide-react";
import {
  MAX_PARTY_SIZE,
  type PartyInviteView,
  type PartyMemberView,
  type PartyView,
} from "@lorahworld/common/Parties";
import type { PlayerAppearanceDefinition } from "@lorahworld/common/player";
import CharacterHeadshot from "@/components/character-headshot";
import useActiveUserUid from "@/hooks/useActiveUserUid";
import usePartyStore from "@/stores/usePartyStore";
import useJoinedWorldStore from "@/stores/useJoinedWorldStore";
import useServerPlayerListStore from "@/stores/useServerPlayerListStore";
import { describePartyMemberWhereabouts } from "@/game/party/party-roster";
import usePartyActions, { type IPartyActions } from "@/game/party/usePartyActions";

/** What a party is good for, said where the player has none. */
export const PARTY_PITCH: string = `Invite players below to form a party of up to ${MAX_PARTY_SIZE}: you share your auras and healing spells, share the kills toward your quests, can't hurt one another, and talk on your own channel with /p.`;

function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function InviteRow({ invite, actions }: { invite: PartyInviteView; actions: IPartyActions }): ReactElement {
  return (
    <li className="flex flex-row flex-wrap items-center gap-2 rounded-md border border-emerald-500/50 bg-card px-2 py-1.5">
      <p className="min-w-0 grow text-sm">
        <span className="font-semibold">{invite.from.character_name}</span> invites you to their
        party ({invite.member_count} {invite.member_count === 1 ? "member" : "members"}).
      </p>
      <div className="flex shrink-0 flex-row gap-1.5">
        <Button type="button" size="sm" onClick={(): void => actions.answer(invite, true)}>
          Accept
        </Button>
        <Button type="button" size="sm" variant="outline" onClick={(): void => actions.answer(invite, false)}>
          Decline
        </Button>
      </div>
    </li>
  );
}

interface MemberRowProps {
  party: PartyView;
  member: PartyMemberView;
  self_uid: string;
  local_world: string | null;
  appearance: PlayerAppearanceDefinition | null;
  actions: IPartyActions;
}

function MemberRow({ party, member, self_uid, local_world, appearance, actions }: MemberRowProps): ReactElement {
  const is_you: boolean = member.uid === self_uid;
  const leads: boolean = party.leader_uid === member.uid;
  const where: string | null = is_you ? null : describePartyMemberWhereabouts(member, local_world);
  const manage: boolean = party.leader_uid === self_uid && !is_you;
  return (
    <li className="flex flex-row items-center gap-2 rounded-md border border-border bg-card px-2 py-1">
      <CharacterHeadshot
        appearance={appearance}
        characterName={member.character_name}
        className="h-8 w-8"
        pixelSize={32}
      />
      <div className="flex min-w-0 grow flex-col">
        <div className="flex min-w-0 flex-row items-center gap-1.5">
          {leads && <Crown aria-label="Leader" className="h-3.5 w-3.5 shrink-0 text-primary" />}
          <span className="truncate text-sm font-semibold">{member.character_name}</span>
          {is_you && <Badge className="h-4 shrink-0 px-1 text-[10px]">You</Badge>}
        </div>
        {where !== null && (
          <span className="truncate text-xs text-muted-foreground">
            {where === "away" ? "Away — keeping their place for a moment" : capitalize(where)}
          </span>
        )}
      </div>
      {manage && (
        <div className="flex shrink-0 flex-row gap-1">
          <Button
            type="button"
            size="sm"
            variant="outline"
            aria-label={`Make ${member.character_name} the leader`}
            title="Make leader"
            onClick={(): void => actions.promote(member)}
          >
            <Crown className="h-4 w-4" />
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            aria-label={`Remove ${member.character_name} from the party`}
            title="Remove from the party"
            onClick={(): void => actions.remove(member)}
          >
            <UserMinus className="h-4 w-4" />
          </Button>
        </div>
      )}
    </li>
  );
}

export interface PartySectionProps {
  /** Open the chat to talk to the party (`/p `). */
  onTalk: () => void;
}

/**
 * The Players dialog's party: the invitations waiting on the local player
 * (accept, decline), and their party — its members with the leader
 * crowned, where each plays and who is away, whom it invited — with the
 * leader's buttons on each member (hand on the lead, remove), Talk and
 * Leave. Outside a party, what one is good for.
 */
export default function PartySection({ onTalk }: PartySectionProps): ReactElement {
  const uid: string = useActiveUserUid();
  const party: PartyView | null = usePartyStore((state) => state.party);
  const invites = usePartyStore((state) => state.invites);
  const local_world: string | null = useJoinedWorldStore((state) => state.world);
  const players = useServerPlayerListStore((state) => state.players);
  const actions: IPartyActions = usePartyActions();
  const appearances = useMemo(
    () => new Map((players ?? []).map((player) => [player.uid, player.character_appearance ?? null])),
    [players],
  );

  return (
    <section aria-label="Your party" className="flex flex-col gap-2 rounded-lg border border-emerald-500/40 p-2">
      <div className="flex flex-row items-center justify-between gap-2">
        <h3 className="font-display text-sm tracking-wide text-emerald-400">
          {party ? `Your party · ${party.members.length}/${MAX_PARTY_SIZE}` : "Party"}
        </h3>
        {party && (
          <div className="flex flex-row gap-1.5">
            <Button type="button" size="sm" variant="outline" className="gap-1" onClick={onTalk}>
              <MessageSquare className="h-4 w-4" />
              Talk
            </Button>
            <Button type="button" size="sm" variant="outline" className="gap-1" onClick={actions.leave}>
              <LogOut className="h-4 w-4" />
              Leave
            </Button>
          </div>
        )}
      </div>
      {invites.length > 0 && (
        <ul aria-label="Invitations" className="flex flex-col gap-1.5">
          {invites.map((invite) => (
            <InviteRow key={invite.party_id} invite={invite} actions={actions} />
          ))}
        </ul>
      )}
      {party ? (
        <ul aria-label="Party members" className="flex flex-col gap-1.5">
          {party.members.map((member) => (
            <MemberRow
              key={member.uid}
              party={party}
              member={member}
              self_uid={uid}
              local_world={local_world}
              appearance={appearances.get(member.uid) ?? null}
              actions={actions}
            />
          ))}
          {party.invited.map((invited) => (
            <li
              key={invited.uid}
              className="flex flex-row items-center gap-2 rounded-md border border-dashed border-border px-2 py-1 text-sm text-muted-foreground"
            >
              <span className="truncate font-semibold">{invited.character_name}</span>
              <span className="truncate text-xs">invited — waiting for an answer</span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-xs text-muted-foreground">{PARTY_PITCH}</p>
      )}
    </section>
  );
}
