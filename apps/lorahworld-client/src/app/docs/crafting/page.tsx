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
  CRAFTING_CATEGORY_NAMES,
  CRAFTING_MATERIAL_GROUPS,
  CRAFTING_STATION_REACH,
  MAX_CRAFT_COUNT,
  craftingCategoryIds,
  craftingMaterialGroupIds,
  getCraftingStationDefinition,
  listCraftingRecipesAtStation,
  listCraftingRecipesInCategory,
  listCraftingStationDefinitions,
  type ICraftingMaterialGroup,
  type ICraftingRecipeDefinition,
  type ICraftingStationDefinition,
} from "@lorahworld/common/Crafting";
import {
  MAX_EXTRA_POTION_CHANCE,
  listPotionDefinitions,
  type IPotionDefinition,
} from "@lorahworld/common/Potions";
import { getItemTypeDefinition } from "@lorahworld/common/Inventory";
import { getStatusEffectDefinition } from "@lorahworld/common/StatusEffects";
import {
  buildCraftingRecipeWikiStats,
  buildCraftingStationWikiStats,
  buildPotionWikiStats,
  craftingIngredientWikiLink,
  craftingRecipeWikiAnchorId,
  craftingRecipeWikiLink,
  craftingStationWikiAnchorId,
  craftingStationWikiHref,
  CRAFTING_MATERIAL_GROUPS_WIKI_ANCHOR,
  CRAFTING_POTIONS_WIKI_ANCHOR,
  CRAFTING_STATIONS_WIKI_ANCHOR,
  describeCraftingRecipe,
  describeCraftingRecipeStation,
  DocsArticleHeader,
  findPotionRecipe,
  formatDistance,
  formatPercent,
  itemWikiLink,
  listCraftingStationItems,
  materialGroupWikiAnchorId,
  potionWikiAnchorId,
  skillTreeWikiAnchorId,
  statusEffectWikiHref,
  WikiLinkChip,
  WikiLinkRow,
  WikiStatList,
  type IWikiLink,
} from "@/components/docs";

const CRAFTING_DESCRIPTION =
  "Turning what you gather into something new: every recipe — by hand, at a workbench, over a campfire or brewed at an alchemy table — the stations they need, and every potion and what drinking it does.";

const KBD_CLASS = "rounded border px-1 text-xs";

/** A labelled row of link chips, or nothing when there are no links. */
function LinkChips({ label, links }: { label: string; links: readonly IWikiLink[] }): ReactElement | null {
  if (links.length === 0) {
    return null;
  }
  return (
    <WikiLinkRow label={label}>
      {links.map((link) => (
        <WikiLinkChip
          key={`${link.href}:${link.label}`}
          href={link.href}
          label={link.label}
          iconPath={link.icon_path}
        />
      ))}
    </WikiLinkRow>
  );
}

/** A pixel-art icon in the wiki's framed square. */
function EntryIcon({ src }: { src: string }): ReactElement {
  return (
    <img
      src={src}
      alt=""
      aria-hidden
      className="h-16 w-16 shrink-0 select-none rounded-md border bg-black/20 object-contain p-1.5 [image-rendering:pixelated]"
    />
  );
}

function StationWikiEntry({ station }: { station: ICraftingStationDefinition }): ReactElement {
  const items = listCraftingStationItems(station);
  return (
    <Card id={craftingStationWikiAnchorId(station.station_id)} className="scroll-mt-4">
      <CardHeader className="flex flex-row items-start gap-4 space-y-0">
        {items[0] && <EntryIcon src={items[0].icon_path} />}
        <div className="flex min-w-0 flex-col gap-1.5">
          <CardTitle className="text-xl">{station.display_name}</CardTitle>
          <CardDescription>{station.description}</CardDescription>
        </div>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <WikiStatList stats={buildCraftingStationWikiStats(station)} />
        <LinkChips label="Placed from:" links={items.map(itemWikiLink)} />
        <LinkChips
          label="Made here:"
          links={listCraftingRecipesAtStation(station.station_id).map(craftingRecipeWikiLink)}
        />
      </CardContent>
    </Card>
  );
}

function RecipeWikiEntry({ recipe }: { recipe: ICraftingRecipeDefinition }): ReactElement {
  const output = getItemTypeDefinition(recipe.output.item_type_id);
  return (
    <Card id={craftingRecipeWikiAnchorId(recipe.recipe_id)} className="scroll-mt-4">
      <CardHeader className="flex flex-row items-start gap-4 space-y-0">
        <EntryIcon src={output.icon_path} />
        <div className="flex min-w-0 flex-col gap-1.5">
          <CardTitle className="text-xl">{describeCraftingRecipe(recipe)}</CardTitle>
          <CardDescription>{output.description}</CardDescription>
          <div className="flex flex-row flex-wrap items-center gap-2">
            <Badge variant={recipe.station === null ? "secondary" : "default"}>
              {describeCraftingRecipeStation(recipe)}
            </Badge>
            <code className="rounded bg-muted px-1.5 py-0.5 text-xs text-muted-foreground">
              {recipe.recipe_id}
            </code>
          </div>
        </div>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <WikiStatList stats={buildCraftingRecipeWikiStats(recipe)} />
        <LinkChips label="Ingredients:" links={recipe.ingredients.map(craftingIngredientWikiLink)} />
        <LinkChips label="Makes:" links={[itemWikiLink(output)]} />
        {recipe.station !== null && (
          <LinkChips
            label="Station:"
            links={[
              {
                href: craftingStationWikiHref(recipe.station),
                label: getCraftingStationDefinition(recipe.station).display_name,
              },
            ]}
          />
        )}
      </CardContent>
    </Card>
  );
}

function MaterialGroupWikiEntry({ group }: { group: ICraftingMaterialGroup }): ReactElement {
  return (
    <Card id={materialGroupWikiAnchorId(group.group_id)} className="scroll-mt-4">
      <CardHeader>
        <CardTitle className="text-lg">{group.display_name}</CardTitle>
        <CardDescription>
          A recipe asking for this takes any of these, in any mix.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <LinkChips
          label="Any of:"
          links={group.item_type_ids.map((item_type_id) => itemWikiLink(getItemTypeDefinition(item_type_id)))}
        />
      </CardContent>
    </Card>
  );
}

/** The potion's three liquid colours, light to dark. */
function PotionSwatch({ potion }: { potion: IPotionDefinition }): ReactElement {
  return (
    <span className="flex flex-row overflow-hidden rounded border" aria-label="Its colour">
      {[potion.colors.light, potion.colors.mid, potion.colors.dark].map((color) => (
        <span key={color} className="h-4 w-4" style={{ backgroundColor: color }} />
      ))}
    </span>
  );
}

function PotionWikiEntry({ potion }: { potion: IPotionDefinition }): ReactElement {
  const item = getItemTypeDefinition(potion.item_type_id);
  const recipe = findPotionRecipe(potion);
  return (
    <Card id={potionWikiAnchorId(potion.potion_id)} className="scroll-mt-4">
      <CardHeader className="flex flex-row items-start gap-4 space-y-0">
        <EntryIcon src={item.icon_path} />
        <div className="flex min-w-0 flex-col gap-1.5">
          <CardTitle className="text-xl">{potion.display_name}</CardTitle>
          <CardDescription>{potion.description}</CardDescription>
          <div className="flex flex-row flex-wrap items-center gap-2">
            <PotionSwatch potion={potion} />
            <code className="rounded bg-muted px-1.5 py-0.5 text-xs text-muted-foreground">
              {potion.potion_id}
            </code>
          </div>
        </div>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <WikiStatList stats={buildPotionWikiStats(potion.potion_id)} />
        <LinkChips
          label="Lays:"
          links={potion.effects.map((grant) => {
            const effect = getStatusEffectDefinition(grant.effect_id);
            return {
              href: statusEffectWikiHref(grant.effect_id),
              label: effect.display_name,
              icon_path: effect.icon_path,
            };
          })}
        />
        <LinkChips label="Brewed by:" links={recipe ? [craftingRecipeWikiLink(recipe)] : []} />
        <LinkChips label="Item:" links={[itemWikiLink(item)]} />
      </CardContent>
    </Card>
  );
}

export default function DocsCraftingPage(): ReactElement {
  return (
    <article className="flex flex-col gap-6">
      <DocsArticleHeader title="Crafting" description={CRAFTING_DESCRIPTION}>
        <p className="text-sm text-muted-foreground">
          Press <kbd className={KBD_CLASS}>B</kbd> — or the Crafting button in
          the touch controls&rsquo; menu row — to open the crafting dialog
          anywhere, or right click a crafting station to open it on that
          station&rsquo;s recipes. Some recipes are made by hand wherever you
          stand; the rest need their station within{" "}
          {formatDistance(CRAFTING_STATION_REACH)} of you. A craft takes its
          ingredients out of your pockets — the backpack first, the hotbar
          last — and puts what it makes back in; it is refused when an
          ingredient is short or there is no room for the result. Up to{" "}
          {MAX_CRAFT_COUNT} crafts can be asked for at once, stopping at the
          first that cannot be made.
        </p>
        <p className="text-sm text-muted-foreground">
          Every potion is brewed at an alchemy table in a glass flask, and
          every brew trains{" "}
          <Link href={`/docs/skills#${skillTreeWikiAnchorId("alchemy")}`} className="underline underline-offset-2">
            Alchemy
          </Link>
          . An alchemist&rsquo;s skills work twice over: the potions they{" "}
          <em>drink</em> restore more and last longer, and the potions they{" "}
          <em>brew</em> sometimes fill a second flask — never more often than{" "}
          {formatPercent(MAX_EXTRA_POTION_CHANCE)} of the time, however many
          skills stack. Right click with a potion in hand to drink it.
        </p>
      </DocsArticleHeader>

      <section id={CRAFTING_STATIONS_WIKI_ANCHOR} className="flex scroll-mt-4 flex-col gap-4">
        <h2 className="text-2xl font-semibold">Stations</h2>
        {listCraftingStationDefinitions().map((station) => (
          <StationWikiEntry key={station.station_id} station={station} />
        ))}
      </section>

      {craftingCategoryIds.map((category) => (
        <section key={category} id={`recipes-${category}`} className="flex scroll-mt-4 flex-col gap-4">
          <h2 className="text-2xl font-semibold">{CRAFTING_CATEGORY_NAMES[category]}</h2>
          {listCraftingRecipesInCategory(category).map((recipe) => (
            <RecipeWikiEntry key={recipe.recipe_id} recipe={recipe} />
          ))}
        </section>
      ))}

      <section id={CRAFTING_MATERIAL_GROUPS_WIKI_ANCHOR} className="flex scroll-mt-4 flex-col gap-4">
        <h2 className="text-2xl font-semibold">Material groups</h2>
        <p className="text-sm text-muted-foreground">
          Where a recipe asks for &ldquo;any log&rdquo; or &ldquo;a red
          flower&rdquo;, any of the group&rsquo;s items will do.
        </p>
        {craftingMaterialGroupIds.map((group_id) => (
          <MaterialGroupWikiEntry key={group_id} group={CRAFTING_MATERIAL_GROUPS[group_id]} />
        ))}
      </section>

      <section id={CRAFTING_POTIONS_WIKI_ANCHOR} className="flex scroll-mt-4 flex-col gap-4">
        <h2 className="text-2xl font-semibold">Potions</h2>
        <p className="text-sm text-muted-foreground">
          What each potion does when drunk, before the drinker&rsquo;s
          alchemy makes it stronger or longer. A draught that only restores
          is kept rather than wasted when there is nothing to restore; one
          that lays an effect refreshes it if it is already on you.
        </p>
        {listPotionDefinitions().map((potion) => (
          <PotionWikiEntry key={potion.potion_id} potion={potion} />
        ))}
      </section>
    </article>
  );
}

export const metadata: Metadata = {
  title: "Crafting",
  description: CRAFTING_DESCRIPTION,
};
