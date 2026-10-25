import "server-only";
import type { ReactElement } from "react";
import type { Metadata } from "next";
import {
  Badge,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@schemavaults/ui";
import {
  getAtmosphereTypeDefinition,
  DEFAULT_ATMOSPHERE_TYPE_ID,
  listAtmosphereTypeDefinitions,
  listWeatherConditionDefinitions,
  type IAtmosphereTypeDefinition,
  type IWeatherConditionDefinition,
} from "@lorahworld/common/Atmosphere";
import {
  atmosphereWikiAnchorId,
  buildAtmosphereWikiStats,
  buildWeatherConditionWikiStats,
  DocsArticleHeader,
  isDefaultAtmosphere,
  weatherConditionWikiAnchorId,
  WikiStatList,
  type WikiStat,
} from "@/components/docs";
import NightSkyWikiSection from "./night-sky-wiki-section";

const ATMOSPHERES_DESCRIPTION =
  "Every atmosphere a world can have — its sky, fog and light, its sun, moon and stars — and the weather that can roll through it.";

function AtmosphereWikiEntry({
  atmosphere,
}: {
  atmosphere: IAtmosphereTypeDefinition;
}): ReactElement {
  const stats: WikiStat[] = buildAtmosphereWikiStats(atmosphere);

  return (
    <Card id={atmosphereWikiAnchorId(atmosphere.id)} className="scroll-mt-4">
      <CardHeader className="flex flex-col gap-1.5 space-y-0">
        <CardTitle className="text-xl">{atmosphere.display_name}</CardTitle>
        <CardDescription>{atmosphere.description}</CardDescription>
        <div className="flex flex-row flex-wrap items-center gap-2">
          {isDefaultAtmosphere(atmosphere) && (
            <Badge variant="default">Default for new worlds</Badge>
          )}
          <span
            aria-hidden
            className="inline-block h-4 w-4 rounded-sm border border-border"
            style={{ backgroundColor: atmosphere.look.sky_day }}
            title={`Day sky ${atmosphere.look.sky_day}`}
          />
          <span
            aria-hidden
            className="inline-block h-4 w-4 rounded-sm border border-border"
            style={{ backgroundColor: atmosphere.look.sky_night }}
            title={`Night sky ${atmosphere.look.sky_night}`}
          />
          <span
            aria-hidden
            className="inline-block h-4 w-4 rounded-sm border border-border"
            style={{ backgroundColor: atmosphere.look.zenith_day }}
            title={`Sky overhead by day ${atmosphere.look.zenith_day}`}
          />
          <span
            aria-hidden
            className="inline-block h-4 w-4 rounded-sm border border-border"
            style={{ backgroundColor: atmosphere.look.dusk_glow }}
            title={`Dusk glow ${atmosphere.look.dusk_glow}`}
          />
          <code className="rounded bg-muted px-1.5 py-0.5 text-xs text-muted-foreground">
            {atmosphere.id}
          </code>
        </div>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <WikiStatList stats={stats} />
      </CardContent>
    </Card>
  );
}

function WeatherConditionWikiEntry({
  condition,
}: {
  condition: IWeatherConditionDefinition;
}): ReactElement {
  const stats: WikiStat[] = buildWeatherConditionWikiStats(condition);
  return (
    <Card
      id={weatherConditionWikiAnchorId(condition.id)}
      className="scroll-mt-4"
    >
      <CardHeader className="flex flex-col gap-1.5 space-y-0">
        <CardTitle className="text-xl">{condition.display_name}</CardTitle>
        <CardDescription>{condition.description}</CardDescription>
        <div className="flex flex-row flex-wrap items-center gap-2">
          <code className="rounded bg-muted px-1.5 py-0.5 text-xs text-muted-foreground">
            {condition.id}
          </code>
        </div>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <WikiStatList stats={stats} />
      </CardContent>
    </Card>
  );
}

export default function DocsAtmospheresPage(): ReactElement {
  const atmospheres: readonly IAtmosphereTypeDefinition[] =
    listAtmosphereTypeDefinitions();
  const conditions: readonly IWeatherConditionDefinition[] =
    listWeatherConditionDefinitions();
  const defaultAtmosphere: IAtmosphereTypeDefinition =
    getAtmosphereTypeDefinition(DEFAULT_ATMOSPHERE_TYPE_ID);

  return (
    <article className="flex flex-col gap-6">
      <DocsArticleHeader
        title="Atmospheres"
        description={ATMOSPHERES_DESCRIPTION}
      >
        <p className="text-sm text-muted-foreground">
          A world is given one atmosphere when it is created and keeps it for
          life — new worlds start with {defaultAtmosphere.display_name}. The
          atmosphere decides what the sky looks like, whether it follows the
          world&rsquo;s day/night cycle, whether a sun and stars shine in it
          (an underground world has neither), how far you can see, and which
          weather the world can have. Weather itself is live: the server rolls
          each spell into the next and tells every player in the world, so
          everyone sees the same rain at the same time.
        </p>
      </DocsArticleHeader>

      <section className="flex flex-col gap-4">
        {atmospheres.map((atmosphere: IAtmosphereTypeDefinition) => (
          <AtmosphereWikiEntry key={atmosphere.id} atmosphere={atmosphere} />
        ))}
      </section>

      <section className="flex flex-col gap-4">
        <div className="flex flex-col gap-1">
          <h2 className="text-lg font-semibold">Weather conditions</h2>
          <p className="text-sm text-muted-foreground">
            Every condition a world can be in. Each one tints and dims
            whatever atmosphere it happens in by the amounts below, and
            decides whether the sun and stars show through; which of them a
            world can actually reach is up to its atmosphere.
          </p>
        </div>
        {conditions.map((condition: IWeatherConditionDefinition) => (
          <WeatherConditionWikiEntry key={condition.id} condition={condition} />
        ))}
      </section>

      <NightSkyWikiSection />
    </article>
  );
}

export const metadata: Metadata = {
  title: "Atmospheres",
  description: ATMOSPHERES_DESCRIPTION,
};
