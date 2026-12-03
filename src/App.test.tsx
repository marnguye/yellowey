import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
import { invoke } from "@tauri-apps/api/core";
import App from "./App";

vi.mock("@tauri-apps/api/core", () => ({ invoke: vi.fn() }));

beforeEach(() => vi.mocked(invoke).mockResolvedValue("Hello, Ada!"));

it("greets the submitted name", async () => {
  render(<App />);
  fireEvent.change(screen.getByPlaceholderText("Enter a name..."), {
    target: { value: "Ada" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Greet" }));

  expect(await screen.findByText("Hello, Ada!")).toBeTruthy();
  expect(invoke).toHaveBeenCalledWith("greet", { name: "Ada" });
});
