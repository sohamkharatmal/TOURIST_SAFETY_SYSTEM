/** @vitest-environment jsdom */
import React from "react";
import { FocusModal } from "./FocusModal";
import { PortalNavControl } from "./PortalNavControl";
import { SosTrigger } from "./SosTrigger";
import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Circle } from "lucide-react";
import { describe, expect, it, vi } from "vitest";

describe("rendered portal keyboard controls", () => {
  it("activates shared portal navigation with Enter and conveys the current page", async () => {
    const onActivate = vi.fn(); const user = userEvent.setup();
    render(<PortalNavControl active item={{ id: "overview", label: "Safety overview", icon: Circle }} onActivate={onActivate} />);
    const control = screen.getByRole("button", { name: "Safety overview" });
    control.focus(); await user.keyboard("{Enter}");
    expect(onActivate).toHaveBeenCalledTimes(1); expect(control.getAttribute("aria-current")).toBe("page");
  });

  it("activates the Tourist SOS control with Space", async () => {
    const onTrigger = vi.fn(); const user = userEvent.setup(); render(<SosTrigger onTrigger={onTrigger} />);
    const control = screen.getByRole("button", { name: "Open SOS emergency confirmation" });
    control.focus(); await user.keyboard(" "); expect(onTrigger).toHaveBeenCalledTimes(1);
  });

  it("traps Tab and Shift+Tab, responds to Escape, and restores trigger focus", () => {
    const onClose = vi.fn(); const launcher = document.createElement("button"); document.body.appendChild(launcher); launcher.focus();
    const rendered = render(<FocusModal onClose={onClose}><button type="button">First action</button><button type="button">Last action</button></FocusModal>);
    const dialog = screen.getByRole("dialog"); const close = screen.getByRole("button", { name: "Close dialog" }); const last = screen.getByRole("button", { name: "Last action" });
    expect(document.activeElement).toBe(dialog);
    last.focus(); fireEvent.keyDown(last, { key: "Tab" }); expect(document.activeElement).toBe(close);
    close.focus(); fireEvent.keyDown(close, { key: "Tab", shiftKey: true }); expect(document.activeElement).toBe(last);
    fireEvent.keyDown(dialog, { key: "Escape" }); expect(onClose).toHaveBeenCalledTimes(1);
    rendered.unmount(); expect(document.activeElement).toBe(launcher); launcher.remove();
  });
});
