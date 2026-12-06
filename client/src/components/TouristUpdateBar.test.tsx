// @vitest-environment jsdom
import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { TouristUpdateBar } from "./TouristUpdateBar";

describe("TouristUpdateBar", () => {
  it("announces a new safety update and acknowledges the newest unread item", () => {
    const onAcknowledge = vi.fn();
    render(<TouristUpdateBar updates={[{ id: 7, title: "Entered caution zone", content: "Proceed carefully through Market Road.", readAt: null }]} onAcknowledge={onAcknowledge} />);
    expect(screen.getByRole("region", { name: "Live safety updates" }).getAttribute("aria-live")).toBe("polite");
    fireEvent.click(screen.getByRole("button", { name: "Acknowledge" }));
    expect(onAcknowledge).toHaveBeenCalledWith(7);
  });

  it("shows a connected monitoring state when no updates exist", () => {
    render(<TouristUpdateBar updates={[]} onAcknowledge={vi.fn()} />);
    expect(screen.getByText("Live safety updates enabled")).not.toBeNull();
  });
});
