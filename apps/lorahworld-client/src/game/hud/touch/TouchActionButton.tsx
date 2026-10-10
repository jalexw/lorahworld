"use client";

import {
  useRef,
  type PointerEvent as ReactPointerEvent,
  type ReactElement,
  type ReactNode,
} from "react";
import { cn } from "@schemavaults/ui";

export type TouchActionButtonSize = "sm" | "md" | "lg";

const SIZE_CLASS_NAMES: Record<TouchActionButtonSize, string> = {
  sm: "h-12 w-12 text-[9px]",
  md: "h-14 w-14 text-[10px]",
  lg: "h-[4.5rem] w-[4.5rem] text-[11px]",
};

export interface TouchActionButtonProps {
  /** The accessible name and the caption under the icon. */
  label: string;
  icon: ReactNode;
  /** The finger landed on the button. */
  onPress: () => void;
  /** The finger lifted (or the touch was cancelled) — for hold actions. */
  onRelease?: () => void;
  /** For a toggle: whether it is on, drawn lit. */
  active?: boolean;
  size?: TouchActionButtonSize;
  className?: string;
}

/**
 * A round on-screen button for a thumb. It presses on the finger landing
 * (`pointerdown`, not the click that only arrives on lift — a held action
 * such as mining or drawing a bow needs the press at once) and releases on
 * the finger lifting, however it leaves: the pointer is captured so a
 * thumb sliding off still releases, and a cancelled touch counts as a
 * release too. Each button tracks its own finger, so two can be held at
 * once (jump while attacking). The default actions of the press are
 * suppressed, so no compatibility mouse events, focus change or long-press
 * menu follow it.
 */
export default function TouchActionButton({
  label,
  icon,
  onPress,
  onRelease,
  active = false,
  size = "md",
  className,
}: TouchActionButtonProps): ReactElement {
  const pointerIdRef = useRef<number | null>(null);

  function handlePointerDown(event: ReactPointerEvent<HTMLButtonElement>): void {
    if (pointerIdRef.current !== null) {
      return; // a second finger on the same button changes nothing
    }
    event.preventDefault();
    pointerIdRef.current = event.pointerId;
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      // Capture is a nicety; the lift still arrives while the finger stays on
    }
    onPress();
  }

  function handlePointerEnd(event: ReactPointerEvent<HTMLButtonElement>): void {
    if (event.pointerId !== pointerIdRef.current) {
      return;
    }
    pointerIdRef.current = null;
    onRelease?.();
  }

  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={active}
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerEnd}
      onPointerCancel={handlePointerEnd}
      onLostPointerCapture={handlePointerEnd}
      onContextMenu={(event): void => {
        event.preventDefault();
      }}
      className={cn(
        "pointer-events-auto flex touch-none select-none flex-col items-center justify-center gap-0.5",
        "rounded-full border-2 font-semibold uppercase tracking-wide text-white",
        "shadow-[0_2px_6px_rgba(0,0,0,0.5)] backdrop-blur-sm transition-colors",
        active
          ? "border-amber-300 bg-amber-400/40"
          : "border-white/50 bg-black/40 active:border-white active:bg-white/25",
        SIZE_CLASS_NAMES[size],
        className,
      )}
    >
      <span aria-hidden className="flex items-center justify-center [&>svg]:h-6 [&>svg]:w-6">
        {icon}
      </span>
      <span aria-hidden className="leading-none">
        {label}
      </span>
    </button>
  );
}
