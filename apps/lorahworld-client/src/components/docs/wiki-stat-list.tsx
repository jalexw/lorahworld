import type { ReactElement, ReactNode } from "react";
import {
  DescriptionDetails,
  DescriptionItem,
  DescriptionList,
  DescriptionTerm,
} from "@schemavaults/ui";

export interface WikiStat {
  label: string;
  value: ReactNode;
  /** Optional note explaining where the number comes from or how it is used. */
  hint?: string;
}

export interface WikiStatListProps {
  stats: readonly WikiStat[];
}

/**
 * The stat block shared by every wiki entry: a two-column description list of
 * label/value pairs read out of the shared game registries.
 *
 * Rendered from server components, so it composes the (client) description
 * list primitives without calling any client-only helper itself.
 */
export default function WikiStatList({
  stats,
}: WikiStatListProps): ReactElement {
  return (
    <DescriptionList layout="inline" size="sm" divided className="gap-0">
      {stats.map((stat: WikiStat) => (
        <DescriptionItem
          key={stat.label}
          layout="inline"
          className="gap-2 py-1.5"
        >
          <DescriptionTerm className="text-muted-foreground">
            {stat.label}
            {stat.hint && (
              <span className="block text-xs font-normal text-muted-foreground/80">
                {stat.hint}
              </span>
            )}
          </DescriptionTerm>
          <DescriptionDetails className="text-right font-medium tabular-nums">
            {stat.value}
          </DescriptionDetails>
        </DescriptionItem>
      ))}
    </DescriptionList>
  );
}
