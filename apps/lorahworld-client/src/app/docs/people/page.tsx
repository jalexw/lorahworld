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
import { listNpcTypes, type INpcTypeDefinition } from "@lorahworld/common/Npcs";
import { VALLEY_NPC_POSTS } from "@lorahworld/common/Tutorial";
import {
  buildNpcWikiStats,
  DocsArticleHeader,
  inPageWikiHref,
  listNpcGiftLinks,
  listNpcOutfitLinks,
  listNpcTutorialSteps,
  npcWikiAnchorId,
  WikiContentsCard,
  wikiContentsGroup,
  WikiLinkChip,
  WikiLinkRow,
  WikiSection,
  wikiSectionAnchorId,
  WikiStatList,
  type IWikiLink,
  type IWikiSection,
} from "@/components/docs";

const PEOPLE_DESCRIPTION =
  "The people you meet in the world: who they are, where they stand, what they wear, and what they have for you — and how talking to them works.";

function NpcWikiEntry({ definition }: { definition: INpcTypeDefinition }): ReactElement {
  const gifts = listNpcGiftLinks(definition);
  const outfit = listNpcOutfitLinks(definition);
  const guide: boolean = listNpcTutorialSteps(definition).length > 0;
  return (
    <Card id={npcWikiAnchorId(definition.npc_type_id)} className="scroll-mt-4">
      <CardHeader className="flex flex-col gap-1.5">
        <CardTitle className="text-xl">{definition.display_name}</CardTitle>
        <CardDescription>{definition.description}</CardDescription>
        <div className="flex flex-row flex-wrap items-center gap-2">
          <Badge variant="outline">{definition.title}</Badge>
          {guide && <Badge>Tutorial guide</Badge>}
          <code className="rounded bg-muted px-1.5 py-0.5 text-xs text-muted-foreground">
            {definition.npc_type_id}
          </code>
        </div>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <WikiStatList stats={buildNpcWikiStats(definition)} />
        {outfit.length > 0 && (
          <WikiLinkRow label="Wears and holds:">
            {outfit.map((link) => (
              <WikiLinkChip key={link.href} href={link.href} label={link.label} iconPath={link.icon_path} />
            ))}
          </WikiLinkRow>
        )}
        {gifts.length > 0 && (
          <WikiLinkRow label="Gives:">
            {gifts.map((link) => (
              <WikiLinkChip key={link.href} href={link.href} label={link.label} iconPath={link.icon_path} />
            ))}
          </WikiLinkRow>
        )}
      </CardContent>
    </Card>
  );
}

function npcContentsLink(definition: INpcTypeDefinition): IWikiLink {
  return { href: inPageWikiHref(npcWikiAnchorId(definition.npc_type_id)), label: definition.display_name };
}

export default function DocsPeoplePage(): ReactElement {
  const npcs = listNpcTypes();
  const valley = new Set<string>(VALLEY_NPC_POSTS.map((post) => post.npc_type_id));
  const sections: IWikiSection<INpcTypeDefinition>[] = [
    {
      anchor_id: wikiSectionAnchorId("people-of", "hollowmere"),
      title: "The people of Hollowmere",
      entries: npcs.filter((npc) => valley.has(npc.npc_type_id)),
    },
    {
      anchor_id: wikiSectionAnchorId("people-of", "the-villages"),
      title: "The villagers",
      entries: npcs.filter((npc) => !valley.has(npc.npc_type_id)),
    },
  ];
  return (
    <article className="flex flex-col gap-6">
      <DocsArticleHeader title="People" description={PEOPLE_DESCRIPTION}>
        <p className="text-sm text-muted-foreground">
          Every character new to a server wakes in Hollowmere, a hidden vale
          ringed by crags, where a rift flickered shut the night before.
          The Demon King has woken in his castle, and his rifts spill
          monsters across the land — but you walked out of one unharmed, and
          the vale&apos;s seer has long foretold that the one who does will
          carry the light into his hall. Its people arm and train you, then
          send you through the rift to find his castle and conquer him (see{" "}
          <Link href="/docs/dungeons" className="underline underline-offset-2">
            Dungeons
          </Link>
          ).
        </p>
        <p className="text-sm text-muted-foreground">
          To talk to someone, look at them and right click (on a touch
          screen, tap Use) from close by. What they say is shown along the
          bottom of the screen: pick a reply with a click, a tap or its
          number key, and press Escape to walk away. A gold ! floats over
          whoever your tutorial step sends you to; some replies move you on
          to the next step, and some come with a gift.
        </p>
        <p className="text-sm text-muted-foreground">
          Out in the world, every spawn stands in a town and villages lie in
          the wilds beyond it, each with its people: the elder by the well
          or the fountain, and the hunter, the farmer, the innkeeper and the
          watch captain before their own doors. They give quests (see{" "}
          <Link href="/docs/quests" className="underline underline-offset-2">
            Quests
          </Link>
          ): a gold ! floats over one with work on offer, a gold ? over one
          waiting for work you have done.
        </p>
      </DocsArticleHeader>

      <WikiContentsCard groups={sections.map((section) => wikiContentsGroup(section, npcContentsLink))} />

      {sections.map((section) => (
        <WikiSection key={section.anchor_id} anchor_id={section.anchor_id} title={section.title}>
          {section.entries.map((definition) => (
            <NpcWikiEntry key={definition.npc_type_id} definition={definition} />
          ))}
        </WikiSection>
      ))}
    </article>
  );
}

export const metadata: Metadata = {
  title: "People",
  description: PEOPLE_DESCRIPTION,
};
