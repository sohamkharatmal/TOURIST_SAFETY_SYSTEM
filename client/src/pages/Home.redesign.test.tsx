/** @vitest-environment jsdom */
import React from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import Home from "./Home";

const { startLogin } = vi.hoisted(() => ({ startLogin: vi.fn() }));

vi.mock("@/_core/hooks/useAuth", () => ({ useAuth: () => ({ user: null, loading: false }) }));
vi.mock("@/const", () => ({ startLogin }));
vi.mock("@/lib/trpc", () => ({ trpc: { session: { destination: { useQuery: () => ({ data: null }) } } } }));
vi.mock("wouter", () => ({ useLocation: () => ["/", vi.fn()] }));

afterEach(() => cleanup());

describe("SafeVoyage redesigned public entry", () => {
  it("offers multilingual copy and sends Tourist, Authority, and registration entry intents through secure sign-in", () => {
    render(<Home />);

    expect(screen.getByRole("heading", { name: /leave with wonder/i })).toBeTruthy();
    expect(screen.getByTestId("immersive-climber-visual").querySelector('img[alt="A climber ascending a mountain ridge at dawn"]')).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "हिं" }));
    expect(screen.getByRole("heading", { name: /निश्चिंत होकर चलें/i })).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: /पर्यटक साइन इन/i }));
    expect(window.localStorage.getItem("safevoyage-entry-intent")).toBe("tourist");
    fireEvent.click(screen.getByRole("button", { name: /अथॉरिटी साइन इन/i }));
    expect(window.localStorage.getItem("safevoyage-entry-intent")).toBe("authority");
    fireEvent.click(screen.getByRole("button", { name: /ट्रैवलर प्रोफाइल बनाएं/i }));
    expect(window.localStorage.getItem("safevoyage-entry-intent")).toBe("register");
    expect(startLogin).toHaveBeenCalledTimes(3);
  });

  it("keeps the editorial safety-network, risk guidance, and secure-access sections available without adding a new authentication path", () => {
    render(<Home />);

    expect(screen.getByRole("heading", { name: /every signal has a clear place to go/i })).toBeTruthy();
    expect(screen.getByRole("heading", { name: /plan with clarity/i })).toBeTruthy();
    expect(screen.getByRole("heading", { name: /a calmer way to stay connected/i })).toBeTruthy();
    expect(screen.getByRole("link", { name: /choose secure access/i }).getAttribute("href")).toBe("#secure-entry-title");
  });
});
