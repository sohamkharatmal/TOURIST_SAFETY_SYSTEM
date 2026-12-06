import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const source = (path: string) => readFileSync(resolve(import.meta.dirname, path), "utf8");

describe("portal core-control accessibility", () => {
  it("exposes active shared navigation as the current page and labels mobile controls", () => {
    const control = source("components/PortalNavControl.tsx");
    const shell = source("components/PortalShell.tsx");
    expect(control).toContain("aria-current={active ? \"page\" : undefined}");
    expect(shell).toContain('aria-label={isOpen ? "Close navigation" : "Open navigation"}');
    expect(shell).toContain('aria-label="Close navigation menu"');
  });

  it("keeps the SOS trigger as a native labeled button", () => {
    const tourist = source("components/SosTrigger.tsx");
    expect(tourist).toContain('aria-label="Open SOS emergency confirmation"');
    expect(tourist).toContain("type=\"button\"");
  });
});
