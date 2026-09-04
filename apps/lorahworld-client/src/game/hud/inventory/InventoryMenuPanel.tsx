"use client";

import type { PropsWithChildren, ReactElement } from "react";
import { cn } from "@schemavaults/ui";

export interface InventoryMenuPanelProps extends PropsWithChildren {
  title: string;
  description?: string;
  className?: string;
}

/**
 * One titled section of the inventory menu. The menu is a row of these
 * panels (character stats, items, …), so adding a panel — a stats sheet, an
 * equipment doll, a crafting grid — is a matter of dropping another one
 * into {@link InventoryDialog}'s grid.
 */
export default function InventoryMenuPanel({
  title,
  description,
  className,
  children,
}: InventoryMenuPanelProps): ReactElement {
  return (
    <section
      aria-label={title}
      className={cn(
        "flex min-w-0 flex-col gap-3 rounded-lg border bg-muted/30 p-3",
        className,
      )}
    >
      <header className="flex flex-col gap-0.5">
        <h3 className="text-sm font-semibold leading-none">{title}</h3>
        {description && (
          <p className="text-xs text-muted-foreground">{description}</p>
        )}
      </header>
      {children}
    </section>
  );
}
