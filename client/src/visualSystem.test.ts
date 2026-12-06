import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const stylesheet = readFileSync(resolve(process.cwd(), "client/src/index.css"), "utf8");

describe("SafeVoyage visual system", () => {
  it("keeps the cream, sage, teal, green, navy, coral, and gold design tokens available", () => {
    expect(stylesheet).toContain("--sv-cream: #F5F0E6");
    expect(stylesheet).toContain("--sv-sage: #A9B9A5");
    expect(stylesheet).toContain("--sv-teal: #367A6F");
    expect(stylesheet).toContain("--sv-green: #1E3A34");
    expect(stylesheet).toContain("--sv-navy: #243B5A");
    expect(stylesheet).toContain("--sv-coral: #E07A5F");
    expect(stylesheet).toContain("--sv-gold: #C9A24A");
  });

  it("keeps shared portal, mobile navigation, SOS, map, and dialog states within the visual system", () => {
    expect(stylesheet).toContain(".sv-portal-nav");
    expect(stylesheet).toContain(".sv-portal-header");
    expect(stylesheet).toContain(".sv-sos-trigger");
    expect(stylesheet).toContain(".sv-live-map-fallback");
    expect(stylesheet).toContain(".sv-dialog-panel");
    expect(stylesheet).toContain(".sv-network-map");
    expect(stylesheet).toContain(".sv-risk-band");
    expect(stylesheet).toContain(".sv-cta-band");
    expect(stylesheet).toContain(".sv-authority-workspace .sv-map-command");
    expect(stylesheet).toContain("@media (max-width: 639px)");
  });

  it("reserves the specified emergency red for the distinct SOS treatment", () => {
    expect(stylesheet).toContain("--sv-sos-red: #D64545");
    expect(stylesheet).toContain("var(--sv-sos-red)");
  });
});
