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
  listFishingCatches,
  type FishingCatchKind,
  type IFishingCatchDefinition,
} from "@lorahworld/common/Fishing";
import {
  SWIM_FLOAT_SUBMERSION,
  SWIM_SPEED_MULTIPLIER,
  SPRINT_SPEED_MULTIPLIER,
  WALK_SPEED,
} from "@lorahworld/common/physics";
import { BREATH_MAX_SECONDS } from "@lorahworld/common/physics/water/breath";
import { getItemTypeDefinition } from "@lorahworld/common/Inventory";
import {
  DocsArticleHeader,
  FISHING_CATCHES_WIKI_ANCHOR,
  FISHING_HOW_TO_WIKI_ANCHOR,
  FISHING_SWIMMING_WIKI_ANCHOR,
  FISHING_WATERS_WIKI_ANCHOR,
  FISHING_WIKI_WATERS,
  buildFishingRodWikiStats,
  describeFishingCatchShares,
  describeFishingWaterKinds,
  fishingCatchWikiAnchorId,
  inPageWikiHref,
  itemWikiLink,
  skillTreeWikiAnchorId,
  WikiContentsCard,
  WikiLinkChip,
  WikiLinkRow,
  WikiSection,
  WikiStatList,
  type IWikiContentsGroup,
} from "@/components/docs";

const FISHING_DESCRIPTION =
  "Swimming in deep water, and casting a line into it: how to fish, what bites in shallow, deep, cold and night-time water, and what a lucky line brings up.";

const KIND_LABELS: Readonly<Record<FishingCatchKind, string>> = {
  fish: "Fish",
  junk: "Junk",
  treasure: "Treasure",
};

function percent(share: number): string {
  if (share <= 0) {
    return "—";
  }
  return share < 0.01 ? "<1%" : `${Math.round(share * 100)}%`;
}

function quantityOf(definition: IFishingCatchDefinition): string {
  const quantity = definition.quantity;
  return typeof quantity === "number" ? String(quantity) : `${quantity[0]}–${quantity[1]}`;
}

/** The page's index: how to fish, swimming, the waters, then every catch. */
function listFishingWikiContents(catches: readonly IFishingCatchDefinition[]): IWikiContentsGroup[] {
  return [
    {
      title: "Fishing and swimming",
      href: inPageWikiHref(FISHING_HOW_TO_WIKI_ANCHOR),
      links: [
        { href: inPageWikiHref(FISHING_HOW_TO_WIKI_ANCHOR), label: "How to fish" },
        { href: inPageWikiHref(FISHING_SWIMMING_WIKI_ANCHOR), label: "Swimming" },
        { href: inPageWikiHref(FISHING_WATERS_WIKI_ANCHOR), label: "What bites where" },
      ],
    },
    {
      title: "The catch",
      href: inPageWikiHref(FISHING_CATCHES_WIKI_ANCHOR),
      links: catches.map((definition) => ({
        href: inPageWikiHref(fishingCatchWikiAnchorId(definition.catch_id)),
        label: definition.display_name,
      })),
    },
  ];
}

/** Each catch's share of what comes up in each kind of water. */
function FishingWatersTable({ catches }: { catches: readonly IFishingCatchDefinition[] }): ReactElement {
  return (
    <Card id={FISHING_WATERS_WIKI_ANCHOR} className="scroll-mt-4">
      <CardHeader className="flex flex-col gap-1.5 space-y-0">
        <CardTitle className="text-xl">What bites where</CardTitle>
        <CardDescription>
          Each catch&rsquo;s share of what a line brings up in each kind of water, without luck.{" "}
          {describeFishingWaterKinds()}
        </CardDescription>
      </CardHeader>
      <CardContent className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b text-muted-foreground">
              <th className="py-1.5 pr-3 font-medium">Catch</th>
              {FISHING_WIKI_WATERS.map(({ label }) => (
                <th key={label} className="px-2 py-1.5 text-right font-medium">
                  {label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {catches.map((definition) => (
              <tr key={definition.catch_id} className="border-b border-border/40">
                <td className="py-1.5 pr-3">
                  <Link
                    href={inPageWikiHref(fishingCatchWikiAnchorId(definition.catch_id))}
                    className="underline-offset-2 hover:underline"
                  >
                    {definition.display_name}
                  </Link>
                </td>
                {describeFishingCatchShares(definition.catch_id).map(({ label, share }) => (
                  <td key={label} className="px-2 py-1.5 text-right tabular-nums">
                    {percent(share)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </CardContent>
    </Card>
  );
}

function FishingCatchWikiEntry({ definition }: { definition: IFishingCatchDefinition }): ReactElement {
  const item = getItemTypeDefinition(definition.item_type_id);
  return (
    <Card id={fishingCatchWikiAnchorId(definition.catch_id)} className="scroll-mt-4">
      <CardHeader className="flex flex-row items-start gap-4 space-y-0">
        <img
          src={item.icon_path}
          alt=""
          aria-hidden
          className="h-16 w-16 shrink-0 select-none rounded-md border bg-black/20 object-contain p-1.5 [image-rendering:pixelated]"
        />
        <div className="flex min-w-0 flex-col gap-1.5">
          <CardTitle className="text-xl">{definition.display_name}</CardTitle>
          <CardDescription>{item.description}</CardDescription>
          <div className="flex flex-row flex-wrap items-center gap-2">
            <Badge variant={definition.kind === "treasure" ? "default" : "secondary"}>
              {KIND_LABELS[definition.kind]}
            </Badge>
            {definition.lucky && <Badge variant="outline">Luck draws it up</Badge>}
          </div>
        </div>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <WikiStatList
          stats={[
            { label: "Brings up", value: `${quantityOf(definition)} × ${item.display_name}` },
            {
              label: "Fishing experience",
              value: String(definition.experience),
              hint: "Earned by the Fishing skill tree each time it is reeled in",
            },
            ...describeFishingCatchShares(definition.catch_id)
              .filter(({ share }) => share > 0)
              .map(({ label, share }) => ({ label, value: percent(share), hint: "Its share of what comes up there" })),
          ]}
        />
        <WikiLinkRow label="Item">
          <WikiLinkChip href={itemWikiLink(item).href} label={item.display_name} iconPath={item.icon_path} />
        </WikiLinkRow>
      </CardContent>
    </Card>
  );
}

export default function DocsFishingPage(): ReactElement {
  const catches: readonly IFishingCatchDefinition[] = listFishingCatches();
  const rod = getItemTypeDefinition("fishing_rod");
  const swimSpeed: number = WALK_SPEED * SWIM_SPEED_MULTIPLIER;
  return (
    <article className="flex flex-col gap-6">
      <DocsArticleHeader title="Fishing" description={FISHING_DESCRIPTION}>
        <p className="text-sm text-muted-foreground">
          Water deeper than you can stand in holds you up: you swim. A fishing rod — three sticks and two
          twists of fibre (tall grass or wool), made by hand — casts a line into it, and what bites depends
          on the water: how deep it is, whether it runs cold, and whether it is night. Every catch trains the{" "}
          <Link href={`/docs/skills#${skillTreeWikiAnchorId("fishing")}`} className="underline underline-offset-2">
            Fishing
          </Link>{" "}
          skill tree, whose passives bring bites sooner, keep fish on the hook longer and draw up rarer fish
          and treasure.
        </p>
      </DocsArticleHeader>

      <WikiContentsCard groups={listFishingWikiContents(catches)} />

      <WikiSection anchor_id={FISHING_HOW_TO_WIKI_ANCHOR} title="Fishing and swimming">
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <Card className="scroll-mt-4">
            <CardHeader className="flex flex-col gap-1.5 space-y-0">
              <CardTitle className="text-xl">How to fish</CardTitle>
              <CardDescription>
                With the rod in hand, aim at open water and right click (Use on touch and a gamepad): the
                float flies out and settles on the surface. When a fish bites it is pulled under with a
                splash — right click again to reel it in. Reel in too early and the line comes back
                empty; too late and the fish gets away, though another will bite before long. A catch
                goes straight into your pockets.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
              <WikiStatList stats={buildFishingRodWikiStats()} />
              <WikiLinkRow label="Item">
                <WikiLinkChip href={itemWikiLink(rod).href} label={rod.display_name} iconPath={rod.icon_path} />
              </WikiLinkRow>
            </CardContent>
          </Card>
          <Card id={FISHING_SWIMMING_WIKI_ANCHOR} className="scroll-mt-4">
            <CardHeader className="flex flex-col gap-1.5 space-y-0">
              <CardTitle className="text-xl">Swimming</CardTitle>
              <CardDescription>
                In water too deep to stand in you float with the waterline at your neck, treading water.
                Swim along at {swimSpeed.toFixed(1)} blocks a second — sprint for a front crawl{" "}
                {SPRINT_SPEED_MULTIPLIER}× as fast, paid for in stamina. Hold jump to kick up higher in
                the water and crouch to dive; let go and you float back up. Under water you hold your
                breath for {BREATH_MAX_SECONDS} seconds before you start to drown. To climb out up a bank
                or a pier no more than a block over the water, swim at it holding jump.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <WikiStatList
                stats={[
                  { label: "Swimming speed", value: `${swimSpeed.toFixed(1)} blocks/s`, hint: "Sprinting swims faster" },
                  {
                    label: "Floats",
                    value: `${Math.round(SWIM_FLOAT_SUBMERSION * 100)}% under`,
                    hint: "Of your height; shallower water than that you wade through on the bottom",
                  },
                  { label: "Breath", value: `${BREATH_MAX_SECONDS} s`, hint: "A potion of water breathing keeps you breathing" },
                ]}
              />
            </CardContent>
          </Card>
        </div>
        <FishingWatersTable catches={catches} />
      </WikiSection>

      <WikiSection anchor_id={FISHING_CATCHES_WIKI_ANCHOR} title="The catch">
        {catches.map((definition) => (
          <FishingCatchWikiEntry key={definition.catch_id} definition={definition} />
        ))}
      </WikiSection>
    </article>
  );
}

export const metadata: Metadata = {
  title: "Fishing",
  description: FISHING_DESCRIPTION,
};
