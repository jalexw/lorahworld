// presence-tracker.ts
//
// Things an effect picks from the world — the flowers that have a
// butterfly, the campfires that smoke — come and go as the selection is
// redone, and drawing them only while selected would pop them in and out.
// The tracker keeps every selected item with a presence in [0, 1] that
// eases up while it is selected and back down once it is not, and drops
// it only when it has faded out. Selections arrive now and then (`sync`);
// `step` runs every frame and allocates nothing.

export interface IPresent<T> {
  readonly key: string;
  item: T;
  /** How present it is now, in [0, 1]. */
  presence: number;
  /** Whether the latest selection still has it. */
  selected: boolean;
}

export interface IPresenceTracker<T> {
  /** Everything selected or still fading out, in the order first selected. */
  readonly entries: readonly IPresent<T>[];
  /** Take a new selection: new items start fading in, missing ones fading out. */
  sync: (selected: readonly T[]) => void;
  /** Ease every presence by `delta` seconds; drop what has faded out. */
  step: (delta: number) => void;
  clear: () => void;
}

export function createPresenceTracker<T>(
  keyOf: (item: T) => string,
  fade_seconds: number,
): IPresenceTracker<T> {
  const entries: IPresent<T>[] = [];
  const byKey = new Map<string, IPresent<T>>();
  const rate: number = 1 / Math.max(1e-3, fade_seconds);

  return {
    entries,
    sync(selected) {
      for (const entry of entries) {
        entry.selected = false;
      }
      for (const item of selected) {
        const key: string = keyOf(item);
        const entry: IPresent<T> | undefined = byKey.get(key);
        if (entry) {
          entry.item = item;
          entry.selected = true;
        } else {
          const added: IPresent<T> = { key, item, presence: 0, selected: true };
          entries.push(added);
          byKey.set(key, added);
        }
      }
    },
    step(delta) {
      const change: number = rate * Math.max(0, delta);
      let write = 0;
      for (let read = 0; read < entries.length; read++) {
        const entry: IPresent<T> = entries[read]!;
        entry.presence = entry.selected
          ? Math.min(1, entry.presence + change)
          : Math.max(0, entry.presence - change);
        if (!entry.selected && entry.presence <= 0) {
          byKey.delete(entry.key);
          continue;
        }
        entries[write++] = entry;
      }
      entries.length = write;
    },
    clear() {
      entries.length = 0;
      byKey.clear();
    },
  };
}
