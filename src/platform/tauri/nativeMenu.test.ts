import { listen } from "@tauri-apps/api/event";
import { isTauri } from "@tauri-apps/api/core";
import { beforeEach, expect, it, vi } from "vitest";

import { MENU_ACTIONS, listenToNativeMenu, parseMenuAction } from "./nativeMenu";

vi.mock("@tauri-apps/api/core", () => ({ isTauri: vi.fn() }));
vi.mock("@tauri-apps/api/event", () => ({ listen: vi.fn() }));

beforeEach(() => vi.resetAllMocks());

it("maps only allowlisted menu identifiers to commands", () => {
  expect(parseMenuAction("settings")).toBe("settings.open");
  expect(parseMenuAction("view-week")).toBe("calendar.view.week");
  expect(parseMenuAction("check-updates")).toBe("updates.check");
  expect(parseMenuAction("quit")).toBe("application.quit");
  expect(parseMenuAction("repository")).toBeNull();
  expect(parseMenuAction("settings.open")).toBeNull();
  expect(parseMenuAction("toString")).toBeNull();
  expect(parseMenuAction("__proto__")).toBeNull();
  expect(parseMenuAction(42)).toBeNull();
  expect(parseMenuAction(undefined)).toBeNull();
  expect(Object.keys(MENU_ACTIONS)).toHaveLength(10);
});

it("does not subscribe outside the native shell", () => {
  vi.mocked(isTauri).mockReturnValue(false);

  listenToNativeMenu(() => undefined)();

  expect(listen).not.toHaveBeenCalled();
});

it("forwards valid actions, drops invalid ones and stops after cleanup", async () => {
  vi.mocked(isTauri).mockReturnValue(true);
  const stop = vi.fn();
  let deliver: (event: { payload: unknown }) => void = () => undefined;
  vi.mocked(listen).mockImplementation((_name, handler) => {
    deliver = handler as typeof deliver;

    return Promise.resolve(stop);
  });
  const handler = vi.fn();

  const cleanup = listenToNativeMenu(handler);
  deliver({ payload: "today" });
  deliver({ payload: "rm -rf" });

  expect(handler).toHaveBeenCalledTimes(1);
  expect(handler).toHaveBeenCalledWith("calendar.today");

  cleanup();
  deliver({ payload: "today" });
  await Promise.resolve();
  await Promise.resolve();

  expect(handler).toHaveBeenCalledTimes(1);
  expect(stop).toHaveBeenCalledTimes(1);
});
