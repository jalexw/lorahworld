"use client";

import type { ReactElement } from "react";
import { AmbientLight, DirectionalLight } from "three";
import { extend } from "@react-three/fiber";
import WorldRenderer from "@/game/world/WorldRenderer";
import SinglePlayerRenderer from "./world/SinglePlayerRenderer";
import MultiPlayerRenderer from "./world/MultiPlayerRenderer";
import MobRenderer from "./world/mobs/MobRenderer";
import NpcsRenderer from "./world/npcs/NpcsRenderer";
import ProjectileRenderer from "./world/projectiles/ProjectileRenderer";
import DroppedItemsRenderer from "./world/items/DroppedItemsRenderer";
import CombatEffectsRenderer from "./world/effects/CombatEffectsRenderer";
import WorldAtmosphere from "./world/atmosphere/WorldAtmosphere";
import WaterEffects from "./world/water/WaterEffects";
import ContactShadows from "./world/contact-shadows/ContactShadows";
import FishingLines from "./world/fishing/FishingLines";
import Birds from "./world/birds/Birds";
import AmbientLife from "./world/life/AmbientLife";
import AmbienceAudio from "./audio/ambience/AmbienceAudio";
import GameMusic from "./audio/music/GameMusic";
import { useGameLoop } from "./hooks/useGameLoop";
import useGamepadControls from "./controls/gamepad/useGamepadControls";

extend({ AmbientLight, DirectionalLight });

function Scene(): ReactElement {
  // A gamepad, polled each frame ahead of the input loop
  useGamepadControls();
  useGameLoop();

  return (
    <>
      {/** Sky, fog, lighting and weather, from the world's atmosphere, weather and clock */}
      <WorldAtmosphere />
      {/** Renders static objects in the world */}
      <WorldRenderer />
      {/** Renders the user's character */}
      <SinglePlayerRenderer />
      {/** Renders other characters */}
      <MultiPlayerRenderer />
      {/** Renders server-simulated mobs (NPC monsters) */}
      <MobRenderer />
      {/* The world's people, to talk to (right click / Use) */}
      <NpcsRenderer />
      {/** Renders fireballs (and future projectiles) in flight */}
      <ProjectileRenderer />
      {/** Renders item stacks lying on the ground (drops from broken blocks, thrown items) */}
      <DroppedItemsRenderer />
      {/** The soft shadow under every character, NPC and mob */}
      <ContactShadows />
      {/** Renders transient explosions and death poofs */}
      <CombatEffectsRenderer />
      {/** Animates the water and the splashes bodies make in it */}
      <WaterEffects />
      {/** Fishing lines out: each float on the water and the line to its rod */}
      <FishingLines />
      {/** Flocks and perched birds by day, bats by night (cosmetic, seeded) */}
      <Birds />
      {/** Fireflies, butterflies, falling leaves, campfire smoke, cave dust (cosmetic, seeded) */}
      <AmbientLife />
      {/** The soundscape: ambience, footsteps, thunder */}
      <AmbienceAudio />
      {/** The soundtrack: a theme for the place, blending from calm to battle with the danger */}
      <GameMusic />
    </>
  );
}

export default Scene;
