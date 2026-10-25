import "server-only";
import type { ReactElement } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@schemavaults/ui";
import { WikiStatList } from "@/components/docs";
import { NIGHT_SKY_WIKI_ANCHOR_ID, buildNightSkyWikiStats } from "./night-sky-wiki-stats";

/**
 * The atmospheres page's night sky card: the moon's phases, blood moons and
 * the monsters they bring, shooting stars and meteor showers, the aurora.
 */
export default function NightSkyWikiSection(): ReactElement {
  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h2 className="text-lg font-semibold">The night sky</h2>
        <p className="text-sm text-muted-foreground">
          Under an open sky the night has more than stars. The moon waxes
          and wanes from night to night, lit on the side facing the sun, and
          its phase is more than a look: the monsters of the dark answer to
          it.
        </p>
      </div>
      <Card id={NIGHT_SKY_WIKI_ANCHOR_ID} className="scroll-mt-4">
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
    </section>
  );
}
