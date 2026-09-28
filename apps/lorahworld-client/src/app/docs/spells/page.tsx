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
  listSpellDefinitions,
  MANA_REGEN_PER_SECOND,
  type SpellDefinition,
} from "@lorahworld/common/Combat";
import type { ItemTypeDefinition } from "@lorahworld/common/Inventory";
import {
  getPlayerStatDefinition,
  type PlayerStatDefinition,
} from "@lorahworld/common/PlayerStats";
import {
  buildSpellWikiStats,
  describeSpellEffect,
  DocsArticleHeader,
  findSkillTeachingSpell,
  itemWikiAnchorId,
  listItemTypesCastingSpell,
  playerStatWikiAnchorId,
  skillWikiAnchorId,
  spellWikiAnchorId,
  WikiStatList,
  type WikiStat,
} from "@/components/docs";

const SPELLS_DESCRIPTION =
  "Every spell a character can cast: what it costs, how often it can be cast, and what it does — how its projectile flies, or whom it mends.";

function SpellWikiEntry({ spell }: { spell: SpellDefinition }): ReactElement {
  const stats: WikiStat[] = buildSpellWikiStats(spell);
  const casters: ItemTypeDefinition[] = listItemTypesCastingSpell(
    spell.spell_id,
  );
  const governingStat: PlayerStatDefinition = getPlayerStatDefinition(
    spell.governing_stat,
  );
  const teacher = findSkillTeachingSpell(spell.spell_id);

  return (
    <Card id={spellWikiAnchorId(spell.spell_id)} className="scroll-mt-4">
      <CardHeader className="flex flex-row items-start gap-4 space-y-0">
        <img
          src={spell.icon_path}
          alt=""
          aria-hidden
          className="h-16 w-16 shrink-0 select-none rounded-md border bg-black/20 object-contain p-1.5 [image-rendering:pixelated]"
        />
        <div className="flex min-w-0 flex-col gap-1.5">
          <CardTitle className="text-xl">{spell.display_name}</CardTitle>
          <CardDescription>{spell.description}</CardDescription>
          <div className="flex flex-row flex-wrap items-center gap-2">
            <Badge variant="default">{spell.mana_cost} mana</Badge>
            <Badge variant="outline">{describeSpellEffect(spell)}</Badge>
            <Link
              href={`/docs/stats#${playerStatWikiAnchorId(spell.governing_stat)}`}
              className="inline-flex"
            >
              <Badge variant="secondary">{governingStat.display_name}</Badge>
            </Link>
            {teacher && (
              <Link
                href={`/docs/skills#${skillWikiAnchorId(teacher.skill_id)}`}
                className="inline-flex"
              >
                <Badge variant="outline">Taught by {teacher.display_name}</Badge>
              </Link>
            )}
            <code className="rounded bg-muted px-1.5 py-0.5 text-xs text-muted-foreground">
              {spell.spell_id}
            </code>
          </div>
        </div>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <WikiStatList stats={stats} />
        <div className="flex flex-row flex-wrap items-center gap-2 text-sm text-muted-foreground">
          <span>{teacher ? "Bind it to:" : "Cast with:"}</span>
          {casters.length > 0 ? (
            casters.map((item: ItemTypeDefinition) => (
              <Link
                key={item.item_type_id}
                href={`/docs/items#${itemWikiAnchorId(item.item_type_id)}`}
                className="flex flex-row items-center gap-1.5 rounded-md border px-2 py-1 transition-colors hover:bg-muted/60"
              >
                <img
                  src={item.icon_path}
                  alt=""
                  aria-hidden
                  className="h-5 w-5 select-none object-contain [image-rendering:pixelated]"
                />
                <span className="font-medium text-foreground">
                  {item.display_name}
                </span>
              </Link>
            ))
          ) : (
            <span>no item casts this spell yet.</span>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

export default function DocsSpellsPage(): ReactElement {
  const spells: readonly SpellDefinition[] = listSpellDefinitions();

  return (
    <article className="flex flex-col gap-6">
      <DocsArticleHeader title="Spells" description={SPELLS_DESCRIPTION}>
        <p className="text-sm text-muted-foreground">
          Casting spends mana, which refills on its own at{" "}
          {MANA_REGEN_PER_SECOND} per second while you are alive. Most spells
          are aimed with the camera and launch a projectile that flies in a
          straight line (a heavy one arcs down under its own weight) until it
          hits an entity, hits the terrain, or runs out of time — wounding
          what it strikes, or, for a healing orb, mending it (a mob included,
          and never its own caster); some loose a whole fan of them at once.
          A self-heal skips the projectile and mends the caster on the spot
          (or over a few seconds), and cannot be cast at full health. The
          server checks your mana and cooldown, so a cast it refuses simply
          never happens. Each spell is governed by one of the caster&apos;s
          magic stats, which scales its damage or healing — see{" "}
          <Link href="/docs/stats" className="underline underline-offset-2">
            Stats
          </Link>
          . Each staff casts its own spell; the rest are taught by the
          school&apos;s skill tree and bound to the staff — see{" "}
          <Link href="/docs/skills" className="underline underline-offset-2">
            Skills
          </Link>
          . Casting trains the school, and its passive skills make its spells
          hit harder, cost less and recast sooner.
        </p>
      </DocsArticleHeader>

      <section className="flex flex-col gap-4">
        {spells.map((spell: SpellDefinition) => (
          <SpellWikiEntry key={spell.spell_id} spell={spell} />
        ))}
      </section>
    </article>
  );
}

export const metadata: Metadata = {
  title: "Spells",
  description: SPELLS_DESCRIPTION,
};
