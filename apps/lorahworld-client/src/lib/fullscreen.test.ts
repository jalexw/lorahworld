import { describe, expect, test } from "bun:test";
import {
  resolveFullscreenApi,
  type IFullscreenDocument,
  type IFullscreenElement,
} from "./fullscreen";

interface IFakeFullscreenDocument extends IFullscreenDocument {
  calls: string[];
}

function standardDocument(enabled: boolean = true): IFakeFullscreenDocument {
  const calls: string[] = [];
  const doc: IFakeFullscreenDocument = {
    calls,
    fullscreenEnabled: enabled,
    fullscreenElement: null,
    exitFullscreen: async (): Promise<void> => {
      calls.push("exit");
      doc.fullscreenElement = null;
    },
    documentElement: {
      requestFullscreen: async (): Promise<void> => {
        calls.push("request");
        doc.fullscreenElement = {} as Element;
      },
    },
  };
  return doc;
}

function prefixedDocument(): IFakeFullscreenDocument {
  const calls: string[] = [];
  const root: IFullscreenElement = {
    webkitRequestFullscreen: (): void => {
      calls.push("webkitRequest");
      doc.webkitFullscreenElement = {} as Element;
    },
  };
  const doc: IFakeFullscreenDocument = {
    calls,
    webkitFullscreenEnabled: true,
    webkitFullscreenElement: null,
    webkitExitFullscreen: (): void => {
      calls.push("webkitExit");
      doc.webkitFullscreenElement = null;
    },
    documentElement: root,
  };
  return doc;
}

describe("resolveFullscreenApi", () => {
  test("uses the standard API when the document has it", async () => {
    const doc = standardDocument();
    const api = resolveFullscreenApi(doc);
    expect(api.supported).toBe(true);
    expect(api.changeEventName).toBe("fullscreenchange");
    expect(api.isActive()).toBe(false);
    await api.request();
    expect(api.isActive()).toBe(true);
    await api.exit();
    expect(api.isActive()).toBe(false);
    expect(doc.calls).toEqual(["request", "exit"]);
  });

  test("falls back to the WebKit-prefixed API", async () => {
    const doc = prefixedDocument();
    const api = resolveFullscreenApi(doc);
    expect(api.supported).toBe(true);
    expect(api.changeEventName).toBe("webkitfullscreenchange");
    await api.request();
    expect(api.isActive()).toBe(true);
    await api.exit();
    expect(api.isActive()).toBe(false);
    expect(doc.calls).toEqual(["webkitRequest", "webkitExit"]);
  });

  test("is unsupported without a document (SSR) or without the methods (an iPhone)", async () => {
    expect(resolveFullscreenApi(null).supported).toBe(false);
    const iphone = resolveFullscreenApi({ documentElement: {}, fullscreenElement: null });
    expect(iphone.supported).toBe(false);
    expect(iphone.isActive()).toBe(false);
    // Requesting does nothing rather than throwing
    await iphone.request();
    await iphone.exit();
  });

  test("is unsupported where the browser has the methods but fullscreen is disabled", async () => {
    const doc = standardDocument(false);
    const api = resolveFullscreenApi(doc);
    expect(api.supported).toBe(false);
    await api.request();
    expect(doc.calls).toEqual([]);
  });
});
