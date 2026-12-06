/** @vitest-environment jsdom */
import React from "react";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { Circle } from "lucide-react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PortalShell } from "./PortalShell";

const logout = vi.fn();

vi.mock("@/_core/hooks/useAuth", () => ({
  useAuth: () => ({ user: { name: "Validation user" }, logout }),
}));

const navItems = [{ id: "overview", label: "Overview", icon: Circle }];

describe("shared portal header and motion accessibility", () => {
  afterEach(() => cleanup());

  beforeEach(() => {
    window.localStorage.clear();
    delete document.documentElement.dataset.safevoyageMotion;
    document.body.style.overflow = "";
    document.body.style.overscrollBehavior = "";
    logout.mockReset();
  });

  it.each(["Tourist", "Authority"] as const)("removes the visible Motion control for %s while retaining reduced-motion drawer classes", role => {
    const view = render(<PortalShell role={role} navItems={navItems} activeId="overview" onNavigate={vi.fn()}><p>Portal content</p></PortalShell>);

    expect(screen.queryByRole("button", { name: /non-essential motion|system motion/i })).toBeNull();
    expect(view.container.querySelector(".fixed")?.className).toContain("motion-reduce:transition-none");
    view.unmount();
  });

  it("explains that portal changes return through secure entry", () => {
    const view = render(<PortalShell role="Tourist" navItems={navItems} activeId="overview" onNavigate={vi.fn()}><p>Portal content</p></PortalShell>);

    expect(within(view.container).getAllByText("Tourist access · return to secure entry to change account")).toHaveLength(2);
    fireEvent.click(within(view.container).getAllByRole("button", { name: "Switch account" })[0]);
    expect(logout).toHaveBeenCalledOnce();
  });

  it("encloses the active navigation section in a high-contrast coloured treatment", () => {
    render(<PortalShell role="Tourist" navItems={navItems} activeId="overview" onNavigate={vi.fn()}><p>Portal content</p></PortalShell>);

    const activeControl = screen.getAllByRole("button", { name: "Overview" }).find(control => control.getAttribute("aria-current") === "page");
    expect(activeControl).toBeDefined();
    if (!activeControl) throw new Error("Expected an active Overview navigation control");
    expect(activeControl.getAttribute("aria-current")).toBe("page");
    expect(activeControl.className).toContain("bg-gradient-to-r");
    expect(activeControl.className).toContain("text-[#123f36]");
  });

  it("uses aligned sibling columns rather than a fixed sidebar offset on desktop", () => {
    const { container } = render(<PortalShell role="Tourist" navItems={navItems} activeId="overview" onNavigate={vi.fn()}><p>Portal content</p></PortalShell>);

    const sidebar = container.querySelector(".sv-portal-sidebar");
    const content = container.querySelector(".sv-portal-content");
    expect(sidebar?.parentElement).toBe(content?.parentElement);
    expect(sidebar?.className).not.toContain("fixed");
    expect(content?.className).not.toContain("lg:pl-[252px]");
  });

  it("slides the mobile navigation over the current page, locks background scroll, and closes after a selection", () => {
    const onNotificationOpen = vi.fn();
    const onNavigate = vi.fn();
    const view = render(<PortalShell role="Tourist" navItems={navItems} activeId="overview" onNavigate={onNavigate} onNotificationOpen={onNotificationOpen}><p>Portal content</p></PortalShell>);
    const shell = within(view.container);

    const navigationToggle = shell.getByRole("button", { name: "Open navigation" });
    fireEvent.click(navigationToggle);
    expect(navigationToggle.getAttribute("aria-expanded")).toBe("true");
    expect(shell.getByRole("button", { name: "Close navigation menu" })).not.toBeNull();
    const overlay = view.container.querySelector("[data-mobile-nav-overlay]");
    expect(overlay?.className).toContain("fixed");
    expect(overlay?.className).toContain("z-50");
    const drawer = overlay?.querySelector("aside");
    expect(drawer?.className).toContain("fixed");
    expect(drawer?.className).toContain("left-0");
    expect(drawer?.className).toContain("top-0");
    expect(drawer?.className).toContain("h-dvh");
    expect(drawer?.className).toContain("z-10");
    expect(document.body.style.overflow).toBe("hidden");
    fireEvent.click(within(overlay as HTMLElement).getByRole("button", { name: "Overview" }));
    expect(onNavigate).toHaveBeenCalledWith("overview");
    expect(document.body.style.overflow).toBe("");
    fireEvent.click(shell.getByRole("button", { name: "View notifications" }));
    expect(onNotificationOpen).toHaveBeenCalledOnce();
  });
});
