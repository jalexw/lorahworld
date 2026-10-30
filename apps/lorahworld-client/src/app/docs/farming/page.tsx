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
  FARMING_UPDATE_INTERVAL_SECONDS,
  listFarmBlockDefinitions,
  type IFarmBlockDefinition,
} from "@lorahworld/common/Farming";
import { getBlockTypeDefinition } from "@lorahworld/common/Blocks";
import { BIOMES_TERRAIN_GENERATOR_ID } from "@lorahworld/common/ChunkTerrainGenerator";
import {
  buildFarmBlockWikiStats,
  buildFarmingItemSourceWikiStats,
  buildTillingWikiStats,
  buildWildHiveWikiStats,
  DocsArticleHeader,
  FARM_BLOCK_KIND_LABELS,
  farmBlockWikiAnchorId,
  FARMING_TILLING_WIKI_ANCHOR,
  FARMING_WILD_HIVES_WIKI_ANCHOR,
  inPageWikiHref,
  itemWikiLink,
  listFarmBlockSourceLinks,
  listFarmGrowthBoostLinks,
  listFarmHarvestItemLinks,
  listFarmHarvestSkillLinks,
  listFarmingStarterItems,
  listHarvestTrainingTrees,
  listTillingToolItems,
  skillTreeWikiAnchorId,
  terrainGeneratorWikiAnchorId,
  WikiContentsCard,
  WikiLinkChip,
  WikiLinkRow,
  WikiSection,
  WikiStatList,
  type IWikiContentsGroup,
  type IWikiLink,
} from "@/components/docs";

const FARMING_DESCRIPTION =
  "Tilling the ground, sowing seeds and keeping bees: every crop and hive, how fast it grows, what speeds it up, and what a harvest brings in.";

/** A labelled row of link chips, or nothing when there are no links. */
function LinkChips({ label, links }: { label: string; links: readonly IWikiLink[] }): ReactElement | null {
  if (links.length === 0) {
    return null;
  }
  return (
    <WikiLinkRow label={label}>
      {links.map((link) => (
        <WikiLinkChip key={`${link.href}:${link.label}`} href={link.href} label={link.label} iconPath={link.icon_path} />
      ))}
    </WikiLinkRow>
  );
}

/** Links without repeats (an item can both sow a crop and come from its harvest). */
function uniqueLinks(links: readonly IWikiLink[]): IWikiLink[] {
  return links.filter((link, index) => links.findIndex((other) => other.href === link.href) === index);
}

function FarmBlockWikiEntry({ definition }: { definition: IFarmBlockDefinition }): ReactElement {
  const sources: IWikiLink[] = listFarmBlockSourceLinks(definition);
  return (
    <Card id={farmBlockWikiAnchorId(definition.block_type)} className="scroll-mt-4">
      <CardHeader className="flex flex-row items-start gap-4 space-y-0">
        {sources[0]?.icon_path && (
          <img
            src={sources[0].icon_path}
            alt=""
            aria-hidden
            className="h-16 w-16 shrink-0 select-none rounded-md border bg-black/20 object-contain p-1.5 [image-rendering:pixelated]"
          />
        )}
        <div className="flex min-w-0 flex-col gap-1.5">
          <CardTitle className="text-xl">{definition.display_name}</CardTitle>
          <CardDescription>{getBlockTypeDefinition(definition.block_type).description}</CardDescription>
          <div className="flex flex-row flex-wrap items-center gap-2">
            <Badge variant="default">{FARM_BLOCK_KIND_LABELS[definition.kind]}</Badge>
            {listHarvestTrainingTrees().map((tree) => (
              <Link key={tree.tree_id} href={`/docs/skills#${skillTreeWikiAnchorId(tree.tree_id)}`}>
                <Badge variant="secondary">Trains {tree.display_name}</Badge>
              </Link>
            ))}
            <code className="rounded bg-muted px-1.5 py-0.5 text-xs text-muted-foreground">
              {definition.block_type}
            </code>
          </div>
        </div>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <WikiStatList stats={buildFarmBlockWikiStats(definition)} />
        <LinkChips label="Items" links={uniqueLinks([...sources, ...listFarmHarvestItemLinks(definition)])} />
        <LinkChips label="Sped up by" links={listFarmGrowthBoostLinks(definition)} />
        <LinkChips label="Skills" links={listFarmHarvestSkillLinks(definition)} />
      </CardContent>
    </Card>
  );
}

const GETTING_STARTED_ANCHOR = "getting-started" as const satisfies string;
const KIT_ANCHOR = "farming-kit" as const satisfies string;
const CROPS_AND_HIVES_ANCHOR = "crops-and-hives" as const satisfies string;

/** The page's index: how a farm is started, then every growing block. */
function listFarmingWikiContents(
  definitions: readonly IFarmBlockDefinition[],
): IWikiContentsGroup[] {
  return [
    {
      title: "Getting started",
      href: inPageWikiHref(GETTING_STARTED_ANCHOR),
      links: [
        { href: inPageWikiHref(FARMING_TILLING_WIKI_ANCHOR), label: "Tilling" },
        { href: inPageWikiHref(KIT_ANCHOR), label: "Where to find the kit" },
        { href: inPageWikiHref(FARMING_WILD_HIVES_WIKI_ANCHOR), label: "Wild bee hives" },
      ],
    },
    {
      title: "Crops and hives",
      href: inPageWikiHref(CROPS_AND_HIVES_ANCHOR),
      links: definitions.map((definition) => ({
        href: inPageWikiHref(farmBlockWikiAnchorId(definition.block_type)),
        label: definition.display_name,
      })),
    },
  ];
}

/** Tilling, where the kit is found, and the wild hives: how a farm is started. */
function FarmingGettingStarted(): ReactElement {
  const generatorHref = `/docs/terrain-generators#${terrainGeneratorWikiAnchorId(BIOMES_TERRAIN_GENERATOR_ID)}`;
  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      <Card id={FARMING_TILLING_WIKI_ANCHOR} className="scroll-mt-4">
        <CardHeader className="flex flex-col gap-1.5 space-y-0">
          <CardTitle className="text-xl">Tilling</CardTitle>
          <CardDescription>
            A crop is sown on tilled soil: ground a hoe has turned over. The soil is a thin block lying
            on the ground, so it rests on what is beneath it — break the dirt block under tilled soil
            or a crop, and it goes too.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          <WikiStatList stats={buildTillingWikiStats()} />
          <LinkChips label="Tools" links={listTillingToolItems().map(itemWikiLink)} />
        </CardContent>
      </Card>
      <div className="flex flex-col gap-4">
        <Card id={KIT_ANCHOR} className="scroll-mt-4">
          <CardHeader className="flex flex-col gap-1.5 space-y-0">
            <CardTitle className="text-xl">Where to find the kit</CardTitle>
            <CardDescription>
              Nobody starts with a hoe or a seed: break blocks, slay mobs and bring in harvests.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            <WikiStatList stats={buildFarmingItemSourceWikiStats()} />
            <LinkChips label="Items" links={listFarmingStarterItems().map(itemWikiLink)} />
          </CardContent>
        </Card>
        <Card id={FARMING_WILD_HIVES_WIKI_ANCHOR} className="scroll-mt-4">
          <CardHeader className="flex flex-col gap-1.5 space-y-0">
            <CardTitle className="text-xl">Wild bee hives</CardTitle>
            <CardDescription>
              Bees nest in some of the trees the{" "}
              <Link href={generatorHref} className="underline underline-offset-2">
                biome generator
              </Link>{" "}
              grows: a wild hive hangs beside the trunk under the canopy, often part-way full already.
              Break it to carry it home and set it down among your flowers.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <WikiStatList stats={buildWildHiveWikiStats()} />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

export default function DocsFarmingPage(): ReactElement {
  const definitions: readonly IFarmBlockDefinition[] = listFarmBlockDefinitions();
  const trees = listHarvestTrainingTrees();

  return (
    <article className="flex flex-col gap-6">
      <DocsArticleHeader title="Farming" description={FARMING_DESCRIPTION}>
        <p className="text-sm text-muted-foreground">
          Some blocks grow by themselves: a crop sown on tilled soil grows stage by stage from seed to
          harvest, and a bee hive fills with honey. The world grows them every{" "}
          {FARMING_UPDATE_INTERVAL_SECONDS === 1
            ? "second"
            : `${FARMING_UPDATE_INTERVAL_SECONDS} seconds`}
          , wherever they stand, whether or not anyone is near. Each stage takes a set time at the base
          pace, and a block&rsquo;s surroundings speed it up: every boost below adds to the pace, so
          +100% grows twice as fast, and boosts that apply together add up.
        </p>
        <p className="text-sm text-muted-foreground">
          At its last stage a block can be harvested: right click it with anything in hand. A crop is
          replanted from its own seed and a hive is emptied, so each goes round again. Breaking a block
          at its last stage pays out the harvest too — a crop leaves its soil behind for the next
          sowing. Harvests are scaled by the{" "}
          {trees.map((tree, index) => (
            <span key={tree.tree_id}>
              {index > 0 && " and "}
              <Link href={`/docs/skills#${skillTreeWikiAnchorId(tree.tree_id)}`} className="underline underline-offset-2">
                {tree.display_name}
              </Link>
            </span>
          ))}{" "}
          skill tree&rsquo;s passives, and every harvest trains it.
        </p>
      </DocsArticleHeader>

      <WikiContentsCard groups={listFarmingWikiContents(definitions)} />

      <WikiSection anchor_id={GETTING_STARTED_ANCHOR} title="Getting started">
        <FarmingGettingStarted />
      </WikiSection>

      <WikiSection anchor_id={CROPS_AND_HIVES_ANCHOR} title="Crops and hives">
        {definitions.map((definition) => (
          <FarmBlockWikiEntry key={definition.block_type} definition={definition} />
        ))}
      </WikiSection>
    </article>
  );
}

export const metadata: Metadata = {
  title: "Farming",
  description: FARMING_DESCRIPTION,
};
