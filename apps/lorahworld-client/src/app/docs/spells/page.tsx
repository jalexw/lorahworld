import "server-only";
import type { ReactElement } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import {
  MANA_REGEN_PER_SECOND,
  type SpellDefinition,
} from "@lorahworld/common/Combat";
import { WAND_SPELL_FOCUS } from "@lorahworld/common/Inventory";
import {
  DocsArticleHeader,
  formatPercent,
  listSpellWikiSections,
  skillTreeWikiAnchorId,
  spellContentsLink,
  STATUS_EFFECTS_WIKI_HREF,
  WikiContentsCard,
  wikiContentsGroup,
  WikiSection,
  type ISpellSchoolWikiSection,
} from "@/components/docs";
import SpellWikiEntry from "./spell-wiki-entry";

const SPELLS_DESCRIPTION =
  "Every spell a character can cast: what it costs, how often it can be cast, and what it does — how its projectile flies, whom it mends or quickens, and where it strikes.";

export default function DocsSpellsPage(): ReactElement {
  const sections: ISpellSchoolWikiSection[] = listSpellWikiSections();

  return (
    <article className="flex flex-col gap-6">
      <DocsArticleHeader title="Spells" description={SPELLS_DESCRIPTION}>
        <p className="text-sm text-muted-foreground">
          Casting spends mana, which refills on its own at{" "}
          {MANA_REGEN_PER_SECOND} per second while you are alive. Most spells
          are aimed with the camera and launch a projectile that flies in a
          straight line (a heavy one arcs down under its own weight) until it
          hits an entity, hits the terrain, or runs out of time — wounding
          what it strikes (some chill or bind a mob as well), or, for a
          healing orb, mending it (a mob included, and never its own caster);
          some loose a whole fan of them at once. A self-heal skips the
          projectile and mends the caster on the spot (or over a few
          seconds), and cannot be cast at full health. The server checks your
          mana and cooldown, so a cast it refuses simply never happens. Each
          spell is governed by one of the caster&apos;s magic stats, which
          scales its damage or healing and stretches the effects it lays — see{" "}
          <Link href="/docs/stats" className="underline underline-offset-2">
            Stats
          </Link>
          .
        </p>
        <p className="text-sm text-muted-foreground">
          Other spells lay{" "}
          <Link href={STATUS_EFFECTS_WIKI_HREF} className="underline underline-offset-2">
            status effects
          </Link>
          : a buff on the caster, on every player round them, or — flown
          through the mobs in its way — on the ally an orb reaches; or strike
          every mob round the point you aim at, or round your own feet, at
          once. The strongest have a recast of their own on top of the
          cooldown every spell shares, so other spells are ready long before
          they are. Every spell is cast through a focus: a staff casts it as
          its entry says, a wand quicker but softer (
          {formatPercent(WAND_SPELL_FOCUS.cooldown_multiplier)} of the
          cooldown, {formatPercent(WAND_SPELL_FOCUS.power_multiplier)} of the
          damage and healing). Each focus casts its own spells; the rest are
          taught by the school&apos;s skill tree and bound to the focus — see{" "}
          <Link href="/docs/skills" className="underline underline-offset-2">
            Skills
          </Link>
          {" "}— and each school&apos;s greatest spell can only be learned with
          its grimoire in hand. Casting trains the school, and its passive
          skills make its spells hit harder, cost less, last longer and
          recast sooner.
        </p>
      </DocsArticleHeader>

      <WikiContentsCard
        groups={sections.map((section) => wikiContentsGroup(section, spellContentsLink))}
      />

      {sections.map((section) => (
        <WikiSection
          key={section.anchor_id}
          anchor_id={section.anchor_id}
          title={section.title}
          description={
            <>
              Every cast trains the{" "}
              <Link
                href={`/docs/skills#${skillTreeWikiAnchorId(section.tree_id)}`}
                className="underline underline-offset-2"
              >
                {section.title}
              </Link>{" "}
              skill tree.
            </>
          }
        >
          {section.entries.map((spell: SpellDefinition) => (
            <SpellWikiEntry key={spell.spell_id} spell={spell} />
          ))}
        </WikiSection>
      ))}
    </article>
  );
}

export const metadata: Metadata = {
  title: "Spells",
  description: SPELLS_DESCRIPTION,
};
