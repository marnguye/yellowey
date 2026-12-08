import { useState } from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { getInputLockProps } from "./inputLock";

function TestInput({ locked }: { locked: boolean }) {
  const [value, setValue] = useState("Weekly meeting");

  return (
    <input
      aria-label="Title"
      value={value}
      {...getInputLockProps(locked)}
      onChange={(event) => {
        if (!locked) {
          setValue(event.target.value);
        }
      }}
    />
  );
}

afterEach(cleanup);

describe("inputLock", () => {
  it("exposes the locked state to assistive technology", () => {
    render(<TestInput locked />);

    expect(screen.getByLabelText("Title").getAttribute("aria-readonly")).toBe("true");
  });

  it("does not mark unlocked inputs as read-only", () => {
    render(<TestInput locked={false} />);

    expect(screen.getByLabelText("Title").hasAttribute("aria-readonly")).toBe(false);
  });

  it("prevents paste while locked", () => {
    render(<TestInput locked />);

    expect(fireEvent.paste(screen.getByLabelText("Title"))).toBe(false);
  });

  it("prevents cut while locked", () => {
    render(<TestInput locked />);

    expect(fireEvent.cut(screen.getByLabelText("Title"))).toBe(false);
  });

  it("prevents drop while locked", () => {
    render(<TestInput locked />);

    expect(fireEvent.drop(screen.getByLabelText("Title"))).toBe(false);
  });

  it("allows paste, cut and drop while unlocked", () => {
    render(<TestInput locked={false} />);

    const input = screen.getByLabelText("Title");

    expect(fireEvent.paste(input)).toBe(true);
    expect(fireEvent.cut(input)).toBe(true);
    expect(fireEvent.drop(input)).toBe(true);
  });

  it("preserves controlled input values while locked", () => {
    render(<TestInput locked />);

    const input = screen.getByRole<HTMLInputElement>("textbox");

    fireEvent.change(input, {
      target: { value: "Unexpected change" },
    });

    expect(input.value).toBe("Weekly meeting");
  });

  it("allows changes while unlocked", () => {
    render(<TestInput locked={false} />);

    const input = screen.getByRole<HTMLInputElement>("textbox");

    fireEvent.change(input, {
      target: { value: "New meeting" },
    });

    expect(input.value).toBe("New meeting");
  });

  it("preserves native constraint validation", () => {
    render(
      <input aria-label="Required field" required defaultValue="" {...getInputLockProps(true)} />,
    );

    const input = screen.getByRole<HTMLInputElement>("textbox");

    expect(input.willValidate).toBe(true);
    expect(input.checkValidity()).toBe(false);
    expect(input.validity.valueMissing).toBe(true);
  });

  it("restores editing when unlocked", () => {
    const { rerender } = render(<TestInput locked />);

    const input = screen.getByRole<HTMLInputElement>("textbox");

    rerender(<TestInput locked={false} />);

    fireEvent.change(input, {
      target: { value: "Updated meeting" },
    });

    expect(input.value).toBe("Updated meeting");
  });
});
