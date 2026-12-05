import { invoke } from "@tauri-apps/api/core";
import { beforeEach, expect, it, vi } from "vitest";

import { tauriEventRepository } from "./tauriEventRepository";

vi.mock("@tauri-apps/api/core", () => ({ invoke: vi.fn() }));

beforeEach(() => vi.resetAllMocks());

const input = {
  title: "Meeting",
  startsAt: "2026-12-17T09:00:00.000Z",
  endsAt: "2026-12-17T10:00:00.000Z",
};

it("maps every operation to a narrow native command", async () => {
  vi.mocked(invoke).mockResolvedValue(undefined);

  await tauriEventRepository.list();
  await tauriEventRepository.create(input);
  await tauriEventRepository.update("id", input);
  await tauriEventRepository.delete("id");

  expect(vi.mocked(invoke).mock.calls).toEqual([
    ["list_events", undefined],
    ["create_event", { input }],
    ["update_event", { id: "id", input }],
    ["delete_event", { id: "id" }],
  ]);
});

it("surfaces sanitized native messages and hides unstructured failures", async () => {
  vi.mocked(invoke).mockRejectedValueOnce({ code: "EVENT_NOT_FOUND", message: "Gone." });
  await expect(tauriEventRepository.delete("id")).rejects.toThrow("Gone.");

  vi.mocked(invoke).mockRejectedValueOnce('invalid args: "private title"');
  await expect(tauriEventRepository.create(input)).rejects.toThrow(
    /^Unable to access the event database\.$/,
  );
});
