import "server-only";
import type { ReactElement } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import {
  Badge,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@schemavaults/ui";
import type { EmoteDefinition } from "@lorahworld/common/Emotes";
import { listSpellDefinitions, type SpellDefinition } from "@lorahworld/common/Combat";
import {
  MAX_PARTY_SIZE,
  PARTY_INVITE_TTL_MS,
  PARTY_OFFLINE_GRACE_MS,
  PARTY_SHARE_RADIUS,
} from "@lorahworld/common/Parties";
import { EMOTE_ICONS } from "@/game/emotes/emote-icons";
import {
  buildEmoteWikiStats,
  chatCommandWikiAnchorId,
  DocsArticleHeader,
  emoteContentsLink,
  emoteWikiAnchorId,
  inPageWikiHref,
  listEmoteWikiEntries,
  spellWikiAnchorId,
  WikiContentsCard,
  wikiContentsGroup,
  WikiSection,
  wikiSectionAnchorId,
  WikiStatList,
  type IWikiSection,
} from "@/components/docs";

const SOCIAL_DESCRIPTION =
  "Playing alongside other people: banding together in a party, whispering to one of them, seeing who is online and where, and acting out emotes for everyone around you.";

const PARTIES_ANCHOR: string = wikiSectionAnchorId("social", "parties");
const WHISPERS_ANCHOR: string = wikiSectionAnchorId("social", "whispers");
const PLAYERS_ANCHOR: string = wikiSectionAnchorId("social", "players");
const EMOTES_ANCHOR: string = wikiSectionAnchorId("social", "emotes");

function commandLink(name: string): ReactElement {
  return (
    <Link
      href={`/docs/chat-commands#${chatCommandWikiAnchorId(name)}`}
      className="font-mono underline underline-offset-2"
    >
      {`/${name}`}
    </Link>
  );
}

/** The spells whose aura or healing reaches the caster's party. */
function listPartySpells(): SpellDefinition[] {
  return listSpellDefinitions().filter(
    (spell) => spell.effect?.kind === "aura_buff" || spell.effect?.kind === "aura_heal",
  );
}

function PartiesSection(): ReactElement {
  const spells: SpellDefinition[] = listPartySpells();
  return (
    <WikiSection anchor_id={PARTIES_ANCHOR} title="Parties">
      <div className="flex flex-col gap-3 text-sm text-muted-foreground">
        <p>
          A party is a few players — up to {MAX_PARTY_SIZE} — who band together. Invite someone
          with {commandLink("invite")} and their name (or {commandLink("party")}{" "}
          <code>invite</code>), or with the Invite button beside them in the Players dialog:{" "}
          <kbd>O</kbd>, the Players button on a touch screen, or Players in the game menu. If
          you are in no party, inviting someone forms one around you, and you lead it. An
          invitation counts toward the {MAX_PARTY_SIZE}, and lapses after{" "}
          {Math.round(PARTY_INVITE_TTL_MS / 1000)} seconds unanswered.
        </p>
        <p>
          An invitation to you chimes and shows in the top-left corner with Accept and Decline,
          and waits in the Players dialog too; <code>/party accept</code> and{" "}
          <code>/party decline</code> answer it from the chat (with the inviter&apos;s name, when
          more than one is waiting). You are in one party at a time: joining one turns down
          your other invitations, and you leave yours before you can join another.
        </p>
        <p>What a party shares:</p>
        <ul className="ml-5 list-disc">
          <li>
            Its auras and healing — the spells that reach everyone near the caster reach the
            caster&apos;s party alone (and cast in no party, the caster alone):{" "}
            {spells.map((spell: SpellDefinition, index: number) => (
              <span key={spell.spell_id}>
                <Link
                  href={`/docs/spells#${spellWikiAnchorId(spell.spell_id)}`}
                  className="underline underline-offset-2"
                >
                  {spell.display_name}
                </Link>
                {index < spells.length - 1 ? ", " : "."}
              </span>
            ))}
          </li>
          <li>
            Its kills: a monster you slay counts toward the slay quests of every member within{" "}
            {PARTY_SHARE_RADIUS} blocks of you, in the same world, as well as yours.
          </li>
          <li>
            Its safety: members cannot hurt one another, even where PvP is on — swords and
            spells pass them by, and arrows fly through.
          </li>
        </ul>
        <p>
          Every other member shows in the top-left corner (under the quests on a touch screen):
          their name, the leader&apos;s crowned, with their health and mana while they play in
          your world, and otherwise where they are or that they are away. Over their heads
          their health bars are framed in green, and on the minimap and the map they are green
          dots.
        </p>
        <p>
          {commandLink("p")} talks on the party&apos;s own channel: every member reads it, in
          green, in any world and in the lobby, and nobody else does. The party&apos;s news —
          who was invited, joined or left — shows there too, and {commandLink("party")} on its
          own lists who is in it.
        </p>
        <p>
          Anyone in the party may invite. The leader removes a member (
          <code>/party kick</code>) and hands on the lead (<code>/party leader</code>), or does
          either from the Players dialog. <code>/party leave</code> (or Leave in the dialog)
          leaves; when the leader goes, the longest-standing member still there takes over. A
          member whose connection drops keeps their place for{" "}
          {Math.round(PARTY_OFFLINE_GRACE_MS / 60_000)} minutes. A party left with one member
          and nobody invited breaks up.
        </p>
      </div>
    </WikiSection>
  );
}

function EmoteWikiEntry({ emote, index }: { emote: EmoteDefinition; index: number }): ReactElement {
  const Icon = EMOTE_ICONS[emote.id];
  return (
    <Card id={emoteWikiAnchorId(emote.id)} className="scroll-mt-4">
      <CardHeader className="flex flex-col gap-1.5">
        <div className="flex flex-row flex-wrap items-center gap-2">
          <Icon className="h-5 w-5 text-primary" aria-hidden />
          <CardTitle className="text-xl">{emote.display_name}</CardTitle>
          <Badge variant="outline">{`${index + 1} in the emote menu`}</Badge>
          {emote.upper_body && <Badge>On the move</Badge>}
          {emote.playback === "loop" && <Badge variant="secondary">Loops</Badge>}
        </div>
        <CardDescription>{emote.description}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <WikiStatList stats={buildEmoteWikiStats(emote)} />
      </CardContent>
    </Card>
  );
}

export default function DocsSocialPage(): ReactElement {
  const emotes: readonly EmoteDefinition[] = listEmoteWikiEntries();
  const emoteSection: IWikiSection<EmoteDefinition> = {
    anchor_id: EMOTES_ANCHOR,
    title: "Emotes",
    entries: [...emotes],
  };
  return (
    <article className="flex flex-col gap-6">
      <DocsArticleHeader title="Social" description={SOCIAL_DESCRIPTION} />

      <WikiContentsCard
        groups={[
          { title: "Parties", href: inPageWikiHref(PARTIES_ANCHOR), links: [] },
          { title: "Whispers", href: inPageWikiHref(WHISPERS_ANCHOR), links: [] },
          { title: "Who's online", href: inPageWikiHref(PLAYERS_ANCHOR), links: [] },
          wikiContentsGroup(emoteSection, emoteContentsLink),
        ]}
      />

      <PartiesSection />

      <WikiSection anchor_id={WHISPERS_ANCHOR} title="Whispers">
        <div className="flex flex-col gap-3 text-sm text-muted-foreground">
          <p>
            A whisper is a chat message for one other player alone: type {commandLink("msg")}{" "}
            followed by their character&apos;s name and what you want to say —{" "}
            <code>/msg Wren meet me by the well</code>. Names with spaces in them work as they
            are (<code>/msg Sir Wren hello</code>), and pressing <kbd>Tab</kbd> in the chat
            completes the name of anyone online, again for the next match. <code>/w</code>,{" "}
            <code>/whisper</code>, <code>/tell</code> and <code>/pm</code> do the same.
          </p>
          <p>
            Whispers show in pink — &ldquo;From Wren:&rdquo; for one sent to you, with a soft
            chime, and &ldquo;To Wren:&rdquo; for your own. {commandLink("r")} answers whoever
            you last whispered with, either way round. Only the two of you see a whisper (in
            every tab you each have open, the lobby&apos;s chat panel included); the server
            notes who whispered to whom, never what was said.
          </p>
          <p>
            Both of you have to be playing: whispers are sent and received by the character you
            joined your world with, so from the lobby you can read them but not send one.
          </p>
        </div>
      </WikiSection>

      <WikiSection anchor_id={PLAYERS_ANCHOR} title="Who's online">
        <div className="flex flex-col gap-3 text-sm text-muted-foreground">
          <p>
            Hold <kbd>Tab</kbd> in game to see everyone on the server — you first, then the
            players in your world, those in other worlds (a dungeon, the tutorial) and anyone
            still in the lobby — and let go to put the list away. It never takes the mouse or
            stops you moving. <kbd>O</kbd> opens the same list as the Players dialog (on a
            touch screen, the Players button in the top menu row; with a gamepad, Players in
            the game menu), with your party at the top and Invite and Whisper buttons beside
            each player. Your party&apos;s members are badged in both.
          </p>
          <p>
            The list keeps itself up to date as people come and go, in game and on the
            lobby&apos;s page alike. A spectator is listed as playing, but never where:
            spectators go unseen.
          </p>
        </div>
      </WikiSection>

      <WikiSection
        anchor_id={EMOTES_ANCHOR}
        title="Emotes"
        description={
          <>
            Press <kbd>G</kbd> (or the Emotes button on a touch screen) for the emote menu and
            pick one with a click or its number, or type its command into the chat — every
            emote is its own command, and {commandLink("emote")} takes any of their names.
            Everyone in your world sees your character act it out, turned the way you are
            looking — so look at someone to wave at them — and those within sight read it in
            their chat. Emotes a second apart at the most; nobody sees an emote from a
            spectator.
          </>
        }
      >
        {emotes.map((emote: EmoteDefinition, index: number) => (
          <EmoteWikiEntry key={emote.id} emote={emote} index={index} />
        ))}
      </WikiSection>
    </article>
  );
}

export const metadata: Metadata = {
  title: "Social",
  description: SOCIAL_DESCRIPTION,
};
