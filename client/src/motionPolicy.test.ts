import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

describe("portal motion policy", () => {
  it("uses Framer Motion's operating-system motion preference policy at the application root", () => {
    const app = readFileSync(resolve(import.meta.dirname, "App.tsx"), "utf8");
    expect(app).toContain('<MotionConfig reducedMotion="user">');
  });
});
