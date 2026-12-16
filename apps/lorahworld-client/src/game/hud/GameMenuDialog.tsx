"use client";

import {
  Button,
  Checkbox,
  Dialog,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Slider,
} from "@schemavaults/ui";
import GameDialogContent from "./dialog/GameDialogContent";
import GameDialogClose from "./dialog/GameDialogClose";
import type { ReactElement } from "react";
import useGameMenuOpenStore from "@/stores/useGameMenuOpenStore";
import useLeaveGame from "@/hooks/useLeaveGame";
import { LogOut, Users } from "lucide-react";
import usePlayerListStore from "@/stores/usePlayerListStore";
import useShouldRenderGridLinesStore from "@/stores/useShouldRenderGridLinesStore";
import useCameraViewModeStore from "@/stores/useCameraViewModeStore";
import useCameraSettingsStore from "@/stores/useCameraSettingsStore";
import useHandednessStore from "@/stores/useHandednessStore";
import { HANDEDNESS_LABELS, handednessSchema } from "@/lib/Handedness";
import {
  CAMERA_VIEW_MODE_LABELS,
  cameraViewModeSchema,
  THIRD_PERSON_DISTANCE_RANGE,
  THIRD_PERSON_HEIGHT_RANGE,
  THIRD_PERSON_SHOULDER_OFFSET_RANGE,
} from "@/lib/CameraSettings";
import useControlledPlayer from "@/game/hooks/useControlledPlayer";
import useRenderDistanceStore from "@/stores/useRenderDistanceStore";
import usePerfOverlayStore from "@/stores/usePerfOverlayStore";
import useGameServerConfigStore from "@/hooks/useGameServerConfigStore";
import {
  MIN_RENDER_DISTANCE,
  effectiveRenderDistance,
} from "@/lib/RenderDistance";
import { DefaultClientMaxRenderDistance } from "@lorahworld/common/LorahworldServerConfig";
import useTouchControlsPreferenceStore from "@/stores/useTouchControlsPreferenceStore";
import {
  TOUCH_CONTROLS_PREFERENCE_LABELS,
  touchControlsPreferenceSchema,
} from "@/lib/InputDevice";
import useFullscreen from "@/hooks/useFullscreen";
import GameMenuAudioSettings from "./GameMenuAudioSettings";
import GameMenuGraphicsSettings from "./GameMenuGraphicsSettings";

function GameMenuDialog(): ReactElement {
  const { open, setOpen } = useGameMenuOpenStore();
  const leaveGame = useLeaveGame();
  const { grid, setGridVisible } = useShouldRenderGridLinesStore();
  const { mode: cameraViewMode, setMode: setCameraViewMode } =
    useCameraViewModeStore();
  const {
    distance,
    height,
    shoulderOffset,
    setDistance,
    setHeight,
    setShoulderOffset,
  } = useCameraSettingsStore();
  const { handedness, setHandedness } = useHandednessStore();
  // The on-screen stick and buttons: by the device, always, or never
  const touchControlsPreference = useTouchControlsPreferenceStore(
    (store) => store.preference,
  );
  const setTouchControlsPreference = useTouchControlsPreferenceStore(
    (store) => store.setPreference,
  );
  // Only offered where the browser can go fullscreen (not on an iPhone)
  const fullscreen = useFullscreen();
  const { renderDistance, setRenderDistance } = useRenderDistanceStore();
  const perfOverlayOpen = usePerfOverlayStore((store) => store.open);
  const setPerfOverlayOpen = usePerfOverlayStore((store) => store.setOpen);
  // The slider's ceiling is the connected server's cap on terrain queries
  // (it would refuse to stream farther chunks anyway)
  const maxRenderDistance =
    useGameServerConfigStore((store) => store.gameConfig)
      ?.client_max_render_distance ?? DefaultClientMaxRenderDistance;
  const shownRenderDistance = effectiveRenderDistance(
    renderDistance,
    maxRenderDistance,
  );
  const player = useControlledPlayer();
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <GameDialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle className="font-display tracking-wide">Game menu</DialogTitle>
          <DialogDescription>Edit your game settings here!</DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-4 items-stretch justify-start">
          <div className="flex flex-row justify-between items-center">
            <Label htmlFor="display-character-name-field">Character</Label>
            <code id="display-character-name-field">{player.character_name}</code>
          </div>
          {/* Who is online and the party (O) — the way there with a gamepad */}
          <div className="flex flex-row justify-between items-center">
            <Label htmlFor="open-players-dialog">Players and party (O)</Label>
            <Button
              id="open-players-dialog"
              variant="outline"
              size="sm"
              className="gap-1 hover:cursor-pointer pointer-events-auto"
              onClick={(): void => {
                setOpen(false);
                usePlayerListStore.getState().setOpen(true);
              }}
            >
              <Users className="h-4 w-4" />
              Players
            </Button>
          </div>
          <div className="flex flex-row justify-between items-center">
            <Label htmlFor="render-grid">Render Grid</Label>
            <Checkbox
              id="render-grid"
              name="render-grid"
              checked={grid}
              onCheckedChange={setGridVisible}
            />
          </div>
          {/* Frame timing and hitch attribution (also toggled with F3) */}
          <div className="flex flex-row justify-between items-center">
            <Label htmlFor="perf-overlay">Performance Overlay (F3)</Label>
            <Checkbox
              id="perf-overlay"
              name="perf-overlay"
              checked={perfOverlayOpen}
              onCheckedChange={(checked): void => setPerfOverlayOpen(checked === true)}
            />
          </div>
          {/* Which hand carries the equipped item — this is what mirrors the
              first-person view model to the other side of the screen. */}
          <div className="flex flex-row justify-between items-center">
            <Label htmlFor="primary-hand">Primary Hand</Label>
            <Select
              value={handedness}
              onValueChange={(value: string): void => {
                const parsed = handednessSchema.safeParse(value);
                if (parsed.success) {
                  setHandedness(parsed.data);
                }
              }}
            >
              <SelectTrigger
                id="primary-hand"
                className="w-[180px] hover:cursor-pointer pointer-events-auto"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {handednessSchema.options.map((hand) => (
                  <SelectItem
                    value={hand}
                    key={hand}
                    className="hover:cursor-pointer"
                  >
                    {HANDEDNESS_LABELS[hand]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          {/* The touch controls: shown on touch screens by default, or forced
              on or off (a touchscreen laptop, a phone with a mouse) */}
          <div className="flex flex-row justify-between items-center">
            <Label htmlFor="touch-controls">Touch Controls</Label>
            <Select
              value={touchControlsPreference}
              onValueChange={(value: string): void => {
                const parsed = touchControlsPreferenceSchema.safeParse(value);
                if (parsed.success) {
                  setTouchControlsPreference(parsed.data);
                }
              }}
            >
              <SelectTrigger
                id="touch-controls"
                className="w-[180px] hover:cursor-pointer pointer-events-auto"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {touchControlsPreferenceSchema.options.map((preference) => (
                  <SelectItem
                    value={preference}
                    key={preference}
                    className="hover:cursor-pointer"
                  >
                    {TOUCH_CONTROLS_PREFERENCE_LABELS[preference]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          {/* Fullscreen, where the browser offers it: a phone's own bars take
              a good part of a short screen */}
          {fullscreen.supported && (
            <div className="flex flex-row justify-between items-center">
              <Label htmlFor="fullscreen">Fullscreen</Label>
              <Checkbox
                id="fullscreen"
                name="fullscreen"
                checked={fullscreen.active}
                onCheckedChange={(checked): void => {
                  if (checked === true) {
                    fullscreen.enter();
                  } else {
                    fullscreen.exit();
                  }
                }}
              />
            </div>
          )}
          <div className="flex flex-col gap-2">
            <Label htmlFor="render-distance">
              Render distance: {shownRenderDistance} chunks
            </Label>
            <Slider
              id="render-distance"
              name="render-distance"
              value={[shownRenderDistance]}
              onValueChange={([value]): void => {
                if (typeof value === "number") {
                  setRenderDistance(value);
                }
              }}
              min={MIN_RENDER_DISTANCE}
              max={maxRenderDistance}
              step={1}
              className="w-full pointer-events-auto hover:cursor-pointer"
            />
          </div>
          <div className="flex flex-col gap-4">
            <h3 className="text-sm font-semibold border-b pb-1">
              Camera Settings
            </h3>
            <div className="flex flex-row justify-between items-center">
              <Label htmlFor="camera-view-mode">Camera View</Label>
              <Select
                value={cameraViewMode}
                onValueChange={(value: string): void => {
                  const parsed = cameraViewModeSchema.safeParse(value);
                  if (parsed.success) {
                    setCameraViewMode(parsed.data);
                  }
                }}
              >
                <SelectTrigger
                  id="camera-view-mode"
                  className="w-[180px] hover:cursor-pointer pointer-events-auto"
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {cameraViewModeSchema.options.map((viewMode) => (
                    <SelectItem
                      value={viewMode}
                      key={viewMode}
                      className="hover:cursor-pointer"
                    >
                      {CAMERA_VIEW_MODE_LABELS[viewMode]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            {/* Distance and height only shape the third-person camera, so
                they hide rather than sit dead while first-person is active. */}
            {cameraViewMode === "third_person" && (
              <>
                <div className="flex flex-col gap-2">
                  <Label htmlFor="camera-distance">
                    Distance behind character: {distance.toFixed(1)}
                  </Label>
                  <Slider
                    id="camera-distance"
                    name="camera-distance"
                    value={[distance]}
                    onValueChange={([value]): void => {
                      if (typeof value === "number") {
                        setDistance(value);
                      }
                    }}
                    min={THIRD_PERSON_DISTANCE_RANGE.min}
                    max={THIRD_PERSON_DISTANCE_RANGE.max}
                    step={THIRD_PERSON_DISTANCE_RANGE.step}
                    className="w-full pointer-events-auto hover:cursor-pointer"
                  />
                </div>
                <div className="flex flex-col gap-2">
                  <Label htmlFor="camera-height">
                    Camera height: {height.toFixed(1)}
                  </Label>
                  <Slider
                    id="camera-height"
                    name="camera-height"
                    value={[height]}
                    onValueChange={([value]): void => {
                      if (typeof value === "number") {
                        setHeight(value);
                      }
                    }}
                    min={THIRD_PERSON_HEIGHT_RANGE.min}
                    max={THIRD_PERSON_HEIGHT_RANGE.max}
                    step={THIRD_PERSON_HEIGHT_RANGE.step}
                    className="w-full pointer-events-auto hover:cursor-pointer"
                  />
                </div>
                <div className="flex flex-col gap-2">
                  <Label htmlFor="camera-shoulder-offset">
                    Shoulder offset: {shoulderOffset.toFixed(2)}{" "}
                    {shoulderOffset > 0
                      ? "(right)"
                      : shoulderOffset < 0
                        ? "(left)"
                        : "(centred)"}
                  </Label>
                  <Slider
                    id="camera-shoulder-offset"
                    name="camera-shoulder-offset"
                    value={[shoulderOffset]}
                    onValueChange={([value]): void => {
                      if (typeof value === "number") {
                        setShoulderOffset(value);
                      }
                    }}
                    min={THIRD_PERSON_SHOULDER_OFFSET_RANGE.min}
                    max={THIRD_PERSON_SHOULDER_OFFSET_RANGE.max}
                    step={THIRD_PERSON_SHOULDER_OFFSET_RANGE.step}
                    className="w-full pointer-events-auto hover:cursor-pointer"
                  />
                </div>
              </>
            )}
          </div>
          {/* Shadows and the like; then volume */}
          <GameMenuGraphicsSettings />
          <GameMenuAudioSettings />
        </div>
        <DialogFooter>
          <GameDialogClose asChild>
            <Button
              variant="outline"
              className="hover:cursor-pointer pointer-events-auto"
            >
              Close Menu
            </Button>
          </GameDialogClose>
          {/* Back to the lobby (not the index page): the socket stays
              connected, so the player can pick another character or rejoin
              without reconnecting to the server. */}
          <Button
            onClick={leaveGame}
            className="flex flex-row flex-nowrap gap-2 hover:cursor-pointer pointer-events-auto"
          >
            <LogOut className="h-4 w-4" /> Leave Game
          </Button>
        </DialogFooter>
      </GameDialogContent>
    </Dialog>
  );
}

export { GameMenuDialog, GameMenuDialog as default };
