/** @vitest-environment jsdom */
import React from "react";
import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { LiveSignalSummary } from "./LiveSignalSummary";

describe("Authority live signal summary", () => {
  it("presents a traveler’s GPS state, coordinate, accuracy, and update time to a responder", () => {
    render(<LiveSignalSummary row={{ user: { name: "Aarav Tourist" }, location: { latitude: 28.6139, longitude: 77.209, accuracyMeters: 8, capturedAt: new Date() } }} />);
    expect(screen.getByText("Aarav Tourist")).toBeTruthy();
    expect(screen.getByText("Live GPS")).toBeTruthy();
    expect(screen.getByText("± 8m")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Open live coordinate in Maps" }).getAttribute("href")).toBe("https://maps.google.com/?q=28.6139,77.209");
  });

  it("uses an informative non-error state when no traveler signal exists", () => {
    render(<LiveSignalSummary />);
    expect(screen.getByText("Awaiting traveler signal")).toBeTruthy();
    expect(screen.getByText("GPS awaiting")).toBeTruthy();
  });
});
