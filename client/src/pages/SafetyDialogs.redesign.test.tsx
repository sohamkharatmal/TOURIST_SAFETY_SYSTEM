// @vitest-environment jsdom
import React, { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { SosDialog } from "./TouristDashboard";
import { ZoneDialog } from "./AuthorityDashboard";

function TouristSosHarness({ onConfirm }: { onConfirm: () => void }) {
  const [open, setOpen] = useState(false);
  return <><button onClick={() => setOpen(true)}>Open SOS confirmation</button>{open ? <SosDialog note="" setNote={vi.fn()} onClose={() => setOpen(false)} onConfirm={onConfirm} loading={false} /> : null}</>;
}

function AuthorityZoneHarness({ onSubmit }: { onSubmit: (input: unknown) => void }) {
  const [open, setOpen] = useState(false);
  return <><button onClick={() => setOpen(true)}>Open geofence editor</button>{open ? <ZoneDialog onClose={() => setOpen(false)} onSubmit={onSubmit} busy={false} /> : null}</>;
}

describe("redesigned protected safety dialogs", () => {
  it("opens and cancels the Tourist SOS confirmation without sending an alert", () => {
    const onConfirm = vi.fn();
    render(<TouristSosHarness onConfirm={onConfirm} />);

    fireEvent.click(screen.getByRole("button", { name: "Open SOS confirmation" }));
    expect(screen.getByRole("heading", { name: "Send SOS alert?" })).not.toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));

    expect(screen.queryByRole("heading", { name: "Send SOS alert?" })).toBeNull();
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it("opens and dismisses the Authority geofence editor without publishing a zone", () => {
    const onSubmit = vi.fn();
    render(<AuthorityZoneHarness onSubmit={onSubmit} />);

    fireEvent.click(screen.getByRole("button", { name: "Open geofence editor" }));
    expect(screen.getByRole("heading", { name: "Create geofence" })).not.toBeNull();
    expect(screen.getByRole("dialog").className).toContain("sv-focus-modal-panel");
    fireEvent.click(screen.getByRole("button", { name: "Close dialog" }));

    expect(screen.queryByRole("heading", { name: "Create geofence" })).toBeNull();
    expect(onSubmit).not.toHaveBeenCalled();
  });
});
