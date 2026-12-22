import "server-only";
import type { ReactElement } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { listPrefabDefinitions } from "@lorahworld/common/Prefabs";
import {
  Badge,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@schemavaults/ui";
import {
  listStructureDefinitions,
  STRUCTURE_GARRISON_CHECK_INTERVAL_SECONDS,
  type IStructureDefinition,
} from "@lorahworld/common/Structures";
import { getMobTypeDefinition } from "@lorahworld/common/Combat";
import { STRUCTURE_MIN_CHUNK_DISTANCE } from "@lorahworld/common/ChunkTerrainGenerator";
import {
  buildStructureWikiStats,
  countStructureBlocks,
  DocsArticleHeader,
  inPageWikiHref,
  listCastleLootTables,
  LootTableList,
  mobWikiAnchorId,
  prefabWikiAnchorId,
  structureWikiAnchorId,
  WikiContentsCard,
  WikiSection,
  WikiStatList,
  type IWikiContentsGroup,
  type WikiStat,
} from "@/components/docs";
import BlockCountChips from "./block-count-chips";
import PrefabWikiEntry from "./prefab-wiki-entry";

const STRUCTURES_DESCRIPTION =
  "The town round every spawn, and the villages, goblin camps, wizard totems and abandoned castles the world generator scatters across the land, the guards that appear when you come near, the loot left behind, and what they are built of — and the prefabs the map editor sets down whole.";

function StructureWikiEntry({
  definition,
}: {
  definition: IStructureDefinition;
}): ReactElement {
  const stats: WikiStat[] = buildStructureWikiStats(definition);

  return (
    <Card
      id={structureWikiAnchorId(definition.structure_id)}
      className="scroll-mt-4"
    >
      <CardHeader className="flex flex-col gap-1.5 space-y-0">
        <CardTitle className="text-xl">{definition.display_name}</CardTitle>
        <CardDescription>{definition.description}</CardDescription>
        <div className="flex flex-row flex-wrap items-center gap-2">
          {definition.garrison.map(({ mob_type_id, count }) => (
            <Link
              key={mob_type_id}
              href={`/docs/mobs#${mobWikiAnchorId(mob_type_id)}`}
            >
              <Badge variant="default">
                {count}× {getMobTypeDefinition(mob_type_id).display_name}
              </Badge>
            </Link>
          ))}
          <code className="rounded bg-muted px-1.5 py-0.5 text-xs text-muted-foreground">
            {definition.structure_id}
          </code>
        </div>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <WikiStatList stats={stats} />
        <BlockCountChips counts={countStructureBlocks(definition)} />
        {definition.layout === "castle"
          ? listCastleLootTables(definition).map((loot_table_id) => (
              <LootTableList key={loot_table_id} loot_table_id={loot_table_id} />
            ))
          : null}
      </CardContent>
    </Card>
  );
}

const STRUCTURES_SECTION_ANCHOR = "structures" as const satisfies string;
const PREFABS_SECTION_ANCHOR = "prefabs" as const satisfies string;

/** The page's index: the generated structures, then the map editor's prefabs. */
function listStructureWikiContents(
  structures: readonly IStructureDefinition[],
): IWikiContentsGroup[] {
  return [
    {
      title: "Structures",
      href: inPageWikiHref(STRUCTURES_SECTION_ANCHOR),
      links: structures.map((definition) => ({
        href: inPageWikiHref(structureWikiAnchorId(definition.structure_id)),
        label: definition.display_name,
      })),
    },
    {
      title: "Prefabs",
      href: inPageWikiHref(PREFABS_SECTION_ANCHOR),
      links: listPrefabDefinitions().map((prefab) => ({
        href: inPageWikiHref(prefabWikiAnchorId(prefab.prefab_id)),
        label: prefab.display_name,
      })),
    },
  ];
}

export default function DocsStructuresPage(): ReactElement {
  const structures: readonly IStructureDefinition[] = listStructureDefinitions();

  return (
    <article className="flex flex-col gap-6">
      <DocsArticleHeader title="Structures" description={STRUCTURES_DESCRIPTION}>
        <p className="text-sm text-muted-foreground">
          Structures are built by the world generator as it rolls each chunk —
          at most one per chunk, and only the town on the spawn plaza — and
          are as much a part of the landscape as the trees: deterministic in
          the world&rsquo;s seed, persisted with the chunk, and mineable block by
          block. Each one keeps the wild trees off a clearing around itself.
          Camps and totems sit on one flat chunk; an abandoned
          castle is rolled afresh for every site — the Demon King&rsquo;s
          castle plan, smaller and moatless — and spans several chunks,
          raised on a cobblestone plinth wherever the ground under it is
          level enough.
        </p>
        <p className="text-sm text-muted-foreground">
          Villages, and the town every biome world&rsquo;s spawn stands in, are
          laid out afresh too: a square round a well or a fountain, main
          roads and side lanes leading off it, houses close together in the
          middle and looser further out — mostly of one style in any one
          place — and fields, orchards, ponds and gardens on the outskirts,
          with footpaths to the doors and lamp posts along the streets. In
          the default generator&rsquo;s worlds the town&rsquo;s square and
          the main roads near it are cobbled, a village&rsquo;s mostly
          gravel and dirt. Benches and flower beds line the
          square, lantern-lit posts mark where the main roads leave, homes
          beyond the middle have fenced or hedged yards, and trees and
          hedgerows grow in the ground between. They follow the land rather
          than flatten it: each building stands on level ground of its own,
          and the streets climb between them.
        </p>
        <p className="text-sm text-muted-foreground">
          They are landmarks, so they are kept well apart: a chunk that rolls
          a structure only builds it if it wins out over every other chunk
          within {STRUCTURE_MIN_CHUNK_DISTANCE} chunks that could build one,
          and a structure keeps its distance from the world spawn as well — the
          starting lands are yours to find your feet in, and finding a camp,
          a totem or a castle means going looking for one.
        </p>
        <p className="text-sm text-muted-foreground">
          A guarded structure stands empty until a living player comes within
          its trigger radius; then (within{" "}
          {STRUCTURE_GARRISON_CHECK_INTERVAL_SECONDS} seconds) its garrison
          appears around it, posted to guard the place — they wander only a
          little way from it, though they will chase you as far as any mob
          does. Guards that despawn while nobody is near are replaced on your
          next visit. Slay them all and the site stays empty for its respawn
          time before a fresh garrison takes up the post. Garrisons ignore the
          world&rsquo;s mob cap and never appear in peaceful or no-mobs
          worlds.
        </p>
        <p className="text-sm text-muted-foreground">
          Nobody guards an abandoned castle. Its loot chests were filled when
          it was generated: right click one to open it and take what you
          like, or break it to spill everything inside. The chests, the
          stairs and the stone are all yours to carry off and build with. The
          lord&rsquo;s treasure chest is where an abandoned castle keeps its
          magic: now and then a wand, sometimes a grimoire.
        </p>
      </DocsArticleHeader>

      <WikiContentsCard groups={listStructureWikiContents(structures)} />

      <WikiSection anchor_id={STRUCTURES_SECTION_ANCHOR} title="Structures">
        {structures.map((definition: IStructureDefinition) => (
          <StructureWikiEntry
            key={definition.structure_id}
            definition={definition}
          />
        ))}
      </WikiSection>

      <WikiSection
        anchor_id={PREFABS_SECTION_ANCHOR}
        title="Prefabs"
        description={
          <>
            An admin in the map editor game mode (<code>/gamemode map-editor</code>,
            then P for its palette) can set these down whole wherever they aim:
            the buildings the villages are made of — cottages and cabins,
            townhouses, a tavern, a bakery, a smithy, the town hall, barns
            and mills —, the wells, stalls, fields, orchards, ponds and
            gardens between and around them, and the generator&rsquo;s own
            camps, totems and castles, turned any way, a castle rolled
            afresh from any seed.
            A prefab clears the cells it claims before it is laid and props
            itself up on a foundation where the ground falls away, but
            comes with no garrison — a goblin camp set down this way stays
            empty.
          </>
        }
      >
        {listPrefabDefinitions().map((prefab) => (
          <PrefabWikiEntry key={prefab.prefab_id} prefab={prefab} />
        ))}
      </WikiSection>
    </article>
  );
}

export const metadata: Metadata = {
  title: "Structures",
  description: STRUCTURES_DESCRIPTION,
};
