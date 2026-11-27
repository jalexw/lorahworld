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
import { EMOTE_ICONS } from "@/game/emotes/emote-icons";
import {
  buildEmoteWikiStats,
  chatCommandWikiAnchorId,
  DocsArticleHeader,
  emoteContentsLink,
  emoteWikiAnchorId,
  inPageWikiHref,
  listEmoteWikiEntries,
  WikiContentsCard,
  wikiContentsGroup,
  WikiSection,
  wikiSectionAnchorId,
  WikiStatList,
  type IWikiSection,
} from "@/components/docs";

const SOCIAL_DESCRIPTION =
  "Playing alongside other people: whispering to one of them, seeing who is online and where, and acting out emotes for everyone around you.";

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
          { title: "Whispers", href: inPageWikiHref(WHISPERS_ANCHOR), links: [] },
          { title: "Who's online", href: inPageWikiHref(PLAYERS_ANCHOR), links: [] },
          wikiContentsGroup(emoteSection, emoteContentsLink),
        ]}
      />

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
            stops you moving. On a touch screen the Players button in the top menu row opens
            the same list, with a Whisper button beside each player.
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
