import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";

const styles = readFileSync(new URL("../index.css", import.meta.url), "utf8");

describe("SafeVoyage entry motion policy", () => {
  it("gates landing and registration entrance motion behind an explicit no-preference query", () => {
    const noPreferenceBlock = styles.match(/@media \(prefers-reduced-motion: no-preference\) \{([^}]|}(?!\s*@media))*?\.sv-register__form \{ animation: sv-rise[^}]*\}/s)?.[0] ?? "";

    expect(noPreferenceBlock).toContain(".sv-hero__copy { animation: sv-rise");
    expect(noPreferenceBlock).toContain(".sv-entry { animation: sv-rise");
    expect(noPreferenceBlock).toContain(".sv-register__intro { animation: sv-rise");
    expect(noPreferenceBlock).toContain(".sv-register__form { animation: sv-rise");
  });

  it("keeps the global reduced-motion override in place for entry and portal experiences", () => {
    expect(styles).toContain("@media (prefers-reduced-motion: reduce)");
    expect(styles).toContain("animation-duration: .01ms !important");
  });
});
