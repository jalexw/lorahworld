import { describe, expect, test } from "bun:test";
import type { IGameTickHooks } from "./IGameTickHooks";
import { ILorahworldServerGameState, isValidGameState } from "@/game-state";
import gameTick from "./game-tick";
import ServerConfigLoader from "@/utils/config";
import DefaultGameState from "@/game-state/DefaultGameState";

const server_config = ServerConfigLoader.load();

function isNumber(val: unknown): val is number {
  expect(val).toBeNumber();
  return typeof val === "number" && !isNaN(val);
}

describe("Game Tick Hooks", () => {
  test("hooks are triggered in the expected order", () => {
    let onStartTickTimestamp: number | undefined = undefined;
    let onFinishProcessInputsTimestamp: number | undefined = undefined;
    let onFinishSimulateTimestamp: number | undefined = undefined;
    let onFinishTickTimestamp: number | undefined = undefined;

    const hooks: IGameTickHooks = {
      onStartTick: (state: ILorahworldServerGameState): void => {
        onStartTickTimestamp = Date.now();
      },
      onFinishProcessInputs: (state: ILorahworldServerGameState): void => {
        onFinishProcessInputsTimestamp = Date.now();
      },
      onFinishSimulate: (state: ILorahworldServerGameState): void => {
        onFinishSimulateTimestamp = Date.now();
      },
      onFinishTick: (state: ILorahworldServerGameState): void => {
        onFinishTickTimestamp = Date.now();
      },
    };

    const result = gameTick({
      state: DefaultGameState,
      inputs: [],
      server_config,
      broadcaster: {
        playerJoined: () => {},
        playerLeft: () => {},
        playerMoved: () => {},
      },
      hooks,
    });
    expect(result).toBeObject();
    expect(result.stop).toBeFalse();
    expect(isValidGameState(result.state)).toBeTrue();

    if (
      isNumber(onStartTickTimestamp) &&
      isNumber(onFinishProcessInputsTimestamp) &&
      isNumber(onFinishSimulateTimestamp) &&
      isNumber(onFinishTickTimestamp)
    ) {
      expect(onStartTickTimestamp <= onFinishProcessInputsTimestamp).toBeTrue();
      expect(
        onFinishProcessInputsTimestamp <= onFinishSimulateTimestamp,
      ).toBeTrue();
      expect(onFinishSimulateTimestamp <= onFinishTickTimestamp).toBeTrue();
    } else {
      throw new Error("Not all game tick hooks ran!");
    }
  });
});
