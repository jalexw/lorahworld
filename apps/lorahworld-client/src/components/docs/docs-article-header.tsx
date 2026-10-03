import type { ReactElement, ReactNode } from "react";

export interface DocsArticleHeaderProps {
  title: string;
  description: string;
  /** Rendered under the description — a count, a caveat, a related link. */
  children?: ReactNode;
}

/** The title block every wiki article opens with. */
export default function DocsArticleHeader({
  title,
  description,
  children,
}: DocsArticleHeaderProps): ReactElement {
  return (
    <header className="flex flex-col gap-2">
      <h1 className="font-display text-2xl font-bold tracking-wide md:text-3xl">{title}</h1>
      <p className="text-muted-foreground">{description}</p>
      {children}
    </header>
  );
}
