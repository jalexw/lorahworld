import "server-only";
import type { ReactElement } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@schemavaults/ui";
import { WikiSection, WikiStatList } from "@/components/docs";
import { NIGHT_SKY_WIKI_ANCHOR_ID, buildNightSkyWikiStats } from "./night-sky-wiki-stats";

/**
 * The atmospheres page's night sky card: the moon's phases, blood moons and
 * the monsters they bring, shooting stars and meteor showers, the aurora.
 */
export default function NightSkyWikiSection(): ReactElement {
  return (
    <WikiSection
      anchor_id={NIGHT_SKY_WIKI_ANCHOR_ID}
      title="The night sky"
      description={
        <>
          Under an open sky the night has more than stars. The moon waxes
          and wanes from night to night, lit on the side facing the sun, and
          its phase is more than a look: the monsters of the dark answer to
          it.
        </>
      }
    >
      <Card>
        <CardHeader className="flex flex-col gap-1.5 space-y-0">
          <CardTitle className="text-xl">Moon, meteors and aurora</CardTitle>
          <CardDescription>
            Only where the atmosphere has a moon and stars, and only while
            the weather is clear enough to see them — though the blood
            moon&rsquo;s monsters come out whatever the weather.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          <WikiStatList stats={buildNightSkyWikiStats()} />
        </CardContent>
      </Card>
    </WikiSection>
  );
}
