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
import type { SpellDefinition } from "@lorahworld/common/Combat";
import {
  listPlayerStatDefinitions,
  PLAYER_STAT_BASE_VALUE,
  type PlayerStatCategory,
  type PlayerStatDefinition,
} from "@lorahworld/common/PlayerStats";
import {
  buildPlayerStatWikiStats,
  DocsArticleHeader,
  groupWikiEntries,
  inPageWikiHref,
  listSpellsGovernedByStat,
  PLAYER_STAT_CATEGORY_LABELS,
  playerStatWikiAnchorId,
  spellWikiAnchorId,
  WikiContentsCard,
  wikiContentsGroup,
  WikiSection,
  wikiSectionAnchorId,
  WikiStatList,
  type IWikiLink,
  type IWikiSection,
  type WikiStat,
} from "@/components/docs";

const STATS_DESCRIPTION =
  "Every stat a character has, what it starts at, and which of the game's numbers it scales.";

function PlayerStatWikiEntry({
  definition,
}: {
  definition: PlayerStatDefinition;
}): ReactElement {
  const stats: WikiStat[] = buildPlayerStatWikiStats(definition);
  const spells: SpellDefinition[] = listSpellsGovernedByStat(
    definition.stat_id,
  );

  return (
    <Card
      id={playerStatWikiAnchorId(definition.stat_id)}
      className="scroll-mt-4"
    >
      <CardHeader className="flex flex-col gap-1.5 space-y-0">
        <CardTitle className="text-xl">{definition.display_name}</CardTitle>
        <CardDescription>{definition.description}</CardDescription>
        <div className="flex flex-row flex-wrap items-center gap-2">
          <Badge variant="secondary">
            {PLAYER_STAT_CATEGORY_LABELS[definition.category]}
          </Badge>
          <code className="rounded bg-muted px-1.5 py-0.5 text-xs text-muted-foreground">
            {definition.stat_id}
          </code>
        </div>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <WikiStatList stats={stats} />
        {spells.length > 0 && (
          <div className="flex flex-row flex-wrap items-center gap-2 text-sm text-muted-foreground">
            <span>Governs:</span>
            {spells.map((spell: SpellDefinition) => (
              <Link
                key={spell.spell_id}
                href={`/docs/spells#${spellWikiAnchorId(spell.spell_id)}`}
                className="flex flex-row items-center gap-1.5 rounded-md border px-2 py-1 transition-colors hover:bg-muted/60"
              >
                <img
                  src={spell.icon_path}
                  alt=""
                  aria-hidden
                  className="h-5 w-5 select-none object-contain [image-rendering:pixelated]"
                />
                <span className="font-medium text-foreground">
                  {spell.display_name}
                </span>
              </Link>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

/** The page's sections: the stats by category, in the order of the categories' labels. */
function listPlayerStatWikiSections(): IWikiSection<PlayerStatDefinition>[] {
  const categories = Object.keys(PLAYER_STAT_CATEGORY_LABELS) as PlayerStatCategory[];
  return groupWikiEntries(
    listPlayerStatDefinitions(),
    categories,
    (definition) => definition.category,
  ).map(({ key, entries }) => ({
    anchor_id: wikiSectionAnchorId("stats", key),
    title: PLAYER_STAT_CATEGORY_LABELS[key],
    entries,
  }));
}

function playerStatContentsLink(definition: PlayerStatDefinition): IWikiLink {
  return {
    href: inPageWikiHref(playerStatWikiAnchorId(definition.stat_id)),
    label: definition.display_name,
  };
}

export default function DocsStatsPage(): ReactElement {
  const sections = listPlayerStatWikiSections();

  return (
    <article className="flex flex-col gap-6">
      <DocsArticleHeader title="Stats" description={STATS_DESCRIPTION}>
        <p className="text-sm text-muted-foreground">
          Every character carries the same stat sheet, and every stat starts
          at {PLAYER_STAT_BASE_VALUE}. A stat works as a ratio against that
          base: at {PLAYER_STAT_BASE_VALUE} it changes nothing, at{" "}
          {PLAYER_STAT_BASE_VALUE * 2} it doubles whatever it governs, and at{" "}
          {PLAYER_STAT_BASE_VALUE / 2} it halves it (Defense runs the other
          way — more of it means smaller hits). The server applies the stats
          when it resolves a swing, a cast or a hit, so the numbers on the{" "}
          <Link href="/docs/items" className="underline underline-offset-2">
            Items
          </Link>{" "}
          and{" "}
          <Link href="/docs/spells" className="underline underline-offset-2">
            Spells
          </Link>{" "}
          pages are what a fresh character deals. Your own sheet is in the
          inventory menu (I key).
        </p>
      </DocsArticleHeader>

      <WikiContentsCard
        groups={sections.map((section) => wikiContentsGroup(section, playerStatContentsLink))}
      />

      {sections.map((section) => (
        <WikiSection key={section.anchor_id} anchor_id={section.anchor_id} title={section.title}>
          {section.entries.map((definition: PlayerStatDefinition) => (
            <PlayerStatWikiEntry
              key={definition.stat_id}
              definition={definition}
            />
          ))}
        </WikiSection>
      ))}
    </article>
  );
}

export const metadata: Metadata = {
  title: "Stats",
  description: STATS_DESCRIPTION,
};
