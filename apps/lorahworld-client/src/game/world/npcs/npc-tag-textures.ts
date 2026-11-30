"use client";

// npc-tag-textures.ts
//
// The pictures floating over an NPC, drawn once on a 2D canvas each (no
// font or image files): the name tag — their name in gold over their
// title — and the quest marker, a gold "!" outlined in dark brown. Cached
// per text, so every client draws each once.

import { CanvasTexture, SRGBColorSpace } from "three";

/** The name tag's canvas, in pixels (drawn at this aspect in the world). */
export const NPC_NAME_TAG_PIXELS = { width: 512, height: 128 } as const;
/** The quest marker's canvas, in pixels. */
export const NPC_QUEST_MARKER_PIXELS = 128 as const satisfies number;

const SERIF = "'Cinzel', 'Trajan Pro', Georgia, 'Times New Roman', serif";

const cache = new Map<string, CanvasTexture>();

function canvasTexture(key: string, width: number, height: number, draw: (ctx: CanvasRenderingContext2D) => void): CanvasTexture | null {
  const cached = cache.get(key);
  if (cached) {
    return cached;
  }
  if (typeof document === "undefined") {
    return null;
  }
  const canvas: HTMLCanvasElement = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    return null;
  }
  draw(ctx);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  cache.set(key, texture);
  return texture;
}

/** Text that shrinks to fit a width. */
function fitFont(ctx: CanvasRenderingContext2D, text: string, weight: string, size: number, max_width: number): void {
  let px: number = size;
  ctx.font = `${weight} ${px}px ${SERIF}`;
  while (px > 12 && ctx.measureText(text).width > max_width) {
    px -= 2;
    ctx.font = `${weight} ${px}px ${SERIF}`;
  }
}

/** An NPC's name tag: name in gold over their title. */
export function npcNameTagTexture(name: string, title: string): CanvasTexture | null {
  const { width, height } = NPC_NAME_TAG_PIXELS;
  return canvasTexture(`name:${name}\n${title}`, width, height, (ctx) => {
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.lineJoin = "round";
    fitFont(ctx, name, "700", 54, width - 24);
    ctx.lineWidth = 10;
    ctx.strokeStyle = "rgba(20, 12, 4, 0.9)";
    ctx.strokeText(name, width / 2, height * 0.36);
    ctx.fillStyle = "#f5d27a";
    ctx.fillText(name, width / 2, height * 0.36);
    fitFont(ctx, title, "600", 30, width - 24);
    ctx.lineWidth = 7;
    ctx.strokeText(title, width / 2, height * 0.78);
    ctx.fillStyle = "rgba(255, 248, 230, 0.92)";
    ctx.fillText(title, width / 2, height * 0.78);
  });
}

/**
 * The gold mark over whoever has something for the player: "!" for
 * something on offer (or the tutorial's next talk), "?" for a quest to hand
 * in.
 */
export function npcQuestMarkerTexture(symbol: "!" | "?" = "!"): CanvasTexture | null {
  const size: number = NPC_QUEST_MARKER_PIXELS;
  return canvasTexture(`quest-marker-${symbol === "!" ? "offer" : "ready"}`, size, size, (ctx) => {
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.lineJoin = "round";
    ctx.font = `900 ${Math.round(size * 0.9)}px ${SERIF}`;
    ctx.lineWidth = 14;
    ctx.strokeStyle = "#3b2208";
    ctx.strokeText(symbol, size / 2, size * 0.55);
    ctx.fillStyle = "#ffd34d";
    ctx.fillText(symbol, size / 2, size * 0.55);
  });
}
