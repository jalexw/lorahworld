"use client";

import { useEffect, useRef, useState, type ReactElement, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { cn } from "@schemavaults/ui";
import useGamepadStore from "@/stores/useGamepadStore";
import useOnScreenKeyboardStore, {
  type TypedField,
} from "@/game/controls/gamepad/keyboard/useOnScreenKeyboardStore";
import { KEYBOARD_ROWS } from "@/game/controls/gamepad/keyboard/keyboard-layout";
import { keyboardKeyLabel } from "@/game/controls/gamepad/keyboard/keyboard-editing";
import { ON_SCREEN_KEYBOARD_HINTS } from "@/game/controls/gamepad/keyboard/keyboard-bindings";
import { closeOnScreenKeyboard, typeKeyboardKey } from "@/game/controls/gamepad/keyboard/keyboard-actions";
import { gamepadButtonLabel } from "@/game/controls/gamepad/gamepad-family";

/** What the field is called: its label, its accessible name, its placeholder. */
function fieldName(field: TypedField): string {
  return (
    field.labels?.[0]?.textContent?.trim() ||
    field.getAttribute("aria-label") ||
    field.placeholder ||
    "Text"
  );
}

/** The field's text, followed as it changes (typed on the keyboard or on keys). */
function useFieldValue(field: TypedField | null): string {
  const [value, setValue] = useState<string>("");
  useEffect(() => {
    if (!field) {
      return;
    }
    const update = (): void => setValue(field.value);
    update();
    field.addEventListener("input", update);
    return (): void => field.removeEventListener("input", update);
  }, [field]);
  return value;
}

/**
 * The on-screen keyboard a gamepad types with on the pages outside the
 * game, along the bottom of the screen: the field's name and text, the
 * keys with the pad's cursor on one, and the pad's shortcuts. The field
 * keeps the focus throughout (a click on a key here does not take it), so
 * real keys still type and nothing around the field notices; the keyboard
 * closes on Done or the pad's back button, when the field loses the focus
 * to something else, or when it is gone.
 */
export default function OnScreenKeyboard(): ReactNode {
  const field: TypedField | null = useOnScreenKeyboardStore((state) => state.field);
  const cursor = useOnScreenKeyboardStore((state) => state.cursor);
  const shifted: boolean = useOnScreenKeyboardStore((state) => state.shifted);
  const family = useGamepadStore((state) => state.family);
  const value: string = useFieldValue(field);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!field) {
      return;
    }
    const onFocusOut = (event: Event): void => {
      const next = (event as FocusEvent).relatedTarget;
      if (!(next instanceof Node && panelRef.current?.contains(next))) {
        useOnScreenKeyboardStore.getState().close();
      }
    };
    const gone = setInterval((): void => {
      if (!field.isConnected) {
        useOnScreenKeyboardStore.getState().close();
      }
    }, 500);
    field.addEventListener("focusout", onFocusOut);
    return (): void => {
      clearInterval(gone);
      field.removeEventListener("focusout", onFocusOut);
    };
  }, [field]);

  if (!field || typeof document === "undefined") {
    return null;
  }
  const hint: string = ON_SCREEN_KEYBOARD_HINTS.map(
    ([button, text]) => `${gamepadButtonLabel(family, button)} ${text}`,
  ).join(" · ");

  return createPortal(
    <div
      ref={panelRef}
      role="group"
      aria-label="On-screen keyboard"
      data-testid="on-screen-keyboard"
      className="fixed inset-x-0 bottom-0 z-[70] flex justify-center px-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]"
    >
      <div className="flex w-full max-w-2xl flex-col gap-2 rounded-t-lg border border-primary/40 bg-card/95 p-3 text-card-foreground shadow-2xl">
        <div className="flex flex-row items-baseline justify-between gap-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-primary">{fieldName(field)}</span>
          <span className="text-[11px] text-muted-foreground">{hint}</span>
        </div>
        <div
          data-testid="on-screen-keyboard-value"
          className="min-h-9 rounded-md border border-border bg-background/60 px-3 py-1.5 font-mono text-base"
        >
          {value}
          <span className="ml-0.5 inline-block h-4 w-0.5 animate-pulse bg-primary align-middle" />
        </div>
        {KEYBOARD_ROWS.map((row, rowIndex): ReactElement => (
          <div key={rowIndex} className="flex flex-row gap-1">
            {row.map((spot, column): ReactElement => {
              const selected: boolean = cursor.row === rowIndex && cursor.column === column;
              return (
                <button
                  key={column}
                  type="button"
                  tabIndex={-1}
                  data-keyboard-key=""
                  data-selected={selected || undefined}
                  aria-pressed={spot.key.kind === "shift" ? shifted : undefined}
                  style={{ flexGrow: spot.width, flexBasis: 0 }}
                  // Keep the focus on the field
                  onMouseDown={(event): void => event.preventDefault()}
                  onClick={(): void => typeKeyboardKey(spot.key)}
                  className={cn(
                    "h-10 min-w-0 rounded-md border text-sm font-medium transition-colors",
                    selected
                      ? "border-primary bg-primary text-primary-foreground ring-2 ring-primary/60"
                      : "border-border bg-secondary/60 hover:bg-secondary",
                    spot.key.kind === "shift" && shifted && !selected && "border-primary text-primary",
                  )}
                >
                  {keyboardKeyLabel(spot.key, shifted)}
                </button>
              );
            })}
          </div>
        ))}
        <button
          type="button"
          tabIndex={-1}
          className="sr-only"
          onMouseDown={(event): void => event.preventDefault()}
          onClick={closeOnScreenKeyboard}
        >
          Close the keyboard
        </button>
      </div>
    </div>,
    document.body,
  );
}
