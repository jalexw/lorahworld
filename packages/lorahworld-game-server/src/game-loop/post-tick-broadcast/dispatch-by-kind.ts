// dispatch-by-kind.ts
//
// The builder's logs are unions on `kind`. Each log's broadcast is a table
// of one handler per kind, so a kind added to a log without saying how it
// is announced is a type error.

/** One handler per kind of `TEntry`, each given only entries of its kind. */
export type TKindHandlers<TEntry extends { kind: string }, TContext> = {
  readonly [K in TEntry["kind"]]: (ctx: TContext, entry: Extract<TEntry, { kind: K }>) => void;
};

/** Hand each entry, in order, to the handler for its kind. */
export function dispatchByKind<TEntry extends { kind: string }, TContext>(
  handlers: TKindHandlers<TEntry, TContext>,
  ctx: TContext,
  entries: readonly TEntry[],
): void {
  for (const entry of entries) {
    const handle = handlers[entry.kind as TEntry["kind"]] as (
      ctx: TContext,
      entry: TEntry,
    ) => void;
    handle(ctx, entry);
  }
}
