// perf-context.ts
//
// Named providers of the context a performance snapshot is read against —
// renderer stats, scene size, how much world is loaded — polled only when a
// snapshot or report is taken, never per frame. Whoever owns the data
// registers a provider (the R3F probe for the renderer and scene, the world
// stores for their counts).

export type PerfContextProvider = () => unknown;

export class PerfContextRegistry {
  private readonly providers = new Map<string, PerfContextProvider>();

  /** Register (or replace) a provider; returns its unregister function. */
  public register(key: string, provider: PerfContextProvider): () => void {
    this.providers.set(key, provider);
    return (): void => {
      if (this.providers.get(key) === provider) {
        this.providers.delete(key);
      }
    };
  }

  /** Every provider's current value; a throwing provider reports its error instead. */
  public collect(): Record<string, unknown> {
    const context: Record<string, unknown> = {};
    for (const [key, provider] of this.providers) {
      try {
        context[key] = provider();
      } catch (e: unknown) {
        context[key] = { error: e instanceof Error ? e.message : String(e) };
      }
    }
    return context;
  }
}
