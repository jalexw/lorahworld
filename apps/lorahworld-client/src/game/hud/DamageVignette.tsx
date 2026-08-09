"use client";

import { useEffect, useState, type ReactNode } from "react";
import useLocalPlayerCombatStore from "@/stores/useLocalPlayerCombatStore";

/** How long the red edge flash stays visible after taking a hit. */
const FLASH_DURATION_MS = 350;

/**
 * A brief red vignette around the screen edges whenever the local player
 * takes damage, so hits register even when the attacker is off-screen.
 */
export default function DamageVignette(): ReactNode {
  const lastDamagedAtMs = useLocalPlayerCombatStore(
    (state) => state.lastDamagedAtMs,
  );
  const [visible, setVisible] = useState<boolean>(false);

  useEffect(() => {
    if (lastDamagedAtMs === null) {
      return;
    }
    setVisible(true);
    const timeout = setTimeout(() => setVisible(false), FLASH_DURATION_MS);
    return () => clearTimeout(timeout);
  }, [lastDamagedAtMs]);

  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-0 transition-opacity duration-300"
      style={{
        opacity: visible ? 1 : 0,
        background:
          "radial-gradient(ellipse at center, transparent 55%, rgba(220, 38, 38, 0.45) 100%)",
      }}
    />
  );
}
