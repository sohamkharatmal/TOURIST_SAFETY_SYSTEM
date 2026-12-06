// @vitest-environment jsdom
import React from "react";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ReportDialog } from "./TouristDashboard";

describe("ReportDialog E-FIR evidence", () => {
  const createObjectURL = vi.fn(() => "blob:efir-preview");
  const revokeObjectURL = vi.fn();

  beforeEach(() => {
    Object.defineProperty(URL, "createObjectURL", { configurable: true, value: createObjectURL });
    Object.defineProperty(URL, "revokeObjectURL", { configurable: true, value: revokeObjectURL });
    createObjectURL.mockClear();
    revokeObjectURL.mockClear();
  });

  afterEach(() => cleanup());

  it("keeps image and video evidence optional, previews it locally, and allows removal", () => {
    render(<ReportDialog onClose={vi.fn()} onSubmit={vi.fn()} loading={false} />);
    const input = screen.getByLabelText("Upload E-FIR media");
    const image = new File(["photo"], "scene.jpg", { type: "image/jpeg" });
    const video = new File(["clip"], "scene.mp4", { type: "video/mp4" });

    fireEvent.change(input, { target: { files: [image, video] } });

    expect(screen.getByAltText("Selected evidence scene.jpg")).not.toBeNull();
    expect(screen.getByLabelText("Selected video scene.mp4")).not.toBeNull();
    fireEvent.click(screen.getAllByRole("button", { name: "Remove" })[0]);
    expect(screen.queryByAltText("Selected evidence scene.jpg")).toBeNull();
    expect(revokeObjectURL).toHaveBeenCalledWith("blob:efir-preview");
  });

  it("serializes selected evidence only when the E-FIR is submitted", async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    render(<ReportDialog onClose={vi.fn()} onSubmit={onSubmit} loading={false} />);
    fireEvent.change(screen.getByPlaceholderText("Short incident title"), { target: { value: "Lost bag" } });
    fireEvent.change(screen.getByPlaceholderText("Describe what happened and any relevant details"), { target: { value: "A bag was misplaced near the trail entry point." } });
    fireEvent.change(screen.getByLabelText("Upload E-FIR media"), { target: { files: [new File(["photo"], "bag.jpg", { type: "image/jpeg" })] } });

    fireEvent.click(screen.getByRole("button", { name: "Submit report" }));

    await waitFor(() => expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({
      title: "Lost bag",
      evidence: [expect.objectContaining({ fileName: "bag.jpg", dataUrl: expect.stringContaining("data:image/jpeg") })],
    })));
  });
});
