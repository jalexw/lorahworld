import { Fragment, type ReactElement, type ReactNode } from "react";

/**
 * A chat command's argument list with a line-break opportunity after each
 * `|`, so a long list of choices (/time's named times) wraps between choices
 * rather than mid-word. No hooks or client-only helpers, so the /help table
 * and the wiki's server-rendered command pages can both use it.
 */
export default function ArgumentChoices({
  text,
}: {
  text: string;
}): ReactNode {
  return text.split("|").map(
    (choice: string, index: number): ReactElement => (
      <Fragment key={index}>
        {index > 0 && (
          <>
            |<wbr />
          </>
        )}
        {choice}
      </Fragment>
    ),
  );
}
