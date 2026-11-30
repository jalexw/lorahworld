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
import { getNpcTypeDefinition } from "@lorahworld/common/Npcs";
import { listQuestsGivenBy, type IQuestDefinition } from "@lorahworld/common/Quests";
import {
  buildQuestWikiStats,
  DocsArticleHeader,
  inPageWikiHref,
  listQuestGivers,
  listQuestRewardLinks,
  questWikiAnchorId,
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

const QUESTS_DESCRIPTION =
  "The work the villagers give: who gives each quest, what it asks of you, what it pays — and how taking quests on and handing them in works.";

function QuestWikiEntry({ quest }: { quest: IQuestDefinition }): ReactElement {
  const rewards = listQuestRewardLinks(quest);
  return (
    <Card id={questWikiAnchorId(quest.quest_id)} className="scroll-mt-4">
      <CardHeader className="flex flex-col gap-1.5">
        <CardTitle className="text-xl">{quest.display_name}</CardTitle>
        <CardDescription>{quest.summary}</CardDescription>
        <div className="flex flex-row flex-wrap items-center gap-2">
          {quest.repeatable && <Badge>Repeatable</Badge>}
          <Badge variant="outline">{quest.objective.kind === "slay" ? "Hunt" : quest.objective.kind === "gather" ? "Gather" : "Dungeons"}</Badge>
          <code className="rounded bg-muted px-1.5 py-0.5 text-xs text-muted-foreground">{quest.quest_id}</code>
        </div>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <p className="text-sm italic text-muted-foreground">&ldquo;{quest.dialog.offer[0]}&rdquo;</p>
        <WikiStatList stats={buildQuestWikiStats(quest)} />
        {rewards.length > 0 && (
          <WikiLinkRow label="Pays:">
            {rewards.map((link) => (
              <WikiLinkChip key={link.href + link.label} href={link.href} label={link.label} iconPath={link.icon_path} />
            ))}
          </WikiLinkRow>
        )}
      </CardContent>
    </Card>
  );
}

function questContentsLink(quest: IQuestDefinition): IWikiLink {
  return { href: inPageWikiHref(questWikiAnchorId(quest.quest_id)), label: quest.display_name };
}

export default function DocsQuestsPage(): ReactElement {
  const sections: IWikiSection<IQuestDefinition>[] = listQuestGivers().map((giver) => ({
    anchor_id: wikiSectionAnchorId("quests-of", giver.replaceAll("_", "-")),
    title: `The ${getNpcTypeDefinition(giver).display_name}'s quests`,
    entries: [...listQuestsGivenBy(giver)],
  }));
  return (
    <article className="flex flex-col gap-6">
      <DocsArticleHeader title="Quests" description={QUESTS_DESCRIPTION}>
        <p className="text-sm text-muted-foreground">
          Every world&apos;s spawn stands in a town, and villages lie out in
          the wilds beyond it. Their people — the elder, the hunter, the
          farmer, the innkeeper and the watch captain (see{" "}
          <Link href="/docs/people" className="underline underline-offset-2">
            People
          </Link>
          ) — have work for a hero. A gold ! floats over a villager with a
          quest on offer: talk to them and ask about it to take it on. Your
          quests show in the top-right corner with how far along each is.
        </p>
        <p className="text-sm text-muted-foreground">
          Hunting quests count the monsters and beasts you land the killing
          blow on; gathering quests the items you carry (the giver takes
          them); dungeon quests every dungeon cleared with you inside it.
          Once one is done a gold ? floats over its giver — hand it in to any
          village&apos;s, not only the one you took it from. Some are
          standing orders you can take again and again; some are only
          offered once you have done another. Talk to a giver to give a
          quest up.
        </p>
      </DocsArticleHeader>

      <WikiContentsCard groups={sections.map((section) => wikiContentsGroup(section, questContentsLink))} />

      {sections.map((section) => (
        <WikiSection key={section.anchor_id} anchor_id={section.anchor_id} title={section.title}>
          {section.entries.map((quest) => (
            <QuestWikiEntry key={quest.quest_id} quest={quest} />
          ))}
        </WikiSection>
      ))}
    </article>
  );
}

export const metadata: Metadata = {
  title: "Quests",
  description: QUESTS_DESCRIPTION,
};
