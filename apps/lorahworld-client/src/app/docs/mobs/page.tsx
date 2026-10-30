import "server-only";
import type { ReactElement } from "react";
import type { Metadata } from "next";
import {
  Badge,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@schemavaults/ui";
import {
  listAmbientSpawnPool,
  MAX_HOSTILE_MOBS_PER_WORLD,
  MAX_PASSIVE_MOBS_PER_WORLD,
  MOB_DAYLIGHT_DESPAWN_DISTANCE,
  MOB_DESPAWN_AFTER_SECONDS,
  MOB_DESPAWN_DISTANCE,
  MOB_FLEE_SECONDS,
  MOB_SPAWN_INTERVAL_SECONDS,
  MOB_SPAWN_MAX_RADIUS,
  MOB_SPAWN_MIN_RADIUS,
  type MobTypeDefinition,
} from "@lorahworld/common/Combat";
import Link from "next/link";
import {
  buildMobWikiStats,
  DocsArticleHeader,
  listGarrisonOnlyMobTypes,
  listDungeonOnlyMobTypes,
  listMobPreviewVariantOptions,
  listMobWikiSections,
  listStructuresGarrisonedBy,
  mobContentsLink,
  MobPreview,
  mobWikiAnchorId,
  structureWikiAnchorId,
  WikiContentsCard,
  wikiContentsGroup,
  WikiSection,
  WikiStatList,
  type IWikiSection,
  type WikiStat,
} from "@/components/docs";

const MOBS_DESCRIPTION =
  "Every creature that spawns in the world — the monsters of the night and the animals of the day — what it does to you, and what it looks like from every angle.";

function MobWikiEntry({
  definition,
}: {
  definition: MobTypeDefinition;
}): ReactElement {
  const stats: WikiStat[] = buildMobWikiStats(definition);
  const structures = listStructuresGarrisonedBy(definition.mob_type_id);

  return (
    <Card id={mobWikiAnchorId(definition.mob_type_id)} className="scroll-mt-4">
      <CardHeader className="flex flex-col gap-1.5 space-y-0">
        <CardTitle className="text-xl">{definition.display_name}</CardTitle>
        <div className="flex flex-row flex-wrap items-center gap-2">
          <Badge variant="default">{definition.max_health} health</Badge>
          {definition.temperament === "passive" ? (
            <Badge variant="secondary">Passive</Badge>
          ) : (
            <Badge variant="secondary">
              {definition.attack_damage} damage per hit
            </Badge>
          )}
          {definition.ranged_attack && <Badge variant="outline">Ranged</Badge>}
          {structures.map((structure) => (
            <Link
              key={structure.structure_id}
              href={`/docs/structures#${structureWikiAnchorId(structure.structure_id)}`}
              className="text-xs underline-offset-4 hover:underline"
            >
              Guards {structure.display_name}s
            </Link>
          ))}
          <code className="rounded bg-muted px-1.5 py-0.5 text-xs text-muted-foreground">
            {definition.mob_type_id}
          </code>
        </div>
      </CardHeader>
      <CardContent className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <MobPreview
          mob_type_id={definition.mob_type_id}
          display_name={definition.display_name}
          variants={listMobPreviewVariantOptions(definition)}
        />
        <WikiStatList stats={stats} />
      </CardContent>
    </Card>
  );
}

export default function DocsMobsPage(): ReactElement {
  const sections: IWikiSection<MobTypeDefinition>[] = listMobWikiSections();
  const garrisonOnly: readonly MobTypeDefinition[] = listGarrisonOnlyMobTypes();
  const dungeonOnly: readonly MobTypeDefinition[] = listDungeonOnlyMobTypes();
  // The hostile creatures that come out by day (the bear), in words
  const dayHunters: string = listAmbientSpawnPool("daylight")
    .filter((mob) => mob.temperament === "hostile")
    .map((mob) => mob.display_name.toLowerCase())
    .join(" or ");

  return (
    <article className="flex flex-col gap-6">
      <DocsArticleHeader title="Mobs" description={MOBS_DESCRIPTION}>
        <p className="text-sm text-muted-foreground">
          What comes out depends on the light. In the dark — at night, under
          a dark enough storm, or at any hour in a cavern — a world tops
          itself up to {MAX_HOSTILE_MOBS_PER_WORLD} monsters; by day it puts
          out up to {MAX_PASSIVE_MOBS_PER_WORLD} animals instead, and none of
          the night&rsquo;s monsters
          {dayHunters && (
            <> — though now and then a {dayHunters} that will not stand for company</>
          )}
          . Either way it tries to place one every{" "}
          {MOB_SPAWN_INTERVAL_SECONDS} seconds in a ring{" "}
          {MOB_SPAWN_MIN_RADIUS}–{MOB_SPAWN_MAX_RADIUS} units around a living
          player, and never within {MOB_SPAWN_MIN_RADIUS} units of anyone —
          beyond every monster&rsquo;s aggro radius, so a fresh spawn wanders
          into view rather than appearing at your side. Empty worlds spawn
          nothing. A monster wanders aimlessly until a player strays inside
          its aggro radius, then chases them down and swings whenever it is
          in range and off cooldown — or, for a ranged mob, hurls a
          projectile and keeps its distance. A grazing animal never attacks: it
          wanders, stops to graze, and bolts from whatever hurts it for{" "}
          {MOB_FLEE_SECONDS} seconds. Each world can narrow this down: a
          peaceful world only ever gets its grazing animals (nothing that
          attacks, no structure garrisons), and a world set to no mobs gets
          nothing at all. Which one spawns is a weighted roll among the mobs
          of the current light that may spawn on the ground at the chosen
          spot (a few only ever spawn in certain biomes: see each entry&rsquo;s
          &ldquo;Spawns in&rdquo;), so the rarer types show up less often — and
          a roll landing on a type with no room left spawns nothing that
          time, so a rare one stays rare however full the world is
          {garrisonOnly.length > 0 && (
            <>
              ; {garrisonOnly.map((mob) => `${mob.display_name}s`).join(" and ")}{" "}
              never spawn at random at all, only as the garrison of a{" "}
              <Link href="/docs/structures" className="underline underline-offset-4">
                structure
              </Link>
            </>
          )}
          {dungeonOnly.length > 0 && (
            <>
              ; {dungeonOnly.map((mob) => `${mob.display_name}s`).join(", ").replace(/, ([^,]*)$/, " and $1")}{" "}
              are only ever met in{" "}
              <Link href="/docs/dungeons" className="underline underline-offset-4">
                dungeons
              </Link>
            </>
          )}
          . Some come in more than one coat, rolled as they spawn; only the
          look differs.
        </p>
        <p className="text-sm text-muted-foreground">
          In the overworld, mobs do not follow you forever. One that has been
          more than {MOB_DESPAWN_DISTANCE} units from every player in the
          world for {MOB_DESPAWN_AFTER_SECONDS} seconds straight quietly
          despawns, freeing its slot for a fresh spawn near whoever is still
          playing; wandering back within range before then resets its clock.
          A world everyone has left drains its mobs the same way. Come
          daylight, the night&rsquo;s monsters count as distant from just{" "}
          {MOB_DAYLIGHT_DESPAWN_DISTANCE} units, so the ones nobody is
          fighting melt away with the dawn (a structure&rsquo;s guards hold
          their posts). Each world
          chooses this: dungeon-style worlds set to never despawn keep every
          monster until someone kills it, so clearing the place means
          clearing it.
        </p>
        <p className="text-sm text-muted-foreground">
          Each preview below is the mob&rsquo;s actual in-game model, rendered
          in your browser — drag it around to look at the thing that is about
          to bite you, or the one you are about to have for dinner, and try
          each coat on the mobs that come in several.
        </p>
      </DocsArticleHeader>

      <WikiContentsCard
        groups={sections.map((section) => wikiContentsGroup(section, mobContentsLink))}
      />

      {sections.map((section) => (
        <WikiSection key={section.anchor_id} anchor_id={section.anchor_id} title={section.title}>
          {section.entries.map((definition: MobTypeDefinition) => (
            <MobWikiEntry key={definition.mob_type_id} definition={definition} />
          ))}
        </WikiSection>
      ))}
    </article>
  );
}

export const metadata: Metadata = {
  title: "Mobs",
  description: MOBS_DESCRIPTION,
};
