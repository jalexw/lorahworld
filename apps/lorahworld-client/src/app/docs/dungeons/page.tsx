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
import {
  DUNGEON_PORTAL_LIFETIME_SECONDS,
  DUNGEON_PORTAL_SPAWN_CHANCE,
  DUNGEON_PORTAL_SPAWN_INTERVAL_SECONDS,
  DUNGEON_PORTAL_SPAWN_MAX_RADIUS,
  DUNGEON_PORTAL_SPAWN_MIN_RADIUS,
  MAX_OPEN_DUNGEON_PORTALS,
  listDungeonTypeDefinitions,
  resolveDungeonLayout,
  type IDungeonTypeDefinition,
} from "@lorahworld/common/Dungeons";
import {
  getLootTableDefinition,
  STRUCTURE_GUARD_LEASH_RADIUS,
} from "@lorahworld/common/Structures";
import {
  buildDungeonWikiStats,
  chatCommandWikiAnchorId,
  describeDungeonMonster,
  DocsArticleHeader,
  dungeonWikiAnchorId,
  formatDistance,
  formatDuration,
  formatPercent,
  inPageWikiHref,
  listDungeonHoardLootTables,
  listDungeonMonsters,
  listDungeonsHoarding,
  LootTableList,
  lootTableWikiHref,
  mobWikiAnchorId,
  lootTableWikiAnchorId,
  renderDungeonMapText,
  WikiContentsCard,
  WikiLinkChip,
  WikiLinkRow,
  WikiSection,
  WikiStatList,
  type IWikiContentsGroup,
  type WikiStat,
} from "@/components/docs";

const DUNGEONS_DESCRIPTION =
  "The rifts that tear open in the overworld, the monster-filled dungeons behind them, and how to fight your way back out.";

/** The seed the wiki shows a rolled dungeon's example layout from. */
const EXAMPLE_ROLL_SEED = 1 as const satisfies number;

function DungeonMap({ definition }: { definition: IDungeonTypeDefinition }): ReactElement {
  const map = renderDungeonMapText(
    resolveDungeonLayout(definition.dungeon_type_id, EXAMPLE_ROLL_SEED),
  );
  return (
    <div className="flex flex-col gap-1">
      <p className="text-xs text-muted-foreground">
        {definition.layout.kind === "fixed" ? "The map" : "One example roll"}: # wall,
        S where you arrive, E where the way out opens, c a brazier
        {[...map.features, ...map.legend].map(({ letter, label }) => `, ${letter} ${label}`).join("")}.
      </p>
      <pre className="overflow-x-auto rounded bg-muted p-2 text-[9px] leading-[9px] text-muted-foreground">
        {map.rows.join("\n")}
      </pre>
    </div>
  );
}

function DungeonWikiEntry({ definition }: { definition: IDungeonTypeDefinition }): ReactElement {
  const stats: WikiStat[] = buildDungeonWikiStats(definition);
  return (
    <Card id={dungeonWikiAnchorId(definition.dungeon_type_id)} className="scroll-mt-4">
      <CardHeader className="flex flex-col gap-1.5 space-y-0">
        <CardTitle className="text-xl">{definition.display_name}</CardTitle>
        <CardDescription>{definition.description}</CardDescription>
        <div className="flex flex-row flex-wrap items-center gap-2">
          {listDungeonMonsters(definition).map((entry) => (
            <Link
              key={`${entry.mob_type_id}${entry.boss ? "-boss" : ""}`}
              href={`/docs/mobs#${mobWikiAnchorId(entry.mob_type_id)}`}
            >
              <Badge variant={entry.boss ? "destructive" : "default"}>
                {describeDungeonMonster(entry)}
              </Badge>
            </Link>
          ))}
          <code className="rounded bg-muted px-1.5 py-0.5 text-xs text-muted-foreground">
            {definition.dungeon_type_id}
          </code>
        </div>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <WikiStatList stats={stats} />
        <WikiLinkRow label="Cleared, it leaves:">
          <WikiLinkChip
            href={lootTableWikiHref(definition.hoard_loot)}
            label={getLootTableDefinition(definition.hoard_loot).display_name}
          />
        </WikiLinkRow>
        <DungeonMap definition={definition} />
      </CardContent>
    </Card>
  );
}

const DUNGEONS_SECTION_ANCHOR = "dungeons" as const satisfies string;
const HOARDS_SECTION_ANCHOR = "hoards" as const satisfies string;

/** The page's index: every dungeon, then every hoard. */
function listDungeonWikiContents(
  dungeons: readonly IDungeonTypeDefinition[],
): IWikiContentsGroup[] {
  return [
    {
      title: "Dungeons",
      href: inPageWikiHref(DUNGEONS_SECTION_ANCHOR),
      links: dungeons.map((definition) => ({
        href: inPageWikiHref(dungeonWikiAnchorId(definition.dungeon_type_id)),
        label: definition.display_name,
      })),
    },
    {
      title: "Hoards",
      href: inPageWikiHref(HOARDS_SECTION_ANCHOR),
      links: listDungeonHoardLootTables().map((loot_table_id) => ({
        href: inPageWikiHref(lootTableWikiAnchorId(loot_table_id)),
        label: getLootTableDefinition(loot_table_id).display_name,
      })),
    },
  ];
}

export default function DocsDungeonsPage(): ReactElement {
  const dungeons: readonly IDungeonTypeDefinition[] = listDungeonTypeDefinitions();

  return (
    <article className="flex flex-col gap-6">
      <DocsArticleHeader title="Dungeons" description={DUNGEONS_DESCRIPTION}>
        <p className="text-sm text-muted-foreground">
          Every {formatDuration(DUNGEON_PORTAL_SPAWN_INTERVAL_SECONDS)} or so there
          is a {formatPercent(DUNGEON_PORTAL_SPAWN_CHANCE)} chance a rift tears
          open somewhere between {formatDistance(DUNGEON_PORTAL_SPAWN_MIN_RADIUS)}{" "}
          and {formatDistance(DUNGEON_PORTAL_SPAWN_MAX_RADIUS)} from a player — a
          crimson tear in an arch of glowing rift stone, on level, dry ground.
          At most {MAX_OPEN_DUNGEON_PORTALS} stand open in a world at once, and
          each closes by itself after{" "}
          {formatDuration(DUNGEON_PORTAL_LIFETIME_SECONDS)}. Whether rifts open
          at all is a per-world setting admins switch with{" "}
          <Link
            href={`/docs/chat-commands#${chatCommandWikiAnchorId("dungeonportals")}`}
            className="underline"
          >
            /dungeonportals
          </Link>
          ; a restart closes every rift. Clearing a dungeon counts for everyone
          inside it when it falls, and the Demon King&apos;s Castle waits at
          the end of that road: a rift only leads there when it opens near
          someone who has cleared every other dungeon.
        </p>
        <p className="text-sm text-muted-foreground">
          Behind each rift is a dungeon of its own, made the moment the first
          adventurer steps through and shared by everyone who follows: a dark
          cavern where nobody can build or break a block — its walls stand
          however hard you dig — and its monsters wait at their posts
          (wandering no more than {formatDistance(STRUCTURE_GUARD_LEASH_RADIUS)}{" "}
          from them until they see you — walls hide you). They never despawn,
          nothing else ever spawns there, and a monster slain stays slain even
          if everyone leaves and comes back while the rift is open. Die inside
          and you are back in the entry hall.
        </p>
        <p className="text-sm text-muted-foreground">
          The way out only opens once the dungeon&apos;s objective (below) is
          met — in most, every monster dead; in some, only the boss. Then a
          rift rises where the dungeon keeps it and
          carries you back to the spot in front of the rift you came in by.
          Beside it stands the dungeon&apos;s hoard — a chest of the
          fallen&apos;s arms and stores, and always a grimoire (see{" "}
          <Link href={inPageWikiHref(HOARDS_SECTION_ANCHOR)} className="underline">
            Hoards
          </Link>
          , below). A cleared dungeon crumbles away once the last adventurer
          has left — and so does one whose rift has closed.
        </p>
      </DocsArticleHeader>

      <WikiContentsCard groups={listDungeonWikiContents(dungeons)} />

      <WikiSection anchor_id={DUNGEONS_SECTION_ANCHOR} title="Dungeons">
        {dungeons.map((definition: IDungeonTypeDefinition) => (
          <DungeonWikiEntry key={definition.dungeon_type_id} definition={definition} />
        ))}
      </WikiSection>

      <WikiSection anchor_id={HOARDS_SECTION_ANCHOR} title="Hoards">
        {listDungeonHoardLootTables().map((loot_table_id) => (
          <Card key={loot_table_id}>
            <CardContent className="flex flex-col gap-2 pt-6">
              <LootTableList loot_table_id={loot_table_id} />
              <p className="text-xs text-muted-foreground">
                Left by:{" "}
                {listDungeonsHoarding(loot_table_id)
                  .map((definition) => definition.display_name)
                  .join(", ")}
              </p>
            </CardContent>
          </Card>
        ))}
      </WikiSection>
    </article>
  );
}

export const metadata: Metadata = {
  title: "Dungeons",
  description: DUNGEONS_DESCRIPTION,
};
