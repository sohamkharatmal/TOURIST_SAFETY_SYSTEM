// @vitest-environment jsdom
import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("framer-motion", () => ({
  motion: { button: ({ children, ...props }: React.ButtonHTMLAttributes<HTMLButtonElement>) => <button {...props}>{children}</button> },
}));

import { SafetyActionGrid } from "./SafetyActionGrid";
import { SosTrigger } from "./SosTrigger";

describe("Tourist safety surfaces", () => {
  it("keeps the visually distinct SOS trigger wired to the protected confirmation action", () => {
    const onTrigger = vi.fn();
    render(<SosTrigger onTrigger={onTrigger} />);

    const trigger = screen.getByRole("button", { name: "Open SOS emergency confirmation" });
    expect(trigger.className).toContain("sv-sos-trigger");
    fireEvent.click(trigger);
    expect(onTrigger).toHaveBeenCalledOnce();
  });

  it("renders all essential traveler workflows with the product action-grid hooks", () => {
    const onSelect = vi.fn();
    render(<SafetyActionGrid onSelect={onSelect} />);

    const toolkit = screen.getByLabelText("Essential safety actions");
    expect(toolkit.className).toContain("sv-action-grid");
    const contacts = screen.getByRole("button", { name: /Emergency contacts/i });
    expect(contacts.className).toContain("sv-tool-action");
    fireEvent.click(contacts);
    expect(onSelect).toHaveBeenCalledWith("contacts");
  });
});
