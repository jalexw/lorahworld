import type { ReactElement } from "react";
import { Button } from "@schemavaults/ui";
import { Download, RefreshCw } from "lucide-react";
import type { DesktopPlatformDownloads } from "@/lib/desktop-downloads/desktop-release-listing";

export interface PlatformDownloadsCardProps {
  entry: DesktopPlatformDownloads;
  /** The reader's own platform: edged in gold. */
  highlighted: boolean;
}

/** One platform's packages, the one to offer first at the top. */
export default function PlatformDownloadsCard({
  entry,
  highlighted,
}: PlatformDownloadsCardProps): ReactElement {
  return (
    <section
      aria-labelledby={`downloads-${entry.platform}`}
      className={
        "flex flex-col gap-3 rounded-lg border p-4 " +
        (highlighted ? "border-primary/70 bg-primary/5" : "border-border bg-background/40")
      }
    >
      <h2 id={`downloads-${entry.platform}`} className="font-display text-lg font-bold text-primary">
        {entry.label}
      </h2>
      <ul className="flex flex-col gap-3">
        {entry.downloads.map((download) => (
          <li key={download.fileName} className="flex flex-col gap-1">
            <a href={download.url} className="flex flex-col items-stretch">
              <Button
                variant={highlighted && download.primary ? "default" : "outline"}
                className="w-full hover:cursor-pointer flex flex-row justify-start gap-2 flex-nowrap"
              >
                <Download className="h-4 w-4" /> {download.label}
              </Button>
            </a>
            <p className="text-xs text-muted-foreground">
              <span className="text-foreground/80">
                {download.architecture} · {download.size}
              </span>{" "}
              — {download.description}
            </p>
            {download.updatesItself && (
              <p className="flex flex-row items-center gap-1 text-xs text-primary/90">
                <RefreshCw aria-hidden="true" className="h-3 w-3" /> Updates itself
              </p>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
