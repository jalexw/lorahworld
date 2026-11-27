"use client";

import type { ReactElement, ReactNode } from "react";
import { cn } from "@schemavaults/ui";
import {
  Backpack,
  Hammer,
  Map as MapIcon,
  Maximize,
  Menu,
  MessageSquare,
  Minimize,
  Smile,
  Sparkles,
  Users,
} from "lucide-react";
import useChatStore from "@/stores/useChatStore";
import useGameMenuOpenStore from "@/stores/useGameMenuOpenStore";
import useInventoryOpenStore from "@/stores/useInventoryOpenStore";
import useMapOpenStore from "@/stores/useMapOpenStore";
import useSkillsOpenStore from "@/stores/useSkillsOpenStore";
import useCraftingDialogStore from "@/stores/useCraftingDialogStore";
import useEmoteMenuStore from "@/stores/useEmoteMenuStore";
import usePlayerListStore from "@/stores/usePlayerListStore";
import { isMenuDialogOpen } from "@/stores/menu-dialogs";
import useFullscreen from "@/hooks/useFullscreen";

interface MenuBarButtonProps {
  label: string;
  icon: ReactNode;
  onClick: () => void;
}

function MenuBarButton({ label, icon, onClick }: MenuBarButtonProps): ReactElement {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      className={cn(
        "pointer-events-auto flex h-10 w-10 touch-none select-none items-center justify-center",
        "rounded-full border border-white/40 bg-black/40 text-white backdrop-blur-sm",
        "active:bg-white/25 [&>svg]:h-5 [&>svg]:w-5",
      )}
    >
      {icon}
    </button>
  );
}

/**
 * The top-right row of the touch controls: what the keyboard's keys open —
 * the chat (T), the inventory (I), the skills (K), crafting (B), the map
 * (M), the emotes (G), who is online (Tab) — a fullscreen toggle where the
 * browser offers one, and the game menu (Esc). Each does what its key binding does: one menu dialog at a
 * time, and nothing while another owns the screen. On a screen too narrow
 * for the row beside the player panel (a phone held upright) it folds into
 * rows of three.
 */
export default function TouchMenuBar(): ReactElement {
  const fullscreen = useFullscreen();

  function openChat(): void {
    if (useGameMenuOpenStore.getState().open || isMenuDialogOpen()) {
      return;
    }
    useChatStore.getState().openChat("");
  }

  function toggleInventory(): void {
    if (useGameMenuOpenStore.getState().open || isMenuDialogOpen("inventory")) {
      return;
    }
    useInventoryOpenStore.getState().toggleInventory();
  }

  function toggleSkills(): void {
    if (useGameMenuOpenStore.getState().open || isMenuDialogOpen("skills")) {
      return;
    }
    useSkillsOpenStore.getState().toggleSkills();
  }

  function toggleCrafting(): void {
    if (useGameMenuOpenStore.getState().open || isMenuDialogOpen("crafting")) {
      return;
    }
    useCraftingDialogStore.getState().toggleCrafting();
  }

  function toggleMap(): void {
    if (useGameMenuOpenStore.getState().open || isMenuDialogOpen("map")) {
      return;
    }
    useMapOpenStore.getState().toggleMap();
  }

  function toggleEmotes(): void {
    if (useGameMenuOpenStore.getState().open || isMenuDialogOpen("emotes")) {
      return;
    }
    useEmoteMenuStore.getState().toggleEmotes();
  }

  function togglePlayers(): void {
    if (useGameMenuOpenStore.getState().open || isMenuDialogOpen("players")) {
      return;
    }
    usePlayerListStore.getState().togglePlayers();
  }

  function openGameMenu(): void {
    if (isMenuDialogOpen() || useChatStore.getState().open) {
      return;
    }
    useGameMenuOpenStore.getState().openMenu();
  }

  return (
    <div
      role="toolbar"
      aria-label="Game menus"
      className={cn(
        "pointer-events-none absolute z-10 grid grid-cols-3 items-center justify-items-end gap-1.5 sm:flex sm:flex-row",
        "top-[max(0.75rem,env(safe-area-inset-top))]",
        "right-[max(0.75rem,env(safe-area-inset-right))]",
      )}
    >
      <MenuBarButton label="Chat" icon={<MessageSquare />} onClick={openChat} />
      <MenuBarButton label="Inventory" icon={<Backpack />} onClick={toggleInventory} />
      <MenuBarButton label="Skills" icon={<Sparkles />} onClick={toggleSkills} />
      <MenuBarButton label="Crafting" icon={<Hammer />} onClick={toggleCrafting} />
      <MenuBarButton label="Map" icon={<MapIcon />} onClick={toggleMap} />
      <MenuBarButton label="Emotes" icon={<Smile />} onClick={toggleEmotes} />
      <MenuBarButton label="Players" icon={<Users />} onClick={togglePlayers} />
      {fullscreen.supported && (
        <MenuBarButton
          label={fullscreen.active ? "Exit fullscreen" : "Enter fullscreen"}
          icon={fullscreen.active ? <Minimize /> : <Maximize />}
          onClick={fullscreen.toggle}
        />
      )}
      <MenuBarButton label="Game menu" icon={<Menu />} onClick={openGameMenu} />
    </div>
  );
}
